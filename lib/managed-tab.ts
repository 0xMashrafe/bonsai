interface ContentReadyOptions<T> {
  send: () => Promise<T>;
  wait: (milliseconds: number) => Promise<void>;
  attempts?: number;
}

function bridgeUnavailable(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /could not establish connection|receiving end does not exist|no matching content script/i.test(message);
}

/** Retry only pre-action connection failures, never an uncertain post-click response. */
export async function sendWhenContentReady<T>({ send, wait, attempts = 4 }: ContentReadyOptions<T>): Promise<T> {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try { return await send(); }
    catch (error) {
      if (attempt === attempts || !bridgeUnavailable(error)) throw error;
      await wait(attempt * 400);
    }
  }
  throw new Error('Content bridge was not ready.');
}
