import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, ArrowUpRight, Check, ChevronDown, Clipboard, Copy, Download, FileDown,
  LoaderCircle, LockKeyhole, Play, CirclePause, ScanSearch, Search, Settings2, ShieldCheck,
  Sparkles, Upload, X,
} from 'lucide-react';
import { buildCurationPrompt } from '../../lib/ai-prompts';
import { createBackup, historyToCsv } from '../../lib/backup';
import { copyText } from '../../lib/clipboard';
import { extractAIVerdicts } from '../../lib/json-extractor';
import { isFollowingUrl } from '../../lib/page-utils';
import { loadSoundPreference, playActionClick, setSoundMuted } from '../../lib/sound';
import type { AISettings, Account, AppState, ExtensionTab, SafetyPreset, TastePreset } from '../../lib/types';
import { AccountCard } from './components/AccountCard';
import { BonsaiMark, Wordmark } from './components/Brand';
import { ProviderPanel } from './components/ProviderPanel';
import { EmptyGlyph, IconButton, ProgressBar, SegButton, Segmented, Sheet, Switch } from './components/ui';
import { createExtensionDataSource, createMemoryDataSource, type StudioDataSource } from './studio-source';

type Filter = 'to_review' | 'kept' | 'locked';
type SheetName = 'consent' | 'pace' | 'settings' | null;
type Toast = { message: string; tone: 'success' | 'warning' | 'neutral'; undo?: () => void };

const PACE = {
  safe: { label: 'Safe', perDay: 40, hourly: 9, preset: 'balanced' as SafetyPreset },
  gentle: { label: 'Extra Gentle', perDay: 25, hourly: 6, preset: 'ultra-safe' as SafetyPreset },
} as const;
type Pace = keyof typeof PACE;
const millis = (seconds: number) => `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;

function download(contents: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function App({ source: injectedSource, demo = false }: { source?: StudioDataSource; demo?: boolean; embedded?: boolean }) {
  const source = useMemo(() => injectedSource ?? (demo ? createMemoryDataSource() : createExtensionDataSource()), [injectedSource, demo]);
  const [state, setState] = useState<AppState | null>(null);
  const [tab, setTab] = useState<ExtensionTab>('review');
  const [filter, setFilter] = useState<Filter>('to_review');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<Toast | null>(null);
  const [onFollowing, setOnFollowing] = useState(source.isDemo);
  const [sheet, setSheet] = useState<SheetName>(null);
  const [search, setSearch] = useState('');
  const [soundOn, setSoundOn] = useState(true);
  const [aiStep, setAiStep] = useState<1 | 2>(1);
  const [aiText, setAiText] = useState('');
  const [aiErrors, setAiErrors] = useState<string[]>([]);
  const [now, setNow] = useState(Date.now());
  const fileInput = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((message: string, tone: Toast['tone'] = 'neutral', undo?: () => void) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, tone, undo });
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  useEffect(() => {
    let mounted = true;
    source.load()
      .then(next => { if (mounted) { setState(next); setError(''); } })
      .catch(cause => { if (mounted) setError(cause instanceof Error ? cause.message : 'Could not open Bonsai.'); });
    const unsubscribe = source.subscribe(next => { if (mounted) setState(next); });
    return () => { mounted = false; unsubscribe(); };
  }, [source]);

  useEffect(() => { void loadSoundPreference().then(muted => setSoundOn(!muted)); }, []);
  useEffect(() => { if (!toast) return; return () => { if (toastTimer.current) clearTimeout(toastTimer.current); }; }, [toast]);
  useEffect(() => {
    if (!state?.autopilot.status || state.autopilot.status !== 'running') return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [state?.autopilot.status]);

  useEffect(() => {
    if (source.isDemo || !globalThis.chrome?.tabs) { setOnFollowing(source.isDemo); return; }
    const refresh = async () => {
      const [current] = await chrome.tabs.query({ active: true, currentWindow: true });
      setOnFollowing(Boolean(current?.url && isFollowingUrl(current.url)));
    };
    void refresh();
    chrome.tabs.onUpdated.addListener(refresh);
    chrome.tabs.onActivated.addListener(refresh);
    return () => { chrome.tabs.onUpdated.removeListener(refresh); chrome.tabs.onActivated.removeListener(refresh); };
  }, [source]);

  const send = useCallback(async (message: Parameters<StudioDataSource['send']>[0]): Promise<AppState | undefined> => {
    setBusy(true);
    try {
      const next = await source.send(message);
      setState(next);
      setError('');
      return next;
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : 'Bonsai could not finish that.';
      notify(text, 'warning');
      return undefined;
    } finally { setBusy(false); }
  }, [source, notify]);

  if (!state) {
    return <div className="studio-shell studio-loading"><BonsaiMark size={44} /><span className="loading-line" /><p>{error || 'Growing a quieter space...'}</p>{error && <button className="button button-secondary" onClick={() => location.reload()}>Try again</button>}</div>;
  }

  const review = state.accounts.filter(account => account.status === 'to_review');
  const queued = state.accounts.filter(account => account.status === 'queued');
  const done = state.accounts.filter(account => account.status === 'done');
  const kept = state.accounts.filter(account => account.status === 'kept' && !account.whitelisted && !account.followsYou);
  const locked = state.accounts.filter(account => account.followsYou || account.whitelisted);
  const mutuals = state.accounts.filter(account => account.followsYou).length;
  const running = state.autopilot.status === 'running';
  const lockedOut = state.autopilot.lockedUntil !== null && state.autopilot.lockedUntil > now;
  const pace: Pace = state.settings.preset === 'ultra-safe' ? 'gentle' : 'safe';
  const nextAccount = state.accounts.find(account => account.handle === queued[0]?.handle);
  const suggestions = review.filter(account => account.verdict === 'cut' && Boolean(account.aiReason));
  const pctToday = state.autopilot.dailyTarget ? Math.min(100, state.autopilot.actionsToday / state.autopilot.dailyTarget * 100) : 0;
  const secondsToNext = state.autopilot.nextActionAt ? Math.max(0, Math.ceil((state.autopilot.nextActionAt - now) / 1000)) : 0;

  const query = search.trim().toLowerCase();
  const matches = (account: Account) => !query || `${account.handle} ${account.displayName} ${account.bio} ${account.aiReason ?? ''}`.toLowerCase().includes(query);
  const reviewList = (filter === 'kept' ? kept : filter === 'locked' ? locked : review).filter(matches);
  const activeList = tab === 'review' ? reviewList : (tab === 'queue' ? queued : done).filter(matches);

  const triage = async (account: Account, patch: { verdict?: Account['verdict']; whitelisted?: boolean }, message: string) => {
    playActionClick();
    const next = await send({ type: 'account:triage', handle: account.handle, ...patch });
    if (next) notify(message, 'success', () => { void send({ type: 'account:triage', handle: account.handle, whitelisted: false }); });
  };
  const restore = async (account: Account) => {
    playActionClick();
    await send({ type: 'account:triage', handle: account.handle, verdict: 'unscored', whitelisted: false });
    notify(`Moved @${account.handle} back to Review.`, 'neutral');
  };

  const scan = async () => {
    const next = await send({ type: 'scan:start' });
    if (next) notify('Looking through the profiles X already loaded. This takes a moment.');
  };
  const openFollowing = async () => {
    await send({ type: 'following:open' });
    if (source.isDemo) setOnFollowing(true);
  };
  const scanMore = () => {
    playActionClick();
    if (onFollowing) void scan();
    else void openFollowing();
  };

  const saveSettings = (patch: Partial<AppState['settings']>) => send({ type: 'settings:update', settings: { ...state.settings, ...patch } });
  const changePace = (next: Pace) => {
    playActionClick();
    const config = PACE[next];
    void saveSettings({ preset: config.preset, hourlyCap: config.hourly, dailyTarget: config.perDay }).then(result => {
      if (result?.autopilot.status !== 'running') notify(`${config.label} pace saved.`, 'success');
    });
  };
  const toggleSound = async () => {
    const next = !soundOn;
    setSoundOn(next);
    await setSoundMuted(!next);
    if (next) playActionClick();
  };

  const startTrim = () => {
    playActionClick();
    if (!queued.length) return notify('Cut someone in Review first.', 'neutral');
    if (lockedOut) return notify('The safety pause is still active. Look over the warning before starting again.', 'warning');
    if (!state.settings.simulationMode && !state.settings.trimConsentAccepted) { setSheet('consent'); return; }
    void send({ type: 'autopilot:start' }).then(next => {
      if (next) notify(state.settings.simulationMode ? 'Practice trim started. Nothing real will happen.' : 'Trimming slowly. You can pause any time.', 'success');
    });
  };
  const acceptConsent = async () => {
    playActionClick();
    await send({ type: 'trim:consent' });
    setSheet(null);
    const next = await send({ type: 'autopilot:start' });
    if (next) notify('Trimming slowly. You can pause any time.', 'success');
  };
  const pauseTrim = async () => {
    playActionClick();
    await send({ type: 'autopilot:pause' });
    notify('Paused. Your queue is still here.', 'neutral');
  };

  const copyForAi = async () => {
    if (!review.length) return notify('Nothing is waiting for review.', 'neutral');
    try {
      await copyText(buildCurationPrompt(review, state.settings.ai.preset, state.settings.ai.customRules));
      setAiStep(2);
      setAiErrors([]);
      notify(`Copied ${Math.min(50, review.length)} profiles. Paste them into your AI.`, 'success');
    } catch (cause) {
      setAiErrors([cause instanceof Error ? cause.message : 'Copy was not allowed. Please allow clipboard access and try again.']);
    }
  };
  const applyAiReply = async () => {
    const parsed = extractAIVerdicts(aiText, new Set(review.map(account => account.handle)));
    setAiErrors(parsed.errors);
    if (!parsed.verdicts.length) return;
    const next = await send({ type: 'accounts:verdicts', verdicts: parsed.verdicts });
    if (next) {
      setAiStep(1);
      setAiText('');
      notify(`Added ${parsed.verdicts.length} suggestions. Review them before queueing.`, 'success');
    }
  };
  const approveSuggestions = async () => {
    playActionClick();
    const count = suggestions.length;
    await send({ type: 'autopilot:queue' });
    setTab('queue');
    notify(`Moved ${count} accounts to Queue.`, 'success');
  };
  const importBackup = async (file: File) => {
    try {
      const next = await send({ type: 'backup:replace', serialized: await file.text() });
      if (next) notify('Backup restored in Practice mode. Look it over before trimming.', 'success');
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'That backup could not be restored.', 'warning');
    }
    if (fileInput.current) fileInput.current.value = '';
  };

  const scanLabel = state.scan.status === 'scanning' ? 'Scanning' : state.accounts.length ? 'Scan more' : 'Scan my following';
  const sheetTitle = sheet === 'consent' ? 'Trimming starts slowly' : sheet === 'pace' ? "Today's pace" : 'Settings';

  return <div className="studio-shell">
    <header className="studio-header">
      <button className="brand-button" onClick={() => { setTab('review'); setFilter('to_review'); }} aria-label="Bonsai home"><Wordmark /></button>
      <div className="header-actions">
        <IconButton label="Settings" onClick={() => setSheet('settings')}><Settings2 size={16} /></IconButton>
      </div>
    </header>

    <div className="studio-status">
      <span className="status-count"><ScanSearch size={12} />{Math.max(0, state.accounts.length - mutuals)} scanned</span>
      <span className="status-mutuals"><LockKeyhole size={12} />{mutuals} mutuals locked</span>
      <button type="button" className="scan-more" disabled={busy || state.scan.status === 'scanning'} onClick={scanMore}>
        {state.scan.status === 'scanning' ? <LoaderCircle size={12} className="spin" /> : <ScanSearch size={12} />}{scanLabel}
      </button>
    </div>

    <Segmented className="tab-segments" label="Inbox" role="tablist">
      {([['review', 'Review', review.length], ['queue', 'Queue', queued.length], ['done', 'Done', done.length]] as const).map(([id, label, count]) => (
        <button key={id} type="button" role="tab" aria-selected={tab === id} aria-controls={`${id}-panel`} className={`seg-tab ${tab === id ? 'is-on' : ''}`} onClick={() => { playActionClick(); setTab(id); }}>
          {label} <span className="tab-count">{count}</span>
        </button>
      ))}
    </Segmented>

    <div id={`${tab}-panel`} className={`studio-content ${queued.length || running ? 'has-dock' : ''}`} role="tabpanel">
      {state.scan.error && <div className="inline-alert danger" role="alert">Scan stopped: {state.scan.error}</div>}
      {state.scan.status === 'scanning' && <div className="scan-progress"><span><LoaderCircle size={13} className="spin" />Looking through profiles already on this page...</span><ProgressBar value={Math.min(92, Math.max(8, state.accounts.length))} label="Scan progress" /></div>}
      {lockedOut && <div className="inline-alert danger" role="alert"><ShieldCheck size={14} /><span>{state.autopilot.lockReason || 'X slowed down, so Bonsai stopped.'} The safety pause lasts 24 hours.</span></div>}

      {tab === 'review' && <>
        <div className="filter-row">
          {([['to_review', `To review ${review.length}`], ['kept', `Kept ${kept.length}`], ['locked', `Locked ${locked.length}`]] as const).map(([id, label]) => (
            <button key={id} type="button" className={`filter-chip ${filter === id ? 'is-on' : ''}`} aria-pressed={filter === id} onClick={() => { playActionClick(); setFilter(id); }}>{label}</button>
          ))}
        </div>
        {filter === 'to_review' && review.length > 0 && <AiSortCard
          step={aiStep}
          text={aiText}
          errors={aiErrors}
          count={review.length}
          suggestions={suggestions.length}
          onCopy={() => void copyForAi()}
          onText={setAiText}
          onApply={() => void applyAiReply()}
          onApprove={() => void approveSuggestions()}
        />}
        <div className="search-field"><Search size={13} /><input aria-label="Search profiles" placeholder="Search profiles" value={search} onChange={event => setSearch(event.target.value)} /></div>
      </>}

      {tab === 'review' && filter === 'to_review' && !state.accounts.length ? (
        <EmptyGarden onFollowing={onFollowing} onOpenFollowing={() => void openFollowing()} onScan={() => void scan()} busy={busy} />
      ) : tab === 'review' && filter === 'to_review' && !review.length ? (
        <div className="empty-state"><EmptyGlyph /><h3>All caught up.</h3><p>{kept.length} kept, {queued.length} trimming slowly, {done.length} done.</p><button type="button" className="button button-secondary" onClick={scanMore}>Scan more</button></div>
      ) : activeList.length === 0 ? (
        <div className="empty-state"><EmptyGlyph /><h3>{query ? 'No matching profiles' : tab === 'queue' ? 'Nothing waiting.' : tab === 'done' ? 'Nothing trimmed yet.' : 'Nothing here yet.'}</h3><p>{query ? 'Try another search.' : tab === 'queue' ? 'Cut someone in Review to queue them.' : tab === 'done' ? 'Finished trims will stay here so you can find them again.' : 'Run a scan first.'}</p>{tab === 'queue' && <button type="button" className="button button-secondary" onClick={() => setTab('review')}>Back to Review</button>}</div>
      ) : (
        <div className="trim-list">
          {activeList.map(account => <AccountCard
            key={account.handle}
            account={account}
            onKeep={() => void triage(account, { verdict: 'keep' }, `Kept @${account.handle}.`)}
            onCut={() => void triage(account, { verdict: 'cut' }, `Moved @${account.handle} to Queue.`)}
            onLock={() => void triage(account, { whitelisted: !account.whitelisted }, account.whitelisted ? `Unlocked @${account.handle}.` : `Locked @${account.handle} so Bonsai never trims it.`)}
            onRestore={() => void restore(account)}
          />)}
        </div>
      )}
    </div>

    {toast && <div className={`studio-toast tone-${toast.tone}`} role="status">
      {toast.tone === 'success' ? <Check size={14} /> : toast.tone === 'warning' ? <ShieldCheck size={14} /> : <BonsaiMark size={15} />}
      <span>{toast.message}</span>
      {toast.undo && <button type="button" onClick={() => { toast.undo?.(); setToast(null); }}>Undo</button>}
      <button type="button" className="toast-close" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={12} /></button>
    </div>}

    {(queued.length > 0 || running) && <div className="live-dock">
      <button type="button" className="dock-info" onClick={() => setSheet('pace')}>
        {running ? <span className="dock-running">
          <span className="pulse-dot" />
          <span className="dock-copy">
            <strong>Trimming @{nextAccount?.handle ?? 'next'}</strong>
            <span>{state.autopilot.actionsToday}/{state.autopilot.dailyTarget} today · Next in {millis(secondsToNext)}</span>
          </span>
        </span> : <span className="dock-copy"><strong>{queued.length} {queued.length === 1 ? 'account' : 'accounts'} ready to trim</strong><span>{PACE[pace].label} pace · about {PACE[pace].perDay}/day</span></span>}
      </button>
      {running
        ? <button type="button" className="dock-button secondary" onClick={() => void pauseTrim()}><CirclePause size={13} />Pause</button>
        : <button type="button" className="dock-button primary" disabled={state.autopilot.actionsToday >= state.autopilot.dailyTarget} onClick={startTrim}><Play size={13} />{state.autopilot.actionsToday >= state.autopilot.dailyTarget ? 'Resting today' : 'Start trimming'}</button>}
    </div>}

    {sheet && <Sheet title={sheetTitle} onClose={() => setSheet(null)} description={sheet === 'consent' ? 'Three things worth knowing before the first real trim.' : sheet === 'pace' ? 'Slow and steady. You can change this any time.' : 'Everything stays on this device.'}>
      {sheet === 'consent' && <>
        <ul className="consent-list">
          <li><ShieldCheck size={16} /><div><strong>Human pace</strong><span>8 to 10 accounts an hour, with random breaks.</span></div></li>
          <li><CirclePause size={16} /><div><strong>Built in safety pause</strong><span>Stops for 24 hours if X ever slows down.</span></div></li>
          <li><ArrowRight size={16} /><div><strong>Always reversible</strong><span>Every trimmed account stays in Done. You can open it and follow again.</span></div></li>
        </ul>
        <button type="button" className="button button-primary full-width" onClick={() => void acceptConsent()}><Check size={14} />Got it, start trimming</button>
        <p className="settings-note center">By starting, you agree to trim your own X list responsibly.</p>
      </>}
      {sheet === 'pace' && <>
        <div className="pace-summary"><span>{state.autopilot.actionsToday} of about {state.autopilot.dailyTarget} today</span><span>{queued.length} queued</span></div>
        <ProgressBar value={pctToday} label="Daily limit used" />
        <Segmented className="pace-segments" label="Trimming pace">
          {(Object.keys(PACE) as Pace[]).map(id => <SegButton key={id} active={pace === id} onClick={() => changePace(id)}>{PACE[id].label} · {PACE[id].perDay}/day</SegButton>)}
        </Segmented>
        <p className="settings-note">{pace === 'safe' ? 'About 8 to 10 an hour' : 'About 5 to 6 an hour'}, with random breaks.</p>
      </>}
      {sheet === 'settings' && <>
        <section className="settings-section">
          <div className="settings-section-head"><ShieldCheck size={15} /><h4>How Bonsai trims</h4></div>
          <label className="setting-row"><span><strong>Practice mode</strong><small>Try every step with no real unfollows.</small></span><Switch label="Practice mode" checked={state.settings.simulationMode} onChange={() => { playActionClick(); void saveSettings({ simulationMode: !state.settings.simulationMode }); }} /></label>
          <label className="setting-row"><span><strong>Sounds</strong><small>A soft tick when you make a choice.</small></span><Switch label="Sounds" checked={soundOn} onChange={() => void toggleSound()} /></label>
          <div className="field-label">Pace</div>
          <Segmented className="pace-segments" label="Trimming pace">
            {(Object.keys(PACE) as Pace[]).map(id => <SegButton key={id} active={pace === id} onClick={() => changePace(id)}>{PACE[id].label} · {PACE[id].perDay}/day</SegButton>)}
          </Segmented>
          <div className="active-hours">
            <label>From<input aria-label="Active hours start" type="time" value={state.settings.activeStart} onChange={event => void saveSettings({ activeStart: event.target.value })} /></label>
            <span>to</span>
            <label>Until<input aria-label="Active hours end" type="time" value={state.settings.activeEnd} onChange={event => void saveSettings({ activeEnd: event.target.value })} /></label>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-head"><Sparkles size={15} /><h4>My taste</h4></div>
          <label className="field-label" htmlFor="taste">What I want to keep</label>
          <div className="select-wrap">
            <select id="taste" value={state.settings.ai.preset} onChange={event => void saveSettings({ ai: { ...state.settings.ai, preset: event.target.value as TastePreset } })}>
              <option value="ai-research">AI and research</option>
              <option value="builders">Builders and founders</option>
              <option value="custom">My own rules</option>
            </select>
            <ChevronDown size={13} />
          </div>
          {state.settings.ai.preset === 'custom' && <textarea className="text-input custom-rules" aria-label="My taste rules" placeholder="Keep original research, close friends, and people building tools I use..." value={state.settings.ai.customRules} onChange={event => void saveSettings({ ai: { ...state.settings.ai, customRules: event.target.value } })} />}
        </section>

        <ProviderPanel
          settings={state.settings.ai}
          accounts={review}
          notify={notify}
          onSave={async (ai: AISettings) => Boolean(await send({ type: 'settings:update', settings: { ...state.settings, ai } }))}
          onVerdicts={async verdicts => { await send({ type: 'accounts:verdicts', verdicts }); }}
        />

        <section className="settings-section">
          <div className="settings-section-head"><Download size={15} /><h4>Your data</h4></div>
          <div className="data-actions">
            <button type="button" className="button button-secondary" onClick={() => { download(createBackup(state), `bonsai-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json'); notify('Backup saved.', 'success'); }}><Download size={13} />Save a copy</button>
            <button type="button" className="button button-secondary" onClick={() => fileInput.current?.click()}><Upload size={13} />Restore a copy</button>
            <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={event => { const file = event.target.files?.[0]; if (file) void importBackup(file); }} />
            <button type="button" className="button button-secondary" disabled={!state.history.length} onClick={() => { download(historyToCsv(state.history), `bonsai-history-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8'); notify('History saved as a spreadsheet.', 'success'); }}><FileDown size={13} />Save history</button>
          </div>
          <p className="settings-note">{state.history.length} recorded actions. Your provider key is left out of backups unless you choose otherwise.</p>
        </section>

        <section className="settings-section license-section">
          <div className="settings-section-head"><LockKeyhole size={15} /><h4>Local by design</h4></div>
          <p className="settings-note">Profiles and decisions stay in this browser. There is no Bonsai server and no analytics.</p>
          <p className="settings-note">Bonsai is free to use under <a href="https://github.com/0xMashrafe/bonsai/blob/main/LICENSE.md" target="_blank" rel="noreferrer">FSL-1.1-MIT</a>. Version 0.1.0.</p>
        </section>
      </>}
    </Sheet>}
  </div>;
}

function AiSortCard({ step, text, errors, count, suggestions, onCopy, onText, onApply, onApprove }: {
  step: 1 | 2;
  text: string;
  errors: string[];
  count: number;
  suggestions: number;
  onCopy: () => void;
  onText: (value: string) => void;
  onApply: () => void;
  onApprove: () => void;
}) {
  if (suggestions > 0) {
    return <div className="ai-approve"><span>{suggestions} AI {suggestions === 1 ? 'suggestion' : 'suggestions'} ready</span><button type="button" onClick={onApprove}>Approve {suggestions} {suggestions === 1 ? 'cut' : 'cuts'}</button></div>;
  }
  return <section className="ai-card">
    <div className="ai-head"><span className="ai-symbol"><Sparkles size={14} /></span><div><strong>Sort {count} accounts with your AI</strong><span>Use ChatGPT, Claude, Gemini, or any chat you like.</span></div></div>
    {step === 1 ? <button type="button" className="button button-primary full-width" onClick={onCopy}><Copy size={13} />Copy my list for AI</button> : <>
      <p className="settings-note">Copied. Paste the reply from your AI below.</p>
      <textarea className="ai-textarea" aria-label="Paste your AI reply" placeholder="Paste your AI's reply here" value={text} onChange={event => onText(event.target.value)} />
      {errors.length > 0 && <div className="inline-alert danger" role="alert">{errors.map(error => <p key={error}>{error}</p>)}</div>}
      <div className="ai-card-actions">
        <button type="button" className="text-button" onClick={() => onText('')}><Clipboard size={12} />Clear</button>
        <button type="button" className="button button-primary" disabled={!text.trim()} onClick={onApply}><Check size={13} />Use suggestions</button>
      </div>
    </>}
  </section>;
}

function EmptyGarden({ onFollowing, onOpenFollowing, onScan, busy }: { onFollowing: boolean; onOpenFollowing: () => void; onScan: () => void; busy: boolean }) {
  return <div className="empty-garden">
    <div className="empty-orbit"><BonsaiMark size={42} /></div>
    <h3>Your following list is still unpruned.</h3>
    <p>Open your Following page and let Bonsai read the profiles X already loaded. Nothing leaves your browser.</p>
    <div className="empty-actions">
      {!onFollowing && <button type="button" className="button button-secondary" onClick={onOpenFollowing}><ArrowUpRight size={14} />Open my Following page</button>}
      <button type="button" className="button button-primary" disabled={busy || !onFollowing} onClick={onScan}><ScanSearch size={14} />Scan my following</button>
    </div>
    <span className="settings-note center"><LockKeyhole size={11} /> Mutuals stay locked. Practice mode is one tap away in Settings.</span>
  </div>;
}
