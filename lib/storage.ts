import { createDemoAccounts } from './demo-data';
import { cleaningLogTotal, dayKey, deriveCleaningLog, sanitizeCleaningLog } from './progress';
import type { Account, AccountStatus, AppState, CapturedAccount, Verdict } from './types';

const STORAGE_KEY = 'bonsai-state-v1';
const STATUSES: AccountStatus[] = ['to_review', 'queued', 'done', 'kept', 'mutual'];
const isStatus = (value: unknown): value is AccountStatus => typeof value === 'string' && STATUSES.includes(value as AccountStatus);

export const DEFAULT_STATE: AppState = {
  version: 1, revision: 0, accounts: [],
  settings: {
    simulationMode: false, trimConsentAccepted: false, preset: 'balanced', hourlyCap: 9,
    dailyTarget: 40, activeStart: '09:00', activeEnd: '23:00',
    ai: { provider: 'openrouter', endpoint: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4.1-mini', apiKey: '', preset: 'ai-research', interests: ['ai-research'], customRules: '' },
  },
  autopilot: { status: 'idle', queue: [], totalQueued: 0, nextActionAt: null, actionTimestamps: [], actionsToday: 0, dailyDate: '', dailyTarget: 40, consecutiveFailures: 0, lockedUntil: null, lockReason: null, managedTabId: null },
  scan: { status: 'idle', tabId: null, lastRunAt: null, enrichmentActive: false, staleScrolls: 0, error: null, sessionId: null, found: 0, newCount: 0, startedAt: null, stopReason: null },
  history: [], activity: [],
  cleaningLog: {}, totalTrimmed: 0,
  onboarding: { dismissed: false, visitedFollowing: false, scanned: false, curated: false, practiced: false },
};

export function buildDemoState(): AppState {
  return {
    ...structuredClone(DEFAULT_STATE),
    accounts: createDemoAccounts(),
    scan: { status: 'complete', tabId: null, lastRunAt: Date.now(), enrichmentActive: true, staleScrolls: 0, error: null, sessionId: null, found: 8, newCount: 8, startedAt: null, stopReason: 'complete' },
    onboarding: { dismissed: false, visitedFollowing: true, scanned: true, curated: false, practiced: false },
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

/** Older installs stored a verdict and a queue. This maps them to one explicit home. */
export function deriveStatus(account: Pick<Account, 'handle' | 'verdict' | 'whitelisted' | 'followsYou'> & { status?: unknown }, queue: readonly string[] = []): AccountStatus {
  if (isStatus(account.status)) return account.status;
  if (account.followsYou) return 'mutual';
  if (account.whitelisted) return 'kept';
  if (account.verdict === 'keep') return 'kept';
  if (account.verdict === 'cut') return queue.includes(account.handle.toLowerCase()) ? 'queued' : 'to_review';
  return 'to_review';
}

/** Keeps the durable execution queue in lockstep with the account inbox. */
export function syncQueue(state: AppState): AppState {
  const queue = state.accounts
    .filter(account => account.status === 'queued' && !account.whitelisted && !account.followsYou)
    .map(account => account.handle.toLowerCase());
  const finished = state.accounts.filter(account => account.status === 'done').length;
  const totalQueued = Math.max(queue.length + finished, Number.isFinite(state.autopilot.totalQueued) ? state.autopilot.totalQueued : 0);
  return { ...state, autopilot: { ...state.autopilot, queue, totalQueued } };
}

export function mergeAccounts(existing: Account[], incoming: CapturedAccount[], now = Date.now()): Account[] {
  const merged = new Map(existing.map(account => [account.handle.toLowerCase(), account]));
  for (const raw of incoming) {
    const captured = sanitizeCaptured(raw);
    if (!captured) continue;
    const { handle } = captured;
    const previous = merged.get(handle);
    if (!previous) {
      merged.set(handle, {
        ...captured,
        handle,
        id: captured.restId || handle,
        sources: [captured.source],
        capturedAt: now,
        lastSeenAt: now,
        status: captured.followsYou ? 'mutual' : 'to_review',
        verdict: 'unscored',
        whitelisted: false,
      });
      continue;
    }

    const preferIncoming = captured.source === 'graphql' || !previous.sources.includes('graphql');
    const followsYou = captured.followsYou || previous.followsYou;
    const status: AccountStatus = followsYou ? 'mutual' : previous.status;
    merged.set(handle, {
      ...previous,
      displayName: preferIncoming && captured.displayName.length >= previous.displayName.length ? captured.displayName : previous.displayName,
      bio: captured.bio.length >= previous.bio.length ? captured.bio : previous.bio || captured.bio,
      avatarUrl: captured.avatarUrl || previous.avatarUrl,
      followersCount: preferIncoming ? captured.followersCount : Math.max(previous.followersCount, captured.followersCount),
      followingCount: preferIncoming ? captured.followingCount : previous.followingCount,
      statusesCount: preferIncoming ? captured.statusesCount : previous.statusesCount,
      createdAt: captured.createdAt || previous.createdAt,
      isBlueVerified: previous.isBlueVerified || captured.isBlueVerified,
      followsYou,
      status,
      sources: [...new Set([...previous.sources, captured.source])],
      lastSeenAt: now,
    });
  }
  return [...merged.values()];
}

export function queueApprovedCuts(state: AppState, handles?: string[]): AppState {
  const selected = handles ? new Set(handles.map(handle => handle.toLowerCase())) : null;
  const accounts = state.accounts.map(account => {
    if (account.followsYou) return { ...account, status: 'mutual' as const };
    if (account.whitelisted) return { ...account, status: 'kept' as const };
    if (selected && !selected.has(account.handle)) return account;
    if (account.verdict === 'cut' && account.status !== 'done') return { ...account, status: 'queued' as const };
    return account;
  });
  const synced = syncQueue({ ...state, accounts });
  const running = synced.autopilot.status === 'running';
  return {
    ...synced,
    autopilot: {
      ...synced.autopilot,
      status: running ? 'running' : synced.autopilot.queue.length ? 'paused' : 'idle',
      nextActionAt: running ? synced.autopilot.nextActionAt : null,
    },
  };
}

export function undoTrimmedAccount(state: AppState, handle: string, now = Date.now()): AppState {
  const normalizedHandle = handle.toLowerCase();
  const account = state.accounts.find(item => item.handle === normalizedHandle);
  if (!account) return state;
  const entry = state.history.find(item => item.handle === normalizedHandle && item.action === 'unfollowed' && !item.dryRun && !item.undoneAt);
  const todayKey = dayKey(new Date(now));
  let cleaningLog = sanitizeCleaningLog(state.cleaningLog, todayKey);
  let totalTrimmed = Math.max(0, Math.floor(state.totalTrimmed ?? 0));
  let history = state.history;
  const trimTime = entry?.timestamp ?? account.trimmedAt;
  if (trimTime !== undefined) {
    const entryDay = dayKey(new Date(trimTime));
    if (Object.prototype.hasOwnProperty.call(cleaningLog, entryDay)) cleaningLog = { ...cleaningLog, [entryDay]: Math.max(0, cleaningLog[entryDay]! - 1) };
    totalTrimmed = Math.max(0, totalTrimmed - 1);
    if (entry) history = state.history.map(item => item.id === entry.id ? { ...item, undoneAt: now } : item);
  }
  const accounts = state.accounts.map(item => item.handle !== normalizedHandle ? item : { ...item, status: 'to_review' as const, verdict: 'unscored' as const, aiReason: undefined, trimmedAt: undefined });
  return syncQueue({ ...state, accounts, history, cleaningLog, totalTrimmed });
}

export function unqueueAccounts(state: AppState, handles: string[]): AppState {
  const selected = new Set(handles.map(handle => handle.toLowerCase()));
  const accounts = state.accounts.map(account => {
    if (!selected.has(account.handle) || account.status !== 'queued') return account;
    if (account.followsYou) return { ...account, status: 'mutual' as const };
    if (account.whitelisted) return { ...account, status: 'kept' as const };
    return { ...account, status: 'to_review' as const };
  });
  return syncQueue({ ...state, accounts });
}

export function triageAccount(account: Account, verdict?: Verdict, whitelisted?: boolean): Account {
  const nextWhitelisted = whitelisted ?? account.whitelisted;
  const nextVerdict = verdict ?? account.verdict;
  let status: AccountStatus = account.status;
  if (account.followsYou) status = 'mutual';
  else if (nextWhitelisted) status = 'kept';
  else if (nextVerdict === 'keep') status = 'kept';
  else if (nextVerdict === 'cut') status = 'queued';
  else if (nextVerdict === 'unsure' || nextVerdict === 'unscored') status = 'to_review';
  if (whitelisted === false && nextVerdict === account.verdict && status !== 'done' && status !== 'mutual') status = 'to_review';
  return {
    ...account,
    verdict: nextVerdict,
    whitelisted: nextWhitelisted,
    status,
    aiReason: verdict !== undefined && verdict !== account.verdict ? undefined : account.aiReason,
  };
}

function normalizeLegacyState(value: Partial<AppState> | undefined): Partial<AppState> {
  if (!value) return {};
  const legacy = value as Partial<AppState> & {
    settings?: Partial<AppState['settings']> & { dryRun?: boolean; liveModeAcknowledged?: boolean };
    onboarding?: Partial<AppState['onboarding']> & { dryRun?: boolean };
  };
  const queue = Array.isArray(value.autopilot?.queue) ? value.autopilot.queue.map(handle => handle.toLowerCase()) : [];
  const accounts = Array.isArray(value.accounts)
    ? value.accounts.map(account => ({
        ...account,
        handle: account.handle.toLowerCase(),
        status: deriveStatus({ ...account, handle: account.handle.toLowerCase() }, queue),
      }))
    : [];
  const settings = (legacy.settings ?? {}) as Partial<AppState['settings']> & { dryRun?: boolean; liveModeAcknowledged?: boolean };
  const simulationMode = typeof settings.simulationMode === 'boolean'
    ? settings.simulationMode
    : typeof settings.dryRun === 'boolean' ? settings.dryRun : DEFAULT_STATE.settings.simulationMode;
  return {
    ...value,
    accounts,
    settings: {
      ...settings,
      simulationMode,
      trimConsentAccepted: settings.trimConsentAccepted === true,
    } as AppState['settings'],
    onboarding: {
      ...(value.onboarding ?? {}),
      practiced: value.onboarding?.practiced === true || legacy.onboarding?.dryRun === true,
    } as AppState['onboarding'],
  };
}

export function hydrateState(value: Partial<AppState> | undefined): AppState {
  const normalized = normalizeLegacyState(value);
  const history = Array.isArray(normalized?.history) ? normalized.history : [];
  const todayKey = dayKey(new Date());
  let cleaningLog = sanitizeCleaningLog(normalized?.cleaningLog, todayKey);
  if (!Object.keys(cleaningLog).length) cleaningLog = deriveCleaningLog(history, todayKey);
  const realHistory = history.filter(entry => entry.action === 'unfollowed' && !entry.dryRun && !entry.undoneAt).length;
  const persistedTotal = typeof normalized?.totalTrimmed === 'number' && Number.isFinite(normalized.totalTrimmed) ? Math.floor(normalized.totalTrimmed) : 0;
  const next = {
    ...structuredClone(DEFAULT_STATE), ...(normalized ?? {}),
    settings: { ...DEFAULT_STATE.settings, ...(normalized?.settings ?? {}), ai: { ...DEFAULT_STATE.settings.ai, ...(normalized?.settings?.ai ?? {}), interests: Array.isArray(normalized?.settings?.ai?.interests) ? normalized.settings.ai.interests : DEFAULT_STATE.settings.ai.interests } },
    autopilot: { ...DEFAULT_STATE.autopilot, ...(normalized?.autopilot ?? {}) },
    scan: { ...DEFAULT_STATE.scan, ...(normalized?.scan ?? {}) },
    onboarding: { ...DEFAULT_STATE.onboarding, ...(normalized?.onboarding ?? {}) },
    accounts: Array.isArray(normalized?.accounts) ? normalized.accounts : [],
    history,
    activity: Array.isArray(normalized?.activity) ? normalized.activity : [],
    cleaningLog,
    totalTrimmed: Math.max(0, persistedTotal, realHistory, cleaningLogTotal(cleaningLog)),
  };
  return syncQueue(next);
}

export async function readState(): Promise<AppState> {
  if (!globalThis.chrome?.storage?.local) throw new Error('Bonsai local storage is only available inside the extension.');
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return hydrateState(result[STORAGE_KEY] as Partial<AppState> | undefined);
}

export async function writeState(state: AppState): Promise<void> {
  if (!globalThis.chrome?.storage?.local) throw new Error('Bonsai local storage is only available inside the extension.');
  await chrome.storage.local.set({ [STORAGE_KEY]: syncQueue(state) });
}

export async function updateState(mutator: (state: AppState) => AppState | Promise<AppState>): Promise<AppState> {
  const current = await readState();
  const next = syncQueue(await mutator(current));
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
