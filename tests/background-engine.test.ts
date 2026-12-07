import { describe, expect, it } from 'vitest';
import { applyActionResult, randomDailyTarget } from '../lib/background-engine';
import { Account, DEFAULT_STATE } from './fixtures';

const now = new Date(2026, 0, 1, 12).getTime();
const account = { ...Account, verdict: 'cut' as const };
const running = {
  ...structuredClone(DEFAULT_STATE), accounts: [account],
  autopilot: { ...DEFAULT_STATE.autopilot, status: 'running' as const, queue: [account.handle], totalQueued: 1, nextActionAt: now },
};

describe('durable action result reducer', () => {
  it('records dry runs, unlocks Live Mode prerequisite, but does not spend an unfollow budget', () => {
    const next = applyActionResult(running, account, { status: 'dry-run', detail: 'No click' }, now, () => 0.5);
    expect(next.history[0]).toMatchObject({ handle: 'builder', action: 'dry-run', dryRun: true });
    expect(next.onboarding.practiced).toBe(true);
    expect(next.accounts[0]?.status).toBe('done');
    expect(next.autopilot.actionsToday).toBe(0);
    expect(next.autopilot.actionTimestamps).toEqual([]);
    expect(next.autopilot.queue).toEqual([]);
    expect(next.autopilot.status).toBe('idle');
  });

  it('records verified unfollows, spends budgets exactly once, and schedules the next queue item', () => {
    const state = { ...running, accounts: [account, { ...account, id: 'next', handle: 'next' }], autopilot: { ...running.autopilot, queue: ['builder', 'next'], totalQueued: 2 } };
    const next = applyActionResult(state, account, { status: 'unfollowed', detail: 'Verified' }, now, () => 0.5);
    expect(next.history[0]!.action).toBe('unfollowed');
    expect(next.autopilot.actionsToday).toBe(1);
    expect(next.autopilot.actionTimestamps).toEqual([now]);
    expect(next.autopilot.queue).toEqual(['next']);
    expect(next.autopilot.nextActionAt).toBe(now + 150_000);
    expect(next.autopilot.status).toBe('running');
  });

  it('locks immediately on toast errors and clears the current handle to prevent blind retry', () => {
    const next = applyActionResult(running, account, { status: 'toast-error', detail: 'Rate limit' }, now, () => 0.5);
    expect(next.autopilot.status).toBe('locked');
    expect(next.autopilot.lockedUntil).toBe(now + 86_400_000);
    expect(next.autopilot.nextActionAt).toBeNull();
    expect(next.autopilot.queue).toEqual([]);
  });

  it('keeps an unconfirmed first failure paused only until the second failed verification', () => {
    const first = applyActionResult(running, account, { status: 'verification-failed', detail: 'No Follow control' }, now, () => 0.5);
    expect(first.autopilot.status).toBe('paused');
    expect(first.autopilot.lockedUntil).toBeNull();
    expect(first.history[0]!.action).toBe('skipped');
    const retryState = { ...first, autopilot: { ...first.autopilot, status: 'running' as const, queue: ['builder'] } };
    const second = applyActionResult(retryState, account, { status: 'verification-failed', detail: 'Still missing' }, now + 1000, () => 0.5);
    expect(second.autopilot.status).toBe('locked');
    expect(second.autopilot.consecutiveFailures).toBe(2);
  });

  it('records a skipped practice run as part of the practice ledger', () => {
    const practice = { ...running, settings: { ...running.settings, simulationMode: true } };
    const next = applyActionResult(practice, account, { status: 'skipped', detail: 'Control missing' }, now, () => 0.5);
    expect(next.history[0]).toMatchObject({ action: 'skipped', dryRun: true });
    expect(next.accounts[0]?.status).toBe('to_review');
  });

  it('chooses randomized daily budgets at preset boundaries', () => {
    expect(randomDailyTarget('ultra-safe', () => 0)).toBe(22);
    expect(randomDailyTarget('ultra-safe', () => 0.999)).toBe(28);
    expect(randomDailyTarget('balanced', () => 0)).toBe(34);
    expect(randomDailyTarget('balanced', () => 0.999)).toBe(42);
    expect(randomDailyTarget('custom', () => 0.5)).toBe(DEFAULT_STATE.settings.dailyTarget);
  });
});
