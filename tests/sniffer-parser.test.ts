import { describe, expect, it } from 'vitest';
import { parseGraphQLUsers } from '../lib/sniffer-parser';

function user(handle: string, followers = 10, followedBy = false) {
  return {
    __typename: 'User',
    rest_id: `id-${handle}`,
    is_blue_verified: handle.toLowerCase() === 'nousresearch',
    legacy: {
      screen_name: handle,
      name: handle.toLowerCase() === 'nousresearch' ? 'Nous Research' : `User ${handle}`,
      description: 'Open source models and research.',
      profile_image_url_https: `https://img.example/${handle}.jpg`,
      followers_count: followers,
      friends_count: 120,
      statuses_count: 345,
      created_at: 'Tue Apr 04 12:00:00 +0000 2023',
      followed_by: followedBy,
    },
  };
}

describe('parseGraphQLUsers', () => {
  it('extracts enriched users from deeply nested Following instructions', () => {
    const payload = {
      data: {
        user: {
          result: {
            timeline: {
              timeline: {
                instructions: [
                  {
                    type: 'TimelineAddEntries',
                    entries: [
                      { content: { itemContent: { user_results: { result: user('NousResearch', 48200) } } } },
                      { content: { items: [{ item: { itemContent: { user_results: { result: user('builder', 840, true) } } } }] } },
                    ],
                  },
                ],
              },
            },
          },
        },
      },
    };

    expect(parseGraphQLUsers(payload)).toEqual([
      expect.objectContaining({
        handle: 'nousresearch',
        displayName: 'Nous Research',
        bio: 'Open source models and research.',
        followersCount: 48200,
        followingCount: 120,
        statusesCount: 345,
        isBlueVerified: true,
        followsYou: false,
        source: 'graphql',
      }),
      expect.objectContaining({ handle: 'builder', followsYou: true }),
    ]);
  });

  it('deduplicates the same user embedded in multiple payloads and keeps the richest values', () => {
    const partial = user('sameperson');
    const rich = user('SamePerson', 9000);
    const result = parseGraphQLUsers({ a: { user_results: { result: partial } }, b: { user_results: { result: rich } } });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ handle: 'sameperson', followersCount: 9000 });
  });


  it('reads the current X user schema for bio, counts and follows-you', () => {
    const payload = {
      data: {
        user: {
          result: {
            __typename: 'User',
            rest_id: '9001',
            core: { screen_name: 'CurrentShape', name: 'Current Shape', created_at: '2024-02-02T00:00:00Z' },
            profile_bio: { description: 'Local-first tools and quiet software.' },
            avatar: { image_url: 'https://img.example/current.jpg' },
            relationship_counts: { followers: 1234, following: 321 },
            legacy: { statuses_count: 456 },
            relationship_perspectives: { followed_by: true },
            verification: { verified: true },
          },
        },
      },
    };
    expect(parseGraphQLUsers(payload)).toEqual([
      expect.objectContaining({
        handle: 'currentshape',
        displayName: 'Current Shape',
        bio: 'Local-first tools and quiet software.',
        avatarUrl: 'https://img.example/current.jpg',
        followersCount: 1234,
        followingCount: 321,
        statusesCount: 456,
        followsYou: true,
        isBlueVerified: true,
        source: 'graphql',
      }),
    ]);
  });

  it('keeps a real zero from a current schema count', () => {
    const payload = { user_results: { result: {
      core: { screen_name: 'zero_user', name: 'Zero' },
      profile_bio: { description: '' },
      relationship_counts: { followers: 0, following: 0 },
      legacy: { statuses_count: 0 },
      relationship_perspectives: { followed_by: false },
    } } };
    expect(parseGraphQLUsers(payload)[0]).toMatchObject({ handle: 'zero_user', followersCount: 0, followingCount: 0, statusesCount: 0, followsYou: false });
  });

  it('supports newer core/profile shapes without throwing on nulls', () => {
    const payload = {
      data: {
        userByScreenName: {
          result: {
            __typename: 'User',
            rest_id: '42',
            core: { screen_name: 'NewShape', name: 'New Shape', created_at: '2022-01-01T00:00:00Z' },
            legacy: { description: 'Shipping tools', followers_count: 81, friends_count: 20, statuses_count: 9, followed_by: true },
            avatar: { image_url: 'https://img.example/new.jpg' },
            verification: { verified: true },
          },
        },
      },
    };
    expect(parseGraphQLUsers(payload)).toEqual([
      expect.objectContaining({ handle: 'newshape', displayName: 'New Shape', bio: 'Shipping tools', avatarUrl: 'https://img.example/new.jpg', followsYou: true }),
    ]);
    expect(parseGraphQLUsers({ data: null })).toEqual([]);
    expect(parseGraphQLUsers(null)).toEqual([]);
    expect(parseGraphQLUsers('not json')).toEqual([]);
  });
});
