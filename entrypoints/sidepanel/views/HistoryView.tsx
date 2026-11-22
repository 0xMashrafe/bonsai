import { useRef, useState } from 'react';
import { ArrowUpRight, Download, FileDown, FileJson, History as HistoryIcon, Search, Upload } from 'lucide-react';
import { createBackup, historyToCsv } from '../../../lib/backup';
import type { HistoryEntry } from '../../../lib/types';
import { Avatar, Badge, EmptyGlyph, formatCompact } from '../components/ui';
import type { ViewProps } from '../view-types';

function download(contents: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function relativeTime(timestamp: number, now: number): string {
  const hours = Math.round((timestamp - now) / 3_600_000);
  if (Math.abs(hours) < 24) return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(hours, 'hour');
  return new Date(timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', year: new Date(timestamp).getFullYear() !== new Date(now).getFullYear() ? 'numeric' : undefined });
}
const actionTone = (action: HistoryEntry['action']) => action === 'unfollowed' ? 'live' : action === 'dry-run' ? 'dry' : 'neutral';

export function HistoryView({ state, send, setTab, notify, embedded }: ViewProps) {
  const Heading = embedded ? 'h2' : 'h1';
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | HistoryEntry['action']>('all');
  const fileInput = useRef<HTMLInputElement>(null);
  const filtered = state.history.filter(entry => {
    if (filter !== 'all' && entry.action !== filter) return false;
    const query = search.toLowerCase();
    return !query || `${entry.handle} ${entry.displayName} ${entry.bio} ${entry.aiReason ?? ''}`.toLowerCase().includes(query);
  });
  const importBackup = async (file: File) => {
    try { await send({ type: 'backup:replace', serialized: await file.text() }); notify('Backup restored. Autopilot remains paused for review.', 'success'); }
    catch (error) { notify(error instanceof Error ? error.message : 'Backup import failed.', 'warning'); }
    if (fileInput.current) fileInput.current.value = '';
  };
  return <div className="view history-view">
    <div className="view-heading"><div><Heading>Your decision ledger</Heading><p>{state.history.length} recorded actions · stored locally</p></div><HistoryIcon size={20} /></div>
    <section className="export-bar panel-card"><div><strong>Your data, portable</strong><span>Backups exclude your API key by default.</span></div><div className="export-actions"><button aria-label="Export full JSON backup" title="Export full JSON backup" onClick={() => { download(createBackup(state), `bonsai-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json'); notify('Local backup downloaded.', 'success'); }}><FileJson size={15} /><span>Backup</span></button><button aria-label="Import JSON backup" title="Import JSON backup" onClick={() => fileInput.current?.click()}><Upload size={15} /><span>Import</span></button><input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={event => { const file = event.target.files?.[0]; if (file) void importBackup(file); }} /></div></section>
    <div className="history-tools"><div className="search-field"><Search size={14} /><input aria-label="Search history" placeholder="Search history" value={search} onChange={event => setSearch(event.target.value)} /></div><button className="button button-secondary compact" disabled={!state.history.length} onClick={() => { download(historyToCsv(state.history), `bonsai-history-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8'); notify('History CSV downloaded.', 'success'); }}><FileDown size={14} />CSV</button></div>
    <div className="filter-scroll history-filters">{([['all', 'All'], ['unfollowed', 'Unfollowed'], ['dry-run', 'Dry runs'], ['skipped', 'Skipped']] as const).map(([id, label]) => <button key={id} className={filter === id ? 'active' : ''} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}</div>

    <div className="history-list">{filtered.map(entry => <article className="history-card" key={entry.id}>
      <div className="history-card-top"><Avatar handle={entry.handle} name={entry.displayName} src={entry.avatarUrl} size={34} /><div><strong>{entry.displayName}</strong><span>@{entry.handle} · {formatCompact(entry.followersCount)} followers</span></div><Badge tone={actionTone(entry.action)}>{entry.action === 'dry-run' ? 'Dry Run' : entry.action}</Badge></div>
      <p className="history-bio">{entry.bio || 'No bio snapshot'}</p>{entry.aiReason && <p className="history-reason">{entry.aiReason}</p>}{entry.detail && <p className="history-detail">{entry.detail}</p>}
      <div className="history-footer"><time title={new Date(entry.timestamp).toLocaleString()} dateTime={new Date(entry.timestamp).toISOString()}>{relativeTime(entry.timestamp, Date.now())}</time><a href={`https://x.com/${entry.handle}`} target="_blank" rel="noreferrer">Re-follow <ArrowUpRight size={12} /></a></div>
    </article>)}</div>
    {!filtered.length && <div className="empty-state"><EmptyGlyph /><h3>{state.history.length ? 'No matching actions' : 'Your history starts with Dry Run'}</h3><p>{state.history.length ? 'Try another search or filter.' : 'Every simulated, skipped, and verified action will be recorded here with its original profile snapshot.'}</p>{!state.history.length && <button className="text-button" onClick={() => setTab('autopilot')}>Open Autopilot</button>}</div>}
    <p className="local-note"><Download size={12} />Re-follow opens the profile. Bonsai never automates re-follows.</p>
  </div>;
}
