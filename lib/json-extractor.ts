import type { AIVerdict, Verdict, VerdictImport } from './types';

function balancedJsonCandidates(input: string): string[] {
  const candidates: string[] = [];
  const stripped = input.replace(/```(?:json)?\s*([\s\S]*?)```/gi, '$1').trim();
  const starts = [...stripped.matchAll(/[[{]/g)].map(match => match.index ?? -1);
  for (const start of starts) {
    const opening = stripped[start];
    const closing = opening === '[' ? ']' : '}';
    let depth = 0;
    let quoted = false;
    let escaped = false;
    for (let i = start; i < stripped.length; i += 1) {
      const char = stripped[i];
      if (escaped) { escaped = false; continue; }
      if (char === '\\' && quoted) { escaped = true; continue; }
      if (char === '"') { quoted = !quoted; continue; }
      if (quoted) continue;
      if (char === opening) depth += 1;
      if (char === closing) depth -= 1;
      if (depth === 0) {
        candidates.push(stripped.slice(start, i + 1));
        break;
      }
    }
  }
  return candidates;
}

function parseCandidate(input: string): unknown[] | null {
  for (const candidate of balancedJsonCandidates(input)) {
    try {
      const parsed = JSON.parse(candidate);
      if (Array.isArray(parsed)) return parsed;
      if (parsed && typeof parsed === 'object') {
        const array = ['verdicts', 'results', 'accounts'].map(key => (parsed as Record<string, unknown>)[key]).find(Array.isArray);
        if (array) return array as unknown[];
      }
    } catch { /* Try the next balanced JSON island. */ }
  }
  return null;
}

const isVerdict = (value: unknown): value is AIVerdict['verdict'] =>
  value === 'keep' || value === 'cut' || value === 'unsure';

export function extractAIVerdicts(input: string, allowedHandles?: ReadonlySet<string>): VerdictImport {
  const result: VerdictImport = { verdicts: [], errors: [], unknownHandles: [], duplicates: 0 };
  const rows = parseCandidate(input);
  if (!rows) {
    result.errors.push('No valid JSON array or {"verdicts":[...]} object found. Ask the AI for raw JSON and try again.');
    return result;
  }

  const seen = new Set<string>();
  rows.forEach((row, index) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      result.errors.push(`Row ${index + 1} is not an object.`);
      return;
    }
    const record = row as Record<string, unknown>;
    const handle = String(record.handle ?? record.screen_name ?? '').trim().replace(/^@/, '').toLowerCase();
    const rawVerdict = String(record.verdict ?? record.decision ?? '').toLowerCase() as Verdict;
    if (!/^[a-z0-9_]{1,15}$/.test(handle)) {
      result.errors.push(`Row ${index + 1} has an invalid handle.`);
      return;
    }
    if (!isVerdict(rawVerdict)) {
      result.errors.push(`@${handle} has an invalid verdict; use keep, cut, or unsure.`);
      return;
    }
    if (allowedHandles && !allowedHandles.has(handle)) {
      if (!result.unknownHandles.includes(handle)) result.unknownHandles.push(handle);
      return;
    }
    if (seen.has(handle)) {
      result.duplicates += 1;
      return;
    }
    seen.add(handle);
    const reason = typeof record.reason === 'string' && record.reason.trim()
      ? record.reason.trim().slice(0, 240)
      : 'No reason provided.';
    result.verdicts.push({ handle, verdict: rawVerdict, reason });
  });
  if (!result.verdicts.length && !result.errors.length && !result.unknownHandles.length) {
    result.errors.push('The JSON did not contain any verdict rows.');
  }
  return result;
}
