import { describe, expect, it } from 'vitest';
import { LocalThrottlerStorage } from '../src/redis/local-throttler.storage.js';

describe('LocalThrottlerStorage', () => {
  it('allows requests up to the limit and blocks the next request', async () => {
    const storage = new LocalThrottlerStorage();

    expect(await storage.increment('client', 60_000, 2, 0, 'default')).toMatchObject({
      totalHits: 1,
      isBlocked: false,
    });
    expect(await storage.increment('client', 60_000, 2, 0, 'default')).toMatchObject({
      totalHits: 2,
      isBlocked: false,
    });
    expect(await storage.increment('client', 60_000, 2, 0, 'default')).toMatchObject({
      totalHits: 3,
      isBlocked: true,
    });
  });

  it('keeps different client keys independent', async () => {
    const storage = new LocalThrottlerStorage();

    await storage.increment('first', 60_000, 1, 0, 'default');
    const second = await storage.increment('second', 60_000, 1, 0, 'default');

    expect(second).toMatchObject({ totalHits: 1, isBlocked: false });
  });
});
