export interface PaceEtaInput {
  queueLength: number;
  hourlyCap: number;
  dailyTarget: number;
  actionsToday: number;
}

/** A calm, honest estimate for the Dock. It never promises more than today's allowance. */
export function paceEta({ queueLength, hourlyCap, dailyTarget, actionsToday }: PaceEtaInput): string {
  if (queueLength <= 0) return 'nothing waiting';
  const remainingToday = Math.max(0, dailyTarget - actionsToday);
  if (queueLength > remainingToday) {
    const days = Math.max(2, Math.ceil(queueLength / Math.max(1, dailyTarget)));
    return `about ${days} days at this pace`;
  }
  const hours = queueLength / Math.max(1, hourlyCap);
  if (hours < 1) return `about ${Math.max(1, Math.ceil(hours * 60))} min left at this pace`;
  if (hours < 2) return 'about an hour left at this pace';
  return `about ${Math.ceil(hours)} hours left at this pace`;
}
