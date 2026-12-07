import type { AppState, BonsaiBackup, HistoryEntry } from './types';
import { hydrateState } from './storage';
import { normalizePaceLimits } from './settings';
import { cleaningLogTotal, dayKey, sanitizeCleaningLog } from './progress';

export function createBackup(state: AppState, options: { includeApiKey?: boolean } = {}): string {
  const clone = structuredClone(state);
  if (!options.includeApiKey) clone.settings.ai.apiKey = '';
  const backup: BonsaiBackup = { app: 'bonsai', version: 1, exportedAt: new Date().toISOString(), state: clone };
  return JSON.stringify(backup, null, 2);
}

const validHandle = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9_]{1,15}$/i.test(value);
const validVerdict = (value: unknown) => value === 'unscored' || value === 'keep' || value === 'cut' || value === 'unsure';
const validTime = (value: unknown) => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const validAction = (value: unknown) => value === 'unfollowed' || value === 'dry-run' || value === 'skipped';

function validateState(state: AppState): void {
  for (const account of state.accounts) {
    if (!account || !validHandle(account.handle)) throw new Error('One profile in that backup has an unreadable handle.');
    if (!validVerdict(account.verdict)) throw new Error(`The review state for @${account.handle} is not readable.`);
    if (!['to_review', 'queued', 'done', 'kept', 'mutual'].includes(account.status)) throw new Error(`The inbox state for @${account.handle} is not readable.`);
    if (![account.followersCount, account.followingCount, account.statusesCount].every(value => Number.isFinite(value) && value >= 0)) {
      throw new Error(`The follower counts for @${account.handle} are not readable.`);
    }
  }
  for (const entry of state.history) {
    if (!entry || !validHandle(entry.handle) || !validAction(entry.action) || !Number.isFinite(entry.timestamp)) {
      throw new Error('One history entry in that backup is not readable.');
    }
  }
  const { settings, autopilot } = state;
  if (!settings.ai || !validTime(settings.activeStart) || !validTime(settings.activeEnd)) throw new Error('The active hours in that backup are not readable.');
  if (!Number.isFinite(settings.hourlyCap) || settings.hourlyCap < 1 || !Number.isFinite(settings.dailyTarget) || settings.dailyTarget < 1) {
    throw new Error('The safety limits in that backup are not readable.');
  }
  if (!Array.isArray(autopilot.queue) || !autopilot.queue.every(validHandle)) throw new Error('The trim queue in that backup is not readable.');
}

export function sanitizeRestoredState(input: AppState, now = Date.now()): AppState {
  const state = structuredClone(input);
  state.accounts = state.accounts.map(account => account.followsYou
    ? { ...account, status: 'mutual' as const }
    : account.whitelisted ? { ...account, status: 'kept' as const } : account);
  const allowed = new Set(state.accounts.filter(account => account.verdict === 'cut' && account.status === 'queued' && !account.whitelisted && !account.followsYou).map(account => account.handle));
  const queue = [...new Set(state.autopilot.queue.filter(handle => allowed.has(handle)))];
  const locked = typeof state.autopilot.lockedUntil === 'number' && state.autopilot.lockedUntil > now;
  const limits = normalizePaceLimits(state.settings.hourlyCap, state.settings.dailyTarget);
  const cleaningLog = sanitizeCleaningLog(state.cleaningLog, dayKey(new Date(now)));
  const realHistory = state.history.filter(entry => entry.action === 'unfollowed' && !entry.dryRun && !entry.undoneAt).length;
  const totalTrimmed = Math.max(0, Math.floor(Number.isFinite(state.totalTrimmed) ? state.totalTrimmed : 0), realHistory, cleaningLogTotal(cleaningLog));
  return {
    ...state,
    cleaningLog,
    totalTrimmed,
    settings: { ...state.settings, ...limits, simulationMode: true, trimConsentAccepted: false },
    onboarding: { ...state.onboarding, practiced: false },
    autopilot: {
      ...state.autopilot,
      status: locked ? 'locked' : queue.length ? 'paused' : 'idle',
      queue,
      totalQueued: Math.max(queue.length, Number.isFinite(state.autopilot.totalQueued) ? state.autopilot.totalQueued : 0),
      nextActionAt: null,
      actionTimestamps: Array.isArray(state.autopilot.actionTimestamps) ? state.autopilot.actionTimestamps.filter(Number.isFinite) : [],
      actionsToday: Number.isFinite(state.autopilot.actionsToday) ? state.autopilot.actionsToday : 0,
      consecutiveFailures: locked ? state.autopilot.consecutiveFailures : 0,
      lockedUntil: locked ? state.autopilot.lockedUntil : null,
      lockReason: locked ? state.autopilot.lockReason : null,
    },
  };
}

export function parseBackup(text: string): BonsaiBackup {
  if (text.length > 5_000_000) throw new Error('That backup is too large. Choose a Bonsai backup under 5 MB.');
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new Error('That file could not be read. Choose a Bonsai backup.'); }
  if (!parsed || typeof parsed !== 'object') throw new Error('This is not a Bonsai backup.');
  const value = parsed as Partial<BonsaiBackup>;
  if (value.app !== 'bonsai' || value.version !== 1 || !value.state || typeof value.state !== 'object') {
    throw new Error('This is not a supported Bonsai backup.');
  }
  const state = hydrateState(value.state);
  if (!Array.isArray(state.accounts) || !Array.isArray(state.history) || !state.settings || !state.autopilot) {
    throw new Error('That backup is missing something Bonsai needs.');
  }
  validateState(state);
  state.accounts = state.accounts.map(account => ({ ...account, handle: account.handle.toLowerCase() }));
  state.history = state.history.map(entry => ({ ...entry, handle: entry.handle.toLowerCase() }));
  return { ...value, state: sanitizeRestoredState(state) } as BonsaiBackup;
}

const csvCell = (value: unknown): string => {
  let text = String(value ?? '');
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

export function historyToCsv(history: HistoryEntry[]): string {
  const headers = ['timestamp', 'handle', 'displayName', 'action', 'dryRun', 'followers', 'bio', 'aiReason', 'detail'];
  const rows = history.map(entry => [
    new Date(entry.timestamp).toISOString(), entry.handle, entry.displayName, entry.action,
    entry.dryRun, entry.followersCount, entry.bio, entry.aiReason ?? '', entry.detail ?? '',
  ]);
  return `\uFEFF${[headers, ...rows].map(row => row.map(csvCell).join(',')).join('\n')}`;
}
