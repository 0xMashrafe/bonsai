import { applyActionResult, randomDailyTarget } from '../../lib/background-engine';
import { assertAutopilotStartAllowed, updateSettingsSafely, acceptTrimConsent } from '../../lib/settings';
import { parseBackup } from '../../lib/backup';
import type { ExtensionMessage, ExtensionResponse } from '../../lib/messages';
import { dayKey } from '../../lib/progress';
import { queueApprovedCuts, readState, onStateChanged, buildDemoState, syncQueue, triageAccount, unqueueAccounts, undoTrimmedAccount } from '../../lib/storage';
import type { AppState } from '../../lib/types';

export interface StudioDataSource {
  readonly isDemo: boolean;
  load(): Promise<AppState>;
  subscribe(callback: (state: AppState) => void): () => void;
  send(message: ExtensionMessage): Promise<AppState>;
}

export function createExtensionDataSource(): StudioDataSource {
  return {
    isDemo: false,
    load: readState,
    subscribe: onStateChanged,
    async send(message) {
      const response = await chrome.runtime.sendMessage(message) as ExtensionResponse<AppState>;
      if (!response?.ok || !response.value) throw new Error(response?.error || 'No response from Bonsai. Try reopening the side panel.');
      return response.value;
    },
  };
}

export function buildStudioDemoState(now = Date.now()) {
  const state = buildDemoState();
  const counts = [2, 0, 6, 11, 4, 18, 0, 7, 26, 9, 12, 3, 15, 6];
  const cleaningLog: Record<string, number> = {};
  counts.forEach((count, index) => {
    if (!count) return;
    const date = new Date(now);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + index - 13);
    cleaningLog[dayKey(date)] = count;
  });
  return { ...state, cleaningLog, totalTrimmed: 186 };
}

export function createMemoryDataSource(initialState = buildStudioDemoState(), isDemo = true) {
  let state = syncQueue(structuredClone(initialState));
  const listeners = new Set<(next: AppState) => void>();
  const emit = () => { listeners.forEach(listener => listener(state)); };
  const update = (next: AppState) => {
    state = { ...syncQueue(next), revision: state.revision + 1 };
    emit();
    return state;
  };
  const timers = new Set<ReturnType<typeof setTimeout>>();

  return {
    isDemo,
    getSnapshot: () => state,
    async load() { return state; },
    subscribe(callback: (next: AppState) => void) { listeners.add(callback); return () => { listeners.delete(callback); timers.forEach(clearTimeout); timers.clear(); }; },
    async send(message: ExtensionMessage) {
      switch (message.type) {
        case 'state:get': return state;
        case 'following:open': return update({ ...state, onboarding: { ...state.onboarding, visitedFollowing: true } });
        case 'scan:start': {
          update({ ...state, scan: { ...state.scan, status: 'scanning', enrichmentActive: false } });
          const timer = setTimeout(() => {
            update({ ...state, scan: { ...state.scan, status: 'complete', lastRunAt: Date.now(), enrichmentActive: true }, onboarding: { ...state.onboarding, visitedFollowing: true, scanned: state.accounts.length > 0 } });
            timers.delete(timer);
          }, 1400);
          timers.add(timer);
          return state;
        }
        case 'scan:stop': return update({ ...state, scan: { ...state.scan, status: 'idle', tabId: null } });
        case 'scan:progress': return update({ ...state, scan: { ...state.scan, found: message.found, newCount: message.newCount } });
        case 'scan:interrupted': return update({ ...state, scan: { ...state.scan, status: 'idle', tabId: null, stopReason: message.reason === 'closed' ? 'closed' : 'navigation' } });
        case 'scan:complete': return update({ ...state, scan: { ...state.scan, status: 'complete', lastRunAt: Date.now() } });
        case 'accounts:add': return state;
        case 'account:undo-trim': return update(undoTrimmedAccount(state, message.handle));
        case 'account:triage': return update({ ...state, accounts: state.accounts.map(account => account.handle === message.handle.toLowerCase() ? triageAccount(account, message.verdict, message.whitelisted) : account), onboarding: { ...state.onboarding, curated: true } });
        case 'accounts:bulk-triage': { const handles = new Set(message.handles.map(handle => handle.toLowerCase())); return update({ ...state, accounts: state.accounts.map(account => handles.has(account.handle) ? triageAccount(account, message.verdict) : account), onboarding: { ...state.onboarding, curated: true } }); }
        case 'accounts:verdicts': { const incoming = new Map(message.verdicts.map(item => [item.handle.toLowerCase(), item])); return update({ ...state, accounts: state.accounts.map(account => { const verdict = incoming.get(account.handle); return verdict ? { ...account, verdict: verdict.verdict, aiReason: verdict.reason } : account; }), onboarding: { ...state.onboarding, curated: true } }); }
        case 'onboarding:dismiss': return update({ ...state, onboarding: { ...state.onboarding, dismissed: true } });
        case 'trim:consent': return update(acceptTrimConsent(state));
        case 'settings:update': return update(updateSettingsSafely(state, message.settings));
        case 'autopilot:queue': return update(queueApprovedCuts(state, message.handles));
        case 'accounts:unqueue': return update(unqueueAccounts(state, message.handles));
        case 'autopilot:start': {
          assertAutopilotStartAllowed(state);
          const now = Date.now();
          const started = update({
            ...state,
            autopilot: {
              ...state.autopilot, status: 'running', nextActionAt: now + 1600, lockedUntil: null, lockReason: null,
              dailyDate: new Date(now).toDateString(),
              dailyTarget: state.settings.preset === 'custom' ? state.settings.dailyTarget : randomDailyTarget(state.settings.preset, Math.random),
            },
          });
          const timer = setTimeout(() => {
            const handle = state.autopilot.queue[0];
            const account = state.accounts.find(item => item.handle === handle);
            if (!account) return;
            const simulation = state.settings.simulationMode;
            const nextState = applyActionResult(started, account, {
              status: simulation ? 'dry-run' : 'unfollowed',
              detail: simulation ? 'Practice run passed. No real account was touched.' : 'Demo live action. No real account was touched.',
            }, Date.now(), Math.random);
            nextState.autopilot.status = nextState.autopilot.queue.length ? 'paused' : 'idle';
            nextState.autopilot.nextActionAt = null;
            update(nextState);
            timers.delete(timer);
          }, 1600);
          timers.add(timer);
          return started;
        }
        case 'autopilot:pause': return update({ ...state, autopilot: { ...state.autopilot, status: 'paused', nextActionAt: null } });
        case 'autopilot:override': return update({ ...state, autopilot: { ...state.autopilot, status: 'paused', consecutiveFailures: 0, lockedUntil: null, lockReason: null, nextActionAt: null } });
        case 'backup:replace': return update(parseBackup(message.serialized).state);
        case 'autopilot:execute': throw new Error('Profile actions only run in the extension managed X tab.');
      }
    },
  };
}
