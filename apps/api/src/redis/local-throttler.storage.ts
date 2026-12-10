import type { ThrottlerStorage } from '@nestjs/throttler';

interface ThrottlerStorageRecord {
  totalHits: number;
  timeToExpire: number;
  isBlocked: boolean;
  timeToBlockExpire: number;
}

interface LocalLimitEntry {
  totalHits: number;
  expiresAt: number;
  blockedUntil: number;
}

/** Single-process fallback for local development only. Production requires Redis. */
export class LocalThrottlerStorage implements ThrottlerStorage {
  private readonly entries = new Map<string, LocalLimitEntry>();
  private operations = 0;

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<ThrottlerStorageRecord> {
    const now = Date.now();
    const storageKey = `${throttlerName}:${key}`;
    let entry = this.entries.get(storageKey);
    if (!entry || entry.expiresAt <= now) {
      entry = { totalHits: 0, expiresAt: now + ttl, blockedUntil: 0 };
      this.entries.set(storageKey, entry);
    }

    if (entry.blockedUntil > now) {
      return {
        totalHits: entry.totalHits,
        timeToExpire: Math.max(0, Math.ceil((entry.expiresAt - now) / 1000)),
        isBlocked: true,
        timeToBlockExpire: Math.max(0, Math.ceil((entry.blockedUntil - now) / 1000)),
      };
    }

    entry.totalHits += 1;
    const isBlocked = entry.totalHits > limit;
    if (isBlocked && blockDuration > 0) entry.blockedUntil = now + blockDuration;

    this.operations += 1;
    if (this.operations % 256 === 0 || this.entries.size > 10_000) {
      for (const [storedKey, storedEntry] of this.entries) {
        if (storedEntry.expiresAt <= now) this.entries.delete(storedKey);
      }
      if (this.entries.size > 10_000) {
        const firstKey = this.entries.keys().next().value;
        if (firstKey) this.entries.delete(firstKey);
      }
    }

    return {
      totalHits: entry.totalHits,
      timeToExpire: Math.max(0, Math.ceil((entry.expiresAt - now) / 1000)),
      isBlocked,
      timeToBlockExpire: isBlocked
        ? Math.max(0, Math.ceil(((entry.blockedUntil || entry.expiresAt) - now) / 1000))
        : 0,
    };
  }
}
