import type { AppState } from './types';

interface StartScanDependencies {
  tabId: number;
  update: (updater: (current: AppState) => AppState) => Promise<AppState>;
  sendStart: (tabId: number) => Promise<unknown>;
}

export async function startScan({ tabId, update, sendStart }: StartScanDependencies): Promise<AppState> {
  const scanning = await update(current => ({
    ...current,
    scan: { status: 'scanning', tabId, lastRunAt: current.scan.lastRunAt, enrichmentActive: false, staleScrolls: 0, error: null },
    onboarding: { ...current.onboarding, visitedFollowing: true },
  }));
  try {
    await sendStart(tabId);
    return scanning;
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'The X scan bridge could not start.';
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
  const next = await update(current => ({ ...current, scan: { ...current.scan, status: 'idle', tabId: null } }));
  if (before.scan.tabId !== null) await sendStop(before.scan.tabId).catch(() => undefined);
  return next;
}
