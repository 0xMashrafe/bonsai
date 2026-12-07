export const SCAN_NEW_LIMIT = 50;
export const SCAN_IDLE_MS = 6000;
const SCROLL_GROWTH_PX = 180;

export type ScanFinishReason = 'manual' | 'limit' | 'idle' | 'left-following';

export interface ScanProgress {
  found: number;
  newCount: number;
  seen: number;
}

export interface ScanLoopOptions {
  knownHandles?: ReadonlySet<string> | Iterable<string>;
  collect: () => string[] | Promise<string[]>;
  scroll: () => void;
  wait: (milliseconds: number) => Promise<void>;
  isFollowing?: () => boolean;
  scrollMarker?: () => number;
  random?: () => number;
  now?: () => number;
  onProgress?: (progress: ScanProgress) => void;
}

export interface ScanResult extends ScanProgress {
  reason: ScanFinishReason;
  staleScrolls: number;
}

export interface ScanController {
  promise: Promise<ScanResult>;
  stop: () => void;
}

const normalized = (value: string) => value.trim().replace(/^@/, '').toLowerCase();
const normalizeMany = (values: Iterable<string>) => {
  const result = new Set<string>();
  for (const value of values) {
    const handle = normalized(value);
    if (/^[a-z0-9_]{1,15}$/.test(handle)) result.add(handle);
  }
  return result;
};

/**
 * One passive scan pass. It only scrolls the page and reads profiles already present.
 * It never asks X for another request, and it always stops on its own.
 */
export function startScanLoop(options: ScanLoopOptions): ScanController {
  const known = normalizeMany(options.knownHandles ?? []);
  const random = options.random ?? Math.random;
  const now = options.now ?? Date.now;
  const wait = options.wait;
  const seen = new Set<string>();
  let newCount = 0;
  let staleScrolls = 0;
  let lastGrowthAt = now();
  let lastMarker = options.scrollMarker?.() ?? 0;
  let stopRequested = false;
  let finished = false;

  const collect = async (): Promise<boolean> => {
    const handles = normalizeMany(await options.collect());
    let grew = false;
    for (const handle of handles) {
      if (seen.has(handle)) continue;
      seen.add(handle);
      grew = true;
      if (!known.has(handle)) newCount += 1;
    }
    if (grew) {
      lastGrowthAt = now();
      staleScrolls = 0;
      options.onProgress?.({ found: seen.size, newCount, seen: seen.size });
    }
    return grew;
  };

  const shouldStop = (): ScanFinishReason | null => {
    if (stopRequested) return 'manual';
    if (newCount >= SCAN_NEW_LIMIT) return 'limit';
    if (now() - lastGrowthAt >= SCAN_IDLE_MS) return 'idle';
    if (options.isFollowing && !options.isFollowing()) return 'left-following';
    return null;
  };

  const promise = (async (): Promise<ScanResult> => {
    let reason: ScanFinishReason = 'idle';
    try {
      await collect();
      while (true) {
        const stopReason = shouldStop();
        if (stopReason) { reason = stopReason; break; }

        await wait(1500 + random() * 1700);
        if (stopRequested) { reason = 'manual'; break; }
        await collect();

        const afterCollect = shouldStop();
        if (afterCollect) { reason = afterCollect; break; }

        options.scroll();
        const marker = options.scrollMarker?.() ?? 0;
        if (marker - lastMarker >= SCROLL_GROWTH_PX) {
          lastMarker = marker;
          lastGrowthAt = now();
        }

        const before = seen.size;
        await wait(1500 + random() * 1700);
        if (stopRequested) { reason = 'manual'; break; }
        await collect();
        if (seen.size === before) staleScrolls += 1;

        const afterScroll = shouldStop();
        if (afterScroll) { reason = afterScroll; break; }
      }
    } catch {
      reason = stopRequested ? 'manual' : 'left-following';
    }

    if (!finished) {
      finished = true;
      options.onProgress?.({ found: seen.size, newCount, seen: seen.size });
    }
    return { reason, found: seen.size, newCount, seen: seen.size, staleScrolls };
  })();

  return {
    promise,
    stop() {
      stopRequested = true;
    },
  };
}
