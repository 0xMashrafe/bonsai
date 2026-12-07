import { describe, expect, it } from 'vitest';
import { SCAN_IDLE_MS, startScanLoop } from '../lib/scan-loop';

function harness(batches: string[][], known: string[] = [], options: { stopAfterWait?: number; following?: boolean } = {}) {
  let clock = 0;
  let index = 0;
  let waits = 0;
  const controller = startScanLoop({
    knownHandles: known,
    now: () => clock,
    random: () => 0.5,
    wait: async milliseconds => {
      clock += milliseconds;
      waits += 1;
      if (options.stopAfterWait && waits === options.stopAfterWait) controller.stop();
    },
    collect: async () => batches[index++] ?? [],
    scroll: () => undefined,
    isFollowing: () => options.following ?? true,
  });
  return { controller, clock: () => clock };
}

describe('passive scan loop', () => {
  it('counts only truly new handles against the 50 limit', async () => {
    const known = Array.from({ length: 80 }, (_, i) => `known${i}`);
    const all = [...known, ...Array.from({ length: 50 }, (_, i) => `fresh${i}`)];
    const run = harness([all], known);
    const result = await run.controller.promise;
    expect(result.reason).toBe('limit');
    expect(result.newCount).toBe(50);
    expect(result.found).toBe(130);
  });

  it('keeps the idle timer alive while each pass reveals more of the list', async () => {
    const known = Array.from({ length: 8 }, (_, i) => `known${i}`);
    const batches = [['known0'], ['known1'], ['known2'], ['known3'], ['known4', 'fresh1']];
    const run = harness(batches, known);
    const result = await run.controller.promise;
    expect(result.reason).toBe('idle');
    expect(result.newCount).toBe(1);
    expect(result.found).toBe(6);
  });

  it('stops after six quiet seconds even if the page keeps scrolling', async () => {
    const run = harness([['already1'], ['already1'], ['already1'], ['already1'], ['already1']], ['already1']);
    const result = await run.controller.promise;
    expect(result.reason).toBe('idle');
    expect(run.clock()).toBeGreaterThanOrEqual(SCAN_IDLE_MS);
  });

  it('stops immediately when the user asks', async () => {
    const run = harness([['a']], [], { stopAfterWait: 1 });
    const result = await run.controller.promise;
    expect(result.reason).toBe('manual');
    expect(result.found).toBe(1);
  });

  it('stops when the page is no longer a Following page', async () => {
    const run = harness([['a'], ['b'], ['c']], [], { following: false });
    const result = await run.controller.promise;
    expect(result.reason).toBe('left-following');
  });
});
