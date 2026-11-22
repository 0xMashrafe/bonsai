import { defineContentScript } from '#imports';
import { executeProfileAction } from '../lib/autopilot';
import type { ExtensionMessage } from '../lib/messages';
import { extractDomAccounts, isFollowingUrl } from '../lib/page-utils';
import type { CapturedAccount } from '../lib/types';

const wait = (milliseconds: number) => new Promise<void>(resolve => setTimeout(resolve, milliseconds));
const random = (min: number, max: number) => min + Math.random() * (max - min);

export default defineContentScript({
  matches: ['https://x.com/*'],
  runAt: 'document_idle',
  main(ctx) {
    let scanning = false;
    const seen = new Set<string>();

    const forward = (users: CapturedAccount[]) => {
      users.forEach(user => seen.add(user.handle));
      if (users.length) void chrome.runtime.sendMessage({ type: 'accounts:add', users } satisfies ExtensionMessage).catch(() => undefined);
    };

    ctx.addEventListener(window, 'message', (event: MessageEvent) => {
      if (event.source !== window || event.origin !== 'https://x.com') return;
      const data = event.data as { source?: unknown; users?: unknown } | null;
      if (data?.source !== 'bonsai-sniffer' || !Array.isArray(data.users)) return;
      forward(data.users as CapturedAccount[]);
    });

    const collectDom = () => forward(extractDomAccounts(document));
    const scan = async () => {
      if (scanning) return;
      scanning = true;
      seen.clear();
      let stale = 0;
      let previousCount = 0;
      try {
        while (scanning && stale < 10 && isFollowingUrl(location.href)) {
          await wait(random(1500, 3200));
          collectDom();
          stale = seen.size === previousCount ? stale + 1 : 0;
          previousCount = seen.size;
          if (!scanning) break;
          window.scrollBy({ top: window.innerHeight * random(0.65, 1.05), behavior: 'smooth' });
          await wait(random(1500, 3200));
        }
        collectDom();
        if (scanning) void chrome.runtime.sendMessage({ type: 'scan:complete', staleScrolls: stale } satisfies ExtensionMessage).catch(() => undefined);
      } finally { scanning = false; }
    };

    chrome.runtime.onMessage.addListener((message: ExtensionMessage, _sender, sendResponse) => {
      if (message.type === 'scan:start') {
        void scan();
        sendResponse({ ok: true });
        return false;
      }
      if (message.type === 'scan:stop') {
        scanning = false;
        sendResponse({ ok: true });
        return false;
      }
      if (message.type === 'autopilot:execute') {
        void (async () => {
          await wait(random(3000, 7000));
          return executeProfileAction({ handle: message.handle, dryRun: message.dryRun, wait, random: Math.random });
        })().then(sendResponse).catch(error => sendResponse({ status: 'skipped', detail: error instanceof Error ? error.message : 'X action bridge failed safely.' }));
        return true;
      }
      return false;
    });
  },
});
