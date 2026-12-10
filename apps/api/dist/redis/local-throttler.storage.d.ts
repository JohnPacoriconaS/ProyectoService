import type { ThrottlerStorage } from '@nestjs/throttler';
interface ThrottlerStorageRecord {
    totalHits: number;
    timeToExpire: number;
    isBlocked: boolean;
    timeToBlockExpire: number;
}
export declare class LocalThrottlerStorage implements ThrottlerStorage {
    private readonly entries;
    private operations;
    increment(key: string, ttl: number, limit: number, blockDuration: number, throttlerName: string): Promise<ThrottlerStorageRecord>;
}
export {};
