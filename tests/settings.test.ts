import { describe, expect, it } from 'vitest';
import { assertAutopilotStartAllowed, updateSettingsSafely } from '../lib/settings';
import { DEFAULT_STATE } from './fixtures';

describe('settings safety transitions', () => {
  it('pauses a running queue whenever execution mode or safety limits change', () => {
    const current = structuredClone(DEFAULT_STATE);
    current.onboarding.dryRun = true;
    current.autopilot = { ...current.autopilot, status: 'running', queue: ['builder'], nextActionAt: 123456 };
    const next = updateSettingsSafely(current, { ...current.settings, dryRun: false, liveModeAcknowledged: true });
    expect(next.settings.dryRun).toBe(false);
    expect(next.autopilot.status).toBe('paused');
    expect(next.autopilot.nextActionAt).toBeNull();

    const changedCap = updateSettingsSafely(current, { ...current.settings, hourlyCap: 4 });
    expect(changedCap.autopilot.status).toBe('paused');
  });

  it('does not pause for AI-only changes and rejects Live Mode without prerequisites', () => {
    const current = structuredClone(DEFAULT_STATE);
    current.autopilot.status = 'running';
    current.autopilot.nextActionAt = 123456;
    const aiOnly = updateSettingsSafely(current, { ...current.settings, ai: { ...current.settings.ai, customRules: 'Keep musicians' } });
    expect(aiOnly.autopilot.status).toBe('running');
    expect(aiOnly.autopilot.nextActionAt).toBe(123456);
    expect(() => updateSettingsSafely(current, { ...current.settings, dryRun: false, liveModeAcknowledged: true })).toThrow(/Dry Run/i);
  });

  it('requires Live acknowledgement again before starting, even with dry-run history', () => {
    const current = structuredClone(DEFAULT_STATE);
    current.onboarding.dryRun = true;
    current.autopilot.queue = ['builder'];
    current.settings.dryRun = false;
    current.settings.liveModeAcknowledged = false;
    expect(() => assertAutopilotStartAllowed(current)).toThrow(/Live Mode|acknowledge/i);
    current.settings.liveModeAcknowledged = true;
    expect(() => assertAutopilotStartAllowed(current)).not.toThrow();
  });
});
