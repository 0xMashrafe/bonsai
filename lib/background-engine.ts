import { reduceCircuitBreaker } from './circuit-breaker';
import { computeNextAction, localDayKey } from './scheduler';
import { recordCleaningDay } from './progress';
import { syncQueue } from './storage';
import type { Account, AppState, AutopilotStatus, HistoryEntry, SafetyPreset } from './types';
import type { ProfileActionResult } from './autopilot';

export function randomDailyTarget(preset: SafetyPreset, random: () => number): number {
  if (preset === 'ultra-safe') return Math.floor(22 + random() * 7);
  if (preset === 'balanced') return Math.floor(34 + random() * 9);
  return 40;
}

function historyFor(account: Account, result: ProfileActionResult, now: number, dryRun: boolean): HistoryEntry {
  const action = result.status === 'dry-run' ? 'dry-run' : result.status === 'unfollowed' ? 'unfollowed' : 'skipped';
  return {
    id: `${account.handle}-${now}-${result.status}`, handle: account.handle,
    displayName: account.displayName, avatarUrl: account.avatarUrl, bio: account.bio,
    followersCount: account.followersCount, aiReason: account.aiReason,
    action, timestamp: now, dryRun, detail: result.detail,
  };
}

export function applyActionResult(state: AppState, account: Account, result: ProfileActionResult, now: number, random: () => number): AppState {
  const next = structuredClone(state);
  const day = localDayKey(now);
  if (next.autopilot.dailyDate !== day) {
    next.autopilot.dailyDate = day;
    next.autopilot.actionsToday = 0;
    next.autopilot.actionTimestamps = [];
    next.autopilot.dailyTarget = next.settings.preset === 'custom'
      ? next.settings.dailyTarget
      : randomDailyTarget(next.settings.preset, random);
  }
  next.autopilot.queue = next.autopilot.queue.filter(handle => handle !== account.handle);
  const moved = next.accounts.find(item => item.handle === account.handle);
  if (moved) {
    if (result.status === 'dry-run' || result.status === 'unfollowed') {
      moved.status = 'done';
      if (result.status === 'unfollowed' && !state.settings.simulationMode) moved.trimmedAt = now;
    }
    else if (moved.status === 'queued') moved.status = 'to_review';
  }
  next.history.unshift(historyFor(account, result, now, result.status === 'dry-run' || state.settings.simulationMode));
  if (result.status === 'unfollowed' && !state.settings.simulationMode) {
    next.cleaningLog = recordCleaningDay(next.cleaningLog, day);
    next.totalTrimmed = Math.max(0, Math.floor(next.totalTrimmed ?? 0)) + 1;
  }
  next.history = next.history.slice(0, 2000);
  next.activity.unshift({ id: `activity-${now}-${account.handle}`, timestamp: now, message: `@${account.handle} · ${result.detail}`, tone: result.status === 'unfollowed' || result.status === 'dry-run' ? 'success' : result.status === 'skipped' ? 'neutral' : 'warning' });
  next.activity = next.activity.slice(0, 120);

  const spentAction = result.status === 'unfollowed';
  if (spentAction) {
    next.autopilot.actionsToday += 1;
    next.autopilot.actionTimestamps = [...next.autopilot.actionTimestamps, now].filter(timestamp => now - timestamp < 3_600_000);
  }
  if (result.status === 'dry-run') next.onboarding.practiced = true;

  const event = result.status === 'toast-error' ? { type: 'toast-error' as const, message: result.detail }
    : result.status === 'verification-failed' ? { type: 'verification-failed' as const }
      : result.status === 'unfollowed' ? { type: 'success' as const } : null;
  if (event) {
    const circuit = reduceCircuitBreaker({ status: next.autopilot.lockedUntil ? 'locked' : 'ok', consecutiveFailures: next.autopilot.consecutiveFailures, lockedUntil: next.autopilot.lockedUntil, reason: next.autopilot.lockReason }, event, now);
    next.autopilot.consecutiveFailures = circuit.consecutiveFailures;
    next.autopilot.lockedUntil = circuit.lockedUntil;
    next.autopilot.lockReason = circuit.reason;
  }

  const failedOnce = result.status === 'verification-failed' && next.autopilot.status !== 'locked' && next.autopilot.consecutiveFailures === 1;
  let status: AutopilotStatus = next.autopilot.queue.length ? 'running' : 'idle';
  if (next.autopilot.lockedUntil !== null) status = 'locked';
  else if (failedOnce) status = 'paused';
  next.autopilot.status = status;

  if (status === 'locked' || status === 'paused') next.autopilot.nextActionAt = null;
  else if (!next.autopilot.queue.length) next.autopilot.nextActionAt = null;
  else {
    const decision = computeNextAction({
      now, actionTimestamps: next.autopilot.actionTimestamps, actionsToday: next.autopilot.actionsToday,
      hourlyCap: next.settings.hourlyCap, dailyTarget: next.autopilot.dailyTarget,
      activeStart: next.settings.activeStart, activeEnd: next.settings.activeEnd, random,
    });
    next.autopilot.nextActionAt = decision.at;
  }
  return syncQueue(next);
}
