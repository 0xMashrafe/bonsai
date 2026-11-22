import type { AppState } from './types';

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
