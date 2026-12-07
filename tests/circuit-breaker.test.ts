import { describe, expect, it } from 'vitest';
import { initialCircuitState, reduceCircuitBreaker } from '../lib/circuit-breaker';

const now = new Date('2026-01-01T12:00:00Z').getTime();

describe('circuit breaker', () => {
  it('locks for 24 hours after two consecutive verification failures', () => {
    const once = reduceCircuitBreaker(initialCircuitState, { type: 'verification-failed' }, now);
    expect(once.lockedUntil).toBeNull();
    expect(once.consecutiveFailures).toBe(1);
    const twice = reduceCircuitBreaker(once, { type: 'verification-failed' }, now + 1000);
    expect(twice).toMatchObject({ status: 'locked', lockedUntil: now + 1000 + 86_400_000 });
    expect(twice.reason).toMatch(/expected result/i);
  });

  it('locks immediately on a toast/rate limit and success resets only failure streaks', () => {
    const locked = reduceCircuitBreaker(initialCircuitState, { type: 'toast-error', message: 'Rate limit reached' }, now);
    expect(locked.lockedUntil).toBe(now + 86_400_000);
    expect(locked.reason).toBe('Rate limit reached');
    expect(reduceCircuitBreaker(initialCircuitState, { type: 'success' }, now).consecutiveFailures).toBe(0);
  });

  it('expires and can be manually overridden deliberately', () => {
    const locked = reduceCircuitBreaker(initialCircuitState, { type: 'toast-error' }, now);
    expect(reduceCircuitBreaker(locked, { type: 'tick' }, now + 1000).status).toBe('locked');
    expect(reduceCircuitBreaker(locked, { type: 'tick' }, now + 86_400_001).status).toBe('ok');
    expect(reduceCircuitBreaker(locked, { type: 'manual-override' }, now + 1000)).toMatchObject({ status: 'ok', consecutiveFailures: 0, lockedUntil: null });
  });
});
