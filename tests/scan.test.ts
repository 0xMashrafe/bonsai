import { describe, expect, it, vi } from 'vitest';
import { startScan, stopScan } from '../lib/scan';
import { DEFAULT_STATE } from './fixtures';

describe('scan startup recovery', () => {
  it('marks the scan as failed when the content bridge cannot start', async () => {
    let stored = structuredClone(DEFAULT_STATE);
    await expect(startScan({
      tabId: 42, sessionId: 'test-session', knownHandles: [],
      update: async updater => { stored = updater(stored); return stored; },
      sendStart: async () => { throw new Error('No receiving end'); },
    })).rejects.toThrow('No receiving end');
    expect(stored.scan.status).toBe('error');
    expect(stored.scan.tabId).toBeNull();
    expect(stored.scan.error).toContain('No receiving end');
  });
});

describe('scan stop', () => {
  it('sends stop to the tab captured before clearing scan state', async () => {
    const current = structuredClone(DEFAULT_STATE);
    current.scan = { ...current.scan, status: 'scanning', tabId: 42 };
    const sendStop = vi.fn().mockResolvedValue(undefined);
    const next = await stopScan({
      read: async () => current,
      update: async updater => updater(current),
      sendStop,
    });
    expect(sendStop).toHaveBeenCalledWith(42);
    expect(next.scan.status).toBe('idle');
    expect(next.scan.tabId).toBeNull();
  });
});
