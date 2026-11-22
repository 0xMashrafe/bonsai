import { ArrowRight, ArrowUpRight, Braces, Check, LoaderCircle, LockKeyhole, MousePointer2, Radio, ShieldCheck, Sprout, Users } from 'lucide-react';
import type { ViewProps } from '../view-types';
import { Badge, formatCompact, ProgressBar } from '../components/ui';
import { BonsaiMark } from '../components/Brand';

export function ScanView({ state, setTab, busy, embedded, onFollowing, onScan, onOpenFollowing }: ViewProps & { onFollowing: boolean; onScan: () => void; onOpenFollowing: () => void }) {
  const Heading = embedded ? 'h2' : 'h1';
  const { accounts, scan } = state;
  const mutuals = accounts.filter(account => account.followsYou).length;
  const nonMutuals = accounts.filter(account => !account.followsYou).length;
  const kept = accounts.filter(account => account.verdict === 'keep' || account.whitelisted || account.followsYou).length;
  const cuts = accounts.filter(account => account.verdict === 'cut' && !account.whitelisted && !account.followsYou).length;
  const unsure = accounts.filter(account => account.verdict === 'unsure' || account.verdict === 'unscored').length;
  const total = accounts.length;
  const keepEnd = total ? kept / total * 100 : 0;
  const cutEnd = total ? keepEnd + cuts / total * 100 : 0;
  const scanning = scan.status === 'scanning';

  return <div className="view scan-view">
    <div className="view-heading"><div><Heading>Scan your following</Heading><p>See who adds value. Protect who matters.</p></div><Badge tone="keep"><LockKeyhole size={11} />Read only</Badge></div>
    {scan.error && <div className="inline-alert danger" role="alert">Scan stopped: {scan.error}</div>}

    <section className="scan-hero panel-card">
      <div className="feed-ring" style={{ background: total ? `conic-gradient(var(--moss) 0 ${keepEnd}%, var(--rose) ${keepEnd}% ${cutEnd}%, var(--amber) ${cutEnd}% 100%)` : 'var(--line-strong)' }} aria-label={`${total} profiles mapped: ${kept} protected, ${cuts} approved cuts, ${unsure} needs review`}>
        <div className="feed-ring-core">{total ? <><strong>{formatCompact(total)}</strong><span>profiles mapped</span></> : <BonsaiMark size={64} />}</div>
      </div>
      <div className="scan-hero-copy">
        <span className="section-kicker">{scanning ? 'Mapping your garden' : total ? 'Your garden, mapped' : 'A little more intention'}</span>
        <h2>{total ? `${nonMutuals} accounts to review` : 'Your following list is still unpruned.'}</h2>
        <p>{total ? 'Mutuals and protected accounts are already separated from your cut list.' : 'Open your Following page and let Bonsai observe profiles as they load. Nothing leaves your browser.'}</p>
        {scanning && <ProgressBar value={Math.min(92, Math.max(8, accounts.length))} label="Scan progress" />}
      </div>
    </section>

    <div className="scan-stats" aria-label="Scan totals">
      <div><Sprout size={15} /><strong>{total}</strong><span>Total scanned</span></div>
      <div><ShieldCheck size={15} /><strong>{mutuals}</strong><span>Mutuals protected</span></div>
      <div><Users size={15} /><strong>{nonMutuals}</strong><span>Non-mutuals</span></div>
    </div>

    <section className="capture-card panel-card">
      <div className="capture-top"><span className={`live-dot ${scanning ? 'is-live' : ''}`} /><h3>Passive capture</h3><Badge tone={scan.enrichmentActive ? 'keep' : 'neutral'}>{scan.enrichmentActive ? 'GraphQL + DOM' : 'Waiting for X'}</Badge></div>
      <p>Bonsai reads the same profile responses X already loads. No extra API calls, no scraping service.</p>
      <div className="capture-path"><span><Radio size={13} />X response</span><ArrowRight size={13} /><span><Braces size={13} />Local parser</span><ArrowRight size={13} /><span><Check size={13} />Your review</span></div>
    </section>

    <div className="scan-actions">
      {!onFollowing && <button className="button button-secondary" onClick={onOpenFollowing}><ArrowUpRight size={15} />Open Following</button>}
      <button className="button button-primary" disabled={busy || scanning || !onFollowing} onClick={onScan}>
        {scanning ? <LoaderCircle size={15} className="spin" /> : <MousePointer2 size={15} />}{scanning ? `Scanning · ${total} found` : total ? 'Rescan Following' : 'Start read-only scan'}
      </button>
      {!onFollowing && <p className="action-hint">Go to <code>x.com/&lt;your-handle&gt;/following</code> in the active tab.</p>}
    </div>

    {total > 0 && <section className="recent-section">
      <div className="section-row"><h3>Recently captured</h3><button className="text-button" onClick={() => setTab('curate')}>Curate all <ArrowRight size={13} /></button></div>
      <div className="recent-list">{[...accounts].sort((a, b) => b.lastSeenAt - a.lastSeenAt).slice(0, 3).map(account => <div className="recent-row" key={account.handle}><div className="recent-avatar">{account.displayName.slice(0, 1)}</div><div><strong>{account.displayName}</strong><span>@{account.handle}</span></div><Badge tone={account.followsYou ? 'keep' : account.verdict === 'cut' ? 'cut' : 'neutral'}>{account.followsYou ? 'Mutual' : account.verdict}</Badge></div>)}</div>
    </section>}
    <p className="local-note"><LockKeyhole size={12} />Profiles and decisions stay in local browser storage.</p>
  </div>;
}
