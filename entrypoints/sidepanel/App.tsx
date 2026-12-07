import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, ArrowUpRight, Check, Clipboard, Copy, Download, FileDown,
  AlertTriangle, LoaderCircle, LockKeyhole, CirclePause, ScanSearch, Search, Settings2, ShieldCheck,
  Sparkles, Upload, X,
} from 'lucide-react';
import { getAccountSignals, needsYourEye, SIGNAL_LABELS, type AccountSignal } from '../../lib/account-signals';
import { buildCurationPrompt, TASTE_CHIPS } from '../../lib/ai-prompts';
import { createBackup, historyToCsv } from '../../lib/backup';
import { copyText } from '../../lib/clipboard';
import { extractAIVerdicts } from '../../lib/json-extractor';
import { isFollowingUrl } from '../../lib/page-utils';
import { paceEta } from '../../lib/pace';
import { BONSAI_VERSION } from '../../lib/version';
import { dayKey, getProgressSummary } from '../../lib/progress';
import { loadSoundPreference, playActionClick, setSoundMuted } from '../../lib/sound';
import type { AISettings, Account, AppState, ExtensionTab, SafetyPreset, TasteInterest } from '../../lib/types';
import { AccountCard } from './components/AccountCard';
import { AiMarks } from './components/AiMarks';
import { BonsaiMark, Wordmark } from './components/Brand';
import { CleaningLog } from './components/CleaningLog';
import { DitherGlow } from './components/DitherGlow';
import { ProgressStrip } from './components/ProgressStrip';
import { ProviderPanel } from './components/ProviderPanel';
import { ReportIssue } from './components/ReportIssue';
import { EmptyGlyph, IconButton, ProgressBar, SegButton, Segmented, Sheet, Switch } from './components/ui';
import { createExtensionDataSource, createMemoryDataSource, type StudioDataSource } from './studio-source';

type Filter = 'to_review' | 'kept' | 'locked' | 'needs-eye' | AccountSignal;
type SheetName = 'consent' | 'pace' | 'settings' | null;
type Toast = { message: string; tone: 'success' | 'warning' | 'neutral'; undo?: () => void };

const PACE = {
  safe: { label: 'Safe', perDay: 40, hourly: 9, preset: 'balanced' as SafetyPreset },
  gentle: { label: 'Extra Gentle', perDay: 25, hourly: 6, preset: 'ultra-safe' as SafetyPreset },
  custom: { label: 'Custom', perDay: 40, hourly: 10, preset: 'custom' as SafetyPreset },
} as const;
type Pace = keyof typeof PACE;
const SIGNALS: AccountSignal[] = ['follow-for-follow', 'zero-posts', 'no-bio', 'default-avatar'];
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
  const [customHourly, setCustomHourly] = useState(10);
  const [customDaily, setCustomDaily] = useState(40);
  const [searchOpen, setSearchOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [recentNew, setRecentNew] = useState<string[]>([]);
  const seenHandles = useRef<Set<string> | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((message: string, tone: Toast['tone'] = 'neutral', undo?: () => void, duration = 4200) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, tone, undo });
    toastTimer.current = setTimeout(() => setToast(null), duration);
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
  useEffect(() => { if (!state) return; setNoteDraft(state.settings.ai.customRules); }, [state?.settings.ai.customRules]);
  useEffect(() => {
    if (!state || state.settings.preset !== 'custom') return;
    setCustomHourly(state.settings.hourlyCap);
    setCustomDaily(state.settings.dailyTarget);
  }, [state?.settings.preset, state?.settings.hourlyCap, state?.settings.dailyTarget]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key !== '/' || target?.matches('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      setSearchOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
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

  // Remembers which handles arrived in the latest scan batch, so the panel can
  // show a quiet "new" note until the next scan or triage choice.
  useEffect(() => {
    if (!state) return;
    const handles = new Set(state.accounts.map(account => account.handle));
    const previous = seenHandles.current;
    seenHandles.current = handles;
    if (!previous) return;
    const added = [...handles].filter(handle => !previous.has(handle));
    if (added.length) setRecentNew(added);
  }, [state]);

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
    return <>
      <div className="studio-shell studio-loading"><BonsaiMark size={44} /><span className="loading-line" /><p>{error || 'Growing a quieter space...'}</p>{error && <div className="loading-actions"><button className="button button-secondary" onClick={() => location.reload()}>Try again</button><button className="button button-secondary" onClick={() => setReportOpen(true)}>Report an issue</button></div>}</div>
      {reportOpen && <ReportIssue activity={[]} onClose={() => setReportOpen(false)} notify={notify} />}
    </>;
  }

  const review = state.accounts.filter(account => account.status === 'to_review');
  const queued = state.accounts.filter(account => account.status === 'queued');
  const done = state.accounts.filter(account => account.status === 'done');
  const kept = state.accounts.filter(account => account.status === 'kept' && !account.whitelisted && !account.followsYou);
  const locked = state.accounts.filter(account => account.followsYou || account.whitelisted);
  const mutuals = state.accounts.filter(account => account.followsYou).length;
  const running = state.autopilot.status === 'running';
  const scanning = state.scan.status === 'scanning';
  const lockedOut = state.autopilot.lockedUntil !== null && state.autopilot.lockedUntil > now;
  const pace: Pace = state.settings.preset === 'ultra-safe' ? 'gentle' : state.settings.preset === 'custom' ? 'custom' : 'safe';
  const nextAccount = state.accounts.find(account => account.handle === queued[0]?.handle);
  const suggestions = review.filter(account => account.verdict === 'cut' && Boolean(account.aiReason));
  const safeSuggestions = suggestions.filter(account => !needsYourEye(account) && !account.followsYou && !account.whitelisted);
  const pctToday = state.autopilot.dailyTarget ? Math.min(100, state.autopilot.actionsToday / state.autopilot.dailyTarget * 100) : 0;
  const secondsToNext = state.autopilot.nextActionAt ? Math.max(0, Math.ceil((state.autopilot.nextActionAt - now) / 1000)) : 0;
  const eta = paceEta({ queueLength: queued.length, hourlyCap: state.settings.hourlyCap, dailyTarget: state.autopilot.dailyTarget || state.settings.dailyTarget, actionsToday: state.autopilot.actionsToday });
  const interests = state.settings.ai.interests ?? [];
  const signalCounts = Object.fromEntries(SIGNALS.map(signal => [signal, review.filter(account => getAccountSignals(account).includes(signal)).length])) as Record<AccountSignal, number>;
  const needsEyeCount = review.filter(needsYourEye).length;
  const filterOptions: { id: Filter; label: string; count: number }[] = [
    { id: 'to_review', label: 'To review', count: review.length },
    { id: 'kept', label: 'Kept', count: kept.length },
    { id: 'locked', label: 'Locked', count: locked.length },
    ...(needsEyeCount ? [{ id: 'needs-eye' as Filter, label: 'Needs your eye', count: needsEyeCount }] : []),
    ...SIGNALS.filter(signal => signalCounts[signal] > 0).map(signal => ({ id: signal as Filter, label: SIGNAL_LABELS[signal], count: signalCounts[signal] })),
  ];
  const activeFilter = filterOptions.some(option => option.id === filter) ? filter : 'to_review';

  const query = search.trim().toLowerCase();
  const matches = (account: Account) => !query || `${account.handle} ${account.displayName} ${account.bio} ${account.aiReason ?? ''}`.toLowerCase().includes(query);
  const flagged = (account: Account) => activeFilter === 'needs-eye' ? needsYourEye(account) : SIGNALS.includes(activeFilter as AccountSignal) ? getAccountSignals(account).includes(activeFilter as AccountSignal) : true;
  const reviewList = (activeFilter === 'kept' ? kept : activeFilter === 'locked' ? locked : activeFilter === 'to_review' ? review : review.filter(flagged)).filter(matches);
  const activeList = tab === 'review' ? reviewList : (tab === 'queue' ? queued : done).filter(matches);

  const triage = async (account: Account, patch: { verdict?: Account['verdict']; whitelisted?: boolean }, message: string) => {
    playActionClick();
    setRecentNew([]);
    const next = await send({ type: 'account:triage', handle: account.handle, ...patch });
    if (next) notify(message, 'success', () => { void send({ type: 'account:triage', handle: account.handle, whitelisted: false }); });
  };
  const restore = async (account: Account) => {
    playActionClick();
    setRecentNew([]);
    if (account.status === 'done') {
      const next = await send({ type: 'account:undo-trim', handle: account.handle });
      if (next) notify(`Undid @${account.handle}. Your cleaning log is updated.`, 'neutral');
      return;
    }
    await send({ type: 'account:triage', handle: account.handle, verdict: 'unscored', whitelisted: false });
    notify(`Moved @${account.handle} back to Review.`, 'neutral');
  };

  const scan = async () => {
    setRecentNew([]);
    const next = await send({ type: 'scan:start' });
    if (next) notify('Looking through the profiles X already loaded. This takes a moment.');
  };
  const openFollowing = async () => {
    await send({ type: 'following:open' });
    if (source.isDemo) setOnFollowing(true);
  };
  const stopScanNow = async () => {
    playActionClick();
    const next = await send({ type: 'scan:stop' });
    if (next) notify('Scan stopped. Your list is still here.', 'neutral');
  };
  const scanMore = () => {
    playActionClick();
    if (scanning) { void stopScanNow(); return; }
    if (onFollowing) void scan();
    else void openFollowing();
  };

  const saveSettings = (patch: Partial<AppState['settings']>) => send({ type: 'settings:update', settings: { ...state.settings, ...patch } });
  const changePace = (next: Pace) => {
    playActionClick();
    const config = PACE[next];
    if (next === 'custom') { void saveCustomPace(); return; }
    void saveSettings({ preset: config.preset, hourlyCap: config.hourly, dailyTarget: config.perDay }).then(result => {
      if (result?.autopilot.status !== 'running') notify(`${config.label} pace saved.`, 'success');
    });
  };
  const saveCustomPace = () => {
    const hourly = Math.min(20, Math.max(2, Math.round(customHourly) || 10));
    const daily = Math.min(100, Math.max(10, Math.round(customDaily) || 40, hourly));
    setCustomHourly(hourly);
    setCustomDaily(daily);
    return saveSettings({ preset: 'custom', hourlyCap: hourly, dailyTarget: daily }).then(result => {
      if (result?.autopilot.status !== 'running') notify('Custom pace saved.', 'success');
      return result;
    });
  };
  const toggleTaste = (id: TasteInterest) => {
    playActionClick();
    const next = interests.includes(id) ? interests.filter(item => item !== id) : [...interests, id];
    void saveSettings({ ai: { ...state.settings.ai, interests: next } });
  };
  const saveTasteNote = () => {
    if (noteDraft === state.settings.ai.customRules) return;
    void saveSettings({ ai: { ...state.settings.ai, customRules: noteDraft } });
  };
  const toggleSound = async () => {
    const next = !soundOn;
    setSoundOn(next);
    await setSoundMuted(!next);
    if (next) playActionClick();
  };

  const beginTrim = async () => {
    if (scanning) await send({ type: 'scan:stop' });
    const next = await send({ type: 'autopilot:start' });
    if (next) notify(state.settings.simulationMode ? 'Practice trim started. Nothing real will happen.' : 'Trimming slowly. You can pause any time.', 'success');
  };
  const startTrim = () => {
    playActionClick();
    if (!queued.length) return notify('Cut someone in Review first.', 'neutral');
    if (lockedOut) return notify('The safety pause is still active. Look over the warning before starting again.', 'warning');
    if (!state.settings.simulationMode && !state.settings.trimConsentAccepted) { setSheet('consent'); return; }
    void beginTrim();
  };
  const acceptConsent = async () => {
    playActionClick();
    await send({ type: 'trim:consent' });
    setSheet(null);
    await beginTrim();
  };
  const pauseTrim = async () => {
    playActionClick();
    await send({ type: 'autopilot:pause' });
    notify('Paused. Your queue is still here.', 'neutral');
  };

  const copyForAi = async () => {
    if (!review.length) return notify('Nothing is waiting for review.', 'neutral');
    try {
      await copyText(buildCurationPrompt(review, state.settings.ai.preset, noteDraft, interests));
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
    const handles = safeSuggestions.map(account => account.handle);
    if (!handles.length) return notify('Those suggestions need a closer look first.', 'neutral');
    const count = handles.length;
    const next = await send({ type: 'autopilot:queue', handles });
    if (!next) return;
    setTab('queue');
    notify(`Moved ${count} ${count === 1 ? 'account' : 'accounts'} to Queue.`, 'success', () => {
      void send({ type: 'accounts:unqueue', handles });
      setTab('review');
    }, 4000);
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

  const progress = getProgressSummary(state, dayKey(new Date()));
  const reviewMomentum = progress.totalScanned ? (progress.totalScanned - review.length) / progress.totalScanned * 100 : 0;
  const scanLabel = scanning ? `Stop scan · ${state.scan.found} found` : state.accounts.length ? 'Scan more' : 'Scan my following';
  const customWarning = customHourly > 12 || customDaily > 50;
  const sheetTitle = sheet === 'consent' ? 'Trimming starts slowly' : sheet === 'pace' ? "Today's pace" : 'Settings';
  const welcome = tab === 'review' && activeFilter === 'to_review' && !state.accounts.length;
  const dockVisible = queued.length > 0 || running;

  return <div className="studio-shell">
    <div className="studio-top">
      <div className="top-mist" aria-hidden="true"><DitherGlow mode="mist" pixel={3} /></div>
      <header className="studio-header">
        <button className="brand-button" onClick={() => { setTab('review'); setFilter('to_review'); }} aria-label="Bonsai home">
          <Wordmark />
          {state.settings.simulationMode && <span className="mode-pill">simulation</span>}
        </button>
        <div className="header-actions">
          <IconButton label="Settings" onClick={() => setSheet('settings')}><Settings2 size={16} /></IconButton>
        </div>
      </header>

      <div className="studio-status">
        <div className="status-line">
          <span className="status-count"><ScanSearch size={12} />{Math.max(0, state.accounts.length - mutuals)} scanned</span>
          <span className="status-sep" aria-hidden="true">·</span>
          <span className="status-mutuals"><LockKeyhole size={12} />{mutuals} mutuals locked</span>
          {!welcome && <button type="button" className="scan-more" disabled={busy && !scanning} onClick={scanMore}>
            {scanning ? <LoaderCircle size={12} className="spin" /> : <ScanSearch size={12} />}{scanLabel}
          </button>}
        </div>
        {recentNew.length > 0 && <div className="status-new-row"><span className="new-pill">+{recentNew.length} new</span></div>}
      </div>

      <Segmented className="tab-segments" label="Inbox" role="tablist">
        {([['review', 'Review', review.length], ['queue', 'Queue', queued.length], ['done', 'Done', done.length]] as const).map(([id, label, count]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} aria-controls={`${id}-panel`} className={`seg-tab ${tab === id ? 'is-on' : ''}`} onClick={() => { playActionClick(); setTab(id); }}>
            {label} <span className="tab-count">{count}</span>
          </button>
        ))}
      </Segmented>
    </div>

    <ProgressStrip summary={progress} doneCount={done.length} toReviewCount={review.length} />

    <div id={`${tab}-panel`} className={`studio-content ${dockVisible ? 'has-dock' : ''} ${welcome ? 'is-welcome' : ''}`} role="tabpanel">
      {state.scan.error && <div className="inline-alert danger" role="alert"><span>Scan stopped: {state.scan.error}</span><button type="button" className="text-button" onClick={() => setReportOpen(true)}>Report an issue</button></div>}
      {scanning && <div className="scan-progress"><span><LoaderCircle size={13} className="spin" />Looking through profiles already on this page. {state.scan.newCount} new, {state.scan.found} found.</span><ProgressBar value={Math.min(96, Math.max(6, state.scan.newCount * 2))} label="Scan progress" /></div>}
      {lockedOut && <div className="inline-alert danger" role="alert"><ShieldCheck size={14} /><span>{state.autopilot.lockReason || 'X slowed down, so Bonsai stopped.'} The safety pause lasts 24 hours.</span></div>}

      {tab === 'review' && !welcome && <>
        <div className="filter-header">
          <div className="filter-row">
            {filterOptions.map(option => (
              <button key={option.id} type="button" className={`filter-chip ${activeFilter === option.id ? 'is-on' : ''}`} aria-pressed={activeFilter === option.id} onClick={() => { playActionClick(); setFilter(option.id); }}>{option.label} {option.count}</button>
            ))}
            <button type="button" className={`filter-chip filter-search-toggle ${searchOpen ? 'is-on' : ''}`} aria-label="Search profiles" aria-expanded={searchOpen} onClick={() => setSearchOpen(open => !open)}><Search size={12} /></button>
          </div>
          {review.length > 0 && <div className="review-hairline" aria-hidden><span style={{ width: `${reviewMomentum}%` }} /></div>}
        </div>
        {searchOpen && <div className="search-field"><Search size={13} /><input autoFocus aria-label="Search profiles" placeholder="Search profiles" value={search} onChange={event => setSearch(event.target.value)} /><button type="button" className="text-button" onClick={() => { setSearch(''); setSearchOpen(false); }}><X size={12} />Clear</button></div>}
        <section className="taste-strip" aria-label="Taste chips">
          <div className="taste-chip-row">
            {TASTE_CHIPS.map(chip => <button key={chip.id} type="button" className={`taste-chip ${interests.includes(chip.id) ? 'is-on' : ''}`} aria-pressed={interests.includes(chip.id)} onClick={() => toggleTaste(chip.id)}>{chip.label}</button>)}
          </div>
          <label className="taste-note-label" htmlFor="taste-note">Anything specific to keep or cut?</label>
          <input id="taste-note" className="text-input taste-note" placeholder="Keep close friends, cut crypto threads..." value={noteDraft} onChange={event => setNoteDraft(event.target.value)} onBlur={saveTasteNote} />
        </section>
        {activeFilter === 'to_review' && review.length > 0 && <AiSortCard
          step={aiStep}
          text={aiText}
          errors={aiErrors}
          count={review.length}
          suggestions={safeSuggestions.length}
          allSuggestions={suggestions.length}
          onCopy={() => void copyForAi()}
          onText={setAiText}
          onApply={() => void applyAiReply()}
          onApprove={() => void approveSuggestions()}
        />}
      </>}

      {tab === 'done' && <CleaningLog summary={progress} />}

      {tab === 'review' && activeFilter === 'to_review' && !state.accounts.length ? (
        <EmptyGarden onFollowing={onFollowing} onOpenFollowing={() => void openFollowing()} onScan={() => void scan()} busy={busy} />
      ) : tab === 'review' && activeFilter === 'to_review' && !review.length ? (
        <div className="empty-state"><EmptyGlyph /><h3>All caught up.</h3><p>{kept.length} kept, {queued.length} trimming slowly, {done.length} done.</p><button type="button" className="button button-secondary" onClick={scanMore}>Scan more</button></div>
      ) : activeList.length === 0 ? (
        <div className="empty-state"><EmptyGlyph /><h3>{query ? 'No matching profiles' : tab === 'queue' ? 'Nothing waiting.' : tab === 'done' ? 'Nothing trimmed yet.' : 'Nothing here yet.'}</h3><p>{query ? 'Try another search.' : tab === 'queue' ? 'Cut someone in Review to queue them.' : tab === 'done' ? 'Finished trims will stay here so you can find them again.' : 'Run a scan first.'}</p>{tab === 'queue' && <button type="button" className="button button-secondary" onClick={() => setTab('review')}>Back to Review</button>}</div>
      ) : (
        <div className="trim-list">
          {activeList.map(account => <AccountCard
            key={account.handle}
            account={account}
            isNew={recentNew.includes(account.handle)}
            onKeep={() => void triage(account, { verdict: 'keep' }, `Kept @${account.handle}.`)}
            onCut={() => void triage(account, { verdict: 'cut' }, `Moved @${account.handle} to Queue.`)}
            onLock={() => void triage(account, { whitelisted: !account.whitelisted }, account.whitelisted ? `Unlocked @${account.handle}.` : `Locked @${account.handle} so Bonsai never trims it.`)}
            onRestore={() => void restore(account)}
          />)}
        </div>
      )}
    </div>

    {toast && <div className={`studio-toast tone-${toast.tone} ${dockVisible ? 'is-above-dock' : ''}`} role="status">
      {toast.tone === 'success' ? <Check size={14} /> : toast.tone === 'warning' ? <ShieldCheck size={14} /> : <BonsaiMark size={15} />}
      <span>{toast.message}</span>
      {toast.undo && <button type="button" onClick={() => { toast.undo?.(); setToast(null); }}>Undo</button>}
      <button type="button" className="toast-close" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={12} /></button>
    </div>}

    {dockVisible && <div className="live-dock">
      <button type="button" className="dock-info" onClick={() => setSheet('pace')}>
        {running ? <span className="dock-running">
          <span className="pulse-dot" />
          <span className="dock-copy">
            <strong>Trimming @{nextAccount?.handle ?? 'next'}</strong>
            <span>{state.autopilot.actionsToday}/{state.autopilot.dailyTarget} today · Next in {millis(secondsToNext)}</span>
          </span>
        </span> : <span className="dock-copy"><strong>{queued.length} {queued.length === 1 ? 'account' : 'accounts'} ready to trim</strong><span>{PACE[pace].label} pace · {eta}</span></span>}
      </button>
      {running
        ? <button type="button" className="dock-button secondary" onClick={() => void pauseTrim()}><span className="dock-glyph" aria-hidden="true">⏸</span>Pause</button>
        : <button type="button" className="dock-button primary" disabled={state.autopilot.actionsToday >= state.autopilot.dailyTarget} onClick={startTrim}><span className="dock-glyph" aria-hidden="true">▷</span>{state.autopilot.actionsToday >= state.autopilot.dailyTarget ? 'Resting today' : 'Start trimming'}</button>}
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
          {(Object.keys(PACE) as Pace[]).map(id => <SegButton key={id} active={pace === id} onClick={() => changePace(id)}>{PACE[id].label} · {id === 'custom' ? state.settings.dailyTarget : PACE[id].perDay}/day</SegButton>)}
        </Segmented>
        {pace === 'custom' && <div className="custom-pace">
          <label>Each hour<input aria-label="Each hour" type="number" min={2} max={20} value={customHourly} onChange={event => setCustomHourly(Number(event.target.value))} onBlur={() => void saveCustomPace()} /></label>
          <label>Each day<input aria-label="Each day" type="number" min={Math.max(10, customHourly)} max={100} value={customDaily} onChange={event => setCustomDaily(Number(event.target.value))} onBlur={() => void saveCustomPace()} /></label>
        </div>}
        {customWarning && <p className="inline-alert warning" role="status"><ShieldCheck size={13} />X may notice a faster pace. Slower is safer.</p>}
        <p className="settings-note">{pace === 'custom' ? `Up to ${customHourly} an hour and ${customDaily} a day, with random breaks.` : pace === 'safe' ? 'About 8 to 10 an hour' : 'About 5 to 6 an hour'}, with random breaks.</p>
      </>}
      {sheet === 'settings' && <>
        <section className="settings-section">
          <div className="settings-section-head"><ShieldCheck size={15} /><h4>How Bonsai trims</h4></div>
          <label className="setting-row"><span><strong>Practice mode</strong><small>Try every step with no real unfollows.</small></span><Switch label="Practice mode" checked={state.settings.simulationMode} onChange={() => { playActionClick(); void saveSettings({ simulationMode: !state.settings.simulationMode }); }} /></label>
          <label className="setting-row"><span><strong>Sounds</strong><small>A soft tick when you make a choice.</small></span><Switch label="Sounds" checked={soundOn} onChange={() => void toggleSound()} /></label>
          <div className="field-label">Pace</div>
          <Segmented className="pace-segments" label="Trimming pace">
            {(Object.keys(PACE) as Pace[]).map(id => <SegButton key={id} active={pace === id} onClick={() => changePace(id)}>{PACE[id].label} · {id === 'custom' ? state.settings.dailyTarget : PACE[id].perDay}/day</SegButton>)}
          </Segmented>
          {pace === 'custom' && <div className="custom-pace">
            <label>Each hour<input aria-label="Each hour" type="number" min={2} max={20} value={customHourly} onChange={event => setCustomHourly(Number(event.target.value))} onBlur={() => void saveCustomPace()} /></label>
            <label>Each day<input aria-label="Each day" type="number" min={Math.max(10, customHourly)} max={100} value={customDaily} onChange={event => setCustomDaily(Number(event.target.value))} onBlur={() => void saveCustomPace()} /></label>
          </div>}
          {customWarning && <p className="inline-alert warning" role="status"><ShieldCheck size={13} />X may notice a faster pace. Slower is safer.</p>}
          <div className="active-hours">
            <label>From<input aria-label="Active hours start" type="time" value={state.settings.activeStart} onChange={event => void saveSettings({ activeStart: event.target.value })} /></label>
            <span>to</span>
            <label>Until<input aria-label="Active hours end" type="time" value={state.settings.activeEnd} onChange={event => void saveSettings({ activeEnd: event.target.value })} /></label>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-head"><Sparkles size={15} /><h4>My taste</h4></div>
          <div className="field-label">What I want to keep</div>
          <div className="taste-chip-row">
            {TASTE_CHIPS.map(chip => <button key={chip.id} type="button" className={`taste-chip ${interests.includes(chip.id) ? 'is-on' : ''}`} aria-pressed={interests.includes(chip.id)} onClick={() => toggleTaste(chip.id)}>{chip.label}</button>)}
          </div>
          <label className="field-label" htmlFor="settings-taste-note">Anything specific to keep or cut?</label>
          <input id="settings-taste-note" className="text-input" placeholder="Keep close friends, cut crypto threads..." value={noteDraft} onChange={event => setNoteDraft(event.target.value)} onBlur={saveTasteNote} />
        </section>

        <details className="settings-advanced">
          <summary>Direct AI API (optional · most people skip this)</summary>
          <ProviderPanel
            settings={state.settings.ai}
            accounts={review}
            notify={notify}
            onSave={async (ai: AISettings) => Boolean(await send({ type: 'settings:update', settings: { ...state.settings, ai } }))}
            onVerdicts={async verdicts => { await send({ type: 'accounts:verdicts', verdicts }); }}
          />
        </details>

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

        <section className="settings-section">
          <div className="settings-section-head"><AlertTriangle size={15} /><h4>Need help?</h4></div>
          <p className="settings-note">You choose what to share. The exact text is shown before anything is sent.</p>
          <button type="button" className="button button-secondary" onClick={() => { playActionClick(); setReportOpen(true); }}>Report an issue</button>
        </section>

        <section className="settings-section license-section">
          <div className="settings-section-head"><LockKeyhole size={15} /><h4>Local by design</h4></div>
          <p className="settings-note">Profiles and decisions stay in this browser. There is no Bonsai server and no analytics.</p>
          <p className="settings-note">Bonsai is free to use under <a href="https://github.com/0xMashrafe/bonsai/blob/main/LICENSE.md" target="_blank" rel="noreferrer">FSL-1.1-MIT</a>. Version {BONSAI_VERSION}.</p>
        </section>
      </>}
    </Sheet>}
    {reportOpen && <ReportIssue activity={state.activity} onClose={() => setReportOpen(false)} notify={notify} />}
  </div>;
}

function AiSortCard({ step, text, errors, count, suggestions, allSuggestions, onCopy, onText, onApply, onApprove }: {
  step: 1 | 2;
  text: string;
  errors: string[];
  count: number;
  suggestions: number;
  allSuggestions: number;
  onCopy: () => void;
  onText: (value: string) => void;
  onApply: () => void;
  onApprove: () => void;
}) {
  if (suggestions > 0) {
    return <div className="ai-approve"><span>{suggestions} safe {suggestions === 1 ? 'cut' : 'cuts'} ready{allSuggestions > suggestions ? `, ${allSuggestions - suggestions} need a look` : ''}</span><button type="button" onClick={onApprove}>Approve {suggestions} safe {suggestions === 1 ? 'cut' : 'cuts'}</button></div>;
  }
  if (allSuggestions > 0) {
    return <div className="ai-approve"><span>{allSuggestions} AI {allSuggestions === 1 ? 'suggestion' : 'suggestions'} ready. None are safe to approve without a look.</span></div>;
  }
  return <section className="ai-card">
    <div className="ai-head"><span className="ai-marks"><AiMarks /></span><div><strong>Sort {count} accounts with your AI</strong><span>Use ChatGPT, Claude, Gemini, or any chat you like.</span></div></div>
    {step === 1 ? <button type="button" className="button ai-copy full-width" onClick={onCopy}><Copy size={13} />Copy my list for AI</button> : <>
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
    <div className="empty-glow">
      <DitherGlow mode="glow" pixel={3} className="empty-glow-field" />
      <span className="empty-mark"><BonsaiMark size={40} /></span>
    </div>
    <h3 className="empty-title"><span>keep the voices that matter.</span><span>quietly trim the rest.</span></h3>
    {!onFollowing && <button type="button" className="button button-secondary empty-open" onClick={() => { playActionClick(); onOpenFollowing(); }}><ArrowUpRight size={14} />Open my Following page</button>}
    <button type="button" className="button empty-primary" disabled={busy || !onFollowing} onClick={() => { playActionClick(); onScan(); }}><ScanSearch size={14} />Scan my X following</button>
    <p className="empty-caption">Runs only in your browser · slow human pace (~40/day) · mutuals stay locked.</p>
  </div>;
}
