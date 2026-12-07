import type { AppState } from './types';

export const TRIM_MILESTONES = [10, 25, 50, 100, 250, 500, 1000] as const;
const DAY_MS = 86_400_000;
const LOG_DAYS = 90;

export type ActivityLevel = 0 | 1 | 2 | 3;

export interface RecentDay {
  date: string;
  label: string;
  count: number;
  level: ActivityLevel;
}

export interface ProgressSummary {
  totalScanned: number;
  sortedCount: number;
  sortedPercent: number;
  keptCount: number;
  lockedCount: number;
  queuedCount: number;
  trimmedTotal: number;
  trimmedToday: number;
  dailyTarget: number;
  activeDays: number;
  streakDays: number;
  nextMilestone: number | null;
  recentDays: RecentDay[];
}

const validDayKey = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day, 12);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
};

export const dayKey = (date: Date): string => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const parseDayKey = (key: string): Date => {
  const [year, month, day] = key.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, day, 12);
};

const shiftDayKey = (key: string, offset: number): string => dayKey(new Date(parseDayKey(key).getTime() + offset * DAY_MS));

export function sanitizeCleaningLog(value: unknown, todayKey: string): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const earliest = shiftDayKey(todayKey, -(LOG_DAYS - 1));
  const result: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!validDayKey(key) || key < earliest || key > todayKey) continue;
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0 || !Number.isInteger(raw)) continue;
    result[key] = raw;
  }
  return result;
}

export function recordCleaningDay(log: Record<string, number>, todayKey: string): Record<string, number> {
  const clean = sanitizeCleaningLog(log, todayKey);
  clean[todayKey] = (clean[todayKey] ?? 0) + 1;
  return clean;
}

export function cleaningLogTotal(log: Record<string, number>): number {
  return Object.values(log).reduce((total, count) => total + Math.max(0, Math.floor(count)), 0);
}

export function deriveCleaningLog(history: AppState['history'], todayKey: string): Record<string, number> {
  const log: Record<string, number> = {};
  for (const entry of history) {
    if (entry.action !== 'unfollowed' || entry.dryRun || entry.undoneAt) continue;
    const key = dayKey(new Date(entry.timestamp));
    if (key >= shiftDayKey(todayKey, -(LOG_DAYS - 1)) && key <= todayKey) log[key] = (log[key] ?? 0) + 1;
  }
  return log;
}

export function getMilestoneLabel(trimmedTotal: number): string | null {
  const milestone = [...TRIM_MILESTONES].reverse().find(value => trimmedTotal >= value);
  if (!milestone) return null;
  return `${milestone} accounts trimmed · quieter feed`;
}

function levelFor(count: number): ActivityLevel {
  if (count >= 25) return 3;
  if (count >= 10) return 2;
  if (count >= 1) return 1;
  return 0;
}

function recentDays(log: Record<string, number>, todayKey: string): RecentDay[] {
  return Array.from({ length: 14 }, (_, index) => {
    const date = shiftDayKey(todayKey, index - 13);
    const count = Math.max(0, Math.floor(log[date] ?? 0));
    return {
      date,
      label: new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(parseDayKey(date)),
      count,
      level: levelFor(count),
    };
  });
}

function streakDays(log: Record<string, number>, todayKey: string): number {
  let cursor = (log[todayKey] ?? 0) > 0 ? todayKey : shiftDayKey(todayKey, -1);
  let streak = 0;
  while ((log[cursor] ?? 0) > 0 && streak < LOG_DAYS) {
    streak += 1;
    cursor = shiftDayKey(cursor, -1);
  }
  return streak;
}

export function getProgressSummary(state: AppState, todayKey: string): ProgressSummary {
  const totalScanned = state.accounts.length;
  const toReview = state.accounts.filter(account => account.status === 'to_review').length;
  const sortedCount = totalScanned - toReview;
  const keptCount = state.accounts.filter(account => account.status === 'kept' && !account.whitelisted && !account.followsYou).length;
  const lockedCount = state.accounts.filter(account => account.followsYou || account.whitelisted).length;
  const queuedCount = state.accounts.filter(account => account.status === 'queued').length;
  const log = state.cleaningLog ?? {};
  const trimmedToday = Math.max(0, log[todayKey] ?? 0);
  const trimmedTotal = Math.max(0, Math.floor(state.totalTrimmed ?? 0), cleaningLogTotal(log));
  const dailyTarget = Math.max(1, Math.floor(state.autopilot.dailyTarget || state.settings.dailyTarget));
  return {
    totalScanned,
    sortedCount,
    sortedPercent: totalScanned ? Math.round(sortedCount / totalScanned * 100) : 0,
    keptCount,
    lockedCount,
    queuedCount,
    trimmedTotal,
    trimmedToday,
    dailyTarget,
    activeDays: Object.values(log).filter(count => count > 0).length,
    streakDays: streakDays(log, todayKey),
    nextMilestone: TRIM_MILESTONES.find(value => value > trimmedTotal) ?? null,
    recentDays: recentDays(log, todayKey),
  };
}

