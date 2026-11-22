import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import LandingPage from '../web/src/App';

beforeAll(() => { Element.prototype.scrollIntoView = vi.fn(); });

describe('Bonsai launch site', () => {
  it('reads real manifest permissions into plain-English explanations', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ permissions: ['storage', 'alarms', 'tabs', 'sidePanel'], host_permissions: ['https://x.com/*'], optional_host_permissions: [] }), { status: 200 })));
    render(<LandingPage />);
    expect(await screen.findByText('chrome.storage.local')).toBeTruthy();
    expect(screen.getByText('Resume schedules safely')).toBeTruthy();
    expect(screen.getByText('Keep the studio docked')).toBeTruthy();
    expect(screen.getByText('0 external servers')).toBeTruthy();
  });

  it('uses the real local ZIP fallback instead of inventing a GitHub release', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 200 })));
    render(<LandingPage />);
    const downloads = await screen.findAllByRole('link', { name: /Download for Chrome/i });
    expect(downloads[0]).toHaveProperty('href', expect.stringContaining('/downloads/bonsai-chrome.zip'));
    expect(screen.queryByText(/GitHub stars/i)).toBeNull();
    expect(screen.getAllByText('v0.1.0 local build').length).toBeGreaterThan(0);
  });
});
