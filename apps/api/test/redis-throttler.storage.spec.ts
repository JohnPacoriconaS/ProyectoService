import { ServiceUnavailableException } from '@nestjs/common';
import type Redis from 'ioredis';
import { RedisThrottlerStorage } from '../src/redis/redis-throttler.storage.js';
import { LocalThrottlerStorage } from '../src/redis/local-throttler.storage.js';

describe('RedisThrottlerStorage', () => {
  it('runs the hit update atomically and converts Redis timing to seconds', async () => {
    const evalScript = vi.fn().mockResolvedValue([4, 12_001, 1, 7_001]);
    const storage = new RedisThrottlerStorage({ eval: evalScript } as unknown as Redis);

    await expect(
      storage.increment('client-route', 60_000, 3, 7_000, 'default'),
    ).resolves.toEqual({
      totalHits: 4,
      timeToExpire: 13,
      isBlocked: true,
      timeToBlockExpire: 8,
    });

    const [, keyCount, hitsKey, blockedKey, sequenceKey] = evalScript.mock.calls[0];
    expect(keyCount).toBe(3);
    expect(hitsKey).toContain('satisfaccion:throttle:{');
    expect(blockedKey).toBe(`${hitsKey}`.replace(':hits', ':blocked'));
    expect(sequenceKey).toBe(`${hitsKey}`.replace(':hits', ':sequence'));
  });

  it('fails closed when Redis cannot update the shared limit', async () => {
    const evalScript = vi.fn().mockRejectedValue(new Error('connection refused'));
    const storage = new RedisThrottlerStorage({ eval: evalScript } as unknown as Redis);

    await expect(
      storage.increment('client-route', 60_000, 3, 7_000, 'default'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('allows a local development fallback when Redis is not configured', async () => {
    const storage = new LocalThrottlerStorage();
    await expect(storage.increment('client-route', 60_000, 120, 60_000, 'default'))
      .resolves.toMatchObject({ totalHits: 1, isBlocked: false });
  });
});
