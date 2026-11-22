import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Bot, Check, ChevronDown, Clipboard, Copy, Download, LoaderCircle, Search, Settings2, ShieldAlert, Sparkles } from 'lucide-react';
import { buildCurationPrompt } from '../../../lib/ai-prompts';
import { ensureProviderPermission, PROVIDER_PRESETS, scoreWithByok } from '../../../lib/byok';
import { copyText } from '../../../lib/clipboard';
import { extractAIVerdicts } from '../../../lib/json-extractor';
import type { AISettings, Account, TastePreset } from '../../../lib/types';
import { AccountCard } from '../components/AccountCard';
import { Badge, EmptyGlyph, IconButton, Modal, ProgressBar, Switch } from '../components/ui';
import type { ViewProps } from '../view-types';

type Filter = 'all' | 'unscored' | 'cut' | 'unsure' | 'keep' | 'whitelisted' | 'zero' | 'no-bio';
const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'unscored', label: 'Unscored' }, { id: 'cut', label: 'Cut' },
  { id: 'unsure', label: 'Unsure' }, { id: 'keep', label: 'Keep' }, { id: 'whitelisted', label: 'Protected' },
  { id: 'zero', label: 'Zero Tweets' }, { id: 'no-bio', label: 'No Bio' },
];

export function CurateView({ state, send, setTab, notify, busy, isDemo, embedded }: ViewProps) {
  const Heading = embedded ? 'h2' : 'h1';
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(40);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteErrors, setPasteErrors] = useState<string[]>([]);
  const unscored = state.accounts.filter(account => account.verdict === 'unscored');
  const approvedCuts = state.accounts.filter(account => account.verdict === 'cut' && !account.whitelisted && !account.followsYou);
  const unsure = state.accounts.filter(account => account.verdict === 'unsure').length;

  const filtered = useMemo(() => state.accounts.filter(account => {
    if (filter === 'unscored' && account.verdict !== 'unscored') return false;
    if (filter === 'cut' && account.verdict !== 'cut') return false;
    if (filter === 'unsure' && account.verdict !== 'unsure') return false;
    if (filter === 'keep' && account.verdict !== 'keep') return false;
    if (filter === 'whitelisted' && !account.whitelisted) return false;
    if (filter === 'zero' && account.statusesCount !== 0) return false;
    if (filter === 'no-bio' && account.bio.trim()) return false;
    const query = search.trim().toLowerCase();
    return !query || `${account.handle} ${account.displayName} ${account.bio} ${account.aiReason ?? ''}`.toLowerCase().includes(query);
  }), [state.accounts, filter, search]);

  useEffect(() => {
    setVisibleCount(40);
    if (!filtered.some(account => account.handle === selected)) setSelected(filtered[0]?.handle ?? null);
  }, [filter, search, state.accounts, filtered, selected]);
  useEffect(() => {
    const openSettings = () => setSettingsOpen(true);
    window.addEventListener('bonsai:open-settings', openSettings);
    return () => window.removeEventListener('bonsai:open-settings', openSettings);
  }, []);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (pasteOpen || settingsOpen || /INPUT|TEXTAREA|SELECT/.test(target.tagName) || target.isContentEditable) return;
      const index = filtered.findIndex(account => account.handle === selected);
      if (event.key.toLowerCase() === 'j' || event.key === 'ArrowDown') {
        event.preventDefault(); const next = filtered[Math.min(filtered.length - 1, index + 1)];
        if (next) { setSelected(next.handle); if (index + 1 >= visibleCount) setVisibleCount(index + 2); }
      }
      if (event.key.toLowerCase() === 'k' || event.key === 'ArrowUp') {
        event.preventDefault(); const next = filtered[Math.max(0, index <= 0 ? 0 : index - 1)]; if (next) setSelected(next.handle);
      }
      const account = filtered[index];
      if (!account) return;
      const shortcuts: Record<string, Account['verdict']> = { '1': 'keep', '2': 'cut', x: 'cut' };
      if (shortcuts[event.key.toLowerCase()]) { event.preventDefault(); void send({ type: 'account:triage', handle: account.handle, verdict: shortcuts[event.key.toLowerCase()] }); }
      if (event.key.toLowerCase() === '3' || event.key.toLowerCase() === 'w') { event.preventDefault(); void send({ type: 'account:triage', handle: account.handle, whitelisted: !account.whitelisted }); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [filtered, selected, visibleCount, pasteOpen, settingsOpen, send]);
  useEffect(() => { if (selected) document.querySelector(`[data-handle="${selected}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [selected]);

  const copyBatch = async () => {
    if (!unscored.length) return notify('Every profile has already been scored.');
    await copyText(buildCurationPrompt(unscored, state.settings.ai.preset, state.settings.ai.customRules));
    notify(`Copied prompt + ${Math.min(50, unscored.length)} profiles. Paste it into any AI chat.`, 'success');
  };
  const applyPaste = async () => {
    const parsed = extractAIVerdicts(pasteText, new Set(state.accounts.map(account => account.handle)));
    setPasteErrors(parsed.errors);
    if (!parsed.verdicts.length) return;
    await send({ type: 'accounts:verdicts', verdicts: parsed.verdicts });
    setPasteOpen(false); setPasteText(''); setPasteErrors([]);
    notify(`Applied ${parsed.verdicts.length} verdict${parsed.verdicts.length === 1 ? '' : 's'}${parsed.unknownHandles.length ? ` · ${parsed.unknownHandles.length} unknown ignored` : ''}.`, 'success');
  };
  const bulkCut = async () => {
    const handles = filtered.filter(account => !account.whitelisted && !account.followsYou).map(account => account.handle);
    if (!handles.length) return notify('Every filtered account is protected.');
    await send({ type: 'accounts:bulk-triage', handles, verdict: 'cut' });
    notify(`Marked ${handles.length} profiles as Cut. Protected accounts were left alone.`);
  };
  const score = async (settings: AISettings, onProgress: (done: number, total: number) => void, signal: AbortSignal) => {
    const saved = await send({ type: 'settings:update', settings: { ...state.settings, ai: settings } });
    if (!saved) throw new Error('Provider settings could not be saved. Auto-scoring was not started.');
    await ensureProviderPermission(settings);
    const verdicts = await scoreWithByok({ accounts: unscored, settings, onProgress, signal });
    await send({ type: 'accounts:verdicts', verdicts });
    notify(`Auto-scored ${verdicts.length} profiles directly with ${PROVIDER_PRESETS[settings.provider].label}.`, 'success');
    return verdicts.length;
  };

  return <div className="view curate-view">
    <div className="view-heading"><div><Heading>Curate with intention</Heading><p>{state.accounts.length} profiles · {unscored.length} unscored</p></div><IconButton label="AI provider settings" onClick={() => setSettingsOpen(true)}><Settings2 size={18} /></IconButton></div>

    <section className="ai-bar panel-card">
      <div className="ai-bar-top"><span className="ai-symbol"><Sparkles size={16} /></span><div><h2>Your taste, any AI</h2><p>No subscription. No Bonsai AI server.</p></div></div>
      <label className="field-label" htmlFor="taste-preset">Curation taste</label>
      <div className="select-wrap"><select id="taste-preset" value={state.settings.ai.preset} onChange={event => void send({ type: 'settings:update', settings: { ...state.settings, ai: { ...state.settings.ai, preset: event.target.value as TastePreset } } })}><option value="ai-research">AI & Research Signal</option><option value="builders">Builders & Founders</option><option value="custom">Custom Taste Rules</option></select><ChevronDown size={14} /></div>
      {state.settings.ai.preset === 'custom' && <textarea className="custom-rules" aria-label="Custom taste rules" placeholder="Keep original research, close friends, and people building tools I use…" value={state.settings.ai.customRules} onChange={event => void send({ type: 'settings:update', settings: { ...state.settings, ai: { ...state.settings.ai, customRules: event.target.value } } })} />}
      <div className="ai-actions"><button className="button button-primary" disabled={!unscored.length} onClick={() => void copyBatch()}><Copy size={14} />Copy prompt + {Math.min(50, unscored.length)}</button><button className="button button-secondary" onClick={() => setPasteOpen(true)}><Clipboard size={14} />Paste AI JSON</button></div>
      <button className="byok-link" onClick={() => setSettingsOpen(true)} disabled={!unscored.length}><Bot size={13} />Or auto-score with your own API key<ArrowRight size={12} /></button>
    </section>

    <div className="filter-toolbar"><div className="search-field"><Search size={14} /><input aria-label="Search profiles" placeholder="Search profiles" value={search} onChange={event => setSearch(event.target.value)} /></div><span className="keyboard-hint">J K · 1 2 3</span></div>
    <div className="filter-scroll" aria-label="Profile filters">{filters.map(item => <button key={item.id} className={filter === item.id ? 'active' : ''} aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>{item.label}</button>)}</div>
    {(filter === 'zero' || filter === 'no-bio') && filtered.length > 0 && <div className="bulk-bar"><span>{filtered.length} in this bucket</span><button onClick={() => void bulkCut()}>Mark as Cut <ScissorsIcon /></button></div>}

    <div className="account-list">{filtered.slice(0, visibleCount).map(account => <AccountCard key={account.handle} account={account} selected={selected === account.handle} onSelect={() => setSelected(account.handle)} onVerdict={verdict => void send({ type: 'account:triage', handle: account.handle, verdict })} onWhitelist={() => void send({ type: 'account:triage', handle: account.handle, whitelisted: !account.whitelisted })} />)}</div>
    {!filtered.length && <div className="empty-state"><EmptyGlyph /><h3>{state.accounts.length ? 'No profiles in this view' : 'Nothing to curate yet'}</h3><p>{state.accounts.length ? 'Try another filter or clear your search.' : 'Run a read-only scan first. Your profiles will appear here.'}</p>{!state.accounts.length && <button className="text-button" onClick={() => setTab('scan')}>Go to Scan <ArrowRight size={13} /></button>}</div>}
    {visibleCount < filtered.length && <button className="load-more" onClick={() => setVisibleCount(count => count + 40)}>Show {Math.min(40, filtered.length - visibleCount)} more</button>}

    {!!approvedCuts.length && <div className="queue-dock">{unsure > 0 && <p><ShieldAlert size={12} />{unsure} unsure {unsure === 1 ? 'account' : 'accounts'} will not be queued.</p>}<button className="button button-primary" disabled={busy} onClick={async () => { await send({ type: 'autopilot:queue' }); setTab('autopilot'); }}>Queue {approvedCuts.length} approved {approvedCuts.length === 1 ? 'cut' : 'cuts'} for Autopilot<ArrowRight size={15} /></button></div>}

    {pasteOpen && <Modal title="Paste AI verdicts" description="Works with ChatGPT, Claude, Gemini, or any model. Markdown fences are okay." onClose={() => setPasteOpen(false)}>
      <label className="field-label" htmlFor="verdict-json">AI verdict JSON</label><textarea id="verdict-json" className="json-input" rows={9} value={pasteText} onChange={event => setPasteText(event.target.value)} placeholder={'[{"handle":"example","verdict":"keep","reason":"Original research"}]'} />
      {isDemo && <button className="sample-link" onClick={() => setPasteText(JSON.stringify([{ handle: 'nousresearch', verdict: 'keep', reason: 'Original research and open weights.' }, { handle: 'aidailyoverload', verdict: 'cut', reason: 'Engagement-bait AI tools threads.' }], null, 2))}>Use sample verdicts</button>}
      {pasteErrors.length > 0 && <div className="inline-alert danger">{pasteErrors.map(error => <p key={error}>{error}</p>)}</div>}
      <p className="field-help">Unknown handles and malformed rows are ignored. Nothing unfollows here.</p>
      <button className="button button-primary full-width" disabled={!pasteText.trim() || busy} onClick={() => void applyPaste()}><Check size={15} />Apply verdicts</button>
    </Modal>}
    {settingsOpen && <ProviderDrawer settings={state.settings.ai} onClose={() => setSettingsOpen(false)} onScore={score} onSave={async settings => { const saved = await send({ type: 'settings:update', settings: { ...state.settings, ai: settings } }); if (saved) notify('AI provider saved locally.', 'success'); }} />}
  </div>;
}

function ScissorsIcon() { return <span aria-hidden="true">✂</span>; }

function ProviderDrawer({ settings: initial, onClose, onSave, onScore }: { settings: AISettings; onClose: () => void; onSave: (settings: AISettings) => Promise<void>; onScore: (settings: AISettings, progress: (done: number, total: number) => void, signal: AbortSignal) => Promise<number> }) {
  const [form, setForm] = useState(initial);
  const [showKey, setShowKey] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null);
  const preset = PROVIDER_PRESETS[form.provider];
  const changeProvider = (provider: AISettings['provider']) => { const next = PROVIDER_PRESETS[provider]; setForm(current => ({ ...current, provider, endpoint: next.endpoint, model: next.model, apiKey: '' })); setError(''); };
  const run = async () => {
    if (preset.keyRequired && !form.apiKey.trim()) return setError('Add your API key, or choose Local Ollama.');
    if (!form.model.trim()) return setError('Add the model name your provider should use.');
    setRunning(true); setError(''); controller.current = new AbortController();
    try { await onScore(form, (done, total) => setProgress({ done, total }), controller.current.signal); onClose(); }
    catch (cause) { if (!(cause instanceof DOMException && cause.name === 'AbortError')) setError(cause instanceof Error ? cause.message : 'Auto-scoring failed.'); }
    finally { setRunning(false); controller.current = null; }
  };
  return <Modal title="AI provider" description="Direct browser-to-provider requests. Bonsai never proxies your key or profiles." onClose={onClose} drawer>
    <div className="provider-fields">
      <label className="field-label" htmlFor="provider">Provider</label><div className="select-wrap"><select id="provider" value={form.provider} disabled={running} onChange={event => changeProvider(event.target.value as AISettings['provider'])}>{Object.entries(PROVIDER_PRESETS).map(([id, item]) => <option value={id} key={id}>{item.label}</option>)}</select><ChevronDown size={14} /></div>
      <label className="field-label" htmlFor="endpoint">OpenAI-compatible endpoint</label><input id="endpoint" className="text-input mono" value={form.endpoint} disabled={running} onChange={event => setForm({ ...form, endpoint: event.target.value })} />
      <label className="field-label" htmlFor="model">Model</label><input id="model" className="text-input mono" value={form.model} disabled={running} onChange={event => setForm({ ...form, model: event.target.value })} placeholder="provider/model-name" />
      <div className="field-label-row"><label className="field-label" htmlFor="api-key">API key</label><span>Stored locally</span></div><div className="key-input"><input id="api-key" type={showKey ? 'text' : 'password'} autoComplete="off" value={form.apiKey} disabled={running} onChange={event => setForm({ ...form, apiKey: event.target.value })} placeholder={preset.keyRequired ? 'Paste your provider key' : 'Optional for Ollama'} /><button onClick={() => setShowKey(value => !value)} type="button">{showKey ? 'Hide' : 'Show'}</button></div>
      <p className="privacy-note">The selected provider receives the public profile fields in each batch. Your key is stored in <code>chrome.storage.local</code> and masked here.</p>
      {error && <div className="inline-alert danger">{error}</div>}
      {running && <div className="scoring-progress"><div><LoaderCircle size={14} className="spin" /><span>Scoring {progress.done}/{progress.total || '…'}</span></div><ProgressBar value={progress.total ? progress.done / progress.total * 100 : 5} label="AI scoring progress" /><button className="text-button" onClick={() => controller.current?.abort()}>Cancel</button></div>}
      <div className="provider-actions"><button className="button button-secondary" disabled={running} onClick={() => void onSave(form)}>Save locally</button><button className="button button-primary" disabled={running} onClick={() => void run()}>{running ? <LoaderCircle size={14} className="spin" /> : <Download size={14} />}Run auto-score</button></div>
    </div>
  </Modal>;
}
