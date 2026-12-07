import type { Account } from './types';

export type AccountSignal = 'follow-for-follow' | 'zero-posts' | 'no-bio' | 'default-avatar';

export const SIGNAL_LABELS: Record<AccountSignal, string> = {
  'follow-for-follow': 'Follow for follow',
  'zero-posts': 'No posts yet',
  'no-bio': 'No bio',
  'default-avatar': 'Default picture',
};

const FOLLOW_FOR_FOLLOW = /\b(f4f|follow\s*(me|back)|follow\s*for\s*follow|follow4follow)\b/i;
const DEFAULT_AVATAR = /default_profile_images|default_profile/i;

export function hasDefaultAvatar(account: Pick<Account, 'avatarUrl'>): boolean {
  return !account.avatarUrl.trim() || DEFAULT_AVATAR.test(account.avatarUrl);
}

export function followsForFollow(account: Pick<Account, 'bio' | 'followersCount' | 'followingCount'>): boolean {
  if (FOLLOW_FOR_FOLLOW.test(account.bio)) return true;
  return account.followingCount >= 1500 && account.followersCount < account.followingCount * 0.2;
}

export function needsYourEye(account: Pick<Account, 'bio' | 'statusesCount'>): boolean {
  return !account.bio.trim() || account.statusesCount === 0;
}

export function getAccountSignals(account: Account): AccountSignal[] {
  const signals: AccountSignal[] = [];
  if (followsForFollow(account)) signals.push('follow-for-follow');
  if (account.statusesCount === 0) signals.push('zero-posts');
  if (!account.bio.trim()) signals.push('no-bio');
  if (hasDefaultAvatar(account)) signals.push('default-avatar');
  return signals;
}

export function primarySignal(account: Account): AccountSignal | null {
  return getAccountSignals(account)[0] ?? null;
}
