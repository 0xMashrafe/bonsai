import type { AppState, Settings } from './types';

const EXECUTION_FIELDS = ['dryRun', 'preset', 'hourlyCap', 'dailyTarget', 'activeStart', 'activeEnd'] as const;
const validTime = (value: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

export function assertAutopilotStartAllowed(state: AppState): void {
  if (!state.autopilot.queue.length) throw new Error('Queue at least one approved cut first.');
  if (state.autopilot.lockedUntil && Date.now() < state.autopilot.lockedUntil) {
    throw new Error('Safety lockout is still active. Review the alert before overriding it.');
  }
  if (!state.settings.dryRun && (!state.onboarding.dryRun || !state.settings.liveModeAcknowledged)) {
    throw new Error('Complete a Dry Run and acknowledge Live Mode before starting real unfollows.');
  }
}

export function updateSettingsSafely(current: AppState, settings: Settings): AppState {
  if (!settings.dryRun && (!settings.liveModeAcknowledged || !current.onboarding.dryRun)) {
    throw new Error('Complete one Dry Run and acknowledge Live Mode before enabling real unfollows.');
  }
  if (!validTime(settings.activeStart) || !validTime(settings.activeEnd)) throw new Error('Active hours must use a valid 24-hour time.');
  if (!Number.isFinite(settings.hourlyCap) || settings.hourlyCap < 1 || !Number.isFinite(settings.dailyTarget) || settings.dailyTarget < 1) {
    throw new Error('Hourly and daily budgets must be positive numbers.');
  }
  const executionChanged = EXECUTION_FIELDS.some(field => current.settings[field] !== settings[field]);
  return {
    ...current,
    settings,
    autopilot: {
      ...current.autopilot,
      status: executionChanged && current.autopilot.status === 'running' ? 'paused' : current.autopilot.status,
      nextActionAt: executionChanged ? null : current.autopilot.nextActionAt,
      dailyTarget: settings.preset === 'custom' ? settings.dailyTarget : current.autopilot.dailyTarget,
    },
  };
}
