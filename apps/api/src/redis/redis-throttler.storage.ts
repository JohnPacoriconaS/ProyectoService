import { createHash } from 'node:crypto';
import { ServiceUnavailableException } from '@nestjs/common';
import type {
  ThrottlerStorage,
} from '@nestjs/throttler';
import type { Redis } from 'ioredis';

interface ThrottlerStorageRecord {
  totalHits: number;
  timeToExpire: number;
  isBlocked: boolean;
  timeToBlockExpire: number;
}

const INCREMENT_SCRIPT = `
local time = redis.call('TIME')
local now = (tonumber(time[1]) * 1000) + math.floor(tonumber(time[2]) / 1000)
local ttl = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
local blockDuration = tonumber(ARGV[3])
local cutoff = now - ttl

redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', cutoff)
local hits = redis.call('ZCARD', KEYS[1])
local blockTtl = redis.call('PTTL', KEYS[2])

local function remainingHitTtl()
  local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
  if #oldest == 0 then return 0 end
  return math.max(0, tonumber(oldest[2]) + ttl - now)
end

if blockTtl > 0 then
  return { hits, remainingHitTtl(), 1, blockTtl }
end

local blocked = 0
local totalHits = hits
local blockRemaining = 0
if hits >= limit then
  blocked = 1
  totalHits = hits + 1
  if blockDuration > 0 then
    local sequence = redis.call('INCR', KEYS[3])
    if sequence == 1 then redis.call('PEXPIRE', KEYS[3], ttl) end
    redis.call('ZADD', KEYS[1], now, tostring(now) .. ':' .. tostring(sequence))
    redis.call('PEXPIRE', KEYS[1], ttl)
    redis.call('SET', KEYS[2], '1', 'PX', blockDuration)
    blockRemaining = blockDuration
  else
    blockRemaining = remainingHitTtl()
  end
else
  local sequence = redis.call('INCR', KEYS[3])
  if sequence == 1 then redis.call('PEXPIRE', KEYS[3], ttl) end
  redis.call('ZADD', KEYS[1], now, tostring(now) .. ':' .. tostring(sequence))
  redis.call('PEXPIRE', KEYS[1], ttl)
  totalHits = hits + 1
end

return { totalHits, remainingHitTtl(), blocked, blockRemaining }
`;

export class RedisThrottlerStorage implements ThrottlerStorage {
  constructor(private readonly redis: Redis) {}

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<ThrottlerStorageRecord> {
    const digest = createHash('sha256')
      .update(`${throttlerName}\0${key}`)
      .digest('hex');
    const prefix = `satisfaccion:throttle:{${digest}}`;

    try {
      const result = (await this.redis.eval(
        INCREMENT_SCRIPT,
        3,
        `${prefix}:hits`,
        `${prefix}:blocked`,
        `${prefix}:sequence`,
        String(ttl),
        String(limit),
        String(blockDuration),
      )) as Array<number | string>;
      if (
        result.length !== 4 ||
        result.some((value) => !Number.isFinite(Number(value)))
      ) {
        throw new Error('Unexpected Redis throttler response');
      }

      const [totalHits, ttlMilliseconds, blocked, blockMilliseconds] =
        result.map(Number);
      return {
        totalHits,
        timeToExpire: Math.max(0, Math.ceil(ttlMilliseconds / 1000)),
        isBlocked: blocked === 1,
        timeToBlockExpire: Math.max(0, Math.ceil(blockMilliseconds / 1000)),
      };
    } catch {
      throw new ServiceUnavailableException(
        'Rate limiting storage is unavailable',
      );
    }
  }
}
