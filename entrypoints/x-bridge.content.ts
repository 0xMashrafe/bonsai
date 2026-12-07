import { defineContentScript } from '#imports';
import { executeProfileAction } from '../lib/autopilot';
import type { ExtensionMessage } from '../lib/messages';
import { extractDomAccounts, isFollowingUrl } from '../lib/page-utils';
import { startScanLoop, type ScanController, type ScanResult } from '../lib/scan-loop';
import type { CapturedAccount } from '../lib/types';

const wait = (milliseconds: number) => new Promise<void>(resolve => setTimeout(resolve, milliseconds));
const random = (min: number, max: number) => min + Math.random() * (max - min);

export default defineContentScript({
  matches: ['https://x.com/*'],
  runAt: 'document_idle',
  main(ctx) {
    let active: { sessionId: string; controller: ScanController } | null = null;
    const sniffed = new Set<string>();

    const forward = (users: CapturedAccount[]) => {
      users.forEach(user => sniffed.add(user.handle.toLowerCase()));
      if (users.length) void chrome.runtime.sendMessage({ type: 'accounts:add', users } satisfies ExtensionMessage).catch(() => undefined);
    };

    ctx.addEventListener(window, 'message', (event: MessageEvent) => {
      if (event.source !== window || event.origin !== 'https://x.com') return;
      const data = event.data as { source?: unknown; users?: unknown } | null;
      if (data?.source !== 'bonsai-sniffer' || !Array.isArray(data.users)) return;
      forward(data.users as CapturedAccount[]);
    });

    const collectDom = (): string[] => {
      const users = extractDomAccounts(document);
      forward(users);
      return [...users.map(user => user.handle), ...sniffed];
    };

    const finish = (sessionId: string, result: ScanResult) => {
      if (active?.sessionId !== sessionId) return;
      active = null;
      if (result.reason === 'manual') return;
      if (result.reason === 'left-following') {
        void chrome.runtime.sendMessage({ type: 'scan:interrupted', sessionId, reason: 'left-following' } satisfies ExtensionMessage).catch(() => undefined);
        return;
      }
      void chrome.runtime.sendMessage({
        type: 'scan:complete', sessionId, found: result.found, newCount: result.newCount,
        staleScrolls: result.staleScrolls, reason: result.reason,
      } satisfies ExtensionMessage).catch(() => undefined);
    };

    const scan = (sessionId: string, knownHandles: string[]) => {
      active?.controller.stop();
      const controller = startScanLoop({
        knownHandles,
        collect: collectDom,
        wait,
        random: Math.random,
        isFollowing: () => isFollowingUrl(location.href),
        scrollMarker: () => window.scrollY,
        scroll: () => window.scrollBy({ top: window.innerHeight * random(0.65, 1.05), behavior: 'smooth' }),
        onProgress: progress => {
          if (active?.sessionId !== sessionId) return;
          void chrome.runtime.sendMessage({ type: 'scan:progress', sessionId, ...progress } satisfies ExtensionMessage).catch(() => undefined);
        },
      });
      active = { sessionId, controller };
      void controller.promise.then(result => finish(sessionId, result));
    };

    ctx.addEventListener(window, 'pagehide', () => {
      const sessionId = active?.sessionId;
      active?.controller.stop();
      active = null;
      if (sessionId) void chrome.runtime.sendMessage({ type: 'scan:interrupted', sessionId, reason: 'closed' } satisfies ExtensionMessage).catch(() => undefined);
    });

    chrome.runtime.onMessage.addListener((message: ExtensionMessage, _sender, sendResponse) => {
      if (message.type === 'scan:start') {
        if (!message.sessionId) return false;
        scan(message.sessionId, message.knownHandles ?? []);
        sendResponse({ ok: true });
        return false;
      }
      if (message.type === 'scan:stop') {
        active?.controller.stop();
        active = null;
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
