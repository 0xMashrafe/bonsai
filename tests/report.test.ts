import { describe, expect, it } from 'vitest';
import { buildReportPayload, browserSummary, reportPreview, reportTooLarge, sanitizeReportText } from '../lib/report';
import type { ActivityEntry } from '../lib/types';

const activity: ActivityEntry[] = [
  { id: '1', timestamp: 1, message: 'Scan failed for @someone and https://x.com/someone/bio plus bio: private details', tone: 'warning' },
  { id: '2', timestamp: 2, message: 'Normal note', tone: 'neutral' },
  { id: '3', timestamp: 3, message: 'Email person@example.com failed', tone: 'danger' },
];

describe('opt-in report sanitizer', () => {
  it('strips handles, profile URLs, bios, and emails', () => {
    const clean = sanitizeReportText(activity[0]!.message);
    expect(clean).not.toContain('@someone');
    expect(clean).not.toContain('https://x.com');
    expect(clean).not.toContain('private details');
    expect(clean).toContain('[link]');
    expect(clean).toContain('bio: [removed]');
    expect(sanitizeReportText('mail person@example.com')).toContain('[email]');
  });

  it('sends only browser family, version, version number, and recent errors', () => {
    const payload = buildReportPayload(activity, 'Keep @friend and https://x.com/friend', 'Mozilla/5.0 Chrome/142.0.0.0 Safari/537.36');
    expect(payload.version).toBe('2.0.0');
    expect(payload.browser).toBe('Chrome 142.0.0.0');
    expect(payload.logs).toHaveLength(2);
    expect(payload.message).not.toContain('@friend');
    expect(reportPreview(payload)).toContain('"version": "2.0.0"');
    expect(browserSummary()).toBe('Chromium browser');
  });

  it('enforces the 10 KB report cap', () => {
    expect(reportTooLarge({ version: '2.0.0', browser: 'Chrome', message: 'x'.repeat(2000), logs: Array.from({ length: 10 }, () => 'y'.repeat(1000)) })).toBe(true);
  });
});
