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
    } catch { /* Try the next balanced block. */ }
  }
  return null;
}

const isVerdict = (value: unknown): value is AIVerdict['verdict'] =>
  value === 'keep' || value === 'cut' || value === 'unsure';

type ParsedLine = { handle: string; verdict: AIVerdict['verdict']; reason: string };

/** Accepts the plain one-line reply Bonsai asks for, so people never have to touch a data format. */
export function parseReplyLines(input: string): ParsedLine[] {
  const result: ParsedLine[] = [];
  for (const rawLine of input.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const decisionFirst = line.match(/\b(keep|cut|unsure)\b[\s:,-]+@?([a-z0-9_]{1,15})\b/i);
    const handleFirst = line.match(/@?([a-z0-9_]{1,15})\b[\s:,-]+\b(keep|cut|unsure)\b/i);
    const match = decisionFirst
      ? { verdict: decisionFirst[1]!, handle: decisionFirst[2]! }
      : handleFirst
        ? { verdict: handleFirst[2]!, handle: handleFirst[1]! }
        : null;
    if (!match) continue;
    const reason = line.includes(':')
      ? line.slice(line.indexOf(':') + 1).trim().slice(0, 240)
      : line.replace(/^.*?\b(?:keep|cut|unsure)\b\s*@?[a-z0-9_]{1,15}\b[\s:,-]*/i, '').trim().slice(0, 240);
    result.push({ handle: match.handle.toLowerCase(), verdict: match.verdict.toLowerCase() as AIVerdict['verdict'], reason: reason || 'No reason provided.' });
  }
  return result;
}

function collect(rows: { handle: string; verdict: AIVerdict['verdict']; reason: string }[], allowedHandles: ReadonlySet<string> | undefined): VerdictImport {
  const result: VerdictImport = { verdicts: [], errors: [], unknownHandles: [], duplicates: 0 };
  const seen = new Set<string>();
  rows.forEach(row => {
    if (!/^[a-z0-9_]{1,15}$/.test(row.handle)) {
      result.errors.push('One suggestion had an unreadable handle.');
      return;
    }
    if (allowedHandles && !allowedHandles.has(row.handle)) {
      if (!result.unknownHandles.includes(row.handle)) result.unknownHandles.push(row.handle);
      return;
    }
    if (seen.has(row.handle)) {
      result.duplicates += 1;
      return;
    }
    seen.add(row.handle);
    result.verdicts.push({ handle: row.handle, verdict: row.verdict, reason: (row.reason || 'No reason provided.').slice(0, 240) });
  });
  return result;
}

export function extractAIVerdicts(input: string, allowedHandles?: ReadonlySet<string>): VerdictImport {
  const rows = parseCandidate(input);
  if (!rows) {
    const lines = parseReplyLines(input);
    if (!lines.length) {
      return { verdicts: [], errors: ['No suggestions found. Ask your AI to reply with one line per account, like KEEP @handle: reason.'], unknownHandles: [], duplicates: 0 };
    }
    return collect(lines, allowedHandles);
  }

  const normalized: ParsedLine[] = [];
  const errors: string[] = [];
  rows.forEach((row, index) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      errors.push(`Row ${index + 1} could not be read.`);
      return;
    }
    const record = row as Record<string, unknown>;
    const handle = String(record.handle ?? record.screen_name ?? '').trim().replace(/^@/, '').toLowerCase();
    const rawVerdict = String(record.verdict ?? record.decision ?? '').toLowerCase();
    if (!/^[a-z0-9_]{1,15}$/.test(handle)) {
      errors.push(`Row ${index + 1} has an invalid handle.`);
      return;
    }
    if (!isVerdict(rawVerdict)) {
      errors.push(`@${handle} has an invalid suggestion; use keep, cut, or unsure.`);
      return;
    }
    const reason = typeof record.reason === 'string' && record.reason.trim()
      ? record.reason.trim().slice(0, 240)
      : 'No reason provided.';
    normalized.push({ handle, verdict: rawVerdict, reason });
  });
  const collected = collect(normalized, allowedHandles);
  collected.errors.unshift(...errors);
  if (!collected.verdicts.length && !collected.errors.length && !collected.unknownHandles.length) {
    collected.errors.push('No suggestions were found in that reply.');
  }
  return collected;
}
