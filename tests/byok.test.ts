import { describe, expect, it, vi } from 'vitest';
import { scoreWithByok } from '../lib/byok';
import type { TasteInterest } from '../lib/types';
import { Account } from './fixtures';

const accounts = Array.from({ length: 41 }, (_, index) => ({ ...Account, id: String(index), handle: `user${index}` }));

describe('BYOK auto-scoring', () => {
  it('runs sequential batches of at most 40 and tolerates fenced provider JSON', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: '```json\n' + JSON.stringify(Array.from({ length: 40 }, (_, i) => ({ handle: `user${i}`, verdict: 'keep', reason: 'Builder' }))) + '\n```' } }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify([{ handle: 'user40', verdict: 'unsure', reason: 'Ambiguous' }]) } }] }), { status: 200 }));
    const progress = vi.fn();
    const result = await scoreWithByok({
      accounts, settings: AccountSettings(), fetcher, onProgress: progress, signal: new AbortController().signal,
    });
    expect(result).toHaveLength(41);
    expect(result[40]).toMatchObject({ handle: 'user40', verdict: 'unsure' });
    expect(fetcher).toHaveBeenCalledTimes(2);
    const secondBody = JSON.parse((fetcher.mock.calls[1]![1] as RequestInit).body as string);
    expect(secondBody.messages[1].content).toContain('1 accounts');
    expect(progress).toHaveBeenLastCalledWith(41, 41);
  });

  it('fails with a useful provider error and never falls back to invented verdicts', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { message: 'Invalid API key' } }), { status: 401 }));
    await expect(scoreWithByok({ accounts: [Account], settings: AccountSettings(), fetcher, signal: new AbortController().signal })).rejects.toThrow('Invalid API key');
  });

  it('rejects unapproved provider origins before any network request', async () => {
    const fetcher = vi.fn();
    await expect(scoreWithByok({ accounts: [Account], settings: { ...AccountSettings(), endpoint: 'http://169.254.169.254/latest' }, fetcher })).rejects.toThrow(/supported providers/i);
    expect(fetcher).not.toHaveBeenCalled();
  });
});

function AccountSettings() {
  return { provider: 'openrouter' as const, endpoint: 'https://openrouter.ai/api/v1', model: 'test-model', apiKey: 'test-key', preset: 'ai-research' as const, interests: ['ai-research'] as TasteInterest[], customRules: '' };
}
