import { describe, expect, it, vi } from 'vitest';
import { stopScan } from '../lib/scan';
import { DEFAULT_STATE } from './fixtures';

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
