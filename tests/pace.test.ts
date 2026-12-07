import { describe, expect, it } from 'vitest';
import { paceEta } from '../lib/pace';

describe('Dock pace estimate', () => {
  it('uses hourly pace when the queue fits in today', () => {
    expect(paceEta({ queueLength: 6, hourlyCap: 9, dailyTarget: 40, actionsToday: 0 })).toBe('about 40 min left at this pace');
    expect(paceEta({ queueLength: 18, hourlyCap: 9, dailyTarget: 40, actionsToday: 0 })).toBe('about 2 hours left at this pace');
  });

  it('uses days when the queue is larger than what remains today', () => {
    expect(paceEta({ queueLength: 100, hourlyCap: 10, dailyTarget: 40, actionsToday: 0 })).toBe('about 3 days at this pace');
    expect(paceEta({ queueLength: 42, hourlyCap: 10, dailyTarget: 40, actionsToday: 35 })).toBe('about 2 days at this pace');
    expect(paceEta({ queueLength: 60, hourlyCap: 10, dailyTarget: 40, actionsToday: 40 })).toBe('about 2 days at this pace');
  });
});
