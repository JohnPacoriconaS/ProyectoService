import { INestApplication } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { Server, ServerOptions } from 'socket.io';
import { RedisService } from '../redis/redis.service.js';
export declare class RedisIoAdapter extends IoAdapter {
    private readonly redis;
    private readonly adapterLogger;
    private readonly servers;
    private adapterConstructor?;
    private pubClient?;
    private subClient?;
    constructor(app: INestApplication, redis: RedisService);
    connectToRedis(): void;
    createIOServer(port: number, options?: ServerOptions): Server;
    close(server: Server): Promise<void>;
    private attachAdapterWhenReady;
    private closeRedisClients;
}
