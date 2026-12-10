export function isTransactionWriteConflict(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;

  const candidate = error as { code?: unknown; cause?: unknown };
  if (candidate.code === 'P2034') return true;

  return Boolean(
    candidate.cause &&
      typeof candidate.cause === 'object' &&
      'kind' in candidate.cause &&
      candidate.cause.kind === 'TransactionWriteConflict',
  );
}
