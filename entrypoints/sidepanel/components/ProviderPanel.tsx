import { useRef, useState } from 'react';
import { ChevronDown, LoaderCircle, Sparkles } from 'lucide-react';
import { ensureProviderPermission, PROVIDER_PRESETS, scoreWithByok } from '../../../lib/byok';
import type { Account, AISettings, AIVerdict } from '../../../lib/types';
import { ProgressBar } from './ui';

export function ProviderPanel({ settings, accounts, onSave, onVerdicts, notify }: {
  settings: AISettings;
  accounts: Account[];
  onSave: (settings: AISettings) => Promise<boolean>;
  onVerdicts: (verdicts: AIVerdict[]) => Promise<void>;
  notify: (message: string, tone?: 'success' | 'warning' | 'neutral') => void;
}) {
  const [form, setForm] = useState(settings);
  const [showKey, setShowKey] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null);
  const preset = PROVIDER_PRESETS[form.provider];

  const changeProvider = (provider: AISettings['provider']) => {
    const next = PROVIDER_PRESETS[provider];
    setForm(current => ({ ...current, provider, endpoint: next.endpoint, model: next.model, apiKey: '' }));
    setError('');
  };

  const save = async () => {
    const saved = await onSave(form);
    if (saved) notify('Your AI provider is saved on this device.', 'success');
  };

  const run = async () => {
    if (preset.keyRequired && !form.apiKey.trim()) return setError('Add your provider key, or choose Local Ollama.');
    if (!form.model.trim()) return setError('Add the model name your provider should use.');
    if (!accounts.length) return setError('There is nothing waiting for a suggestion.');
    setRunning(true);
    setError('');
    controller.current = new AbortController();
    try {
      const saved = await onSave(form);
      if (!saved) throw new Error('Your provider settings could not be saved.');
      await ensureProviderPermission(form);
      const verdicts = await scoreWithByok({
        accounts,
        settings: form,
        signal: controller.current.signal,
        onProgress: (done, total) => setProgress({ done, total }),
      });
      await onVerdicts(verdicts);
      notify(`Added ${verdicts.length} suggestions with ${PROVIDER_PRESETS[form.provider].label}.`, 'success');
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) {
        setError(cause instanceof Error ? cause.message : 'Sorting with your provider did not finish.');
      }
    } finally {
      setRunning(false);
      controller.current = null;
    }
  };

  return <section className="settings-section">
    <div className="settings-section-head"><Sparkles size={15} /><h4>Sort with my own AI key</h4></div>
    <p className="settings-note">Optional. Your browser talks to the provider you choose. Bonsai never sees your key or profiles.</p>
    <label className="field-label" htmlFor="provider">Provider</label>
    <div className="select-wrap">
      <select id="provider" value={form.provider} disabled={running} onChange={event => changeProvider(event.target.value as AISettings['provider'])}>
        {Object.entries(PROVIDER_PRESETS).map(([id, item]) => <option value={id} key={id}>{item.label}</option>)}
      </select>
      <ChevronDown size={13} />
    </div>
    <label className="field-label" htmlFor="model">Model</label>
    <input id="model" className="text-input mono" value={form.model} disabled={running} onChange={event => setForm({ ...form, model: event.target.value })} placeholder="provider/model-name" />
    <div className="field-label-row"><label className="field-label" htmlFor="provider-key">Provider key</label><span>Stored on this device</span></div>
    <div className="key-input">
      <input id="provider-key" type={showKey ? 'text' : 'password'} autoComplete="off" value={form.apiKey} disabled={running} onChange={event => setForm({ ...form, apiKey: event.target.value })} placeholder={preset.keyRequired ? 'Paste your provider key' : 'Not needed for Ollama'} />
      <button type="button" onClick={() => setShowKey(value => !value)}>{showKey ? 'Hide' : 'Show'}</button>
    </div>
    {error && <div className="inline-alert danger" role="alert">{error}</div>}
    {running && <div className="scoring-progress">
      <div><LoaderCircle size={13} className="spin" /><span>Sorting {progress.done}/{progress.total || '...'}</span></div>
      <ProgressBar value={progress.total ? progress.done / progress.total * 100 : 5} label="Sorting progress" />
      <button type="button" className="text-button" onClick={() => controller.current?.abort()}>Cancel</button>
    </div>}
    <div className="settings-actions">
      <button type="button" className="button button-secondary" disabled={running} onClick={() => void save()}>Save</button>
      <button type="button" className="button button-primary" disabled={running || !accounts.length} onClick={() => void run()}>{running ? <LoaderCircle size={13} className="spin" /> : <Sparkles size={13} />}Sort {accounts.length}</button>
    </div>
  </section>;
}
