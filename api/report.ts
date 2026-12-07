import { sanitizeReportText } from '../lib/report.js';
import { MAX_REPORT_BYTES, REPORT_ORIGIN, allowReportCors, header, insertRow, reportRateLimited, sendJson, type ApiRequest, type ApiResponse } from './_shared.js';

function fallback() {
  return { ok: false, fallback: 'https://github.com/0xMashrafe/bonsai/issues/new' };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  allowReportCors(req, res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Use POST.' });
    return;
  }
  const length = Number(header(req, 'content-length') || 0);
  if (length > MAX_REPORT_BYTES) {
    sendJson(res, 413, { ok: false, error: 'That report is too large.' });
    return;
  }
  let body = req.body;
  if (typeof body === 'string') {
    if (Buffer.byteLength(body, 'utf8') > MAX_REPORT_BYTES) {
      sendJson(res, 413, { ok: false, error: 'That report is too large.' });
      return;
    }
    try { body = JSON.parse(body); } catch { sendJson(res, 400, { ok: false, error: 'That report could not be read.' }); return; }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    sendJson(res, 400, { ok: false, error: 'That report could not be read.' });
    return;
  }
  const value = body as Record<string, unknown>;
  const version = sanitizeReportText(value.version, 20);
  const browser = sanitizeReportText(value.browser, 120);
  const message = sanitizeReportText(value.message, 1000);
  const logs = Array.isArray(value.logs) ? value.logs.slice(0, 10).map(log => sanitizeReportText(log, 300)) : [];
  if (!version || !browser) {
    sendJson(res, 400, { ok: false, error: 'A version and browser are required.' });
    return;
  }
  if (JSON.stringify({ version, browser, message, logs }).length > MAX_REPORT_BYTES) {
    sendJson(res, 413, { ok: false, error: 'That report is too large.' });
    return;
  }
  if (reportRateLimited(req)) {
    sendJson(res, 429, { ok: false, error: 'Please wait a few minutes before sending another report.' });
    return;
  }
  const saved = await insertRow('bug_reports', {
    version,
    browser,
    message,
    logs,
    created_at: new Date().toISOString(),
  });
  if (!saved) {
    sendJson(res, 503, fallback());
    return;
  }
  sendJson(res, 200, { ok: true }, {
    'Access-Control-Allow-Origin': header(req, 'origin') || REPORT_ORIGIN,
    Vary: 'Origin',
  });
}
