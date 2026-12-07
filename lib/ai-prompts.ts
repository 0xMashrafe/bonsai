import type { Account, TasteInterest, TastePreset } from './types';

export interface TasteChip {
  id: TasteInterest;
  label: string;
  rule: string;
}

export const TASTE_CHIPS: TasteChip[] = [
  { id: 'builders', label: 'Builders', rule: 'Keep people making software, tools, hardware, or useful things in public. Cut growth hacks and promotional noise.' },
  { id: 'ai-research', label: 'AI & research', rule: 'Keep genuine AI labs, researchers, and open-source maintainers. Cut AI hype aggregators and engagement-bait threads.' },
  { id: 'design', label: 'Design', rule: 'Keep designers, design engineers, type lovers, and people sharing visual craft or useful product details.' },
  { id: 'founders', label: 'Founders', rule: 'Keep founders and operators sharing lessons from building a company. Cut vague hustle posts and empty motivational threads.' },
  { id: 'friends', label: 'Friends & humor', rule: 'Protect friends and familiar people. Keep personal accounts with real humor or everyday life. Prefer unsure when a personal account is unclear.' },
  { id: 'news', label: 'News', rule: 'Keep reporters, analysts, and useful news sources. Cut repost accounts, outrage farming, and headline aggregators.' },
];

const TASTE_RULES: Record<TastePreset, string> = {
  'ai-research': 'Keep genuine AI labs, researchers, open-source maintainers, and builders shipping real tools. Cut AI hype aggregators, engagement-bait thread farmers, and spam. Put cryptic or meme bios that still show substantial signal in unsure.',
  builders: 'Keep builders, founders, engineers, designers, indie hackers, and people sharing real work. Cut growth hacks, repetitive engagement bait, scams, and inactive promotional accounts. Use unsure when the profile is ambiguous.',
  custom: 'Apply the custom taste rules below. Do not infer a cut from missing information; use unsure when evidence is ambiguous.',
};

export function buildCurationPrompt(accounts: Account[], preset: TastePreset, customRules = '', interests: TasteInterest[] = []): string {
  const batch = accounts.slice(0, 50);
  const profiles = batch.map(account => [
    `@${account.handle}`,
    `followers ${account.followersCount}`,
    `following ${account.followingCount}`,
    `posts ${account.statusesCount}`,
    account.isBlueVerified ? 'verified' : '',
    `bio: ${account.bio.trim() || 'none'}`,
  ].filter(Boolean).join(' | '));
  const selected = TASTE_CHIPS.filter(chip => interests.includes(chip.id));
  const extraRules = selected.length
    ? `\nMore things I like:\n${selected.map(chip => `- ${chip.label}: ${chip.rule}`).join('\n')}`
    : '';
  const notes = customRules.trim() ? `\nExtra notes from me: ${customRules.trim()}` : '';
  return `Help me sort these ${batch.length} accounts on my X following list. Judge each account by the taste rules below, not by follower count alone.\n\nTaste rules:\n${TASTE_RULES[preset]}${extraRules}${notes}\n\nProfiles (public scan data only):\n${profiles.join('\n')}\n\nReply with one line per account and nothing else:\nKEEP @handle: one short reason\nCUT @handle: one short reason\nUNSURE @handle: one short reason\nDo not invent accounts. Never suggest following or unfollowing as a decision. Keep ambiguous accounts as UNSURE.`;
}
