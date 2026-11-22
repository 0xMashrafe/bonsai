import { useEffect, useState } from 'react';
import { AlertTriangle, Check, ChevronDown, CirclePause, Clock3, FlaskConical, LoaderCircle, Lock, Play, ShieldAlert, ShieldCheck, TimerReset, Zap } from 'lucide-react';
import type { SafetyPreset } from '../../../lib/types';
import { Badge, formatCountdown, Modal, ProgressBar, Switch } from '../components/ui';
import type { ViewProps } from '../view-types';

const PRESETS: { id: SafetyPreset; label: string; description: string; hourly: number; daily: number }[] = [
  { id: 'ultra-safe', label: 'Ultra-safe', description: '5–6/hr · 22–28/day', hourly: 6, daily: 25 },
  { id: 'balanced', label: 'Balanced', description: '8–10/hr · 34–42/day', hourly: 9, daily: 38 },
  { id: 'custom', label: 'Custom', description: 'Set your own limits', hourly: 9, daily: 38 },
];

export function AutopilotView({ state, send, setTab, notify, busy, embedded }: ViewProps) {
  const Heading = embedded ? 'h2' : 'h1';
  const [now, setNow] = useState(Date.now());
  const [liveOpen, setLiveOpen] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const { autopilot, settings, accounts } = state;
  const running = autopilot.status === 'running';
  const locked = autopilot.status === 'locked' || (autopilot.lockedUntil !== null && autopilot.lockedUntil > now);
  const hourlyUsed = autopilot.actionTimestamps.filter(timestamp => now - timestamp < 3_600_000).length;
  const complete = Math.max(0, autopilot.totalQueued - autopilot.queue.length);
  const nextAccounts = autopilot.queue.map(handle => accounts.find(account => account.handle === handle)).filter(Boolean).slice(0, 3);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  useEffect(() => { if (!liveOpen) setAcknowledged(false); }, [liveOpen]);

  const changePreset = async (preset: typeof PRESETS[number]) => {
    await send({ type: 'settings:update', settings: { ...settings, preset: preset.id, hourlyCap: preset.hourly, dailyTarget: preset.daily } });
  };
  const toggleLive = async () => {
    if (settings.dryRun) return setLiveOpen(true);
    if (running) await send({ type: 'autopilot:pause' });
    await send({ type: 'settings:update', settings: { ...settings, dryRun: true } });
    notify('Dry Run enabled. Autopilot is paused.', 'success');
  };
  const enableLive = async () => {
    await send({ type: 'settings:update', settings: { ...settings, dryRun: false, liveModeAcknowledged: true } });
    setLiveOpen(false);
    notify('Live Mode enabled. Review your queue before starting.', 'warning');
  };
  const startPause = async () => {
    await send({ type: running ? 'autopilot:pause' : 'autopilot:start' });
  };

  return <div className="view autopilot-view">
    <div className="view-heading"><div><Heading>Prune at a human pace</Heading><p>Durable limits, visible checks, no blind clicking.</p></div><Badge tone={settings.dryRun ? 'dry' : 'live'}>{settings.dryRun ? <FlaskConical size={11} /> : <Zap size={11} />}{settings.dryRun ? 'Dry Run' : 'Live Mode'}</Badge></div>

    {locked && <section className="safety-alert" role="alert"><div className="safety-alert-heading"><ShieldAlert size={17} /><h2>Safety circuit open</h2></div><p>{autopilot.lockReason || 'Bonsai detected an unsafe response from X.'} Autopilot stopped automatically.</p><div className="lock-countdown"><Lock size={12} /><span>{autopilot.lockedUntil && autopilot.lockedUntil > now ? `Review after ${formatCountdown(autopilot.lockedUntil - now)}` : 'Lockout elapsed. Review before resuming.'}</span></div><button className="button button-danger" onClick={() => setOverrideOpen(true)}>Review manual override</button></section>}

    <section className="autopilot-hero panel-card">
      <div className="next-action"><span className="section-kicker">{running ? 'Next action in' : autopilot.queue.length ? 'Queue is ready' : 'Nothing queued'}</span><strong className="countdown">{running && autopilot.nextActionAt ? formatCountdown(autopilot.nextActionAt - now) : `${autopilot.queue.length}`}</strong><span className="next-caption">{running ? 'Randomized inside your active hours' : autopilot.queue.length ? `${complete}/${autopilot.totalQueued} reviewed actions completed` : 'Approve cuts in Curate to begin'}</span></div>
      <div className="mode-control"><div><span>Live Mode</span><small>{settings.dryRun ? 'Off · simulate every action' : 'On · real unfollows'}</small></div><Switch label="Live Mode" checked={!settings.dryRun} onChange={() => void toggleLive()} /></div>
    </section>

    <div className="budget-grid">
      <section className="budget-card panel-card"><div><span>Hourly budget</span><Clock3 size={14} /></div><strong>{hourlyUsed}<small> / {settings.hourlyCap}</small></strong><ProgressBar value={hourlyUsed / settings.hourlyCap * 100} label="Hourly budget used" /></section>
      <section className="budget-card panel-card"><div><span>Daily budget</span><TimerReset size={14} /></div><strong>{autopilot.actionsToday}<small> / {autopilot.dailyTarget}</small></strong><ProgressBar value={autopilot.actionsToday / autopilot.dailyTarget * 100} label="Daily budget used" /></section>
    </div>

    <section className="safety-settings panel-card">
      <div className="section-row"><div><h3>Conservative by default</h3><p>Active hours · randomized daily ceiling</p></div><ShieldCheck size={17} /></div>
      <div className="preset-tabs">{PRESETS.map(preset => <button key={preset.id} className={settings.preset === preset.id ? 'active' : ''} aria-pressed={settings.preset === preset.id} disabled={running} onClick={() => void changePreset(preset)}><strong>{preset.label}</strong><span>{preset.description}</span></button>)}</div>
      {settings.preset === 'custom' && <div className="custom-caps"><label>Per hour<input type="number" min={1} max={100} value={settings.hourlyCap} onChange={event => void send({ type: 'settings:update', settings: { ...settings, hourlyCap: Math.max(1, Number(event.target.value)) } })} /></label><label>Per day<input type="number" min={1} max={500} value={settings.dailyTarget} onChange={event => void send({ type: 'settings:update', settings: { ...settings, dailyTarget: Math.max(1, Number(event.target.value)) } })} /></label></div>}
      {settings.dailyTarget > 50 && <div className="inline-alert danger"><AlertTriangle size={14} />Above 50/day increases rate-limit and account risk.</div>}
      <div className="active-hours"><label>Active from<input aria-label="Active hours start" type="time" value={settings.activeStart} disabled={running} onChange={event => void send({ type: 'settings:update', settings: { ...settings, activeStart: event.target.value } })} /></label><span>to</span><label>Until<input aria-label="Active hours end" type="time" value={settings.activeEnd} disabled={running} onChange={event => void send({ type: 'settings:update', settings: { ...settings, activeEnd: event.target.value } })} /></label></div>
      <ul className="safety-list"><li><Check size={12} />60–240s jitter + occasional reading pauses</li><li><Check size={12} />Pre-click mutual and whitelist protection</li><li><Check size={12} />Post-click verification · 24h circuit breaker</li></ul>
    </section>

    {autopilot.totalQueued > 0 && <section className="queue-progress panel-card"><div className="section-row"><h3>Queue progress</h3><span className="mono">{complete}/{autopilot.totalQueued}</span></div><ProgressBar value={autopilot.totalQueued ? complete / autopilot.totalQueued * 100 : 0} label="Queue completion" />{nextAccounts.length > 0 && <div className="next-handles">{nextAccounts.map(account => account && <span key={account.handle}>@{account.handle}</span>)}{autopilot.queue.length > 3 && <span>+{autopilot.queue.length - 3} more</span>}</div>}</section>}

    <button className={`button full-width ${running ? 'button-secondary' : 'button-primary'}`} disabled={busy || locked || (!running && !autopilot.queue.length)} onClick={() => autopilot.queue.length || running ? void startPause() : setTab('curate')}>
      {running ? <CirclePause size={15} /> : <Play size={15} />}{running ? 'Pause Autopilot' : autopilot.queue.length ? `Start ${settings.dryRun ? 'Dry Run' : 'Live Autopilot'}` : 'Queue is empty'}
    </button>
    {!autopilot.queue.length && !running && <button className="text-button centered" onClick={() => setTab('curate')}>Review approved cuts in Curate</button>}

    <details className="activity-feed"><summary><span><span className={`live-dot ${running ? 'is-live' : ''}`} />Live activity</span><span>{state.activity.length}<ChevronDown size={13} /></span></summary><div className="activity-list">{state.activity.length ? state.activity.slice(0, 12).map(item => <div key={item.id} className={`activity-item tone-${item.tone}`}><span>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><p>{item.message}</p></div>) : <p className="empty-copy">Actions and safety checks will appear here.</p>}</div></details>

    {liveOpen && <Modal title="Enable Live Mode?" description="Dry Run is the default for a reason. Live Mode performs real unfollows on X." onClose={() => setLiveOpen(false)}>
      <div className="live-warning"><AlertTriangle size={20} /><div><strong>Automation can affect your account</strong><p>Bonsai verifies each action and stops on errors, but no pacing strategy can guarantee safety or compliance with X’s current Terms and automation rules.</p></div></div>
      <ul className="modal-checklist"><li><Check size={13} />{settings.hourlyCap}/hour · {settings.dailyTarget}/day maximum targets</li><li><Check size={13} />{settings.activeStart}–{settings.activeEnd} local active hours</li><li><Check size={13} />Two failed checks trigger a 24-hour halt</li></ul>
      {!state.onboarding.dryRun && <div className="inline-alert danger">Complete one Dry Run first. Run a safe simulation from this tab, then return.</div>}
      <label className={`acknowledge-row ${!state.onboarding.dryRun ? 'disabled' : ''}`}><input type="checkbox" checked={acknowledged} disabled={!state.onboarding.dryRun} onChange={event => setAcknowledged(event.target.checked)} /><span>I understand these are real actions and I’m responsible for reviewing my cut list.</span></label>
      <button className="button button-danger full-width" disabled={!acknowledged || !state.onboarding.dryRun} onClick={() => void enableLive()}>I understand, enable Live Mode</button>
    </Modal>}
    {overrideOpen && <Modal title="Override the safety lock?" description="Only continue if X is working normally and you understand why verification failed." onClose={() => setOverrideOpen(false)}>
      <div className="inline-alert danger">The override resets the failure streak, but keeps Autopilot paused. It does not start any action.</div>
      <button className="button button-danger full-width" onClick={async () => { await send({ type: 'autopilot:override' }); setOverrideOpen(false); notify('Safety lock cleared. Autopilot remains paused.', 'warning'); }}>Clear lock and stay paused</button>
    </Modal>}
  </div>;
}
