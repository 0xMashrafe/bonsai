import { X_SELECTORS } from './selectors';
import type { CapturedAccount } from './types';

const RESERVED = new Set(['home', 'explore', 'notifications', 'messages', 'i', 'settings', 'search', 'following', 'followers', 'login', 'logout', 'compose']);

export function normalizeXHandle(href: string): string | null {
  const path = (() => {
    try { return new URL(href, 'https://x.com').pathname; }
    catch { return ''; }
  })();
  const segments = path.split('/').filter(Boolean);
  if (segments.length !== 1 || RESERVED.has(segments[0]!.toLowerCase())) return null;
  const handle = segments[0]!.replace(/^@/, '').toLowerCase();
  return /^[a-z0-9_]{1,15}$/.test(handle) ? handle : null;
}

export function isFollowingUrl(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'https:' || url.hostname !== 'x.com') return false;
    const segments = url.pathname.split('/').filter(Boolean);
    return segments.length === 2 && segments[1] === 'following' && normalizeXHandle(segments[0]!) !== null;
  } catch { return false; }
}

export function isProfileUrl(rawUrl: string | undefined, handle: string): boolean {
  if (!rawUrl) return false;
  try {
    const url = new URL(rawUrl);
    const path = url.pathname.replace(/\/$/, '').toLowerCase();
    return url.protocol === 'https:' && url.hostname === 'x.com' && path === `/${handle.toLowerCase()}`;
  } catch { return false; }
}

function displayNameFor(link: HTMLAnchorElement, handle: string): string {
  const labelled = [...link.querySelectorAll<HTMLElement>('div, span')]
    .map(element => element.textContent?.trim() ?? '')
    .find(text => text && !text.startsWith('@') && text !== 'Follows you' && !text.includes(`@${handle}`));
  const directText = [...link.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent?.trim()).filter(Boolean).join(' ');
  return labelled || directText || link.textContent?.split('@')[0]?.trim() || `@${handle}`;
}

function bioFor(cell: HTMLElement, handle: string): string {
  const labelled = cell.querySelector<HTMLElement>('[data-testid="UserDescription"], [data-testid*="description" i]')?.textContent?.trim();
  if (labelled) return labelled.replace(/\s+/g, ' ');
  const candidates = [...cell.querySelectorAll<HTMLElement>('div[dir="auto"], span[dir="auto"]')]
    .filter(element => !element.closest('a[href]'))
    .map(element => (element.textContent ?? '').trim().replace(/\s+/g, ' '))
    .filter(value => value.length > 1
      && !value.startsWith('@')
      && !value.toLowerCase().includes(`@${handle}`)
      && !/^follows you$/i.test(value)
      && !/^following$/i.test(value)
      && !/^follow$/i.test(value));
  return candidates.sort((left, right) => right.length - left.length)[0] ?? '';
}

export function extractDomAccounts(root: ParentNode = document): CapturedAccount[] {
  const accounts = new Map<string, CapturedAccount>();
  root.querySelectorAll<HTMLElement>(X_SELECTORS.userCell).forEach(cell => {
    const links = [...cell.querySelectorAll<HTMLAnchorElement>('a[href]')];
    const link = links.find(anchor => normalizeXHandle(anchor.getAttribute('href') || anchor.href));
    if (!link) return;
    const handle = normalizeXHandle(link.getAttribute('href') || link.href);
    if (!handle) return;
    accounts.set(handle, {
      handle, displayName: displayNameFor(link, handle), bio: bioFor(cell, handle),
      avatarUrl: cell.querySelector<HTMLImageElement>('img')?.currentSrc || cell.querySelector<HTMLImageElement>('img')?.src || '',
      followersCount: 0, followingCount: 0, statusesCount: 0, createdAt: '', isBlueVerified: Boolean(cell.querySelector('[data-testid="icon-verified"], svg[aria-label*="Verified" i]')),
      followsYou: Boolean(cell.querySelector(X_SELECTORS.followIndicator)), source: 'dom',
    });
  });
  return [...accounts.values()];
}
