export interface ScheduleInput {
  now: number;
  actionTimestamps: number[];
  actionsToday: number;
  hourlyCap: number;
  dailyTarget: number;
  activeStart: string;
  activeEnd: string;
  random: () => number;
}

export interface ScheduleDecision {
  at: number;
  delayMs: number;
  reason: 'next-burst' | 'reading-pause' | 'hourly-cap' | 'daily-cap' | 'active-hours';
  readingPause: boolean;
}

const MINUTE = 60_000;
const HOUR = 3_600_000;
const jitter = (random: () => number, min: number, max: number) => min + random() * (max - min);

function timeInMinutes(timestamp: number): number {
  const date = new Date(timestamp);
  return date.getHours() * 60 + date.getMinutes();
}
function parseTime(value: string): number {
  const [hours = 0, minutes = 0] = value.split(':').map(Number);
  return (Number.isFinite(hours) ? hours : 0) * 60 + (Number.isFinite(minutes) ? minutes : 0);
}

export function isWithinActiveHours(now: number, activeStart: string, activeEnd: string): boolean {
  const start = parseTime(activeStart);
  const end = parseTime(activeEnd);
  if (start === end) return true;
  const current = timeInMinutes(now);
  return start < end
    ? current >= start && current < end
    : current >= start || current < end;
}

function atLocalTime(dayOffset: number, now: number, value: string): number {
  const date = new Date(now);
  date.setDate(date.getDate() + dayOffset);
  date.setHours(Math.floor(parseTime(value) / 60), parseTime(value) % 60, 0, 0);
  return date.getTime();
}

function nextActiveStart(now: number, activeStart: string): number {
  const today = atLocalTime(0, now, activeStart);
  return today > now ? today : atLocalTime(1, now, activeStart);
}

export function computeNextAction(input: ScheduleInput): ScheduleDecision {
  const { now, activeStart, activeEnd, random } = input;
  if (!isWithinActiveHours(now, activeStart, activeEnd)) {
    const at = nextActiveStart(now, activeStart);
    return { at, delayMs: at - now, reason: 'active-hours', readingPause: false };
  }
  if (input.actionsToday >= input.dailyTarget) {
    const nextDay = atLocalTime(1, now, activeStart);
    return { at: nextDay, delayMs: nextDay - now, reason: 'daily-cap', readingPause: false };
  }
  const rolling = input.actionTimestamps.filter(timestamp => now - timestamp < HOUR && timestamp <= now).length;
  if (rolling >= input.hourlyCap) {
    const at = now + jitter(random, 70 * MINUTE, 130 * MINUTE);
    return { at, delayMs: at - now, reason: 'hourly-cap', readingPause: false };
  }
  const readingPause = random() < 0.15;
  const pause = readingPause ? jitter(random, 4 * MINUTE, 7 * MINUTE) : 0;
  const delayMs = jitter(random, 60_000, 240_000) + pause;
  return { at: now + delayMs, delayMs, reason: readingPause ? 'reading-pause' : 'next-burst', readingPause };
}

export function localDayKey(timestamp = Date.now()): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
