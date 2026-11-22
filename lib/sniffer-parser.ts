import type { CapturedAccount } from './types';

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;

const text = (value: unknown): string => typeof value === 'string' ? value : '';
const count = (value: unknown): number => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
const bool = (value: unknown): boolean => value === true;

function toAccount(candidate: Record<string, unknown>): CapturedAccount | null {
  const legacy = asRecord(candidate.legacy) ?? {};
  const core = asRecord(candidate.core) ?? {};
  const avatar = asRecord(candidate.avatar) ?? {};
  const verification = asRecord(candidate.verification) ?? {};
  const handle = text(legacy.screen_name || core.screen_name).replace(/^@/, '').toLowerCase();
  if (!handle || !/^[a-z0-9_]{1,15}$/.test(handle)) return null;

  return {
    restId: text(candidate.rest_id || candidate.id) || undefined,
    handle,
    displayName: text(legacy.name || core.name) || `@${handle}`,
    bio: text(legacy.description || asRecord(candidate.profile)?.description),
    avatarUrl: text(legacy.profile_image_url_https || avatar.image_url).replace(/http:\/\//, 'https://'),
    followersCount: count(legacy.followers_count || asRecord(candidate.relationship_counts)?.followers),
    followingCount: count(legacy.friends_count || legacy.following_count || asRecord(candidate.relationship_counts)?.following),
    statusesCount: count(legacy.statuses_count || asRecord(candidate.tweet_counts)?.tweets),
    createdAt: text(legacy.created_at || core.created_at),
    isBlueVerified: bool(candidate.is_blue_verified) || bool(verification.verified) || bool(candidate.verified),
    followsYou: bool(legacy.followed_by || asRecord(candidate.relationship)?.followed_by),
    source: 'graphql',
  };
}

/** Extracts User result objects without assuming a fixed Timeline instruction path. */
export function parseGraphQLUsers(payload: unknown): CapturedAccount[] {
  if (!asRecord(payload) && !Array.isArray(payload)) return [];
  const stack: unknown[] = [payload];
  let cursor = 0;
  const visited = new WeakSet<object>();
  const byHandle = new Map<string, CapturedAccount>();

  while (cursor < stack.length) {
    const current = stack[cursor++];
    if (!current || typeof current !== 'object') continue;
    if (visited.has(current)) continue;
    visited.add(current);

    if (Array.isArray(current)) {
      for (const item of current) stack.push(item);
      continue;
    }

    const record = current as Record<string, unknown>;
    const account = toAccount(record);
    if (account) {
      const previous = byHandle.get(account.handle);
      if (!previous) byHandle.set(account.handle, account);
      else byHandle.set(account.handle, {
        ...previous,
        ...account,
        displayName: account.displayName.length >= previous.displayName.length ? account.displayName : previous.displayName,
        bio: account.bio.length >= previous.bio.length ? account.bio : previous.bio,
        avatarUrl: account.avatarUrl || previous.avatarUrl,
        createdAt: account.createdAt || previous.createdAt,
        followersCount: Math.max(previous.followersCount, account.followersCount),
        followingCount: Math.max(previous.followingCount, account.followingCount),
        statusesCount: Math.max(previous.statusesCount, account.statusesCount),
        isBlueVerified: previous.isBlueVerified || account.isBlueVerified,
        followsYou: previous.followsYou || account.followsYou,
      });
    }
    for (const value of Object.values(record)) {
      if (value && typeof value === 'object') stack.push(value);
    }
  }
  return [...byHandle.values()];
}
