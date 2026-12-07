import { defineBackground } from '#imports';
import { applyActionResult, randomDailyTarget } from '../lib/background-engine';
import { queueExecutionAllowed } from '../lib/autopilot';
import { localDayKey } from '../lib/scheduler';
import { sendWhenContentReady } from '../lib/managed-tab';
import { createSerialExecutor } from '../lib/serial';
import { assertAutopilotStartAllowed, updateSettingsSafely, acceptTrimConsent } from '../lib/settings';
import { resetScanForTab, startScan, stopScan } from '../lib/scan';
import { parseBackup } from '../lib/backup';
import type { ExtensionMessage, ExtensionResponse } from '../lib/messages';
import { isFollowingUrl, isProfileUrl } from '../lib/page-utils';
import { readState, mergeAccounts, queueApprovedCuts, triageAccount, syncQueue, unqueueAccounts, undoTrimmedAccount, updateState, writeState } from '../lib/storage';
import type { Account, AppState } from '../lib/types';
import type { ProfileActionResult } from '../lib/autopilot';

const ALARM = 'bonsai-next-action';
let actionInFlight = false;
const settle = (milliseconds: number) => new Promise<void>(resolve => setTimeout(resolve, milliseconds));

async function activeFollowingTab(preferredId?: number) {
  if (preferredId !== undefined) return chrome.tabs.get(preferredId);
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error('Open your Following page in an active X tab first.');
  return tab;
}

async function ensureAlarm() {
  const state = await readState();
  await chrome.alarms.clear(ALARM);
  if (state.autopilot.status === 'running' && state.autopilot.queue.length && state.autopilot.nextActionAt !== null) {
    chrome.alarms.create(ALARM, { when: Math.max(Date.now() + 1500, state.autopilot.nextActionAt) });
  }
}

async function guarded<T>(fn: () => Promise<T>): Promise<ExtensionResponse<T>> {
  try { return { ok: true, value: await fn() }; }
  catch (error) { return { ok: false, error: error instanceof Error ? error.message : 'Bonsai could not complete that action.' }; }
}

async function handle(message: ExtensionMessage, sender: chrome.runtime.MessageSender): Promise<ExtensionResponse> {
  return guarded(async () => {
    switch (message.type) {
      case 'state:get': return readState();
      case 'following:open': {
        await chrome.tabs.create({ url: 'https://x.com/following', active: true });
        return updateState(state => ({ ...state, onboarding: { ...state.onboarding, visitedFollowing: true } }));
      }
      case 'scan:start': {
        const tab = await activeFollowingTab(message.tabId ?? sender.tab?.id);
        if (!tab.id || !tab.url || !isFollowingUrl(tab.url)) throw new Error('Open your Following page on X before scanning.');
        const current = await readState();
        if (current.scan.status === 'scanning') {
          await stopScan({
            read: readState,
            update: updater => updateState(updater),
            sendStop: async tabId => { await chrome.tabs.sendMessage(tabId, { type: 'scan:stop' }); },
          });
        }
        const sessionId = globalThis.crypto?.randomUUID?.() ?? `scan-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const knownHandles = current.accounts.map(account => account.handle);
        return startScan({
          tabId: tab.id, sessionId, knownHandles,
          update: updater => updateState(updater),
          sendStart: async (tabId, session, handles) => chrome.tabs.sendMessage(tabId, { type: 'scan:start', sessionId: session, knownHandles: handles } satisfies ExtensionMessage),
        });
      }
      case 'scan:stop': {
        const state = await stopScan({
          read: readState,
          update: updater => updateState(updater),
          sendStop: async tabId => { await chrome.tabs.sendMessage(tabId, { type: 'scan:stop' }); },
        });
        return state;
      }
      case 'scan:progress': return updateState(current => (
        current.scan.status !== 'scanning' || current.scan.sessionId !== message.sessionId ? current : {
          ...current,
          scan: { ...current.scan, found: message.found, newCount: message.newCount },
        }
      ));
      case 'scan:complete': return updateState(current => (
        current.scan.status !== 'scanning' || current.scan.sessionId !== message.sessionId ? current : {
          ...current,
          scan: {
            ...current.scan, status: 'complete', lastRunAt: Date.now(), tabId: null,
            found: message.found, newCount: message.newCount,
            staleScrolls: message.staleScrolls ?? current.scan.staleScrolls, stopReason: message.reason ?? 'complete', error: null,
          },
          onboarding: { ...current.onboarding, scanned: current.accounts.length > 0 },
        }
      ));
      case 'scan:interrupted': return updateState(current => (
        current.scan.status !== 'scanning' || current.scan.sessionId !== message.sessionId ? current : {
          ...current,
          scan: { ...current.scan, status: 'idle', tabId: null, stopReason: message.reason === 'closed' ? 'closed' : 'navigation' },
        }
      ));
      case 'accounts:add': return updateState(current => ({
        ...current,
        accounts: mergeAccounts(current.accounts, message.users),
        scan: { ...current.scan, enrichmentActive: current.scan.enrichmentActive || message.users.some(user => user.source === 'graphql') },
        onboarding: { ...current.onboarding, scanned: current.onboarding.scanned || message.users.length > 0 },
      }));
      case 'account:undo-trim': return updateState(current => undoTrimmedAccount(current, message.handle));
      case 'account:triage': return updateState(current => ({
        ...current,
        accounts: current.accounts.map(account => account.handle !== message.handle.toLowerCase() ? account : triageAccount(account, message.verdict, message.whitelisted)),
        onboarding: { ...current.onboarding, curated: true },
      }));
      case 'accounts:bulk-triage': {
        const handles = new Set(message.handles.map(handle => handle.toLowerCase()));
        return updateState(current => ({ ...current, accounts: current.accounts.map(account => handles.has(account.handle) ? triageAccount(account, message.verdict) : account), onboarding: { ...current.onboarding, curated: true } }));
      }
      case 'accounts:verdicts': {
        const incoming = new Map(message.verdicts.map(item => [item.handle.toLowerCase(), item]));
        return updateState(current => ({ ...current, accounts: current.accounts.map(account => {
          const verdict = incoming.get(account.handle);
          return verdict ? { ...account, verdict: verdict.verdict, aiReason: verdict.reason } : account;
        }), onboarding: { ...current.onboarding, curated: current.onboarding.curated || message.verdicts.length > 0 } }));
      }
      case 'onboarding:dismiss': return updateState(current => ({ ...current, onboarding: { ...current.onboarding, dismissed: true } }));
      case 'trim:consent': return updateState(current => acceptTrimConsent(current));
      case 'settings:update': return updateState(state => updateSettingsSafely(state, message.settings));
      case 'autopilot:queue': return updateState(current => queueApprovedCuts(current, message.handles));
      case 'accounts:unqueue': return updateState(current => unqueueAccounts(current, message.handles));
      case 'autopilot:start': {
        let current = await readState();
        if (current.scan.status === 'scanning') {
          current = await stopScan({
            read: readState,
            update: updater => updateState(updater),
            sendStop: async tabId => { await chrome.tabs.sendMessage(tabId, { type: 'scan:stop' }); },
          });
        }
        assertAutopilotStartAllowed(current);
        const now = Date.now();
        const next = await updateState(state => ({
          ...state,
          autopilot: {
            ...state.autopilot, status: 'running', lockedUntil: null, lockReason: null,
            dailyDate: localDayKey(now),
            dailyTarget: state.settings.preset === 'custom' ? state.settings.dailyTarget : randomDailyTarget(state.settings.preset, Math.random),
            actionsToday: state.autopilot.dailyDate === localDayKey(now) ? state.autopilot.actionsToday : 0,
            nextActionAt: now + 1500,
          },
        }));
        await ensureAlarm();
        return next;
      }
      case 'autopilot:pause': {
        const state = await updateState(current => ({ ...current, autopilot: { ...current.autopilot, status: current.autopilot.lockedUntil ? 'locked' : 'paused', nextActionAt: null } }));
        await ensureAlarm();
        return state;
      }
      case 'autopilot:override': return updateState(current => ({ ...current, autopilot: { ...current.autopilot, status: 'paused', consecutiveFailures: 0, lockedUntil: null, lockReason: null, nextActionAt: null } }));
      case 'backup:replace': {
        const backup = parseBackup(message.serialized);
        await writeState({ ...backup.state, revision: (await readState()).revision + 1 });
        await ensureAlarm();
        return backup.state;
      }
      case 'autopilot:execute': throw new Error('Profile actions must be sent to the managed X tab.');
      default: throw new Error('Unknown Bonsai message.');
    }
  });
}

async function waitForReady(tabId: number) {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    const tab = await chrome.tabs.get(tabId);
    if (tab.status === 'complete') return;
    await settle(350);
  }
  throw new Error('The X profile did not finish loading. No click was attempted.');
}

async function runNextAction() {
  if (actionInFlight) return;
  actionInFlight = true;
  try {
    let state = await readState();
    const now = Date.now();
    if (state.autopilot.status !== 'running' || !state.autopilot.queue.length) return;
    if (state.autopilot.lockedUntil !== null && now < state.autopilot.lockedUntil) return;
    const handle = state.autopilot.queue[0]!;
    const account = state.accounts.find(item => item.handle === handle);
    if (!account || !queueExecutionAllowed(account, state)) {
      state = await updateState(current => ({ ...current, autopilot: { ...current.autopilot, queue: current.autopilot.queue.filter(item => item !== handle), status: current.autopilot.queue.length > 1 ? 'running' : 'idle', nextActionAt: current.autopilot.queue.length > 1 ? Date.now() + 1500 : null } }));
      await ensureAlarm();
      return;
    }
    const tab = await getManagedTab(account, state);
    state = { ...state, autopilot: { ...state.autopilot, managedTabId: tab.id } };
    await waitForReady(tab.id);
    const currentTab = await chrome.tabs.get(tab.id);
    if (!isProfileUrl(currentTab.url, account.handle)) throw new Error('The managed tab left the intended profile. No click was attempted.');
    const result = await sendWhenContentReady<ProfileActionResult>({
      send: () => chrome.tabs.sendMessage(tab.id, { type: 'autopilot:execute', dryRun: state.settings.simulationMode, handle: account.handle } satisfies ExtensionMessage),
      wait: settle,
    });
    const next = applyActionResult(state, account, result ?? { status: 'skipped', detail: 'No response from the X action bridge.' }, Date.now(), Math.random);
    await writeState(syncQueue(next));
    await ensureAlarm();
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Autopilot stopped before the action.';
    await updateState(state => ({ ...state, autopilot: { ...state.autopilot, status: 'paused', nextActionAt: null }, activity: [{ id: `error-${Date.now()}`, timestamp: Date.now(), message: detail, tone: 'warning' as const }, ...state.activity].slice(0, 120) }));
  } finally { actionInFlight = false; }
}

async function getManagedTab(account: Account, state: AppState) {
  const url = `https://x.com/${account.handle}`;
  const previousId = state.autopilot.managedTabId;
  if (previousId !== null) {
    try {
      const updated = await chrome.tabs.update(previousId, { url, active: false });
      if (updated?.id !== undefined) return { ...updated, id: updated.id };
    }
    catch { /* Recreate a closed managed tab. */ }
  }
  const tab = await chrome.tabs.create({ url, active: false });
  await updateState(current => ({ ...current, autopilot: { ...current.autopilot, managedTabId: tab.id ?? null } }));
  if (tab.id === undefined) throw new Error('Chrome did not provide a managed tab ID.');
  return { ...tab, id: tab.id };
}

export default defineBackground(() => {
  const execute = createSerialExecutor();
  void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => undefined);
  chrome.runtime.onInstalled.addListener(() => {
    void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => undefined);
    void ensureAlarm();
  });
  chrome.runtime.onStartup.addListener(() => void ensureAlarm());
  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.status === 'loading' || changeInfo.url) void resetScanForTab(tabId, 'navigation', readState, updateState);
  });
  chrome.tabs.onRemoved.addListener(tabId => { void resetScanForTab(tabId, 'closed', readState, updateState); });
  chrome.alarms.onAlarm.addListener(alarm => { if (alarm.name === ALARM) void execute(runNextAction); });
  chrome.runtime.onMessage.addListener((message: ExtensionMessage, sender, sendResponse) => {
    void execute(() => handle(message, sender)).then(sendResponse);
    return true;
  });
});
