import { getMilestoneLabel, type ProgressSummary } from '../../../lib/progress';

export function CleaningLog({ summary }: { summary: ProgressSummary }) {
  const milestone = getMilestoneLabel(summary.trimmedTotal);
  const streakValue = summary.streakDays > 0 ? `${summary.streakDays}d` : `${summary.activeDays} days`;
  return <section className="cleaning-log" data-testid="cleaning-log" aria-label="Cleaning log">
    <div className="cleaning-stats">
      <div><strong>{summary.trimmedTotal}</strong><span>Trimmed</span></div>
      <div><strong>{summary.trimmedToday} / {summary.dailyTarget}</strong><span>Today</span></div>
      <div><strong>{streakValue}</strong><span>Streak</span></div>
    </div>
    <div className="cleaning-days" role="img" aria-label="Trims over the last 14 days">
      {summary.recentDays.map(day => {
        const title = day.count > 0 ? `${day.label} · ${day.count} trimmed` : `${day.label} · No trims`;
        return <span key={day.date} className={`cleaning-day level-${day.level}`} title={title} aria-label={title} />;
      })}
    </div>
    {milestone && <p className="cleaning-milestone">{milestone}</p>}
  </section>;
}
