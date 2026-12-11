export const SITE_URL = 'https://bonsai-x.vercel.app';
export const GITHUB_URL = 'https://github.com/0xMashrafe/bonsai';
export const RELEASES_URL = `${GITHUB_URL}/releases`;
export const LICENSE_URL = `${GITHUB_URL}/blob/main/LICENSE.md`;
export const ISSUES_URL = `${GITHUB_URL}/issues`;
export const VERSION = '2.1.0';

export function isLocalPreview(): boolean {
  if (typeof location === 'undefined') return false;
  return location.hostname === 'localhost' || location.hostname === '127.0.0.1';
}

export const ROUTE_META = {
  '/': {
    title: 'Bonsai · clean up your X following list',
    description: 'Bonsai is a free, local-first Chrome extension that cleans up your X following list with the AI you already use. Slow trims, locked mutuals, local data.',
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
