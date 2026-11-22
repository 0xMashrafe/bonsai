import { describe, expect, it } from 'vitest';
import { extractAIVerdicts } from '../lib/json-extractor';

const allowed = new Set(['nousresearch', 'threadfarmer', 'friend']);

describe('extractAIVerdicts', () => {
  it('accepts fenced JSON arrays, normalizes handles, and clamps long reasons', () => {
    const input = `Here you go:\n\`\`\`json\n[{"handle":"@NousResearch","verdict":"keep","reason":"${'Real research. '.repeat(30)}"},{"handle":"threadfarmer","decision":"cut","reason":"Engagement bait"}]\n\`\`\``;
    const result = extractAIVerdicts(input, allowed);
    expect(result.errors).toEqual([]);
    expect(result.verdicts).toHaveLength(2);
    expect(result.verdicts[0]).toMatchObject({ handle: 'nousresearch', verdict: 'keep' });
    expect(result.verdicts[0]!.reason.length).toBeLessThanOrEqual(240);
    expect(result.verdicts[1]).toMatchObject({ handle: 'threadfarmer', verdict: 'cut', reason: 'Engagement bait' });
  });

  it('extracts a verdicts object surrounded by prose and ignores unknown handles', () => {
    const input = 'Before {"verdicts":[{"screen_name":"friend","verdict":"unsure","reason":"Cryptic but interesting"},{"handle":"madeup","verdict":"cut","reason":"not in scan"}]} after';
    const result = extractAIVerdicts(input, allowed);
    expect(result.verdicts).toEqual([{ handle: 'friend', verdict: 'unsure', reason: 'Cryptic but interesting' }]);
    expect(result.unknownHandles).toEqual(['madeup']);
  });

  it('returns useful validation errors for invalid JSON, verdicts, schemas, and duplicate handles', () => {
    expect(extractAIVerdicts('no JSON here', allowed).errors[0]).toMatch(/JSON/i);
    const result = extractAIVerdicts('[{"handle":"friend","verdict":"maybe"},{"handle":"friend","verdict":"keep","reason":"one"},{"handle":"@friend","verdict":"cut","reason":"two"}]', allowed);
    expect(result.verdicts).toEqual([{ handle: 'friend', verdict: 'keep', reason: 'one' }]);
    expect(result.errors.join(' ')).toMatch(/verdict/i);
    expect(result.duplicates).toBe(1);
  });
});
