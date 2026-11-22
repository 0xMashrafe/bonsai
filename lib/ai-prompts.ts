import type { Account, TastePreset } from './types';

const TASTE_RULES: Record<TastePreset, string> = {
  'ai-research': 'Keep genuine AI labs, researchers, open-source maintainers, and builders shipping real tools. Cut AI hype aggregators, engagement-bait thread farmers, and spam. Put cryptic or meme bios that still show substantial signal in unsure.',
  builders: 'Keep builders, founders, engineers, designers, indie hackers, and people sharing real work. Cut growth hacks, repetitive engagement bait, scams, and inactive promotional accounts. Use unsure when the profile is ambiguous.',
  custom: 'Apply the custom taste rules below. Do not infer a cut from missing information; use unsure when evidence is ambiguous.',
};

export function buildCurationPrompt(accounts: Account[], preset: TastePreset, customRules = ''): string {
  const batch = accounts.slice(0, 50);
  const profiles = batch.map(account => ({
    handle: account.handle,
    bio: account.bio,
    followers: account.followersCount,
    following: account.followingCount,
    posts: account.statusesCount,
    verified: account.isBlueVerified,
  }));
  return `You are curating an X following list. Evaluate these ${batch.length} accounts using the taste rules below; follower counts alone are not value.\n\nTaste rules:\n${TASTE_RULES[preset]}${preset === 'custom' ? `\n${customRules.trim() || 'No extra rules supplied; keep ambiguous accounts unsure.'}` : ''}\n\nProfiles (public scan data only):\n${JSON.stringify(profiles)}\n\nReturn ONLY a JSON array with exactly one object per supplied handle:\n[{"handle":"example","verdict":"keep|cut|unsure","reason":"One specific sentence, max 240 characters"}]\nDo not invent accounts. Never use follow/unfollow as a verdict.`;
}
