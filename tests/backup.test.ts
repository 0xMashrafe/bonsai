import { describe, expect, it } from 'vitest';
import { createBackup, historyToCsv, parseBackup, sanitizeRestoredState } from '../lib/backup';
import { DEFAULT_STATE } from '../lib/storage';
import type { HistoryEntry } from '../lib/types';

const entry: HistoryEntry = {
  id: '1', handle: 'threadfarmer', displayName: 'Thread, "Farmer"', avatarUrl: '',
  bio: 'One line\nTwo lines', followersCount: 12000, aiReason: 'Engagement, bait',
  action: 'dry-run', timestamp: 1700000000000, dryRun: true,
};

describe('backup and export', () => {
  it('round trips a versioned backup without exporting the API key by default', () => {
    const state = structuredClone(DEFAULT_STATE);
    state.settings.ai.apiKey = 'secret-never-export';
    state.history = [entry];
    const text = createBackup(state);
    expect(text).not.toContain('secret-never-export');
    const parsed = parseBackup(text);
    expect(parsed.version).toBe(1);
    expect(parsed.state.history).toEqual([entry]);
    expect(parsed.state.settings.ai.apiKey).toBe('');
    expect(createBackup(state, { includeApiKey: true })).toContain('secret-never-export');
  });

  it('rejects malformed or unsupported backups', () => {
    expect(() => parseBackup('not json')).toThrow(/valid JSON/i);
    expect(() => parseBackup('{"app":"other","version":9,"state":{}}')).toThrow(/Bonsai|version/i);
  });

  it('escapes CSV cells, quotes, commas, and newlines', () => {
    const lines = historyToCsv([entry]).split('\n');
    expect(lines[0]).toContain('timestamp,handle');
    expect(lines[1]).toContain('"Thread, ""Farmer"""');
    expect(historyToCsv([entry])).toContain('"One line\nTwo lines"');
    expect(historyToCsv([entry])).toContain('"Engagement, bait"');
  });

  it('rejects malformed handles, verdicts, and unsafe schedule values', () => {
    const state = structuredClone(DEFAULT_STATE);
    state.accounts = [{ id: 'bad', handle: 'not-a-handle!', displayName: 'Bad', bio: '', avatarUrl: '', followersCount: 0, followingCount: 0, statusesCount: 0, createdAt: '', isBlueVerified: false, followsYou: false, sources: ['dom'], capturedAt: 1, lastSeenAt: 1, verdict: 'cut', whitelisted: false }];
    expect(() => parseBackup(createBackup(state))).toThrow(/handle|account/i);
    state.accounts[0]!.handle = 'valid';
    state.accounts[0]!.verdict = 'maybe' as never;
    expect(() => parseBackup(createBackup(state))).toThrow(/verdict/i);
  });

  it('forces restored queues to stay paused and drops protected handles', () => {
    const state = structuredClone(DEFAULT_STATE);
    state.accounts = [
      { id: 'a', handle: 'cutme', displayName: 'Cut', bio: '', avatarUrl: '', followersCount: 0, followingCount: 0, statusesCount: 0, createdAt: '', isBlueVerified: false, followsYou: false, sources: ['dom'], capturedAt: 1, lastSeenAt: 1, verdict: 'cut', whitelisted: false },
      { id: 'b', handle: 'protected', displayName: 'Keep', bio: '', avatarUrl: '', followersCount: 0, followingCount: 0, statusesCount: 0, createdAt: '', isBlueVerified: false, followsYou: false, sources: ['dom'], capturedAt: 1, lastSeenAt: 1, verdict: 'cut', whitelisted: true },
    ];
    state.autopilot = { ...state.autopilot, status: 'running', queue: ['cutme', 'protected', 'unknown'], nextActionAt: 999999 };
    const restored = sanitizeRestoredState(state, 1000);
    expect(restored.autopilot.status).toBe('paused');
    expect(restored.autopilot.nextActionAt).toBeNull();
    expect(restored.autopilot.queue).toEqual(['cutme']);
  });

  it('neutralizes spreadsheet formulas in exported cells', () => {
    const csv = historyToCsv([{ ...entry, displayName: '=HYPERLINK("bad")', bio: '+SUM(1,2)', aiReason: '@cmd' }]);
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain("'+SUM");
    expect(csv).toContain("'@cmd");
  });

  it('forces a fresh Dry Run and Live acknowledgement after restore', () => {
    const state = structuredClone(DEFAULT_STATE);
    state.settings.dryRun = false;
    state.settings.liveModeAcknowledged = true;
    state.onboarding.dryRun = true;
    const restored = sanitizeRestoredState(state, 1000);
    expect(restored.settings.dryRun).toBe(true);
    expect(restored.settings.liveModeAcknowledged).toBe(false);
    expect(restored.onboarding.dryRun).toBe(false);
  });

  it('rejects oversized imports before parsing', () => {
    expect(() => parseBackup(' '.repeat(5_000_001))).toThrow(/too large/i);
  });
});
