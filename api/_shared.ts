import { createHash } from 'node:crypto';
import { BONSAI_VERSION } from '../lib/version.js';

export interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

export interface ApiResponse {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string): void;
}

export { BONSAI_VERSION };
export const REPORT_ORIGIN = 'https://bonsai-x.vercel.app';
export const MAX_REPORT_BYTES = 10_240;

export function sendJson(res: ApiResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  res.end(JSON.stringify(body));
}

export function header(req: ApiRequest, name: string): string {
  const value = req.headers[name.toLowerCase()] ?? req.headers[name];
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

export function allowReportCors(req: ApiRequest, res: ApiResponse): string {
  const origin = header(req, 'origin');
  const allowed = origin === REPORT_ORIGIN
    || origin.startsWith('chrome-extension://')
    || origin === 'http://localhost:4173'
    || origin === 'http://127.0.0.1:4173';
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  return origin;
}

export function allowedDownloadSource(value: unknown): string {
  const source = typeof value === 'string' ? value : 'direct';
  return ['hero', 'nav', 'download', 'faq', 'releases', 'direct'].includes(source) ? source : 'direct';
}

export function supabaseConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key } : null;
}

const LEGACY_JWT = /^ey[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

/**
 * Supabase accepts the new `sb_secret_` keys as an `apikey` header alone.
 * Only legacy JWT keys may also carry an `Authorization: Bearer` token.
 */
export function supabaseHeaders(key: string, extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { apikey: key, ...extra };
  if (LEGACY_JWT.test(key)) headers.Authorization = `Bearer ${key}`;
  return headers;
}

export async function insertRow(table: 'downloads' | 'bug_reports', row: Record<string, unknown>): Promise<boolean> {
  const config = supabaseConfig();
  if (!config) return false;
  try {
    const response = await fetch(`${config.url}/rest/v1/${table}`, {
      method: 'POST',
      headers: supabaseHeaders(config.key, { 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
      body: JSON.stringify(row),
      signal: AbortSignal.timeout(1500),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function supabaseCount(table: 'downloads'): Promise<number | null> {
  const config = supabaseConfig();
  if (!config) return null;
  try {
    const response = await fetch(`${config.url}/rest/v1/${table}?select=id`, {
      headers: supabaseHeaders(config.key, { Prefer: 'count=exact', Range: '0-0' }),
      signal: AbortSignal.timeout(2000),
    });
    if (!response.ok) return null;
    const range = response.headers.get('content-range') ?? '';
    const count = Number(range.split('/').at(-1));
    return Number.isFinite(count) ? count : null;
  } catch {
    return null;
  }
}

const recent = new Map<string, number[]>();

export function reportRateLimited(req: ApiRequest): boolean {
  const forwarded = header(req, 'x-forwarded-for').split(',')[0]?.trim() ?? 'unknown';
  const key = createHash('sha256').update(`${process.env.REPORT_RATE_LIMIT_SALT ?? 'bonsai-report'}${forwarded}`).digest('hex').slice(0, 20);
  const now = Date.now();
  const hits = (recent.get(key) ?? []).filter(timestamp => now - timestamp < 10 * 60_000);
  if (hits.length >= 3) return true;
  hits.push(now);
  recent.set(key, hits);
  return false;
}
