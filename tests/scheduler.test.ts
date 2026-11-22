import { describe, expect, it } from 'vitest';
import { computeNextAction, isWithinActiveHours } from '../lib/scheduler';

const base = {
  hourlyCap: 9,
  dailyTarget: 38,
  activeStart: '09:00',
  activeEnd: '23:00',
  actionTimestamps: [] as number[],
  actionsToday: 0,
};

describe('active hours and human pacing', () => {
  it('handles same-day and overnight active windows', () => {
    expect(isWithinActiveHours(new Date(2026, 0, 1, 12).getTime(), '09:00', '23:00')).toBe(true);
    expect(isWithinActiveHours(new Date(2026, 0, 1, 8).getTime(), '09:00', '23:00')).toBe(false);
    expect(isWithinActiveHours(new Date(2026, 0, 1, 23, 30).getTime(), '22:00', '06:00')).toBe(true);
    expect(isWithinActiveHours(new Date(2026, 0, 2, 5, 30).getTime(), '22:00', '06:00')).toBe(true);
    expect(isWithinActiveHours(new Date(2026, 0, 2, 12).getTime(), '22:00', '06:00')).toBe(false);
  });

  it('uses 60–240 second waits inside a burst and a seeded 4–7 minute reading pause', () => {
    const now = new Date(2026, 0, 1, 12).getTime();
    const ordinary = computeNextAction({ ...base, now, random: () => 0.5 });
    expect(ordinary.delayMs).toBe(150_000);
    expect(ordinary.reason).toBe('next-burst');
    expect(ordinary.readingPause).toBe(false);

    const pause = computeNextAction({ ...base, now, random: () => 0 });
    expect(pause.delayMs).toBe(300_000);
    expect(pause.readingPause).toBe(true);
  });

  it('sleeps 70–130 minutes at the rolling hourly cap', () => {
    const now = new Date(2026, 0, 1, 12).getTime();
    const decision = computeNextAction({ ...base, now, actionTimestamps: Array.from({ length: 9 }, (_, i) => now - i * 60_000), random: () => 0.5 });
    expect(decision.reason).toBe('hourly-cap');
    expect(decision.delayMs).toBe(6_000_000);
  });

  it('does not schedule before waking hours or past the daily target', () => {
    const early = new Date(2026, 0, 1, 8).getTime();
    const beforeWork = computeNextAction({ ...base, now: early, random: () => 0 });
    expect(new Date(beforeWork.at).getHours()).toBe(9);
    expect(beforeWork.reason).toBe('active-hours');

    const done = computeNextAction({ ...base, now: new Date(2026, 0, 1, 12).getTime(), actionsToday: 38, random: () => 0 });
    expect(done.reason).toBe('daily-cap');
    expect(new Date(done.at).getDate()).toBe(2);
    expect(new Date(done.at).getHours()).toBe(9);
  });
});
