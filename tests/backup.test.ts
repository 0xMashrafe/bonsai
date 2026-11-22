import { describe, expect, it } from 'vitest';
import { createBackup, historyToCsv, parseBackup } from '../lib/backup';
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
});
