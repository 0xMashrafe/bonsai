import { describe, expect, it } from 'vitest';
import { buildCurationPrompt } from '../lib/ai-prompts';
import type { Account } from '../lib/types';

function account(index: number): Account {
  return {
    id: String(index), handle: `user${index}`, displayName: `User ${index}`,
    bio: 'builder & researcher', avatarUrl: '', followersCount: 100 + index,
    followingCount: 200 + index, statusesCount: index, createdAt: '2020-01-01',
    isBlueVerified: false, followsYou: false, sources: ['graphql'], capturedAt: 1,
    lastSeenAt: 1, status: 'to_review', verdict: 'unscored', whitelisted: false,
  };
}

describe('buildCurationPrompt', () => {
  it('limits a batch to 50, lists profiles as plain lines, and asks for a human reply', () => {
    const prompt = buildCurationPrompt(Array.from({ length: 55 }, (_, i) => account(i)), 'ai-research');
    expect(prompt).toContain('50 accounts');
    expect(prompt).toContain('@user0 |');
    expect(prompt).toContain('@user49 |');
    expect(prompt).not.toContain('@user50');
    expect(prompt).toContain('KEEP @handle: one short reason');
    expect(prompt).not.toContain('JSON');
    expect(prompt).toContain('followers');
    expect(prompt).toContain('genuine AI labs');
  });

  it('includes custom taste rules and never includes private provider settings', () => {
    const prompt = buildCurationPrompt([account(1)], 'custom', 'Keep musicians and close friends.');
    expect(prompt).toContain('Keep musicians and close friends.');
    expect(prompt).not.toContain('apiKey');
  });
});
