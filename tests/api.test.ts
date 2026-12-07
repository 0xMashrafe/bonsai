import { describe, expect, it } from 'vitest';
import { allowedDownloadSource, supabaseHeaders } from '../api/_shared';
import { sanitizeReportText } from '../lib/report';

describe('server helpers', () => {
  it('allows only known download sources', () => {
    expect(allowedDownloadSource('download')).toBe('download');
    expect(allowedDownloadSource('hero')).toBe('hero');
    expect(allowedDownloadSource('https://evil.test')).toBe('direct');
    expect(allowedDownloadSource(['hero'])).toBe('direct');
  });

  it('signs Supabase requests only when the key is a legacy JWT', () => {
    expect(supabaseHeaders('sb_secret_example')).toEqual({ apikey: 'sb_secret_example' });
    expect(supabaseHeaders('sb_publishable_example', { Prefer: 'return=minimal' })).toEqual({ apikey: 'sb_publishable_example', Prefer: 'return=minimal' });
    const legacy = ['eyJhbGciOiJIUzI1NiJ9', 'eyJyb2xlIjoic2VydmljZV9yb2xlIn0', 'c2lnbmF0dXJl'].join('.');
    expect(supabaseHeaders(legacy)).toEqual({ apikey: legacy, Authorization: `Bearer ${legacy}` });
  });

  it('sanitizes report text again on the server', () => {
    expect(sanitizeReportText('@person https://x.com/person bio: secret')).not.toContain('person');
  });
});
