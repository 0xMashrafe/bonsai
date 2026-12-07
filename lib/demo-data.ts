import type { Account } from './types';

const profiles = [
  ['nousresearch', 'Nous Research', 'Open source AI research, models, and tools. Building in public.', 48200, 1420, true, false, 'keep', 'Research lab shipping open models and tools.'],
  ['thsottiaux', 'Thibault Sottiaux', 'Engineering, agents, and developer tools.', 18300, 811, false, false, 'keep', 'Builder sharing concrete engineering work.'],
  ['aidailyoverload', 'AI Daily Overload', '🚨 10 AI Tools you NEED today 🧵 Follow for daily threads!', 119000, 48, false, false, 'cut', 'Repetitive engagement-bait threads rather than original work.'],
  ['quietcompiler', 'Mina · quietcompiler', 'rust, local-first software, small tools. currently: sync engines', 1240, 394, false, true, 'keep', 'Original infrastructure work and open-source experiments.'],
  ['modelwhisperer', 'modelwhisperer', 'sometimes tensors. sometimes shitposts.', 29200, 9700, false, false, 'unsure', 'Cryptic bio, but technical context and activity need review.'],
  ['zerohttptweets', 'Zero', '', 0, 0, false, false, 'unscored', undefined],
  ['gardenvarietydev', 'Sana builds', 'Design engineering. Plants. Prototypes with too many keyboard shortcuts.', 6630, 1750, true, false, 'keep', 'Consistent, concrete design-engineering work.'],
  ['cloudseedling', 'cloud seedling', 'Your friend. Occasional product notes.', 265, 81, false, true, 'keep', 'Personal connection to protect.'],
] as const;

export function createDemoAccounts(now = Date.now()): Account[] {
  return profiles.map((profile, index) => {
    const followsYou = profile[6];
    const verdict = profile[7];
    const status = followsYou ? 'mutual' : index === 3 ? 'kept' : verdict === 'cut' ? 'queued' : 'to_review';
    return {
      id: profile[0], handle: profile[0], displayName: profile[1], bio: profile[2],
      avatarUrl: '', followersCount: profile[3], statusesCount: profile[4],
      followingCount: 240 + index * 83, createdAt: '2019-04-12', isBlueVerified: profile[5],
      followsYou, sources: index % 3 === 0 ? ['graphql', 'dom'] : ['graphql'],
      capturedAt: now - 50_000, lastSeenAt: now - index * 1800,
      status, verdict, aiReason: profile[8], whitelisted: index === 3 || index === 7,
    };
  });
}
