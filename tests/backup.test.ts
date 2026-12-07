import { describe, expect, it } from 'vitest';
import { createBackup, historyToCsv, parseBackup, sanitizeRestoredState } from '../lib/backup';
import { DEFAULT_STATE } from '../lib/storage';
import type { Account, HistoryEntry } from '../lib/types';

const entry: HistoryEntry = {
  id: '1', handle: 'threadfarmer', displayName: 'Thread, "Farmer"', avatarUrl: '',
  bio: 'One line\nTwo lines', followersCount: 12000, aiReason: 'Engagement, bait',
  action: 'dry-run', timestamp: 1700000000000, dryRun: true,
};

const account = (handle: string, overrides: Partial<Account> = {}): Account => ({
  id: handle, handle, displayName: handle, bio: '', avatarUrl: '', followersCount: 0,
  followingCount: 0, statusesCount: 0, createdAt: '', isBlueVerified: false, followsYou: false,
  sources: ['dom'], capturedAt: 1, lastSeenAt: 1, status: 'to_review', verdict: 'cut', whitelisted: false,
  ...overrides,
});

describe('backup and export', () => {
  it('round trips a versioned backup without exporting the provider key by default', () => {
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

  it('rejects malformed or unsupported backups with human messages', () => {
    expect(() => parseBackup('not json')).toThrow(/could not be read/i);
    expect(() => parseBackup('{"app":"other","version":9,"state":{}}')).toThrow(/Bonsai|supported/i);
  });

  it('escapes CSV cells, quotes, commas, and newlines', () => {
    const lines = historyToCsv([entry]).split('\n');
    expect(lines[0]).toContain('timestamp,handle');
    expect(lines[1]).toContain('"Thread, ""Farmer"""');
    expect(historyToCsv([entry])).toContain('"One line\nTwo lines"');
    expect(historyToCsv([entry])).toContain('"Engagement, bait"');
  });

  it('rejects malformed handles, verdicts, and inbox states', () => {
    const state = structuredClone(DEFAULT_STATE);
    state.accounts = [account('not-a-handle!')];
    expect(() => parseBackup(createBackup(state))).toThrow(/handle|account/i);
    state.accounts[0]!.handle = 'valid';
    state.accounts[0]!.verdict = 'maybe' as never;
    expect(() => parseBackup(createBackup(state))).toThrow(/review state/i);
  });

  it('forces restored queues to stay paused and drops protected handles', () => {
    const state = structuredClone(DEFAULT_STATE);
    state.accounts = [
      account('cutme', { status: 'queued' }),
      account('protected', { status: 'queued', whitelisted: true }),
    ];
    state.autopilot = { ...state.autopilot, status: 'running', queue: ['cutme', 'protected', 'unknown'], nextActionAt: 999999 };
    const restored = sanitizeRestoredState(state, 1000);
    expect(restored.autopilot.status).toBe('paused');
    expect(restored.autopilot.nextActionAt).toBeNull();
    expect(restored.autopilot.queue).toEqual(['cutme']);
    expect(restored.accounts.find(item => item.handle === 'protected')?.status).toBe('kept');
  });

  it('neutralizes spreadsheet formulas in exported cells', () => {
    const csv = historyToCsv([{ ...entry, displayName: '=HYPERLINK("bad")', bio: '+SUM(1,2)', aiReason: '@cmd' }]);
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain("'+SUM");
    expect(csv).toContain("'@cmd");
  });

  it('resets first-trim consent and forces Practice mode after restore', () => {
    const state = structuredClone(DEFAULT_STATE);
    state.settings.simulationMode = false;
    state.settings.trimConsentAccepted = true;
    state.onboarding.practiced = true;
    const restored = sanitizeRestoredState(state, 1000);
    expect(restored.settings.simulationMode).toBe(true);
    expect(restored.settings.trimConsentAccepted).toBe(false);
    expect(restored.onboarding.practiced).toBe(false);
  });

  it('rejects oversized imports before parsing', () => {
    expect(() => parseBackup(' '.repeat(5_000_001))).toThrow(/too large/i);
  });
});
