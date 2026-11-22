import type { AppState, BonsaiBackup, HistoryEntry } from './types';
import { DEFAULT_STATE } from './storage';

export function createBackup(state: AppState, options: { includeApiKey?: boolean } = {}): string {
  const clone = structuredClone(state);
  if (!options.includeApiKey) clone.settings.ai.apiKey = '';
  const backup: BonsaiBackup = { app: 'bonsai', version: 1, exportedAt: new Date().toISOString(), state: clone };
  return JSON.stringify(backup, null, 2);
}

export function parseBackup(text: string): BonsaiBackup {
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new Error('Backup must contain valid JSON.'); }
  if (!parsed || typeof parsed !== 'object') throw new Error('This is not a Bonsai backup.');
  const value = parsed as Partial<BonsaiBackup>;
  if (value.app !== 'bonsai' || value.version !== 1 || !value.state || typeof value.state !== 'object') {
    throw new Error('This is not a supported Bonsai version 1 backup.');
  }
  const state = value.state as AppState;
  if (!Array.isArray(state.accounts) || !Array.isArray(state.history) || !state.settings || !state.autopilot) {
    throw new Error('Backup is missing required Bonsai state.');
  }
  return value as BonsaiBackup;
}

const csvCell = (value: unknown): string => {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

export function historyToCsv(history: HistoryEntry[]): string {
  const headers = ['timestamp', 'handle', 'displayName', 'action', 'dryRun', 'followers', 'bio', 'aiReason', 'detail'];
  const rows = history.map(entry => [
    new Date(entry.timestamp).toISOString(), entry.handle, entry.displayName, entry.action,
    entry.dryRun, entry.followersCount, entry.bio, entry.aiReason ?? '', entry.detail ?? '',
  ]);
  return `\uFEFF${[headers, ...rows].map(row => row.map(csvCell).join(',')).join('\n')}`;
}

export const EMPTY_BACKUP_STATE = DEFAULT_STATE;
