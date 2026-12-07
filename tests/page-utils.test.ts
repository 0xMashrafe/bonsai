import { beforeEach, describe, expect, it } from 'vitest';
import { extractDomAccounts, isFollowingUrl, isProfileUrl, normalizeXHandle } from '../lib/page-utils';

describe('Following page DOM fallback', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div data-testid="UserCell"><a href="/Builder"><img src="https://img.example/a.jpg" alt=""><div>Builder Person</div><div>@Builder</div></a><div data-testid="UserDescription">Building local tools.</div><span data-testid="userFollowIndicator">Follows you</span></div><div data-testid="UserCell"><a href="/Second_User">Second<span>@Second_User</span></a></div><div data-testid="UserCell"><a href="/Plain_Bio"><div>Plain Bio Person</div><div>@Plain_Bio</div></a><div dir="auto">A bio that only appears in the page.</div></div>';
  });

  it('accepts only a profile Following route', () => {
    expect(isFollowingUrl('https://x.com/nousresearch/following')).toBe(true);
    expect(isFollowingUrl('https://x.com/nousresearch/following?foo=1')).toBe(true);
    expect(isFollowingUrl('https://x.com/following')).toBe(false);
    expect(isFollowingUrl('https://x.com/nousresearch/followers')).toBe(false);
    expect(isFollowingUrl('https://example.com/nousresearch/following')).toBe(false);
  });

  it('reads visible cells, profile links, bios, and mutual indicators', () => {
    const users = extractDomAccounts(document);
    expect(users).toHaveLength(3);
    expect(users[0]).toMatchObject({ handle: 'builder', displayName: 'Builder Person', bio: 'Building local tools.', followsYou: true, source: 'dom' });
    expect(users[1]).toMatchObject({ handle: 'second_user', followsYou: false, bio: '' });
    expect(users[2]).toMatchObject({ handle: 'plain_bio', bio: 'A bio that only appears in the page.' });
  });

  it('rejects reserved X routes and invalid handles', () => {
    expect(normalizeXHandle('/i/flow/login')).toBeNull();
    expect(normalizeXHandle('/settings')).toBeNull();
    expect(normalizeXHandle('/Valid_User')).toBe('valid_user');
    expect(normalizeXHandle('/bad-handle')).toBeNull();
  });

  it('rejects login redirects and other profiles before managed-tab actions', () => {
    expect(isProfileUrl('https://x.com/Builder?ref=1', 'builder')).toBe(true);
    expect(isProfileUrl('https://x.com/builder/', 'builder')).toBe(true);
    expect(isProfileUrl('https://x.com/i/flow/login', 'builder')).toBe(false);
    expect(isProfileUrl('https://x.com/other', 'builder')).toBe(false);
    expect(isProfileUrl('https://example.com/builder', 'builder')).toBe(false);
  });
});
