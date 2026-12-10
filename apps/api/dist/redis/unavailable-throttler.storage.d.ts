import type { ThrottlerStorage } from '@nestjs/throttler';
interface ThrottlerStorageRecord {
    totalHits: number;
    timeToExpire: number;
    isBlocked: boolean;
    timeToBlockExpire: number;
}
export declare class UnavailableThrottlerStorage implements ThrottlerStorage {
    increment(_key: string, _ttl: number, _limit: number, _blockDuration: number, _throttlerName: string): Promise<ThrottlerStorageRecord>;
}
export {};
