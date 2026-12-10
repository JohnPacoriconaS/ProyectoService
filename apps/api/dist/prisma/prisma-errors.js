export function isTransactionWriteConflict(error) {
    if (!error || typeof error !== 'object')
        return false;
    const candidate = error;
    if (candidate.code === 'P2034')
        return true;
    return Boolean(candidate.cause &&
        typeof candidate.cause === 'object' &&
        'kind' in candidate.cause &&
        candidate.cause.kind === 'TransactionWriteConflict');
}
//# sourceMappingURL=prisma-errors.js.map