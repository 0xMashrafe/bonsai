export interface CircuitState {
  status: 'ok' | 'locked';
  consecutiveFailures: number;
  lockedUntil: number | null;
  reason: string | null;
}

export type CircuitEvent =
  | { type: 'success' }
  | { type: 'verification-failed' }
  | { type: 'toast-error'; message?: string }
  | { type: 'tick' }
  | { type: 'manual-override' };

export const initialCircuitState: CircuitState = {
  status: 'ok', consecutiveFailures: 0, lockedUntil: null, reason: null,
};
export const LOCKOUT_MS = 24 * 60 * 60 * 1000;

function lock(state: CircuitState, now: number, reason: string): CircuitState {
  return { ...state, status: 'locked', lockedUntil: now + LOCKOUT_MS, reason };
}

export function reduceCircuitBreaker(state: CircuitState, event: CircuitEvent, now: number): CircuitState {
  if (event.type === 'manual-override') return { ...initialCircuitState };
  if (event.type === 'tick') {
    return state.lockedUntil !== null && now >= state.lockedUntil ? { ...initialCircuitState } : state;
  }
  if (event.type === 'toast-error') return lock(state, now, event.message || 'X reported an error or a rate limit.');
  if (event.type === 'verification-failed') {
    const failures = state.consecutiveFailures + 1;
    if (failures >= 2) return lock({ ...state, consecutiveFailures: failures }, now, 'X did not show the expected result twice, so Bonsai stopped.');
    return { ...state, consecutiveFailures: failures };
  }
  return { ...state, consecutiveFailures: 0 };
}
