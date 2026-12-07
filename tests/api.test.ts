import { describe, expect, it } from 'vitest';
import { allowedDownloadSource } from '../api/_shared';
import { sanitizeReportText } from '../lib/report';

describe('server helpers', () => {
  it('allows only known download sources', () => {
    expect(allowedDownloadSource('download')).toBe('download');
    expect(allowedDownloadSource('hero')).toBe('hero');
    expect(allowedDownloadSource('https://evil.test')).toBe('direct');
    expect(allowedDownloadSource(['hero'])).toBe('direct');
  });

  it('sanitizes report text again on the server', () => {
    expect(sanitizeReportText('@person https://x.com/person bio: secret')).not.toContain('person');
  });
});
