export const SITE_URL = 'https://bonsai-x.vercel.app';
export const GITHUB_URL = 'https://github.com/0xMashrafe/bonsai';
export const RELEASES_URL = `${GITHUB_URL}/releases`;
export const LICENSE_URL = `${GITHUB_URL}/blob/main/LICENSE.md`;
export const ISSUES_URL = `${GITHUB_URL}/issues`;
export const DOWNLOAD_FILE = '/downloads/bonsai-chrome.zip';
export const DOWNLOAD_API = '/api/download';
export const VERSION = '2.1.0';

export function isLocalPreview(): boolean {
  if (typeof location === 'undefined') return false;
  return location.hostname === 'localhost' || location.hostname === '127.0.0.1';
}

export function downloadHref(source = 'download'): string {
  return isLocalPreview() ? DOWNLOAD_FILE : `${DOWNLOAD_API}?source=${encodeURIComponent(source)}`;
}

export const INSTALL_STEPS = [
  { title: 'Unzip the download', body: 'Find bonsai-chrome.zip on your computer and unzip it into a folder you can keep.' },
  { title: 'Open your extensions page', body: 'Go to chrome://extensions and turn on Developer mode in the top right corner.' },
  { title: 'Load the folder', body: 'Choose Load unpacked, then pick the unzipped Bonsai folder. Pin Bonsai to your toolbar.' },
];

export const SAFETY_RULES = [
  ['Safe pace', 'About 40 accounts a day, with random breaks and daytime-only activity.'],
  ['Extra Gentle pace', 'About 25 accounts a day when you want an even quieter rhythm.'],
  ['Custom pace', 'Choose your own pace, capped at 20 an hour and 100 a day.'],
  ['24 hour pause', 'Bonsai stops for a full day if X shows any sign of slowing down.'],
  ['Mutual lock', 'Anyone who follows you back stays protected automatically.'],
];

export const PROS = [
  'Everything stays local in your browser.',
  'No password, account, or AI subscription lock-in.',
  'Works with the AI you already use, including ChatGPT, Claude, and Gemini.',
  'Every trim has an Undo path and a 14-day progress tracker.',
];

export const LIMITS = [
  'Desktop Chromium browsers only. There is no mobile app.',
  'Manual unpacked install until the Chrome Web Store listing is ready.',
  'Intentionally slow at about 40 a day, never instant bulk unfollowing.',
];

export const FAQS = [
  {
    question: 'Is Bonsai safe for my X account?',
    answer: 'Bonsai uses your normal logged-in browser session and follows a slow human pace. It reads profiles X already loaded, protects mutuals, and pauses for 24 hours if X shows any slowdown.',
  },
  {
    question: 'Does Bonsai ever see my password or private messages?',
    answer: 'No. It never asks for your X password, never opens messages, and never sends profile data to a Bonsai server.',
  },
  {
    question: 'Does Bonsai have a server that stores my data?',
    answer: 'No. Profiles and decisions stay in Chrome local storage on your device. The only outside calls are optional calls your browser makes directly to an AI service you choose.',
  },
  {
    question: 'Is Bonsai free?',
    answer: 'Yes. Bonsai is free for personal use under FSL-1.1-MIT. The license becomes MIT after two years for each release.',
  },
  {
    question: 'Why is the install unpacked instead of from the Chrome Web Store?',
    answer: 'Bonsai is reviewed by its owner and distributed directly while the Chrome Web Store listing is being prepared. The steps take less than a minute and Chrome remembers the folder.',
  },
  {
    question: 'Which AI services can I use?',
    answer: 'You can copy a profile list into ChatGPT, Claude, Gemini, Grok, DeepSeek, or any chat you already use. An optional direct AI key setup is available in Settings.',
  },
  {
    question: 'Why does Bonsai go so slowly?',
    answer: 'Slow activity is the safety feature. Safe pace is about 40 a day, Extra Gentle is about 25 a day, and custom pace is capped at 20 an hour and 100 a day.',
  },
  {
    question: 'Can Bonsai unfollow someone who follows me back?',
    answer: 'No. Anyone who follows you back is locked automatically. You can still see them in the Locked view, but Bonsai will not trim them.',
  },
  {
    question: 'How do I update from v1.x?',
    answer: 'Download the new ZIP, unzip it, then use Load unpacked again or choose Reload on the Bonsai card in chrome://extensions. Your local decisions stay in place.',
  },
  {
    question: 'Is there a mobile version?',
    answer: 'Not today. Bonsai is a desktop Chromium extension for Chrome, Brave, Edge, and Arc.',
  },
];

export const ROUTE_META = {
  '/': {
    title: 'Bonsai · clean up your X following list',
    description: 'Bonsai is a free, local-first Chrome extension for cleaning up your X following list with the AI you already use. It trims slowly, protects mutuals, and keeps every decision on your device.',
  },
  '/download': {
    title: `Download Bonsai v${VERSION} for Chrome`,
    description: `Download Bonsai v${VERSION}, install it in Chrome, Brave, Edge, or Arc, and clean up your X following list at a calm, human pace.`,
  },
  '/terms': {
    title: 'Terms of Use · Bonsai',
    description: 'Plain-English terms for using Bonsai, a free local-first Chrome extension for curating your X following list.',
  },
  '/privacy': {
    title: 'Privacy Policy · Bonsai',
    description: 'How Bonsai keeps your X data local, avoids tracking cookies, and only sends a bug report when you explicitly choose to.',
  },
} as const;
