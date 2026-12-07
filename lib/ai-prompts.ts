import type { Account, TastePreset } from './types';

const TASTE_RULES: Record<TastePreset, string> = {
  'ai-research': 'Keep genuine AI labs, researchers, open-source maintainers, and builders shipping real tools. Cut AI hype aggregators, engagement-bait thread farmers, and spam. Put cryptic or meme bios that still show substantial signal in unsure.',
  builders: 'Keep builders, founders, engineers, designers, indie hackers, and people sharing real work. Cut growth hacks, repetitive engagement bait, scams, and inactive promotional accounts. Use unsure when the profile is ambiguous.',
  custom: 'Apply the custom taste rules below. Do not infer a cut from missing information; use unsure when evidence is ambiguous.',
};

export function buildCurationPrompt(accounts: Account[], preset: TastePreset, customRules = ''): string {
  const batch = accounts.slice(0, 50);
  const profiles = batch.map(account => [
    `@${account.handle}`,
    `followers ${account.followersCount}`,
    `following ${account.followingCount}`,
    `posts ${account.statusesCount}`,
    account.isBlueVerified ? 'verified' : '',
    `bio: ${account.bio.trim() || 'none'}`,
  ].filter(Boolean).join(' | '));
  return `Help me sort these ${batch.length} accounts on my X following list. Judge each account by the taste rules below, not by follower count alone.\n\nTaste rules:\n${TASTE_RULES[preset]}${preset === 'custom' ? `\n${customRules.trim() || 'No extra rules supplied; keep ambiguous accounts unsure.'}` : ''}\n\nProfiles (public scan data only):\n${profiles.join('\n')}\n\nReply with one line per account and nothing else:\nKEEP @handle: one short reason\nCUT @handle: one short reason\nUNSURE @handle: one short reason\nDo not invent accounts. Never suggest following or unfollowing as a decision. Keep ambiguous accounts as UNSURE.`;
}
