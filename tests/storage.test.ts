import { describe, expect, it } from 'vitest';
import { buildDemoState, DEFAULT_STATE, deriveStatus, hydrateState, mergeAccounts, queueApprovedCuts, syncQueue, triageAccount, unqueueAccounts } from '../lib/storage';
import type { Account, CapturedAccount } from '../lib/types';

const incoming: CapturedAccount = {
  handle: 'Builder', displayName: 'Builder', bio: 'Newly enriched bio', avatarUrl: 'a.jpg',
  followersCount: 320, followingCount: 40, statusesCount: 12, createdAt: '2022',
  isBlueVerified: true, followsYou: false, source: 'graphql',
};

const existing: Account = {
  ...incoming, id: 'builder', handle: 'builder', bio: 'Old bio', followersCount: 2,
  sources: ['dom'], capturedAt: 10, lastSeenAt: 10, status: 'kept', verdict: 'keep',
  aiReason: 'Ships useful things', whitelisted: true,
};

const captured = (handle: string, overrides: Partial<CapturedAccount> = {}): CapturedAccount => ({
  handle, displayName: `User ${handle}`, bio: 'Small tools and notes.', avatarUrl: '',
  followersCount: 10, followingCount: 20, statusesCount: 30, createdAt: '2021',
  isBlueVerified: false, followsYou: false, source: 'dom', ...overrides,
});

describe('account and queue invariants', () => {
  it('starts live and empty, with consent still pending', () => {
    expect(DEFAULT_STATE.accounts).toEqual([]);
    expect(DEFAULT_STATE.settings.simulationMode).toBe(false);
    expect(DEFAULT_STATE.settings.trimConsentAccepted).toBe(false);
    expect(DEFAULT_STATE.autopilot.status).toBe('idle');
    expect(DEFAULT_STATE.autopilot.lockedUntil).toBeNull();
    expect(buildDemoState().accounts.length).toBeGreaterThan(0);
  });

  it('enriches and merges sources without erasing decisions, status or whitelist', () => {
    const [merged] = mergeAccounts([existing], [incoming], 99);
    expect(merged).toBeDefined();
    expect(merged!).toMatchObject({ handle: 'builder', bio: 'Newly enriched bio', followersCount: 320, status: 'kept', verdict: 'keep', aiReason: 'Ships useful things', whitelisted: true, lastSeenAt: 99 });
    expect(merged!.sources).toEqual(['dom', 'graphql']);
  });

  it('queues only explicit cuts and excludes mutuals, whitelist, unsure, keep, and duplicates', () => {
    const states = ['cut', 'keep', 'unsure', 'unscored'] as const;
    const accounts: Account[] = states.map((verdict, i) => ({ ...existing, id: String(i), handle: `user${i}`, status: 'to_review' as const, verdict, whitelisted: false }));
    accounts.push({ ...existing, id: 'mutual', handle: 'mutual', status: 'mutual', verdict: 'cut', whitelisted: false, followsYou: true });
    accounts.push({ ...existing, id: 'white', handle: 'white', status: 'kept', verdict: 'cut', whitelisted: true });
    const state = { ...DEFAULT_STATE, accounts, autopilot: { ...DEFAULT_STATE.autopilot, queue: ['user0', 'legacy'] } };
    const queued = queueApprovedCuts(state);
    expect(queued.autopilot.queue).toEqual(['user0']);
    expect(queued.accounts.find(account => account.handle === 'user0')?.status).toBe('queued');
    expect(queued.accounts.find(account => account.handle === 'mutual')?.status).toBe('mutual');
    expect(queued.autopilot.status).toBe('paused');
  });

  it('keeps enriched GraphQL identity and counts when a weaker DOM row arrives', () => {
    const enriched = mergeAccounts([existing], [incoming], 99);
    const domOnly = { ...incoming, displayName: '@builder', bio: '', followersCount: 0, followingCount: 0, statusesCount: 0, source: 'dom' as const };
    const [merged] = mergeAccounts(enriched, [domOnly], 120);
    expect(merged).toMatchObject({ displayName: 'Builder', bio: 'Newly enriched bio', followersCount: 320, statusesCount: 12 });
    expect(merged!.sources).toEqual(['dom', 'graphql']);
  });

  it('accepts a real GraphQL zero count and sanitizes malformed capture fields', () => {
    const [zero] = mergeAccounts([{ ...existing, followersCount: 120 }], [{ ...incoming, followersCount: 0 }], 100);
    expect(zero!.followersCount).toBe(0);
    const malformed = { ...incoming, displayName: { unexpected: true }, bio: ['not text'], followersCount: -20 } as unknown as CapturedAccount;
    const [safe] = mergeAccounts([], [malformed], 100);
    expect(safe).toMatchObject({ displayName: '@builder', bio: '', followersCount: 0, status: 'to_review' });
    expect(mergeAccounts([], [{ ...incoming, handle: 'bad handle!' }], 100)).toEqual([]);
  });

  it('keeps done accounts through a rescan and only adds new non-mutuals to review', () => {
    const firstScan = Array.from({ length: 50 }, (_, index) => captured(`User_${index}`));
    let accounts = mergeAccounts([], firstScan, 1);
    expect(accounts).toHaveLength(50);
    expect(accounts.every(account => account.status === 'to_review')).toBe(true);

    accounts = accounts.map((account, index) => index < 3
      ? { ...account, status: 'done' as const, verdict: 'cut' as const }
      : index === 3 ? { ...account, status: 'kept' as const, verdict: 'keep' as const }
        : index === 4 ? { ...account, status: 'queued' as const, verdict: 'cut' as const }
          : account);
    const before = new Map(accounts.map(account => [account.handle, account]));

    const fresh = Array.from({ length: 8 }, (_, index) => captured(`Fresh_${index}`, { followsYou: index === 7 }));
    accounts = mergeAccounts(accounts, [...firstScan, ...fresh], 2);

    expect(accounts).toHaveLength(58);
    expect(new Set(accounts.map(account => account.handle)).size).toBe(58);
    expect(accounts.filter(account => account.handle.startsWith('fresh_'))).toHaveLength(8);
    expect(accounts.filter(account => account.handle.startsWith('fresh_') && account.status === 'to_review')).toHaveLength(7);
    expect(accounts.find(account => account.handle === 'fresh_7')?.status).toBe('mutual');
    for (const handle of ['user_0', 'user_1', 'user_2']) expect(accounts.find(account => account.handle === handle)?.status).toBe('done');
    expect(accounts.find(account => account.handle === 'user_3')?.status).toBe('kept');
    expect(accounts.find(account => account.handle === 'user_4')?.status).toBe('queued');
    for (const [handle, account] of before) {
      if (handle.startsWith('user_')) expect(accounts.find(next => next.handle === handle)?.status).toBe(account.status);
    }
  });

  it('keeps a DOM bio when GraphQL omits the description', () => {
    const domOnly = { ...incoming, handle: 'biogap', bio: 'Bio only visible in the page.', source: 'dom' as const };
    const graphEmpty = { ...incoming, handle: 'biogap', bio: '', source: 'graphql' as const };
    const middle = mergeAccounts([], [domOnly], 1);
    const [merged] = mergeAccounts(middle, [graphEmpty], 2);
    expect(merged).toMatchObject({ handle: 'biogap', bio: 'Bio only visible in the page.', sources: ['dom', 'graphql'] });
  });

  it('normalizes handles before keying and never duplicates case variants', () => {
    const accounts = mergeAccounts([], [captured('@Builder'), captured('BUILDER')], 1);
    expect(accounts).toHaveLength(1);
    expect(accounts[0]!.handle).toBe('builder');
  });

  it('moves accounts through explicit, mutually exclusive homes', () => {
    const base = { ...existing, status: 'to_review' as const, whitelisted: false, verdict: 'unscored' as const };
    expect(triageAccount(base, 'keep').status).toBe('kept');
    expect(triageAccount(base, 'cut').status).toBe('queued');
    expect(triageAccount(base, 'unsure').status).toBe('to_review');
    expect(triageAccount(base, undefined, true).status).toBe('kept');
    expect(triageAccount({ ...base, whitelisted: true, status: 'kept' }, undefined, false).status).toBe('to_review');
    expect(triageAccount({ ...base, verdict: 'cut', status: 'queued' }, undefined, false)).toMatchObject({ status: 'to_review', verdict: 'cut' });
  });

  it('queues only selected AI cuts and can put them back without losing the AI reason', () => {
    const first = { ...baseAccount('first'), verdict: 'cut' as const, aiReason: 'Hype threads' };
    const second = { ...baseAccount('second'), verdict: 'cut' as const, aiReason: 'Repost farm' };
    const third = { ...baseAccount('third'), status: 'kept' as const, verdict: 'keep' as const };
    const state = { ...structuredClone(DEFAULT_STATE), accounts: [first, second, third] };
    const queued = queueApprovedCuts(state, ['first']);
    expect(queued.accounts.find(account => account.handle === 'first')?.status).toBe('queued');
    expect(queued.accounts.find(account => account.handle === 'second')?.status).toBe('to_review');
    expect(queued.autopilot.queue).toEqual(['first']);

    const undone = unqueueAccounts(queued, ['first']);
    expect(undone.accounts.find(account => account.handle === 'first')).toMatchObject({ status: 'to_review', verdict: 'cut', aiReason: 'Hype threads' });
    expect(undone.autopilot.queue).toEqual([]);
  });

  it('derives legacy status and keeps the queue in lockstep', () => {
    expect(deriveStatus({ ...existing, status: undefined, verdict: 'cut', whitelisted: false, followsYou: false }, ['builder'])).toBe('queued');
    expect(deriveStatus({ ...existing, status: undefined, verdict: 'keep', whitelisted: false, followsYou: false })).toBe('kept');
    expect(deriveStatus({ ...existing, status: undefined, verdict: 'unscored', whitelisted: false, followsYou: true })).toBe('mutual');
    const hydrated = hydrateState({ ...DEFAULT_STATE, accounts: [{ ...baseAccount('one'), status: 'queued' }, baseAccount('two')] });
    expect(hydrated.autopilot.queue).toEqual(['one']);
    expect(syncQueue(hydrated).autopilot.queue).toEqual(['one']);
  });
});

function baseAccount(handle: string): Account {
  return {
    id: handle, handle, displayName: handle, bio: '', avatarUrl: '', followersCount: 0,
    followingCount: 0, statusesCount: 0, createdAt: '', isBlueVerified: false, followsYou: false,
    sources: ['dom'], capturedAt: 1, lastSeenAt: 1, status: 'to_review', verdict: 'unscored', whitelisted: false,
  };
}
