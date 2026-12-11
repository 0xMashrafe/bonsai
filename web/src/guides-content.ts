export interface GuideSection {
  id: string;
  heading: string;
  directAnswer: string;
  paragraphs: readonly string[];
  bullets?: readonly { label: string; text: string }[];
  steps?: readonly { title: string; detail: string }[];
}

export interface GuideTable {
  caption: string;
  headers: readonly string[];
  rows: readonly (readonly string[])[];
}

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface GuideArticle {
  slug: string;
  category: string;
  title: string;
  h1: string;
  description: string;
  primaryQuery: string;
  readingTime: string;
  publishedAt: '2026-12-11';
  updatedAt: '2026-12-11';
  shortAnswer: string;
  intro: readonly string[];
  table?: GuideTable;
  sections: readonly GuideSection[];
  faqs: readonly GuideFaq[];
  relatedSlugs: readonly [string, string];
}

export const GUIDES_INDEX_META = {
  title: 'X Cleanup & Safe Unfollowing Guides · Bonsai',
  description:
    'Practical guides on X unfollow limits, safe inactive-account cleanup, local vs OAuth extension security, and resetting an aging timeline.',
  h1: 'practical notes on cleaning up X.',
  lead: 'Straight answers on X unfollow rate limits, feed decay, free vs paid cleanup tools, OAuth security, and how to prune an old following list without regret.',
} as const;

export const GUIDES: readonly GuideArticle[] = [
  {
    slug: 'how-to-unfollow-inactive-accounts-on-x-safely',
    category: 'Safety & Pacing',
    title: 'How to Unfollow Inactive Accounts on X Safely · Bonsai',
    h1: 'how to unfollow inactive accounts on X without getting locked',
    description:
      'Learn real X unfollow limits per day and 15-minute window, how to pace inactive account cleanup safely, and avoid unusual activity locks.',
    primaryQuery: 'how to unfollow inactive accounts on x',
    readingTime: '6 min read',
    publishedAt: '2026-12-11',
    updatedAt: '2026-12-11',
    shortAnswer:
      'Unfollowing inactive accounts on X safely depends far more on speed per 15 minutes than on total daily volume. Even though standard accounts allow roughly 400 combined follow actions per day, firing more than 30 to 50 unfollows in a rapid burst regularly triggers temporary rate limits or unusual activity locks. Keep sessions small, pause on any slowdown, and verify before cutting.',
    intro: [
      'Most people only decide to clean up their X following list when the damage is already obvious. Years of conferences, crypto runs, meme accounts, or abandoned hobbies pile up until every scroll feels like walking through a ghost town mixed with engagement spam.',
      'The trap is assuming X treats unfollowing like cleaning email folders. It does not. X shares anti-churn defenses across both follows and unfollows, and most account locks happen because someone tried to delete 500 dead accounts during one lunch break.',
    ],
    table: {
      caption: 'Observed X Following & Unfollowing Safety Guardrails (2026)',
      headers: ['Account tier', 'Daily pool (follows + unfollows)', 'Short-window sensitivity', 'Conservative cleanup target'],
      rows: [
        ['New or dormant account', '100 to 150 combined', 'Very sensitive above 25/hour', '20 to 30/day in daytime slots'],
        ['Standard unverified account', 'Up to ~400 combined', 'Roughly 50 requests per 15 min', '35 to 45/day spaced with breaks'],
        ['X Premium verified account', 'Up to ~1,000 combined', 'Watched closely for rapid burst speed', '50 to 80/day max across the day'],
      ],
    },
    sections: [
      {
        id: 'daily-and-window-limits',
        heading: 'What is the real X unfollow limit per day and per 15 minutes?',
        directAnswer:
          'X does not publish an isolated unfollow cap, because unfollows share a combined follow-action budget of roughly 400 actions per day for standard accounts and around 1,000 for X Premium. More importantly, X enforces a tight short-window limit near 50 requests every 15 minutes.',
        paragraphs: [
          'Blog posts often quote "400 unfollows per day" as a green light to wipe 399 profiles at 9:00 AM. In practice, X monitors velocity inside narrow rolling windows. Clicking Unfollow 40 times in ninety seconds looks identical to an automated follow-churn script.',
          'Remember also that following new people on the same day draws from the exact same combined pool. If your account is new, recently reactivated, or already triggered a verification prompt this week, your safe threshold drops sharply toward 20 to 30 daily trims.',
        ],
        bullets: [
          {
            label: 'Combined action budget',
            text: 'New follows and unfollows share the same daily quota, so heavy cleanup days should avoid follow sprees.',
          },
          {
            label: 'Velocity over volume',
            text: 'Spreading 40 unfollows across five daylight hours generates far less risk than finishing 40 in three minutes.',
          },
          {
            label: 'Dormancy flag',
            text: 'Accounts that sat idle for months trigger fraud challenges faster than daily active accounts when sudden bulk mutations begin.',
          },
        ],
      },
      {
        id: 'how-to-prepare-cleanup',
        heading: 'How to prepare an inactive-account cleanup before cutting anyone',
        directAnswer:
          'Before clicking unfollow on a single profile, separate real mutual friends and quiet lurkers from truly dead or off-topic accounts. Auditing in two stages prevents social awkwardness and avoids wasting daily budget on accounts you later re-follow.',
        paragraphs: [
          'An inactive handle is not always someone who left X forever. Close coworkers, indie makers, or friends sometimes lurk for months without posting while still reading replies and DMs. Pruning blindly based on "last tweet date" alone often clears people you genuinely care about keeping in touch with.',
          'Spend five minutes scanning the top layer of your Following tab on desktop. Protect mutuals who follow you back, bookmark journalists or researchers whose work you value even if they post quarterly, and stage candidates in a review list first.',
        ],
        steps: [
          {
            title: 'Lock mutuals and quiet friends first',
            detail: 'Filter out mutual followers or whitelist specific handles so an unfollow batch never accidentally cuts friends.',
          },
          {
            title: 'Separate 90-day ghost accounts from low-frequency writers',
            detail: 'True inactive clutter shows zero posts, zero likes, broken avatars, or suspended handles over 6 to 12+ months.',
          },
          {
            title: 'Preview choices in practice mode',
            detail: 'Review your Cut list calmly before live unfollowing begins. If you hesitate on a handle, Keep or Mute them instead.',
          },
        ],
      },
      {
        id: 'how-to-pace-batches',
        heading: 'How to pace unfollow batches safely across multiple days',
        directAnswer:
          'Safe unfollowing feels boring by design: work in short sessions of 25 to 50 unfollows spread through normal waking hours, wait several minutes between bursts, and spread a 1,000-account cleanup over two or three weeks.',
        paragraphs: [
          'Manual unfollowing in the X interface is naturally paced because reading bios and clicking confirmation modals takes several seconds per account. The danger appears when users switch to aggressive browser macros or zero-delay loops that fire requests back to back.',
          'Whether you trim by hand or use a local tool like Bonsai, treat cleanup like pruning an actual plant: 25 to 40 accounts per day in daytime windows clears 800+ stale follows in three weeks while keeping your account rhythm human. Bonsai enforces this slow default (~40/day on Safe, ~25/day on Gentle) and refuses instant thousand-account sweeps.',
        ],
      },
      {
        id: 'rate-limit-warning',
        heading: 'What should you do if X shows a rate limit warning or lag?',
        directAnswer:
          'Stop immediately at the first rate-limit toast, retry slowdown, or captcha prompt, and pause all follow/unfollow activity for at least 24 hours. Pushing through throttled responses is the fastest way to upgrade a mild cooldown into a multi-day lock.',
        paragraphs: [
          'That pattern repeats constantly during aggressive cleanups: someone ignores one "Rate limit exceeded" banner, waits ten minutes, runs their script again, and wakes up locked behind phone verification or write restrictions.',
          'If your clicks stall or X rejects an unfollow call, close the workflow, leave the account alone until the next day, and lower your daily cap by half when you resume.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can I unfollow everyone on X at once without getting locked?',
        answer:
          'No. X has no native "unfollow all" button, and firing thousands of unfollow calls in one burst reliably triggers automated rate limits, temporary write blocks, or unusual activity locks. Large cleanups should be broken into small daily batches over weeks.',
      },
      {
        question: 'Does unfollowing count toward the same daily limit as following?',
        answer:
          'Yes. Platform tests indicate follows and unfollows draw from the same daily action pool (roughly 400 combined actions for unverified accounts and ~1,000 for Premium), while rapid per-minute bursts trigger independent short-window locks.',
      },
      {
        question: 'How long does an X rate limit last if I unfollowed too fast?',
        answer:
          'Short rolling window limits typically reset after 15 to 60 minutes, though repeated hits or churn flags can enforce a 24 to 48 hour cooldown or trigger an account verification challenge.',
      },
      {
        question: 'Why does Bonsai limit trimming to around 40 accounts a day?',
        answer:
          'Bonsai defaults to ~40 trims per day during daytime windows (with an automatic 24-hour pause on any slowdown) specifically so cleanup stays inside natural human cadence rather than mimicking automation bots.',
      },
    ],
    relatedSlugs: [
      'why-pasting-console-unfollow-scripts-gets-x-accounts-locked',
      'how-to-audit-your-x-following-without-unfollowing-friends',
    ],
  },
  {
    slug: 'why-your-x-feed-feels-broken-after-years-of-following',
    category: 'Feed Hygiene',
    title: 'Why Your X Feed Feels Broken & How to Clean It · Bonsai',
    h1: 'why your X feed feels broken after years of following',
    description:
      'Understand how stale accounts from past years poison your X For You and Following tabs, and step-by-step ways to rebuild a cleaner timeline.',
    primaryQuery: 'why is my x feed so bad',
    readingTime: '5 min read',
    publishedAt: '2026-12-11',
    updatedAt: '2026-12-11',
    shortAnswer:
      'Your X feed breaks over time because both timelines are shaped by outdated follows: the Following tab fills with pivoted or repost-heavy accounts from past interests, while the For You model uses your follow graph, recent replies, and dwell time to pull louder adjacent clusters into your screen.',
    intro: [
      'Eventually an aging X account crosses a quiet threshold: you open Home expecting updates from friends and builders you chose years ago, and instead wade through arguments, recycled threads, or topics you lost interest in three years back. Clearing the app cache or reinstalling the mobile client does nothing, because the clutter lives inside your social graph and behavioral signals.',
      'Even switching exclusively to the reverse-chronological Following tab stops working nicely once your following list passes 800 or 1,500 accounts. Half of them go silent, a third pivot into political outrage or affiliate threads, and genuine updates from real people get buried ten minutes after posting.',
    ],
    sections: [
      {
        id: 'why-old-follows-spoil-both-feeds',
        heading: 'Why does an old X following list spoil both Following and For You?',
        directAnswer:
          'Stale follows inject noise in two directions at once: accounts that pivoted to reposting viral outrage crowd out real peers in your Following tab, and X treats who you follow as a baseline cluster signal when choosing what stranger posts appear in For You.',
        paragraphs: [
          'Accounts rarely stay frozen in the topic you followed them for in 2021. Design accounts become engagement farms, tech commentators pivot into full-time culture commentary, and parked brand handles start scheduling automated threads every four hours.',
          'Meanwhile, every active noisy handle in your list keeps pulling related replies and quote-reposts into your graph. Leaving 400 off-topic follows connected forces both feeds to carry years of expired curiosity. Even people who never touch the For You tab watch their chronological timeline drown under automated reposts from handles they barely remember clicking Follow on.',
        ],
      },
      {
        id: 'for-you-dwell-time-trap',
        heading: 'Why does For You show angry or political posts you dislike?',
        directAnswer:
          'X recommendation weights treat stopping to read a post, expanding replies, or arguing back as positive engagement signals, while your older Interests checkboxes lock in stale broad topics until you manually uncheck them.',
        paragraphs: [
          'People often assume hating a post keeps it away. In reality, pausing for four seconds on rage-bait ("dwell time") or opening the replies to see what others wrote tells the ranking system to surface more posts from that exact community cluster.',
          'At the same time, X silently builds an automated Interests list under your privacy settings based on old clicks and legacy follows. If you joined during a breaking news cycle or followed broadly years ago, those checked boxes keep feeding content forever until you clear them by hand.',
        ],
        bullets: [
          {
            label: 'For You defaults back',
            text: 'Mobile and desktop clients regularly reset focus onto For You instead of Following after reloads, exposing unpruned clusters again.',
          },
          {
            label: 'Repost cascades',
            text: 'Three noisy accounts who repost dozens of threads daily easily outweigh fifty thoughtful writers who post once a week.',
          },
          {
            label: 'Dead following bloat',
            text: 'Keeping thousands of inactive follows makes personal timeline discovery harder and buries real friends inside endless scroll.',
          },
        ],
      },
      {
        id: 'step-by-step-feed-reset',
        heading: 'How to reset your X feed step by step without starting a new account',
        directAnswer:
          'You can recover an old X timeline in four concrete steps: clear automated Interests checkboxes, mute recurring spam words on Home timeline, aggressively click "Not interested" on stray For You cards, and steadily prune off-topic follows.',
        paragraphs: [
          'You do not have to throw away a decade-old handle just to get a calm timeline back. Working through X settings handles the short-term algorithmic bleed in ten minutes, while gradual unfollowing fixes the underlying source over a couple of weeks.',
          'Think of settings cleanup as turning off the faucet and following cleanup as draining the stagnant water. Doing both stops old topics from drifting back whenever X reloads your home view.',
        ],
        steps: [
          {
            title: 'Untick automated X Interests',
            detail: 'Open Settings and privacy, choose Privacy and safety, open Content you see, tap Interests, and uncheck topics you no longer want injected.',
          },
          {
            title: 'Add Muted words specifically for Home timeline',
            detail: 'Under Mute and block, add recurring buzzwords, crypto tickers, or spam phrases with Home timeline enabled.',
          },
          {
            title: 'Use "Not interested" instead of reading replies',
            detail: 'Never expand rage-bait threads to read comments. Hit the three-dot menu and select Not interested in this post.',
          },
          {
            title: 'Prune stale and pivoted follows cleanly',
            detail: 'Spend 10 minutes a week trimming inactive or pivoted accounts (manually or via a slow-paced review queue) so Following becomes enjoyable again.',
          },
        ],
      },
      {
        id: 'when-switching-tab-not-enough',
        heading: 'When is just switching to the Following tab not enough?',
        directAnswer:
          'Switching to the Following tab only restores chronological sanity if the underlying list is small and intentional. Once high-volume reposters and stale accounts dominate who you follow, even chronological mode turns into a firehose you have to mute away.',
        paragraphs: [
          'Many users toggle over to Following expecting relief, only to see one acquaintance reposting 40 political threads a morning or five abandoned accounts cluttering their searches. Toggling the tab hides For You strangers, not the noise inside your own follow list.',
          'Combining muted words and disabled reposts for polite mutuals with a calm, multi-week unfollow cleanup lets you open the Following tab (or small pinned X Lists for close circles) and recognize almost every name on screen again.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does clearing my X app cache reset the feed algorithm?',
        answer:
          'No. Clearing local app cache only removes downloaded media and temporary storage. Your Following graph, Interests profile, and recent engagement signals live on X servers.',
      },
      {
        question: 'Why does X keep switching my home timeline back to For You?',
        answer:
          'X clients periodically default back to For You after full reloads or updates. Re-selecting the Following tab (or creating pinned X Lists for close circles) helps keep timelines chronological.',
      },
      {
        question: 'Will unfollowing 300 old accounts fix my For You feed too?',
        answer:
          'Over one to two weeks, yes. Removing dead and off-topic accounts shrinks noisy repost exposure and gradually shifts your account baseline toward the people you actually read and bookmark.',
      },
    ],
    relatedSlugs: [
      'how-to-audit-your-x-following-without-unfollowing-friends',
      'how-to-unfollow-inactive-accounts-on-x-safely',
    ],
  },
  {
    slug: 'free-circleboom-alternatives-2026',
    category: 'Tool Comparison',
    title: 'Free Circleboom Alternatives for X Cleanup (2026) · Bonsai',
    h1: 'free Circleboom alternatives in 2026: an honest breakdown',
    description:
      'Compare manual cleanup, Bonsai, Circleboom Pro, Redact, and scripts using verified 2026 pricing, real paywall catches, and honest tradeoffs.',
    primaryQuery: 'circleboom alternative',
    readingTime: '6 min read',
    publishedAt: '2026-12-11',
    updatedAt: '2026-12-11',
    shortAnswer:
      'Most "free" X unfollow tools in 2026 let you inspect your following list behind an account link before locking actual unfollows behind paid tiers like Circleboom Pro (~$29.99/mo billed annually, ~$44.99/mo monthly) or Redact Pro ($95.88/year). If you just want to clean your personal desktop X following list with zero subscription, manual pruning or a local-first extension like Bonsai avoids the paywall trap.',
    intro: [
      'Nearly every "free unfollow tool" search ends the exact same way: you connect your X account, wait several minutes for your following list to load, see dozens of inactive handles highlighted, and then hit a mandatory monthly paywall the second you click Unfollow.',
      'Paid cloud tools are not scams for teams that need scheduled publishing or cross-platform deletion, but most individual users only want to tidy an overgrown X account once without handing over a credit card or remembering two separate cancellation pages.',
    ],
    table: {
      caption: '2026 X Unfollow & Cleanup Options Compared',
      headers: ['Method / Tool', '2026 Pricing Reality', 'Where data runs', 'Honest strengths & catches'],
      rows: [
        ['Manual on x.com', '$0 free forever', 'X web / mobile app', 'Zero extra software; exhausting above ~250 accounts with zero inactivity filter.'],
        ['Bonsai (open source)', '$0 free (optional personal AI key)', 'Local Chrome browser storage', 'No signup, locks mutuals, slow human pace (~40/day); desktop Chromium + manual ZIP install only.'],
        ['Circleboom Twitter', 'Free = preview only. Unfollow requires Pro (~$29.99/mo annual, ~$44.99/mo monthly).', 'Cloud servers via OAuth', 'Strong cloud filters & analytics for 25k followers; steep paywall, ~2/5 Trustpilot billing complaints.'],
        ['Redact.dev', 'Free = last 30 days posts. X mass unfollow needs Pro (~$7.99/mo billed $95.88/yr).', 'Local desktop / mobile app', 'Great if wiping 35+ platforms (Reddit, Discord, X); overkill annual plan for X-only trimming.'],
        ['Raw Console Snippets', '$0 free', 'Active browser page', 'Zero pacing causes rapid unusual-activity locks and can expose cookies if copied blindly.'],
      ],
    },
    sections: [
      {
        id: 'why-free-tools-paywall',
        heading: 'Why do most free X unfollow tools hit a paywall after scanning?',
        directAnswer:
          'Running cloud dashboards on X official paid APIs costs operators real money every month, so SaaS tools allow free previews to acquire signups and gate actual bulk mutations behind Pro plans.',
        paragraphs: [
          'Back in 2018, dozens of tiny free websites connected to X for pennies. After X gated its developer tiers behind high monthly minimums, cloud tools had to recover infrastructure costs from fewer paying subscribers.',
          'The catch most users discover late is the tier structure: Circleboom Twitter prices tweet deletion on Limited (~$9.99/mo annual or ~$27.99/mo monthly), gates unfollowing and non-follower filtering behind Pro (~$29.99/mo annual or ~$44.99/mo monthly), bills Circleboom Publish as a separate product, and generally treats subscriptions as non-refundable on automatic renewal (averaging ~2 out of 5 stars on Trustpilot).',
        ],
      },
      {
        id: 'comparing-alternatives',
        heading: 'How do Manual, Bonsai, Circleboom, and Redact compare for real users?',
        directAnswer:
          'Manual cleanup wins for under 200 accounts, Bonsai fits personal desktop cleanups without cloud subscriptions, Redact makes sense for full multi-network privacy wipes, and Circleboom fits paid social media teams wanting analytics dashboards.',
        paragraphs: [
          'If your following count sits at 180 and only 30 accounts annoy you, installing anything at all is overkill. Spend ten quiet minutes scrolling your Following tab directly on X with coffee.',
          'Once your list passes 600 to 4,000 handles, manual triage turns miserable. Local Chrome tools like Bonsai avoid server OAuth and paid tiers entirely by reading what X already rendered inside your open desktop tab, storing choices locally, and letting you sort candidates with an AI chat you already have open or an optional personal API key.',
        ],
      },
      {
        id: 'when-paid-tools-win',
        heading: 'When should you actually pay for Circleboom or Redact instead of using Bonsai?',
        directAnswer:
          'Pay for Circleboom if you manage brand/client accounts from one web dashboard, need analytics for large accounts (25,000+ followers), or want scheduled publishing; pay for Redact Pro if you want one tool to wipe posts across Reddit, Discord, Facebook, and X.',
        paragraphs: [
          'Bonsai intentionally refuses to compete on everything. It has no social scheduler, no follower growth charts, no multi-client agency workspace, and no old-tweet bulk eraser.',
          'Redact excels when privacy minimalism is your main goal across 35 platforms at once. Circleboom fits social managers whose company expenses the monthly fee and who prefer cloud filtering without leaving a desktop browser open.',
        ],
      },
      {
        id: 'bonsai-honest-limits',
        heading: 'What are Bonsai’s honest limitations today?',
        directAnswer:
          'Bonsai only runs on desktop Chromium browsers (Chrome, Brave, Edge, Arc), requires a one-minute manual unpacked folder load instead of one-click Web Store install, and refuses to bulk-unfollow thousands of people instantly.',
        paragraphs: [
          'Knowing what a tool cannot do before installing saves wasted effort. Because Bonsai avoids cloud relays and unthrottled scripts, you have to keep a Chromium browser open during daytime trimming windows (~40 accounts/day Safe pace, ~25/day Gentle pace, custom hard-capped at 100/day).',
        ],
        bullets: [
          {
            label: 'Desktop Chromium only',
            text: 'Mobile Chrome, Safari, iOS, and Android X apps cannot run Chrome side-panel extensions.',
          },
          {
            label: 'Manual ZIP load right now',
            text: 'Until a Chrome Web Store listing ships, installation uses Chrome Developer mode with an open-source ZIP folder.',
          },
          {
            label: 'Intentionally patient',
            text: 'If you insist on dropping 4,000 follows tonight regardless of lock risk, Bonsai blocks that behavior.',
          },
        ],
      },
    ],
    faqs: [
      {
        question: 'Is Circleboom completely free to unfollow non-followers in 2026?',
        answer:
          'No. Circleboom lets you preview your dashboard on the free tier, while unfollowing non-followers and inactive accounts requires a paid Pro plan (roughly $29.99/mo billed annually or ~$44.99/mo monthly).',
      },
      {
        question: 'Does Redact work for X unfollowing without a subscription?',
        answer:
          'Redact’s free tier limits deletion mainly to recent 30-day posts. Mass unfollowing on X requires Redact Pro (~$7.99/mo billed annually at $95.88/year).',
      },
      {
        question: 'How is Bonsai free without selling user data or requiring an account?',
        answer:
          'Bonsai has no backend servers, databases, or cloud API keys to subsidize. Everything runs locally inside Chrome storage on your computer, and any AI triage uses your existing AI chat or optional direct key.',
      },
    ],
    relatedSlugs: [
      'local-chrome-extensions-vs-oauth-x-tools',
      'how-to-unfollow-inactive-accounts-on-x-safely',
    ],
  },
  {
    slug: 'local-chrome-extensions-vs-oauth-x-tools',
    category: 'Privacy & Security',
    title: 'Local Chrome Extensions vs OAuth X Tools · Bonsai',
    h1: 'local Chrome extensions vs cloud OAuth tools: security teardown',
    description:
      'Compare browser-local extensions against cloud OAuth X tools, inspect extension network traffic in Chrome, and revoke old connected apps.',
    primaryQuery: 'revoke app access x',
    readingTime: '6 min read',
    publishedAt: '2026-12-11',
    updatedAt: '2026-12-11',
    shortAnswer:
      'Cloud OAuth X tools receive long-lived remote tokens so external servers can read data or post actions while your laptop is shut off. Browser-local extensions stay inside your logged-in Chrome tab without handing passwords or OAuth tokens to a third-party server, but still demand checking exact network requests and permissions.',
    intro: [
      'Years of clicking "Authorize app" for old analytics toys, giveaways, or cleanup sites leave behind invisible third-party keys attached to your X profile. When users switch to Chrome extensions instead, a second anxiety appears: how do you know a browser extension is not secretly forwarding your cookies or account list somewhere?',
      'Security claims on landing pages mean nothing unless you can verify them yourself. Fortunately, Chrome gives every user built-in tools to watch exactly what an extension sends on the wire in thirty seconds without reading a single file of code.',
    ],
    table: {
      caption: 'Cloud OAuth Dashboards vs Local Chrome Extensions',
      headers: ['Dimension', 'Cloud OAuth SaaS Tools', 'Local Chrome Side-Panel Extensions'],
      rows: [
        ['Where credentials sit', 'Remote provider servers store OAuth keys.', 'Active X browser session only; zero remote OAuth keys.'],
        ['Where follow data lives', 'External databases sync profiles and caches.', 'Chrome local storage on your computer only.'],
        ['Runs with laptop closed', 'Yes, scheduled server workers run anytime.', 'No, browser tab must stay open in active hours.'],
        ['Self-audit method', 'Trust vendor policy plus X Connected apps logs.', 'Inspect Chrome Service Worker Network tab live.'],
      ],
    },
    sections: [
      {
        id: 'oauth-vs-local-execution',
        heading: 'What happens when you grant OAuth to a cloud tool versus running locally?',
        directAnswer:
          'Granting OAuth access creates an ongoing server-to-X permission token stored by an external company until you revoke it, whereas local extensions act solely inside your own desktop browser session without sending X credentials away.',
        paragraphs: [
          'With cloud SaaS dashboards, their server holds your authorization token and calls X APIs from cloud IP ranges. Once granted, a remote app can keep reading or storing cached profile snapshots long after you close your browser tab, and poorly vetted dashboards can even trigger unexpected follow prompts upon linking.',
          'By contrast, a local browser side panel reads details already rendered on x.com/following inside Chrome memory and saves decisions strictly inside Chrome local storage. Nothing leaves your computer unless you explicitly run an optional AI request or choose to preview and submit an opt-in issue report with handles, links, emails, and bios stripped.',
        ],
      },
      {
        id: 'inspect-extension-network-traffic',
        heading: 'How to verify whether any Chrome extension phones home using DevTools',
        directAnswer:
          'Open chrome://extensions, enable Developer mode, click "Inspect views: service worker" on any extension, and watch the Network tab while browsing X to see every external domain that extension actually calls.',
        paragraphs: [
          'You do not need programming experience to catch quiet telemetry. Chrome separates extension background workers, side panels, and normal web pages into distinct contexts, each with its own transparent Network inspector.',
          'Any external analytics endpoint, remote logging webhook, or third-party data collector shows up immediately as an outgoing request with full headers and target hostname.',
        ],
        steps: [
          {
            title: 'Open the background worker inspector',
            detail: 'Visit chrome://extensions in Chrome, turn on Developer mode, find the extension card, and click Inspect views: service worker.',
          },
          {
            title: 'Record background traffic live',
            detail: 'Switch to the Network tab, turn on Preserve log, and open your X Following view. Strictly local extensions make zero requests to remote sync servers.',
          },
          {
            title: 'Inspect the extension side panel itself',
            detail: 'Right-click inside the extension side panel, choose Inspect, and check its Network tab as well so you confirm direct AI requests go solely to your selected AI provider.',
          },
        ],
      },
      {
        id: 'how-to-revoke-x-oauth-apps',
        heading: 'How to revoke third-party app access on X right now',
        directAnswer:
          'Go to X Settings and privacy, open Security and account access, click Apps and sessions, choose Connected apps, inspect permissions on each old app, and click Revoke app permissions.',
        paragraphs: [
          'Every time you test a web dashboard and walk away, its OAuth link stays active inside X settings until manually disconnected. Cleaning out stale connected apps takes two minutes and cuts off future server-side actions immediately.',
          'Remember two practical boundaries: revoking OAuth stops new API calls right away, yet it cannot automatically purge follower lists a third party cached before revocation, nor does it cancel an external paid billing plan.',
        ],
        bullets: [
          {
            label: 'Exact X menu path',
            text: 'More -> Settings and privacy -> Security and account access -> Apps and sessions -> Connected apps -> Revoke app permissions.',
          },
          {
            label: 'Permissions hygiene',
            text: 'Legitimate integrations always send you through an official x.com consent screen. Never enter your raw X password directly into a third-party app box.',
          },
          {
            label: 'When to rotate passwords',
            text: 'If you ever spot an unfamiliar app holding write or DM access, revoke it immediately and change your X password to expire stray active sessions.',
          },
        ],
      },
      {
        id: 'local-extension-risks',
        heading: 'What risks do browser extensions still carry?',
        directAnswer:
          'Any installed Chrome extension with host permissions on x.com can read pages on that origin, which is why minimal host scope, auditable local files, and zero hidden store auto-updates matter as much as local storage.',
        paragraphs: [
          'Local execution eliminates third-party OAuth storage, not trust requirements altogether. Store extensions can push automatic background updates that change behavior silently without prompting you again unless permissions expand.',
          'Checking requested host permissions before installing, preferring open-source code you can inspect locally, and loading only from trusted releases keep your attack surface tight.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can a local Chrome extension run while my laptop is asleep?',
        answer:
          'No. Because no cloud server holds your X session token, a local extension only checks lists or spaces out unfollow actions when Chrome and your desktop are awake.',
      },
      {
        question: 'Does revoking an app on X automatically cancel a paid subscription?',
        answer:
          'No. Disconnecting OAuth on X stops technical access to your X profile, while recurring billing must always be canceled separately inside that vendor account page.',
      },
      {
        question: 'Does Bonsai send my following list or handles to a Bonsai server?',
        answer:
          'No. Bonsai stores scanned profiles, notes, and queue decisions only inside Chrome local storage on your device and runs no user accounts or sync backend.',
      },
    ],
    relatedSlugs: [
      'free-circleboom-alternatives-2026',
      'why-pasting-console-unfollow-scripts-gets-x-accounts-locked',
    ],
  },
  {
    slug: 'how-to-audit-your-x-following-without-unfollowing-friends',
    category: 'Triage Strategy',
    title: 'How to Audit X Following Without Cutting Friends · Bonsai',
    h1: 'how to audit your X following list without unfollowing friends',
    description:
      'Stop pruning blind. Learn when to mute mutuals instead of unfollowing, protect quiet friends, and test cuts in practice mode safely.',
    primaryQuery: 'unfollow non followers x',
    readingTime: '6 min read',
    publishedAt: '2026-12-11',
    updatedAt: '2026-12-11',
    shortAnswer:
      'Auditing your X following list safely means separating social ties from feed noise: keep and lock real mutuals (muting loud acquaintances instead of unfollowing), keep high-signal non-followers you actually read, and target genuinely dead, spammy, or off-topic accounts using a practice queue first.',
    intro: [
      'Almost every mass-unfollow guide tells users to wipe everyone who does not follow back. Anyone who follows researchers, software maintainers, journalists, or artists knows that rule destroys the best part of X while keeping noisy mutuals who repost ten arguments before noon.',
      'On the flip side, hesitating over every mutual keeps people stuck at 2,400 follows forever. You worry a quiet college friend only lurks, or fear an industry peer notices an unfollow drop and takes it personally. You need clearer triage rules, not blunter automation.',
    ],
    table: {
      caption: 'Three-Way Triage Guide: Keep, Mute, or Unfollow',
      headers: ['Account archetype', 'Follows you back?', 'Best action', 'Why it works'],
      rows: [
        ['Close friends & quiet lurkers', 'Often yes', 'Lock Keep', 'Preserves social connection and DMs even when they rarely post publicly.'],
        ['Loud coworkers / peers', 'Yes (mutual)', 'Keep follow + Mute on X', 'Clears feed clutter with zero alert, preserving mutual status and replies.'],
        ['Writers, labs & journalists', 'Usually no', 'Keep', 'High-value reading sources should never be punished for low follow-back ratios.'],
        ['Abandoned 2019–2023 hype pages', 'No', 'Cut slowly', 'Dead or pivoted handles shrink signal without adding social value.'],
      ],
    },
    sections: [
      {
        id: 'why-cut-non-followers-is-wrong',
        heading: 'Why is unfollowing every non-follower usually a bad strategy?',
        directAnswer:
          'High-signal writers, primary news sources, domain experts, and open-source builders follow very few accounts relative to their audience, so a blind "cut non-followers" rule deletes the best posts on your feed.',
        paragraphs: [
          'Follow-back ratio metrics come from old growth-hacking playbooks, not real reading habits. An indie developer with 18,000 followers who shares deep engineering notes once a week rarely follows casual readers back, yet she is the exact reason you keep X open.',
          'Meanwhile, mutual follow-for-follow accounts from five years ago often clutter timelines endlessly simply because they hit Follow Back once in 2020. Judging an account by whether they follow you tells you almost nothing about whether their posts improve your morning feed.',
        ],
      },
      {
        id: 'mute-vs-unfollow',
        heading: 'When should you mute a mutual instead of unfollowing them?',
        directAnswer:
          'Mute rather than unfollow whenever keeping the social tie, DM channel, or polite acquaintance matters more than making your Following counter look slightly smaller.',
        paragraphs: [
          'Muting clears someone’s posts and reposts from your timeline cleanly while leaving your follow state intact and sending zero notifications. Direct messages still arrive normally, and if they ever check your profile Following list, their name stays right where they expect it.',
          'This solves 80% of awkward cleanup hesitation around coworkers, old roommates, conference acquaintances, and sensitive peers whose volume overwhelms your feed even though you genuinely like them offline.',
        ],
        bullets: [
          {
            label: 'Unfollow cleanly',
            text: 'Dead bots, suspended stubs, dormant promo pages, old follow-for-follow strangers, and non-mutual accounts whose niche drifted completely away from yours.',
          },
          {
            label: 'Mute and keep following',
            text: 'Friendly mutuals who repost thirty hot takes a day, colleagues, and acquaintances whose direct replies you still enjoy.',
          },
          {
            label: 'Turn off reposts only',
            text: 'Authors you want to read in their own voice without seeing sixty daily reposts from unrelated accounts.',
          },
        ],
      },
      {
        id: 'three-tier-audit-system',
        heading: 'How to triage your X list in three calm passes',
        directAnswer:
          'Break triage into three repeatable decisions: lock mutuals and true favorites, isolate inactive ghost accounts or stale topics for unfollowing, and resolve unsure middle accounts with bio plus recent-post context.',
        paragraphs: [
          'Trying to judge 1,500 people one browser tab at a time creates decision fatigue after thirty profiles. Sorting accounts into clean Keep, Lock, and Cut buckets lets your judgment focus strictly on borderline edge cases instead of scrolling aimlessly.',
          'Spread the audit over a few short coffee-break passes: sort a batch of 100 profiles, double-check anyone tagged as unsure, and let the approved queue drain slowly.',
        ],
        steps: [
          {
            title: 'Auto-protect mutuals first',
            detail: 'Have Bonsai or a manual checklist lock everyone who follows you back as a safe baseline so accidental clicks never drop friends.',
          },
          {
            title: 'Sweep obvious non-mutual clutter',
            detail: 'Review dormant accounts, generic promo pages, and past hobbies you dropped years ago and queue them for Cut.',
          },
          {
            title: 'Spot-check unsure handles by hand',
            detail: 'Skim the short middle group yourself. If a bio reads familiar or makes you pause even two seconds, keep or mute rather than cutting.',
          },
        ],
      },
      {
        id: 'practice-mode-confidence',
        heading: 'How practice mode removes cleanup regret before live unfollows',
        directAnswer:
          'Running your review queue in practice mode lets you walk through triage decisions, inspect pacing counts, and rehearse unfollows without touching a single live X follow state.',
        paragraphs: [
          'Fear of irreversible mistakes stops most cleanups before they start. Testing a small queue in practice mode confirms you kept close friends locked, validates how AI sorting interpreted vague bios, and leaves your real X account untouched until you switch practice mode off.',
          'Once live trimming runs, Bonsai paces only your explicit Cut list during daytime windows and records every trimmed handle locally across a 14-day view, pairing an Undo action (which reverts the cleaning log entry back to Review) with a direct Open on X link so you can visit their profile and follow again anytime.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does X notify people when you unfollow or mute them?',
        answer:
          'No. X never sends an alert for unfollowing or muting. Only external follower-tracker apps or someone manually scrolling your list can spot an unfollow, whereas a mute keeps you listed as following.',
      },
      {
        question: 'Can Bonsai accidentally unfollow my mutual friends?',
        answer:
          'Mutual followers are locked Keep by default in Bonsai so bulk sorting never queues them for removal unless you explicitly unlock an individual handle yourself.',
      },
      {
        question: 'Does muting someone affect their ability to reply or DM me?',
        answer:
          'No. Muting hides their posts from your home timeline without breaking mutual follow status or blocking Direct Messages and direct mentions.',
      },
      {
        question: 'What if I unfollow someone by mistake during a cleanup?',
        answer:
          'Bonsai records trimmed accounts in your local Done history so you can Undo the log entry back to Review and click Open on X to visit their profile and re-follow directly.',
      },
    ],
    relatedSlugs: [
      'why-your-x-feed-feels-broken-after-years-of-following',
      'how-to-unfollow-inactive-accounts-on-x-safely',
    ],
  },
  {
    slug: 'why-pasting-console-unfollow-scripts-gets-x-accounts-locked',
    category: 'Troubleshooting',
    title: 'Why Console Unfollow Scripts Lock X Accounts · Bonsai',
    h1: 'why pasting console unfollow scripts locks X accounts (and how to fix it)',
    description:
      'Discover why pasted console unfollow scripts trigger X unusual activity locks, how rate limits differ from bans, and safe unlock steps.',
    primaryQuery: 'why did x lock my account for unusual activity',
    readingTime: '6 min read',
    publishedAt: '2026-12-11',
    updatedAt: '2026-12-11',
    shortAnswer:
      'Pasting free browser console snippets to unfollow everyone in seconds triggers X unusual activity locks because rapid zero-delay button loops violate anti-automation velocity thresholds and lack realistic user pacing. Stop scripts immediately, unlock only on official x.com, and wait 24 to 48 hours before resuming slow manual or batched trims.',
    intro: [
      'This happens every day: you paste a short JavaScript loop from a post or chat thread into Chrome DevTools to wipe your following list in two minutes, watch a hundred buttons flip rapidly, and get kicked straight to an "unusual activity" lock screen.',
      'The script usually did not fail because of a syntax mistake. It failed because X anti-abuse defenses measure click cadence, short-window request density, network consistency, and follow-churn velocity far more strictly than casual tutorials mention.',
    ],
    table: {
      caption: 'X Cleanup Friction States Compared',
      headers: ['State', 'What triggers it', 'What you see', 'Typical recovery path'],
      rows: [
        ['Rate limit exceeded', 'Crossing ~50 requests per 15 min or daily ~400 pool', 'Temporary unfollow failures or toast banner', 'Stop scripts 1 to 24 hours and drop session pace'],
        ['Unusual activity lock', 'Rapid script loops, VPN bounce, or sudden churn', 'Logged-out verify prompt (email, SMS, puzzle)', 'Verify cleanly on official x.com, pause 24 to 48 hours'],
        ['Permanent suspension', 'Ignoring locks repeatedly or running aggressive bot churn', 'Account suspended appeal banner', 'Appeals only; automation tools cannot undo this'],
      ],
    },
    sections: [
      {
        id: 'why-console-scripts-trip-locks',
        heading: 'Why do pasted console unfollow scripts trip X unusual activity locks?',
        directAnswer:
          'Console loops fire dozens of unfollow requests in tight synchronous intervals without scroll pauses, reading delays, or hourly backoff, triggering immediate bot-churn signatures and HTTP rate-limit ceilings.',
        paragraphs: [
          'Even if someone adds a naive two-second or three-second timer inside a console snippet, firing 20 to 30 identical mutations every minute blows through X short-window limits (~50 requests per 15 minutes) inside three minutes flat.',
          'Worse, X aggregates risk scores across signals. Running a fast script on the same evening you turned on a VPN, switched laptops, or cleared cookies piles automation timing right on top of a new network fingerprint.',
          'There is also an overlooked browser security risk: pasting unverified or obfuscated JavaScript from random videos or posts gives that code full access inside your logged-in X session.',
        ],
        bullets: [
          {
            label: 'Unnatural request spacing',
            text: 'Real readers scroll, skim a bio, check mutuals, and wait; tight scripts fire uniform machine ticks.',
          },
          {
            label: 'Selector breakage',
            text: 'When X adjusts UI labels or button markup, careless snippets can click wrong elements or loop failed requests rapidly.',
          },
          {
            label: 'Ignoring throttle signals',
            text: 'Console scripts rarely stop on the first rate-limit error, hammering rejected endpoints dozens more times.',
          },
        ],
      },
      {
        id: 'rate-limit-vs-lock-vs-suspension',
        heading: 'What is the difference between a rate limit, a lock, and a suspension?',
        directAnswer:
          'A rate limit temporarily rejects requests for minutes to hours, an unusual-activity lock forces human verification (email, phone, or puzzle) to restore access, and a suspension freezes an account for repeated violations or churn.',
        paragraphs: [
          'Most first-time cleanup incidents stop at a soft rate limit or a temporary verification lock rather than a permanent suspension. Knowing which state you hit keeps you from making a simple cooldown worse by hammering Unfollow again twenty minutes later.',
          'If unfollow buttons silently snap back to "Following" on refresh without a lock screen, you usually hit a soft rate cap. Stepping away immediately almost always saves you from reaching the verification lock stage.',
        ],
      },
      {
        id: 'how-to-unlock-x-account',
        heading: 'How to unlock an X account flagged during following cleanup',
        directAnswer:
          'Close third-party tabs and extensions, log in directly on official x.com or the X mobile app, complete the requested phone, email, or challenge check once, and leave follow/unfollow actions untouched for 24 to 48 hours.',
        paragraphs: [
          'Never route through a third-party web dashboard or jump VPN locations while clearing an unusual-activity challenge. Clean browser state plus waiting out the timer resolves nearly all false-positive security locks cleanly.',
          'Once unlocked, take two minutes in X Settings to audit Connected apps and remove any legacy web managers or broken browser add-ons so no background job triggers another mutation while your trust score cools.',
        ],
        steps: [
          {
            title: 'Kill active scripts and disconnect sketchy apps',
            detail: 'Close the console tab, remove untrusted one-click cleanup add-ons, and revoke old OAuth connections under Connected apps.',
          },
          {
            title: 'Verify only via official x.com or official mobile app',
            detail: 'Complete the email, SMS code, or human puzzle challenge directly on X from your regular home network without jumping VPN nodes.',
          },
          {
            title: 'Hold off follow mutations for 24 to 48 hours',
            detail: 'Browse normally for a day or two so account trust counters settle before doing any gradual cleanup.',
          },
        ],
      },
      {
        id: 'why-slow-workflows-outlast-nukes',
        heading: 'Why slow, bounded browser workflows outlast one-click nuke scripts',
        directAnswer:
          'Patient tools with strict hourly caps, daytime-only activity windows, and instant pause rules clear hundreds of unwanted accounts over weeks without waking X anti-churn alarms.',
        paragraphs: [
          'If you wanted to unfollow 800 old handles tonight, finishing zero and sitting locked behind phone verification for 48 hours actually takes longer than pruning calmly across three weeks. Keeping your account healthy beats fake speed every time.',
          'Bonsai builds automatic 24-hour safety pauses, strict hourly bounds, and randomized daytime pacing directly into Chrome execution so an open tab never turns into a runaway script.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can pasting a JavaScript snippet into Chrome DevTools steal my X account?',
        answer:
          'Yes, if you paste unverified or obfuscated third-party code. Anything executed inside your logged-in x.com console runs with your active browser session permissions.',
      },
      {
        question: 'How long should I wait after hitting "Rate limit exceeded" on X?',
        answer:
          'Stop actions immediately and wait at least 24 hours before resuming any bulk follow or unfollow cleanup, then keep future sessions smaller.',
      },
      {
        question: 'Will removing an unfollow extension clear an active lock immediately?',
        answer:
          'Removing risky add-ons prevents repeat hits, though you still need to complete X verification prompts once and allow 24 to 48 hours of normal browsing for limits to cool.',
      },
      {
        question: 'Why did a console script still lock my account with a 3-second delay?',
        answer:
          'A flat 3-second delay runs 20 requests per minute, hitting roughly 300 actions in 15 minutes and exceeding X’s ~50-per-15-minute ceiling six times over.',
      },
    ],
    relatedSlugs: [
      'how-to-unfollow-inactive-accounts-on-x-safely',
      'local-chrome-extensions-vs-oauth-x-tools',
    ],
  },
];

export const GUIDE_SLUGS = GUIDES.map(guide => guide.slug);

export function getGuideBySlug(slug: string): GuideArticle | undefined {
  return GUIDES.find(guide => guide.slug === slug);
}

export function getRelatedGuides(guide: GuideArticle): GuideArticle[] {
  return guide.relatedSlugs
    .map(slug => getGuideBySlug(slug))
    .filter((item): item is GuideArticle => Boolean(item));
}
