import { describe, expect, it } from 'vitest';
import { getAccountSignals, hasDefaultAvatar, needsYourEye, primarySignal } from '../lib/account-signals';
import { Account } from './fixtures';

describe('local account signals', () => {
  it('flags missing bio, zero posts, follow-for-follow, and default pictures', () => {
    expect(needsYourEye({ ...Account, bio: '', statusesCount: 12 })).toBe(true);
    expect(needsYourEye({ ...Account, bio: 'real bio', statusesCount: 0 })).toBe(true);
    expect(getAccountSignals({ ...Account, bio: 'follow back f4f', statusesCount: 0, avatarUrl: '' })).toEqual([
      'follow-for-follow', 'zero-posts', 'default-avatar',
    ]);
    expect(hasDefaultAvatar({ avatarUrl: 'https://pbs.twimg.com/default_profile_images/default_profile.png' })).toBe(true);
    expect(hasDefaultAvatar({ avatarUrl: 'https://pbs.twimg.com/media/real.jpg' })).toBe(false);
  });

  it('shows only one quiet signal, with follow-for-follow first', () => {
    expect(primarySignal({ ...Account, bio: 'F4F daily', statusesCount: 0, avatarUrl: '' })).toBe('follow-for-follow');
    expect(primarySignal({ ...Account, bio: 'writer', statusesCount: 0, avatarUrl: 'https://x.test/a.jpg' })).toBe('zero-posts');
    expect(primarySignal({ ...Account, bio: '', statusesCount: 2, avatarUrl: 'https://x.test/a.jpg' })).toBe('no-bio');
    expect(primarySignal({ ...Account, bio: 'writer', statusesCount: 2, avatarUrl: '' })).toBe('default-avatar');
  });

  it('keeps the follow-for-follow heuristic conservative', () => {
    expect(primarySignal({ ...Account, bio: 'I write about design', followersCount: 300, followingCount: 1500 })).not.toBe('follow-for-follow');
  });
});
