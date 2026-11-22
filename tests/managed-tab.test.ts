import { describe, expect, it, vi } from 'vitest';
import { sendWhenContentReady } from '../lib/managed-tab';

describe('managed-tab content readiness', () => {
  it('retries only a bridge that is not listening yet', async () => {
    const send = vi.fn()
      .mockRejectedValueOnce(new Error('Could not establish connection. Receiving end does not exist.'))
      .mockRejectedValueOnce(new Error('Could not establish connection. Receiving end does not exist.'))
      .mockResolvedValue({ status: 'dry-run', detail: 'ready' });
    const wait = vi.fn().mockResolvedValue(undefined);
    const result = await sendWhenContentReady<{ status: string; detail: string }>({ send, wait });
    expect(result.status).toBe('dry-run');
    expect(send).toHaveBeenCalledTimes(3);
  });

  it('never retries a response failure that could follow a real click', async () => {
    const send = vi.fn().mockRejectedValue(new Error('The message port closed before a response was received.'));
    const wait = vi.fn().mockResolvedValue(undefined);
    await expect(sendWhenContentReady({ send, wait })).rejects.toThrow('message port closed');
    expect(send).toHaveBeenCalledTimes(1);
    expect(wait).not.toHaveBeenCalled();
  });
});
