export function createSerialExecutor() {
  let tail: Promise<unknown> = Promise.resolve();
  return function execute<T>(operation: () => Promise<T>): Promise<T> {
    const next = tail.then(operation, operation);
    tail = next.then(() => undefined, () => undefined);
    return next;
  };
}
