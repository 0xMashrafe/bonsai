import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FlaskConical, History, LockKeyhole, ScanSearch, Settings2, ShieldAlert, SlidersHorizontal, TimerReset } from 'lucide-react';
import type { ExtensionMessage } from '../../lib/messages';
import { isFollowingUrl } from '../../lib/page-utils';
import type { AppState, ExtensionTab } from '../../lib/types';
import { BonsaiMark, Wordmark } from './components/Brand';
import { Onboarding } from './components/Onboarding';
import { Badge, IconButton } from './components/ui';
import { createExtensionDataSource, createMemoryDataSource, type StudioDataSource } from './studio-source';
import type { ViewProps } from './view-types';
import { AutopilotView } from './views/AutopilotView';
import { CurateView } from './views/CurateView';
import { HistoryView } from './views/HistoryView';
import { ScanView } from './views/ScanView';

const navigation = [
  { id: 'scan' as const, label: 'Scan', icon: ScanSearch },
  { id: 'curate' as const, label: 'Curate', icon: SlidersHorizontal },
  { id: 'autopilot' as const, label: 'Autopilot', icon: TimerReset },
  { id: 'history' as const, label: 'History', icon: History },
];

export function App({ source: injectedSource, demo = false, embedded = false }: { source?: StudioDataSource; demo?: boolean; embedded?: boolean }) {
  const source = useMemo(() => injectedSource ?? (demo ? createMemoryDataSource() : createExtensionDataSource()), [injectedSource, demo]);
  const [state, setState] = useState<AppState | null>(null);
  const [tab, setTab] = useState<ExtensionTab>('scan');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'warning' | 'neutral' } | null>(null);
  const [onFollowing, setOnFollowing] = useState(source.isDemo);

  const notify = useCallback((message: string, tone: 'success' | 'warning' | 'neutral' = 'neutral') => setToast({ message, tone }), []);
  useEffect(() => {
    let mounted = true;
    source.load().then(next => { if (mounted) { setState(next); setError(''); } }).catch(cause => { if (mounted) setError(cause instanceof Error ? cause.message : 'Could not load Bonsai.'); });
    const unsubscribe = source.subscribe(next => { if (mounted) setState(next); });
    return () => { mounted = false; unsubscribe(); };
  }, [source]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4800);
    return () => clearTimeout(timer);
  }, [toast]);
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

  const send = useCallback(async (message: ExtensionMessage): Promise<AppState | undefined> => {
    setBusy(true);
    try {
      const next = await source.send(message);
      setState(next);
      setError('');
      return next;
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : 'Bonsai could not complete that action.';
      notify(text, 'warning');
      return undefined;
    } finally { setBusy(false); }
  }, [source, notify]);

  const scan = async () => {
    const next = await send({ type: 'scan:start' });
    if (next) notify('Read-only scan started. Bonsai will stop after 10 quiet scrolls.');
  };
  const openFollowing = async () => {
    await send({ type: 'following:open' });
    if (source.isDemo) setOnFollowing(true);
  };
  const onboardingNext = async () => {
    if (!state) return;
    if (!state.onboarding.visitedFollowing) {
      if (onFollowing) { setTab('scan'); await scan(); }
      else { await openFollowing(); setTab('scan'); }
    } else if (!state.onboarding.scanned) { setTab('scan'); await scan(); }
    else if (!state.onboarding.curated) setTab('curate');
    else setTab('autopilot');
  };

  if (!state) return <div className="studio-shell studio-loading"><BonsaiMark size={48} /><span className="loading-line" /><p>{error || 'Growing a quieter space…'}</p>{error && <button className="button button-secondary" onClick={() => location.reload()}>Try again</button>}</div>;
  const viewProps: ViewProps = { state, send, setTab, notify, busy, isDemo: source.isDemo, embedded };
  return <div className={`studio-shell ${source.isDemo ? 'is-demo' : ''}`}>
    <header className="studio-header">
      <button className="brand-button" title="Go to Scan" onClick={() => setTab('scan')}><Wordmark /><span>feed studio</span></button>
      <div className="header-actions">{source.isDemo ? <Badge tone="unsure">Demo</Badge> : <span className="local-badge" title="No backend, analytics, or telemetry"><LockKeyhole size={11} />Local</span>}<button className={`mode-pill ${state.settings.dryRun ? 'dry' : 'live'}`} onClick={() => setTab('autopilot')} title="Review execution mode">{state.settings.dryRun ? <FlaskConical size={12} /> : <ShieldAlert size={12} />}{state.settings.dryRun ? 'Dry Run' : 'Live'}</button><IconButton label="AI provider settings" onClick={() => { setTab('curate'); setTimeout(() => window.dispatchEvent(new Event('bonsai:open-settings')), 0); }}><Settings2 size={16} /></IconButton></div>
    </header>
    <div id={`${tab}-panel`} className="studio-content" role="tabpanel">
      <Onboarding state={state.onboarding} onDismiss={() => void send({ type: 'onboarding:dismiss' })} onNext={() => void onboardingNext()} />
      {tab === 'scan' && <ScanView {...viewProps} onFollowing={onFollowing} onScan={() => void scan()} onOpenFollowing={() => void openFollowing()} />}
      {tab === 'curate' && <CurateView {...viewProps} />}
      {tab === 'autopilot' && <AutopilotView {...viewProps} />}
      {tab === 'history' && <HistoryView {...viewProps} />}
    </div>
    <nav className="studio-nav" aria-label="Studio" role="tablist">{navigation.map(item => {
      const Icon = item.icon;
      const badge = item.id === 'curate' ? state.accounts.filter(account => account.verdict === 'unscored').length : item.id === 'autopilot' ? state.autopilot.queue.length : 0;
      return <button key={item.id} role="tab" aria-selected={tab === item.id} aria-controls={`${item.id}-panel`} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)}><span className="nav-icon"><Icon size={18} strokeWidth={tab === item.id ? 2 : 1.6} />{badge > 0 && <i>{badge > 99 ? '99+' : badge}</i>}</span><span>{item.label}</span></button>;
    })}</nav>
    <div className="sr-only" aria-live="polite">{state.autopilot.status === 'locked' ? 'Safety circuit open. Autopilot locked.' : ''}</div>
    {toast && <div className={`studio-toast tone-${toast.tone}`} role="status">{toast.tone === 'success' ? <CheckCircle2 size={15} /> : toast.tone === 'warning' ? <ShieldAlert size={15} /> : <BonsaiMark size={16} />}<span>{toast.message}</span><button aria-label="Dismiss notification" onClick={() => setToast(null)}>×</button></div>}
  </div>;
}
