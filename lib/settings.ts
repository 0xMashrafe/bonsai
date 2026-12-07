import type { AppState, Settings } from './types';

const EXECUTION_FIELDS = ['simulationMode', 'preset', 'hourlyCap', 'dailyTarget', 'activeStart', 'activeEnd'] as const;
const validTime = (value: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

export const PACE_LIMITS = { minHourly: 2, maxHourly: 20, minDaily: 10, maxDaily: 100 } as const;

export function normalizePaceLimits(hourlyCap: number, dailyTarget: number): { hourlyCap: number; dailyTarget: number } {
  if (!Number.isFinite(hourlyCap) || hourlyCap < 1 || !Number.isFinite(dailyTarget) || dailyTarget < 1) {
    throw new Error('Hourly and daily limits must be positive numbers.');
  }
  const hourly = Math.min(PACE_LIMITS.maxHourly, Math.max(PACE_LIMITS.minHourly, Math.round(hourlyCap)));
  const daily = Math.min(PACE_LIMITS.maxDaily, Math.max(PACE_LIMITS.minDaily, Math.round(dailyTarget)));
  return { hourlyCap: hourly, dailyTarget: Math.max(hourly, daily) };
}

export function assertAutopilotStartAllowed(state: AppState): void {
  if (!state.autopilot.queue.length) throw new Error('Queue at least one approved cut first.');
  if (state.autopilot.lockedUntil && Date.now() < state.autopilot.lockedUntil) {
    throw new Error('The safety pause is still active. Look over the warning before starting again.');
  }
  if (!state.settings.simulationMode && !state.settings.trimConsentAccepted) {
    throw new Error('Look over the three safety notes once before your first real trim.');
  }
}

export function acceptTrimConsent(state: AppState): AppState {
  return { ...state, settings: { ...state.settings, trimConsentAccepted: true } };
}

export function updateSettingsSafely(current: AppState, settings: Settings): AppState {
  if (!validTime(settings.activeStart) || !validTime(settings.activeEnd)) throw new Error('Active hours must use a valid 24-hour time.');
  const limits = normalizePaceLimits(settings.hourlyCap, settings.dailyTarget);
  const nextSettings = { ...settings, ...limits };
  const executionChanged = EXECUTION_FIELDS.some(field => current.settings[field] !== nextSettings[field]);
  return {
    ...current,
    settings: nextSettings,
    autopilot: {
      ...current.autopilot,
      status: executionChanged && current.autopilot.status === 'running' ? 'paused' : current.autopilot.status,
      nextActionAt: executionChanged ? null : current.autopilot.nextActionAt,
      dailyTarget: nextSettings.preset === 'custom' ? nextSettings.dailyTarget : current.autopilot.dailyTarget,
    },
  };
}
