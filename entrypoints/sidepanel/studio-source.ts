import { applyActionResult } from '../../lib/background-engine';
import { updateSettingsSafely } from '../../lib/settings';
import { parseBackup } from '../../lib/backup';
import type { ExtensionMessage, ExtensionResponse } from '../../lib/messages';
import { queueApprovedCuts, readState, onStateChanged, buildDemoState } from '../../lib/storage';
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

export function createMemoryDataSource(initialState = buildDemoState(), isDemo = true) {
  let state = structuredClone(initialState);
  const listeners = new Set<(next: AppState) => void>();
  const emit = () => { listeners.forEach(listener => listener(state)); };
  const update = (next: AppState) => {
    state = { ...next, revision: state.revision + 1 };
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
        case 'scan:stop': return update({ ...state, scan: { ...state.scan, status: 'idle' } });
        case 'scan:complete': return update({ ...state, scan: { ...state.scan, status: 'complete', lastRunAt: Date.now() } });
        case 'accounts:add': return state;
        case 'account:triage': return update({ ...state, accounts: state.accounts.map(account => account.handle === message.handle ? { ...account, verdict: message.verdict ?? account.verdict, whitelisted: message.whitelisted ?? account.whitelisted, aiReason: message.verdict && message.verdict !== account.verdict ? undefined : account.aiReason } : account), onboarding: { ...state.onboarding, curated: true } });
        case 'accounts:bulk-triage': { const handles = new Set(message.handles); return update({ ...state, accounts: state.accounts.map(account => handles.has(account.handle) ? { ...account, verdict: message.verdict, aiReason: undefined } : account), onboarding: { ...state.onboarding, curated: true } }); }
        case 'accounts:verdicts': { const incoming = new Map(message.verdicts.map(item => [item.handle, item])); return update({ ...state, accounts: state.accounts.map(account => { const verdict = incoming.get(account.handle); return verdict ? { ...account, verdict: verdict.verdict, aiReason: verdict.reason } : account; }), onboarding: { ...state.onboarding, curated: true } }); }
        case 'onboarding:dismiss': return update({ ...state, onboarding: { ...state.onboarding, dismissed: true } });
        case 'settings:update': return update(updateSettingsSafely(state, message.settings));
        case 'autopilot:queue': return update(queueApprovedCuts(state));
        case 'autopilot:start': {
          if (!state.autopilot.queue.length) throw new Error('Queue at least one approved cut first.');
          if (!state.settings.dryRun && !state.onboarding.dryRun) throw new Error('Complete a Dry Run before starting Live Mode.');
          update({ ...state, autopilot: { ...state.autopilot, status: 'running', nextActionAt: Date.now() + 1600 } });
          const timer = setTimeout(() => {
            const handle = state.autopilot.queue[0];
            const account = state.accounts.find(item => item.handle === handle);
            if (!account) return;
            const next = applyActionResult(state, account, { status: state.settings.dryRun ? 'dry-run' : 'unfollowed', detail: state.settings.dryRun ? 'Demo Dry Run passed. No real account was touched.' : 'Simulated Live action. No real account was touched.' }, Date.now(), Math.random);
            next.autopilot.status = next.autopilot.queue.length ? 'paused' : 'idle';
            next.autopilot.nextActionAt = null;
            update(next);
            timers.delete(timer);
          }, 1600);
          timers.add(timer);
          return state;
        }
        case 'autopilot:pause': return update({ ...state, autopilot: { ...state.autopilot, status: 'paused', nextActionAt: null } });
        case 'autopilot:override': return update({ ...state, autopilot: { ...state.autopilot, status: 'paused', consecutiveFailures: 0, lockedUntil: null, lockReason: null, nextActionAt: null } });
        case 'backup:replace': return update(parseBackup(message.serialized).state);
        case 'autopilot:execute': throw new Error('Profile actions only run in the extension’s managed X tab.');
      }
    },
  };
}
