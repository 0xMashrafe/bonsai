import { describe, expect, it } from 'vitest';
import { acceptTrimConsent, assertAutopilotStartAllowed, normalizePaceLimits, updateSettingsSafely } from '../lib/settings';
import { DEFAULT_STATE } from './fixtures';

describe('settings and first trim consent', () => {
  it('starts every real install in Live mode with consent still pending', () => {
    expect(DEFAULT_STATE.settings.simulationMode).toBe(false);
    expect(DEFAULT_STATE.settings.trimConsentAccepted).toBe(false);
  });

  it('blocks the first real trim until the three safety notes are accepted', () => {
    const current = structuredClone(DEFAULT_STATE);
    current.autopilot.queue = ['builder'];
    expect(() => assertAutopilotStartAllowed(current)).toThrow(/three safety notes/i);
    const accepted = acceptTrimConsent(current);
    expect(accepted.settings.trimConsentAccepted).toBe(true);
    expect(() => assertAutopilotStartAllowed(accepted)).not.toThrow();
  });

  it('lets a practice run start without consent, because it cannot touch a real account', () => {
    const current = structuredClone(DEFAULT_STATE);
    current.autopilot.queue = ['builder'];
    current.settings.simulationMode = true;
    expect(() => assertAutopilotStartAllowed(current)).not.toThrow();
  });

  it('still requires a queue and respects an active safety pause', () => {
    const current = structuredClone(DEFAULT_STATE);
    current.settings.trimConsentAccepted = true;
    expect(() => assertAutopilotStartAllowed(current)).toThrow(/Queue/i);
    current.autopilot.queue = ['builder'];
    current.autopilot.lockedUntil = Date.now() + 60_000;
    expect(() => assertAutopilotStartAllowed(current)).toThrow(/safety pause/i);
  });

  it('pauses a running queue whenever the execution mode or safety limits change', () => {
    const current = structuredClone(DEFAULT_STATE);
    current.settings.trimConsentAccepted = true;
    current.autopilot = { ...current.autopilot, status: 'running', queue: ['builder'], nextActionAt: 123456 };
    const next = updateSettingsSafely(current, { ...current.settings, simulationMode: true });
    expect(next.settings.simulationMode).toBe(true);
    expect(next.autopilot.status).toBe('paused');
    expect(next.autopilot.nextActionAt).toBeNull();

    const changedCap = updateSettingsSafely(current, { ...current.settings, hourlyCap: 4 });
    expect(changedCap.autopilot.status).toBe('paused');
  });

  it('caps custom pace, keeps daily above hourly, and pauses when limits rise', () => {
    const current = structuredClone(DEFAULT_STATE);
    current.autopilot = { ...current.autopilot, status: 'running', queue: ['builder'], nextActionAt: 123456 };
    const next = updateSettingsSafely(current, { ...current.settings, preset: 'custom', hourlyCap: 99, dailyTarget: 5 });
    expect(next.settings.hourlyCap).toBe(20);
    expect(next.settings.dailyTarget).toBe(20);
    expect(next.autopilot.status).toBe('paused');
    expect(next.autopilot.nextActionAt).toBeNull();
    expect(normalizePaceLimits(10, 40)).toEqual({ hourlyCap: 10, dailyTarget: 40 });
  });

  it('does not pause for AI-only changes and rejects invalid limits', () => {
    const current = structuredClone(DEFAULT_STATE);
    current.autopilot.status = 'running';
    current.autopilot.nextActionAt = 123456;
    const aiOnly = updateSettingsSafely(current, { ...current.settings, ai: { ...current.settings.ai, customRules: 'Keep musicians' } });
    expect(aiOnly.autopilot.status).toBe('running');
    expect(aiOnly.autopilot.nextActionAt).toBe(123456);
    expect(() => updateSettingsSafely(current, { ...current.settings, hourlyCap: 0 })).toThrow(/positive/i);
  });
});
