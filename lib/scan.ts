import type { AppState } from './types';

interface StartScanDependencies {
  tabId: number;
  knownHandles: string[];
  sessionId: string;
  update: (updater: (current: AppState) => AppState) => Promise<AppState>;
  sendStart: (tabId: number, sessionId: string, knownHandles: string[]) => Promise<unknown>;
}

export async function startScan({ tabId, knownHandles, sessionId, update, sendStart }: StartScanDependencies): Promise<AppState> {
  const scanning = await update(current => ({
    ...current,
    scan: {
      status: 'scanning', tabId, lastRunAt: current.scan.lastRunAt, enrichmentActive: false,
      staleScrolls: 0, error: null, sessionId, found: 0, newCount: 0, startedAt: Date.now(), stopReason: null,
    },
    onboarding: { ...current.onboarding, visitedFollowing: true },
  }));
  try {
    await sendStart(tabId, sessionId, knownHandles);
    return scanning;
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'The scan could not start.';
    await update(current => ({ ...current, scan: { ...current.scan, status: 'error', tabId: null, error: detail } }));
    throw error;
  }
}

interface StopScanDependencies {
  read: () => Promise<AppState>;
  update: (updater: (current: AppState) => AppState) => Promise<AppState>;
  sendStop: (tabId: number) => Promise<void>;
}

export async function stopScan({ read, update, sendStop }: StopScanDependencies): Promise<AppState> {
  const before = await read();
  if (before.scan.status !== 'scanning' && before.scan.tabId === null) return before;
  const next = await update(current => ({
    ...current,
    scan: {
      ...current.scan, status: 'idle', tabId: null,
      stopReason: current.scan.status === 'scanning' ? 'manual' : current.scan.stopReason,
    },
  }));
  if (before.scan.tabId !== null) await sendStop(before.scan.tabId).catch(() => undefined);
  return next;
}

export async function resetScanForTab(
  tabId: number,
  reason: 'navigation' | 'closed',
  read: () => Promise<AppState>,
  update: (updater: (current: AppState) => AppState) => Promise<AppState>,
): Promise<void> {
  const current = await read();
  if (current.scan.status !== 'scanning' || current.scan.tabId !== tabId) return;
  await update(state => ({
    ...state,
    scan: { ...state.scan, status: 'idle', tabId: null, stopReason: reason },
  }));
}
