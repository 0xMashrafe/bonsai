import { defineContentScript } from '#imports';
import { parseGraphQLUsers } from '../lib/sniffer-parser';

const relevantResponse = (rawUrl: string): boolean => {
  try {
    const url = new URL(rawUrl, window.location.origin);
    return url.origin === 'https://x.com' && url.pathname.includes('/graphql/') && /(Following|UserByScreenName)\/?$/i.test(url.pathname);
  } catch { return false; }
};

export default defineContentScript({
  matches: ['https://x.com/*'],
  world: 'MAIN',
  runAt: 'document_start',
  main() {
    const marker = '__bonsaiPassiveObserverInstalled__';
    if ((window as unknown as Record<string, unknown>)[marker]) return;
    (window as unknown as Record<string, unknown>)[marker] = true;

    const inspect = (url: string, read: () => Promise<unknown>) => {
      if (!relevantResponse(url)) return;
      void read().then(payload => {
        const users = parseGraphQLUsers(payload);
        if (users.length) window.postMessage({ source: 'bonsai-sniffer', users }, '*');
      }).catch(() => { /* X response variants are allowed to fail closed. */ });
    };

    const nativeFetch = window.fetch;
    window.fetch = function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
      const url = typeof input === 'string' || input instanceof URL ? String(input) : input.url;
      return nativeFetch.call(this, input, init).then(response => {
        if (relevantResponse(url)) inspect(url, () => response.clone().json());
        return response;
      });
    };

    const urls = new WeakMap<XMLHttpRequest, string>();
    const nativeOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method: string, url: string | URL, ...rest: unknown[]) {
      urls.set(this, String(url));
      return Reflect.apply(nativeOpen, this, [method, url, ...rest]) as void;
    };
    const nativeSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (body?: Document | XMLHttpRequestBodyInit | null) {
      const url = urls.get(this) ?? '';
      if (relevantResponse(url)) {
        this.addEventListener('load', () => {
          if (this.responseType === '' || this.responseType === 'text') inspect(url, async () => JSON.parse(this.responseText));
          else if (this.responseType === 'json') inspect(url, async () => this.response);
        }, { once: true });
      }
      return nativeSend.call(this, body);
    };
  },
});
