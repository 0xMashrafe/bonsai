import { describe, expect, it } from 'vitest';
import { extractAIVerdicts, parseReplyLines } from '../lib/json-extractor';

const allowed = new Set(['nousresearch', 'threadfarmer', 'friend']);

describe('extractAIVerdicts', () => {
  it('still accepts fenced JSON arrays, normalizes handles, and clamps long reasons', () => {
    const input = `Here you go:\n\`\`\`json\n[{"handle":"@NousResearch","verdict":"keep","reason":"${'Real research. '.repeat(30)}"},{"handle":"threadfarmer","decision":"cut","reason":"Engagement bait"}]\n\`\`\``;
    const result = extractAIVerdicts(input, allowed);
    expect(result.errors).toEqual([]);
    expect(result.verdicts).toHaveLength(2);
    expect(result.verdicts[0]).toMatchObject({ handle: 'nousresearch', verdict: 'keep' });
    expect(result.verdicts[0]!.reason.length).toBeLessThanOrEqual(240);
    expect(result.verdicts[1]).toMatchObject({ handle: 'threadfarmer', verdict: 'cut', reason: 'Engagement bait' });
  });

  it('accepts a plain one-line-per-account reply', () => {
    const reply = 'KEEP @nousresearch: open models and real research\nCUT @threadfarmer: engagement bait\nUNSURE @friend: hard to tell';
    const result = extractAIVerdicts(reply, allowed);
    expect(result.errors).toEqual([]);
    expect(result.verdicts).toEqual([
      { handle: 'nousresearch', verdict: 'keep', reason: 'open models and real research' },
      { handle: 'threadfarmer', verdict: 'cut', reason: 'engagement bait' },
      { handle: 'friend', verdict: 'unsure', reason: 'hard to tell' },
    ]);
    expect(parseReplyLines(reply)).toHaveLength(3);
  });

  it('extracts a verdicts object surrounded by prose and ignores unknown handles', () => {
    const input = 'Before {"verdicts":[{"screen_name":"friend","verdict":"unsure","reason":"Cryptic but interesting"},{"handle":"madeup","verdict":"cut","reason":"not in scan"}]} after';
    const result = extractAIVerdicts(input, allowed);
    expect(result.verdicts).toEqual([{ handle: 'friend', verdict: 'unsure', reason: 'Cryptic but interesting' }]);
    expect(result.unknownHandles).toEqual(['madeup']);
  });

  it('returns useful validation errors for unreadable replies, verdicts, schemas, and duplicates', () => {
    expect(extractAIVerdicts('no suggestions here', allowed).errors[0]).toMatch(/No suggestions/i);
    const result = extractAIVerdicts('[{"handle":"friend","verdict":"maybe"},{"handle":"friend","verdict":"keep","reason":"one"},{"handle":"@friend","verdict":"cut","reason":"two"}]', allowed);
    expect(result.verdicts).toEqual([{ handle: 'friend', verdict: 'keep', reason: 'one' }]);
    expect(result.errors.join(' ')).toMatch(/suggestion/i);
    expect(result.duplicates).toBe(1);
  });
});
