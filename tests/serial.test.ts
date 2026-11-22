import { describe, expect, it } from 'vitest';
import { createSerialExecutor } from '../lib/serial';

describe('serial extension mutations', () => {
  it('does not let two readers overwrite each other with stale state', async () => {
    const execute = createSerialExecutor();
    const events: string[] = [];
    let stored = 0;
    const increment = async (label: string, delay: number) => {
      events.push(`${label}:read:${stored}`);
      const next = stored + 1;
      await new Promise(resolve => setTimeout(resolve, delay));
      stored = next;
      events.push(`${label}:write:${stored}`);
    };
    await Promise.all([execute(() => increment('fetch', 8)), execute(() => increment('xhr', 0))]);
    expect(stored).toBe(2);
    expect(events).toEqual(['fetch:read:0', 'fetch:write:1', 'xhr:read:1', 'xhr:write:2']);
  });

  it('continues after a rejected operation', async () => {
    const execute = createSerialExecutor();
    await expect(execute(async () => { throw new Error('bad message'); })).rejects.toThrow('bad message');
    await expect(execute(async () => 'next worked')).resolves.toBe('next worked');
  });
});
