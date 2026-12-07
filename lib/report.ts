import { BONSAI_VERSION } from './version.js';
import type { ActivityEntry } from './types';

export const REPORT_ENDPOINT = 'https://bonsai-x.vercel.app/api/report';
export const REPORT_ORIGIN = 'https://bonsai-x.vercel.app/*';
export const GITHUB_NEW_ISSUE = 'https://github.com/0xMashrafe/bonsai/issues/new';

export interface ReportPayload {
  version: string;
  browser: string;
  message: string;
  logs: string[];
}

export function sanitizeReportText(value: unknown, limit = 300): string {
  const text = typeof value === 'string' ? value : '';
  return text
    .replace(/\bhttps?:\/\/[^\s]+/gi, '[link]')
    .replace(/\b(?:x|twitter)\.com\/[^\s]+/gi, '[link]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[email]')
    .replace(/(^|[^\w])@[a-z0-9_]{1,15}\b/gi, '$1@account')
    .replace(/\bbio:\s*[^|\n]+/gi, 'bio: [removed]')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limit);
}

export function browserSummary(userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent): string {
  const edge = userAgent.match(/Edg\/([\d.]+)/);
  if (edge) return `Edge ${edge[1]}`;
  const chrome = userAgent.match(/Chrome\/([\d.]+)/);
  if (chrome) return `Chrome ${chrome[1]}`;
  const firefox = userAgent.match(/Firefox\/([\d.]+)/);
  if (firefox) return `Firefox ${firefox[1]}`;
  const safari = userAgent.match(/Version\/([\d.]+).*Safari/);
  if (safari) return `Safari ${safari[1]}`;
  return 'Chromium browser';
}

export function buildReportPayload(activity: ActivityEntry[], note = '', userAgent?: string): ReportPayload {
  const logs = activity
    .filter(entry => entry.tone === 'warning' || entry.tone === 'danger')
    .slice(-10)
    .map(entry => sanitizeReportText(entry.message));
  return {
    version: BONSAI_VERSION,
    browser: browserSummary(userAgent),
    message: sanitizeReportText(note, 1000),
    logs: logs.length ? logs : ['No recent errors.'],
  };
}

export function reportPreview(payload: ReportPayload): string {
  return JSON.stringify(payload, null, 2);
}

export function reportTooLarge(payload: ReportPayload): boolean {
  return new TextEncoder().encode(JSON.stringify(payload)).length > 10_240;
}

export async function ensureReportPermission(): Promise<boolean> {
  if (typeof chrome === 'undefined' || !chrome.permissions) return true;
  const permissions = { origins: [REPORT_ORIGIN] };
  if (await chrome.permissions.contains(permissions)) return true;
  return chrome.permissions.request(permissions);
}

export function githubIssueUrl(payload: ReportPayload): string {
  const body = `Version: ${payload.version}\nBrowser: ${payload.browser}\n\n${payload.message || 'No extra note.'}\n\nRecent errors:\n${payload.logs.map(line => `- ${line}`).join('\n')}`;
  return `${GITHUB_NEW_ISSUE}?title=${encodeURIComponent('Bonsai issue')}&body=${encodeURIComponent(body)}`;
}
