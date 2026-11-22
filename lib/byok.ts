import { buildCurationPrompt } from './ai-prompts';
import { extractAIVerdicts } from './json-extractor';
import type { Account, AISettings, AIVerdict } from './types';

export interface ScoreOptions {
  accounts: Account[];
  settings: AISettings;
  fetcher?: typeof fetch;
  onProgress?: (complete: number, total: number) => void;
  signal?: AbortSignal;
}

export const PROVIDER_PRESETS = {
  openrouter: { label: 'OpenRouter', endpoint: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4.1-mini', origin: 'https://openrouter.ai/*', keyRequired: true },
  openai: { label: 'OpenAI', endpoint: 'https://api.openai.com/v1', model: 'gpt-4.1-mini', origin: 'https://api.openai.com/*', keyRequired: true },
  gemini: { label: 'Gemini · OpenAI compatible', endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.5-flash', origin: 'https://generativelanguage.googleapis.com/*', keyRequired: true },
  ollama: { label: 'Local Ollama', endpoint: 'http://localhost:11434/v1', model: 'qwen3:8b', origin: 'http://localhost/*', keyRequired: false },
} as const;

export function providerPermissionOrigin(settings: AISettings): string {
  const origin = new URL(settings.endpoint).origin;
  if (!['https://openrouter.ai', 'https://api.openai.com', 'https://generativelanguage.googleapis.com', 'http://localhost', 'http://127.0.0.1'].some(allowed => origin === allowed || origin.startsWith(`${allowed}:`))) {
    throw new Error('Choose an allowed provider endpoint. Custom origins are not requested.');
  }
  return `${origin}/*`;
}

export async function ensureProviderPermission(settings: AISettings): Promise<void> {
  if (!globalThis.chrome?.permissions) return;
  const origin = providerPermissionOrigin(settings);
  const granted = await chrome.permissions.contains({ origins: [origin] });
  if (!granted && !(await chrome.permissions.request({ origins: [origin] }))) {
    throw new Error('Provider access was not granted. Auto-scoring was not started.');
  }
}

function chatEndpoint(endpoint: string): string {
  const clean = endpoint.replace(/\/$/, '');
  return clean.endsWith('/chat/completions') ? clean : `${clean}/chat/completions`;
}

function providerContent(payload: unknown): string {
  const content = (payload as { choices?: { message?: { content?: unknown } }[] })?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map(part => typeof part === 'object' && part && 'text' in part ? String(part.text) : '').join('');
  throw new Error('Provider returned no chat completion content.');
}

/** OpenAI-compatible browser request, with no Bonsai server or hidden proxy. */
export async function scoreWithByok({ accounts, settings, fetcher = fetch, onProgress, signal }: ScoreOptions): Promise<AIVerdict[]> {
  providerPermissionOrigin(settings);
  const all: AIVerdict[] = [];
  onProgress?.(0, accounts.length);
  for (let start = 0; start < accounts.length; start += 40) {
    if (signal?.aborted) throw new DOMException('Auto-scoring cancelled.', 'AbortError');
    const chunk = accounts.slice(start, start + 40);
    const prompt = buildCurationPrompt(chunk, settings.preset, settings.customRules);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (settings.apiKey) headers.Authorization = `Bearer ${settings.apiKey}`;
    const response = await fetcher(chatEndpoint(settings.endpoint), {
      method: 'POST', headers, credentials: 'omit', signal,
      body: JSON.stringify({ model: settings.model, temperature: 0.2, messages: [
        { role: 'system', content: 'You classify public profiles into keep, cut, or unsure. Return strict JSON only.' },
        { role: 'user', content: prompt },
      ] }),
    });
    const payload = await response.json().catch(() => ({})) as { error?: { message?: string } | string };
    if (!response.ok) {
      const detail = typeof payload.error === 'string' ? payload.error : payload.error?.message;
      throw new Error(detail || `${PROVIDER_PRESETS[settings.provider].label} returned HTTP ${response.status}.`);
    }
    const parsed = extractAIVerdicts(providerContent(payload), new Set(chunk.map(account => account.handle)));
    if (!parsed.verdicts.length) throw new Error(parsed.errors[0] || 'Provider returned no usable verdicts for this batch.');
    all.push(...parsed.verdicts);
    onProgress?.(Math.min(start + chunk.length, accounts.length), accounts.length);
  }
  return all;
}
