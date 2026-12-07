import type { CapturedAccount } from './types';

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;

const text = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const firstText = (...values: unknown[]): string => {
  for (const value of values) {
    const found = text(value);
    if (found) return found;
  }
  return '';
};
const firstCount = (...values: unknown[]): number => {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return Math.floor(value);
  }
  return 0;
};
const bool = (value: unknown): boolean => value === true;

function toAccount(candidate: Record<string, unknown>): CapturedAccount | null {
  const legacy = asRecord(candidate.legacy) ?? {};
  const core = asRecord(candidate.core) ?? {};
  const avatar = asRecord(candidate.avatar) ?? {};
  const profileBio = asRecord(candidate.profile_bio) ?? {};
  const verification = asRecord(candidate.verification) ?? {};
  const relationshipCounts = asRecord(candidate.relationship_counts) ?? {};
  const tweetCounts = asRecord(candidate.tweet_counts) ?? {};
  const perspectives = asRecord(candidate.relationship_perspectives) ?? {};
  const relationship = asRecord(candidate.relationship) ?? {};
  const handle = firstText(core.screen_name, legacy.screen_name, candidate.screen_name).replace(/^@/, '').toLowerCase();
  if (!handle || !/^[a-z0-9_]{1,15}$/.test(handle)) return null;

  return {
    restId: text(candidate.rest_id || candidate.id) || undefined,
    handle,
    displayName: firstText(core.name, legacy.name, candidate.name) || `@${handle}`,
    bio: firstText(
      profileBio.description,
      legacy.description,
      asRecord(candidate.profile)?.description,
      candidate.description,
    ),
    avatarUrl: firstText(avatar.image_url, legacy.profile_image_url_https, candidate.profile_image_url_https).replace(/^http:\/\//, 'https://'),
    followersCount: firstCount(relationshipCounts.followers, legacy.followers_count, candidate.followers_count),
    followingCount: firstCount(relationshipCounts.following, legacy.friends_count, legacy.following_count, candidate.friends_count, candidate.following_count),
    statusesCount: firstCount(legacy.statuses_count, relationshipCounts.statuses, relationshipCounts.tweets, tweetCounts.tweets, candidate.statuses_count),
    createdAt: firstText(core.created_at, legacy.created_at, candidate.created_at),
    isBlueVerified: bool(candidate.is_blue_verified) || bool(verification.verified) || bool(candidate.verified) || bool(legacy.verified),
    followsYou: bool(perspectives.followed_by) || bool(relationship.followed_by) || bool(legacy.followed_by) || bool(candidate.followed_by),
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
