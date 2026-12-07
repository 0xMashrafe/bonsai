import type { ProgressSummary } from '../../../lib/progress';

export function ProgressStrip({ summary, doneCount, toReviewCount }: { summary: ProgressSummary; doneCount: number; toReviewCount: number }) {
  if (summary.totalScanned < 1) return null;
  const total = summary.totalScanned;
  const parts = [
    { key: 'kept', width: (summary.keptCount + summary.lockedCount) / total * 100 },
    { key: 'trimmed', width: doneCount / total * 100 },
    { key: 'queued', width: summary.queuedCount / total * 100 },
    { key: 'unreviewed', width: toReviewCount / total * 100 },
  ].filter(part => part.width > 0);
  return <div className="list-progress" data-testid="list-progress">
    <div className="list-progress-copy">
      <span>{summary.sortedPercent}% sorted</span>
      <span aria-hidden>·</span>
      <span>{summary.trimmedTotal} trimmed</span>
      <span aria-hidden>·</span>
      <span>{summary.keptCount} kept</span>
    </div>
    <div className="list-progress-bar" role="progressbar" aria-label={`${summary.sortedPercent}% of your list sorted`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={summary.sortedPercent}>
      {parts.map(part => <span key={part.key} className={`progress-part part-${part.key}`} style={{ width: `${part.width}%` }} />)}
    </div>
  </div>;
}
