type TransactionMutationListener = () => void | Promise<void>;

const listeners = new Set<TransactionMutationListener>();

export function onTransactionMutated(
  listener: TransactionMutationListener,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function emitTransactionMutated(): Promise<void> {
  await Promise.all(
    Array.from(listeners).map(async (listener) => {
      try {
        await listener();
      } catch {
        // Keep store synchronization resilient if a listener fails.
      }
    }),
  );
}
