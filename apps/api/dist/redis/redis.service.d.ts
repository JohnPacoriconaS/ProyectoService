import { OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
export declare class RedisService implements OnModuleDestroy {
    private readonly logger;
    private readonly connection?;
    constructor(config: ConfigService);
    get client(): Redis | undefined;
    waitUntilReady(timeoutMs?: number): Promise<void>;
    duplicate(name: string): Redis | undefined;
    onModuleDestroy(): Promise<void>;
}
