import { createDemoAccounts } from './demo-data';
import type { Account, AppState, CapturedAccount } from './types';

const STORAGE_KEY = 'bonsai-state-v1';

export const DEFAULT_STATE: AppState = {
  version: 1, revision: 0, accounts: [],
  settings: {
    dryRun: true, liveModeAcknowledged: false, preset: 'balanced', hourlyCap: 9,
    dailyTarget: 38, activeStart: '09:00', activeEnd: '23:00',
    ai: { provider: 'openrouter', endpoint: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4.1-mini', apiKey: '', preset: 'ai-research', customRules: '' },
  },
  autopilot: { status: 'idle', queue: [], totalQueued: 0, nextActionAt: null, actionTimestamps: [], actionsToday: 0, dailyDate: '', dailyTarget: 38, consecutiveFailures: 0, lockedUntil: null, lockReason: null, managedTabId: null },
  scan: { status: 'idle', tabId: null, lastRunAt: null, enrichmentActive: false, staleScrolls: 0, error: null },
  history: [], activity: [],
  onboarding: { dismissed: false, visitedFollowing: false, scanned: false, curated: false, dryRun: false },
};

export function buildDemoState(): AppState {
  return {
    ...structuredClone(DEFAULT_STATE),
    accounts: createDemoAccounts(),
    scan: { status: 'complete', tabId: null, lastRunAt: Date.now(), enrichmentActive: true, staleScrolls: 0, error: null },
    onboarding: { dismissed: false, visitedFollowing: true, scanned: true, curated: false, dryRun: false },
    activity: [{ id: 'demo-scan', timestamp: Date.now(), message: 'Demo scan completed · 8 public sample profiles', tone: 'success' }],
  };
}

function sanitizeCaptured(input: CapturedAccount): CapturedAccount | null {
  if (!input || typeof input !== 'object') return null;
  const handle = typeof input.handle === 'string' ? input.handle.trim().replace(/^@/, '').toLowerCase() : '';
  if (!/^[a-z0-9_]{1,15}$/.test(handle)) return null;
  const source = input.source === 'graphql' || input.source === 'dom' ? input.source : null;
  if (!source) return null;
  const string = (value: unknown, fallback = '', limit = 2000) => typeof value === 'string' ? value.slice(0, limit) : fallback;
  const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  return {
    handle,
    displayName: string(input.displayName, `@${handle}`, 200) || `@${handle}`,
    bio: string(input.bio),
    avatarUrl: string(input.avatarUrl, '', 2048),
    followersCount: number(input.followersCount), followingCount: number(input.followingCount), statusesCount: number(input.statusesCount),
    createdAt: string(input.createdAt, '', 120), isBlueVerified: input.isBlueVerified === true, followsYou: input.followsYou === true,
    source, restId: typeof input.restId === 'string' ? input.restId.slice(0, 80) : undefined,
  };
}

export function mergeAccounts(existing: Account[], incoming: CapturedAccount[], now = Date.now()): Account[] {
  const merged = new Map(existing.map(account => [account.handle.toLowerCase(), account]));
  for (const raw of incoming) {
    const captured = sanitizeCaptured(raw);
    if (!captured) continue;
    const { handle } = captured;
    const previous = merged.get(handle);
    if (!previous) {
      merged.set(handle, { ...captured, handle, id: captured.restId || handle, sources: [captured.source], capturedAt: now, lastSeenAt: now, verdict: 'unscored', whitelisted: false });
      continue;
    }
    const preferIncoming = captured.source === 'graphql' || !previous.sources.includes('graphql');
    merged.set(handle, {
      ...previous,
      displayName: preferIncoming ? captured.displayName : previous.displayName,
      bio: preferIncoming ? captured.bio : previous.bio,
      avatarUrl: preferIncoming ? captured.avatarUrl || previous.avatarUrl : previous.avatarUrl || captured.avatarUrl,
      followersCount: preferIncoming ? captured.followersCount : previous.followersCount,
      followingCount: preferIncoming ? captured.followingCount : previous.followingCount,
      statusesCount: preferIncoming ? captured.statusesCount : previous.statusesCount,
      createdAt: preferIncoming ? captured.createdAt || previous.createdAt : previous.createdAt,
      isBlueVerified: previous.isBlueVerified || captured.isBlueVerified,
      followsYou: captured.followsYou || previous.followsYou,
      sources: [...new Set([...previous.sources, captured.source])],
      lastSeenAt: now,
    });
  }
  return [...merged.values()];
}

export function queueApprovedCuts(state: AppState): AppState {
  const allowed = state.accounts.filter(account => account.verdict === 'cut' && !account.whitelisted && account.followsYou === false).map(account => account.handle);
  const queue = [...new Set(allowed)];
  return {
    ...state,
    autopilot: { ...state.autopilot, queue, totalQueued: queue.length, nextActionAt: null, status: queue.length ? 'paused' : 'idle' },
  };
}

export function hydrateState(value: Partial<AppState> | undefined): AppState {
  return {
    ...structuredClone(DEFAULT_STATE), ...(value ?? {}),
    settings: { ...DEFAULT_STATE.settings, ...(value?.settings ?? {}), ai: { ...DEFAULT_STATE.settings.ai, ...(value?.settings?.ai ?? {}) } },
    autopilot: { ...DEFAULT_STATE.autopilot, ...(value?.autopilot ?? {}) },
    scan: { ...DEFAULT_STATE.scan, ...(value?.scan ?? {}) },
    onboarding: { ...DEFAULT_STATE.onboarding, ...(value?.onboarding ?? {}) },
    accounts: Array.isArray(value?.accounts) ? value.accounts : [],
    history: Array.isArray(value?.history) ? value.history : [],
    activity: Array.isArray(value?.activity) ? value.activity : [],
  };
}

export async function readState(): Promise<AppState> {
  if (!globalThis.chrome?.storage?.local) throw new Error('Bonsai local storage is only available inside the extension.');
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return hydrateState(result[STORAGE_KEY] as Partial<AppState> | undefined);
}

export async function writeState(state: AppState): Promise<void> {
  if (!globalThis.chrome?.storage?.local) throw new Error('Bonsai local storage is only available inside the extension.');
  await chrome.storage.local.set({ [STORAGE_KEY]: state });
}

export async function updateState(mutator: (state: AppState) => AppState | Promise<AppState>): Promise<AppState> {
  const current = await readState();
  const next = await mutator(current);
  next.revision = current.revision + 1;
  await writeState(next);
  return next;
}

export function onStateChanged(callback: (state: AppState) => void): () => void {
  if (!globalThis.chrome?.storage?.onChanged) return () => undefined;
  const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area !== 'local' || !changes[STORAGE_KEY]?.newValue) return;
    callback(hydrateState(changes[STORAGE_KEY].newValue));
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}
