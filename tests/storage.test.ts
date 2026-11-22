import { describe, expect, it } from 'vitest';
import { buildDemoState, DEFAULT_STATE, mergeAccounts, queueApprovedCuts } from '../lib/storage';
import type { Account, CapturedAccount } from '../lib/types';

const incoming: CapturedAccount = {
  handle: 'Builder', displayName: 'Builder', bio: 'Newly enriched bio', avatarUrl: 'a.jpg',
  followersCount: 320, followingCount: 40, statusesCount: 12, createdAt: '2022',
  isBlueVerified: true, followsYou: false, source: 'graphql',
};

const existing: Account = {
  ...incoming, id: 'builder', handle: 'builder', bio: 'Old bio', followersCount: 2,
  sources: ['dom'], capturedAt: 10, lastSeenAt: 10, verdict: 'keep', aiReason: 'Ships useful things', whitelisted: true,
};

describe('account and queue invariants', () => {
  it('starts safe and empty instead of installing demo scan data', () => {
    expect(DEFAULT_STATE.accounts).toEqual([]);
    expect(DEFAULT_STATE.settings.dryRun).toBe(true);
    expect(DEFAULT_STATE.autopilot.status).toBe('idle');
    expect(DEFAULT_STATE.autopilot.lockedUntil).toBeNull();
    expect(buildDemoState().accounts.length).toBeGreaterThan(0);
  });

  it('enriches and merges sources without erasing decisions or whitelist', () => {
    const [merged] = mergeAccounts([existing], [incoming], 99);
    expect(merged).toBeDefined();
    expect(merged!).toMatchObject({ handle: 'builder', bio: 'Newly enriched bio', followersCount: 320, verdict: 'keep', aiReason: 'Ships useful things', whitelisted: true, lastSeenAt: 99 });
    expect(merged!.sources).toEqual(['dom', 'graphql']);
  });

  it('queues only explicit cuts and excludes mutuals, whitelist, unsure, keep, and duplicates', () => {
    const states = ['cut', 'keep', 'unsure', 'unscored'] as const;
    const accounts = states.map((verdict, i) => ({ ...existing, id: String(i), handle: `user${i}`, verdict, whitelisted: false }));
    accounts.push({ ...existing, id: 'mutual', handle: 'mutual', verdict: 'cut', whitelisted: false, followsYou: true });
    accounts.push({ ...existing, id: 'white', handle: 'white', verdict: 'cut', whitelisted: true });
    const state = { ...DEFAULT_STATE, accounts, autopilot: { ...DEFAULT_STATE.autopilot, queue: ['user0', 'legacy'] } };
    const queued = queueApprovedCuts(state);
    expect(queued.autopilot.queue).toEqual(['user0']);
    expect(queued.autopilot.status).toBe('paused');
  });
});
