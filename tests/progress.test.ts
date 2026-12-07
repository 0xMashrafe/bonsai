import { describe, expect, it } from 'vitest';
import { applyActionResult } from '../lib/background-engine';
import { createBackup, parseBackup, sanitizeRestoredState } from '../lib/backup';
import { dayKey, getMilestoneLabel, getProgressSummary } from '../lib/progress';
import { DEFAULT_STATE, Account as accountTemplate } from './fixtures';
import { undoTrimmedAccount } from '../lib/storage';
import type { Account, AccountStatus, AppState } from '../lib/types';

const NOW = new Date(2026, 2, 15, 12).getTime();
const TODAY = dayKey(new Date(NOW));

function stateWithAccounts(statuses: AccountStatus[]): AppState {
  const state = structuredClone(DEFAULT_STATE);
  state.accounts = statuses.map((status, index) => ({
    ...accountTemplate, id: `user${index}`, handle: `user${index}`, displayName: `User ${index}`,
    status, verdict: status === 'kept' || status === 'mutual' ? 'keep' : status === 'queued' || status === 'done' ? 'cut' : 'unscored',
    followsYou: status === 'mutual', whitelisted: index === 9,
  }));
  return state;
}

function loggedState(): AppState {
  const state = stateWithAccounts(['to_review', 'to_review', 'to_review', 'queued', 'done', 'done', 'kept', 'kept', 'mutual', 'kept']);
  state.cleaningLog = {
    [dayKey(new Date(2026, 2, 13, 12))]: 2,
    [dayKey(new Date(2026, 2, 14, 12))]: 5,
    [dayKey(new Date(2026, 2, 15, 12))]: 3,
  };
  state.totalTrimmed = 30;
  return state;
}

describe('progress summary', () => {
  it('calculates sorted math across every inbox home', () => {
    const summary = getProgressSummary(loggedState(), TODAY);
    expect(summary.totalScanned).toBe(10);
    expect(summary.sortedCount).toBe(7);
    expect(summary.sortedPercent).toBe(70);
    expect(summary.keptCount).toBe(2);
    expect(summary.lockedCount).toBe(2);
    expect(summary.queuedCount).toBe(1);
    expect(summary.trimmedTotal).toBe(30);
    expect(summary.trimmedToday).toBe(3);
    expect(summary.activeDays).toBe(3);
    expect(summary.streakDays).toBe(3);
    expect(summary.nextMilestone).toBe(50);
  });

  it('builds a 14 day window with the right labels and levels', () => {
    const summary = getProgressSummary(loggedState(), TODAY);
    expect(summary.recentDays).toHaveLength(14);
    expect(summary.recentDays[0]?.date).toBe('2026-03-02');
    expect(summary.recentDays[13]?.date).toBe(TODAY);
    expect(summary.recentDays[13]).toMatchObject({ count: 3, level: 1 });
    expect(summary.recentDays[12]).toMatchObject({ count: 5, level: 1 });
    expect(summary.recentDays.every(day => day.label.length > 0)).toBe(true);
  });

  it('continues a streak through yesterday and maps activity levels', () => {
    const state = structuredClone(DEFAULT_STATE);
    state.cleaningLog = {
      [dayKey(new Date(2026, 2, 13, 12))]: 1,
      [dayKey(new Date(2026, 2, 14, 12))]: 10,
    };
    const summary = getProgressSummary(state, TODAY);
    expect(summary.streakDays).toBe(2);
    expect(summary.recentDays[12]?.level).toBe(2);
    expect(getProgressSummary({ ...state, cleaningLog: { [TODAY]: 25 } }, TODAY).recentDays[13]?.level).toBe(3);
  });

  it('returns only reached milestones in calm copy', () => {
    expect(getMilestoneLabel(9)).toBeNull();
    expect(getMilestoneLabel(10)).toBe('10 accounts trimmed · quieter feed');
    expect(getMilestoneLabel(25)).toBe('25 accounts trimmed · quieter feed');
    expect(getMilestoneLabel(1000)).toBe('1000 accounts trimmed · quieter feed');
  });
});

describe('cleaning log accuracy', () => {
  it('counts a real unfollow and ignores a practice run', () => {
    const state = structuredClone(DEFAULT_STATE);
    state.accounts = [{ ...accountTemplate, id: 'builder', handle: 'builder', status: 'queued', verdict: 'cut', followsYou: false, whitelisted: false }];
    state.autopilot.queue = ['builder'];
    state.totalTrimmed = 0;
    const account = state.accounts[0]!;
    const live = applyActionResult(state, account, { status: 'unfollowed', detail: 'Unfollow confirmed.' }, NOW, () => 0.5);
    expect(live.cleaningLog[TODAY]).toBe(1);
    expect(live.totalTrimmed).toBe(1);

    const practiceState = structuredClone(state);
    practiceState.settings.simulationMode = true;
    const practice = applyActionResult(practiceState, account, { status: 'dry-run', detail: 'Practice run passed.' }, NOW, () => 0.5);
    expect(practice.cleaningLog).toEqual({});
    expect(practice.totalTrimmed).toBe(0);
  });

  it('undoes one real trim without ever going below zero', () => {
    const state = structuredClone(DEFAULT_STATE);
    state.accounts = [{ ...accountTemplate, id: 'builder', handle: 'builder', status: 'queued', verdict: 'cut', followsYou: false, whitelisted: false }];
    state.autopilot.queue = ['builder'];
    const live = applyActionResult(state, state.accounts[0]!, { status: 'unfollowed', detail: 'Unfollow confirmed.' }, NOW, () => 0.5);
    const undone = undoTrimmedAccount(live, 'builder', NOW);
    expect(undone.cleaningLog[TODAY]).toBe(0);
    expect(undone.totalTrimmed).toBe(0);
    expect(undone.accounts[0]?.status).toBe('to_review');
    const again = undoTrimmedAccount(undone, 'builder', NOW);
    expect(again.totalTrimmed).toBe(0);
  });

  it('keeps older history accurate when the daily log is missing', () => {
    const history = Array.from({ length: 3 }, (_, index) => ({
      id: `old-${index}`, handle: 'old', displayName: 'Old', avatarUrl: '', bio: '', followersCount: 0,
      action: 'unfollowed' as const, timestamp: NOW - index * 86_400_000, dryRun: false,
    }));
    const restored = sanitizeRestoredState({ ...structuredClone(DEFAULT_STATE), history, cleaningLog: {}, totalTrimmed: 0 }, NOW);
    expect(restored.totalTrimmed).toBe(3);
  });
});

describe('cleaning log backup safety', () => {
  it('sanitizes malformed entries through a full backup import', () => {
    const state = structuredClone(DEFAULT_STATE);
    const today = dayKey(new Date());
    const yesterday = dayKey(new Date(Date.now() - 86_400_000));
    state.cleaningLog = { [today]: 3, [yesterday]: 1, broken: 9, [dayKey(new Date(Date.now() + 86_400_000))]: 4 };
    state.totalTrimmed = 4;
    const imported = parseBackup(createBackup(state)).state;
    expect(imported.cleaningLog).toEqual({ [today]: 3, [yesterday]: 1 });
    expect(imported.totalTrimmed).toBe(4);
  });

  it('drops malformed keys, future days, old days, and non-integer counts', () => {
    const state = structuredClone(DEFAULT_STATE);
    state.cleaningLog = {
      [TODAY]: 4,
      [dayKey(new Date(2026, 2, 14, 12))]: 2,
      'not-a-day': 8,
      '2026-02-30': 7,
      [dayKey(new Date(2026, 2, 20, 12))]: 9,
      [dayKey(new Date(2025, 10, 1, 12))]: 5,
      [dayKey(new Date(2026, 2, 12, 12))]: -2,
      [dayKey(new Date(2026, 2, 11, 12))]: 2.5,
      [dayKey(new Date(2026, 2, 10, 12))]: '3' as never,
    };
    state.totalTrimmed = -20;
    const restored = sanitizeRestoredState(state, NOW);
    expect(restored.cleaningLog).toEqual({
      [TODAY]: 4,
      [dayKey(new Date(2026, 2, 14, 12))]: 2,
    });
    expect(restored.totalTrimmed).toBe(6);
  });
});
