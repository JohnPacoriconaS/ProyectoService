import { INestApplication, Logger } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import type { Server, ServerOptions } from 'socket.io';
import { RedisService } from '../redis/redis.service.js';

export class RedisIoAdapter extends IoAdapter {
  private readonly adapterLogger = new Logger(RedisIoAdapter.name);
  private readonly servers = new Set<Server>();
  private adapterConstructor?: ReturnType<typeof createAdapter>;
  private pubClient?: ReturnType<RedisService['duplicate']>;
  private subClient?: ReturnType<RedisService['duplicate']>;

  constructor(app: INestApplication, private readonly redis: RedisService) {
    super(app);
  }

  connectToRedis(): void {
    const pubClient = this.redis.duplicate('socket publisher');
    const subClient = this.redis.duplicate('socket subscriber');
    if (!pubClient || !subClient) return;

    this.pubClient = pubClient;
    this.subClient = subClient;
    const attachWhenReady = () => this.attachAdapterWhenReady();
    pubClient.on('ready', attachWhenReady);
    subClient.on('ready', attachWhenReady);
    pubClient.on('ready', () => this.adapterLogger.log('Redis Socket.IO publisher está listo.'));
    subClient.on('ready', () => this.adapterLogger.log('Redis Socket.IO subscriber está listo.'));
  }

  createIOServer(port: number, options?: ServerOptions): Server {
    const server = super.createIOServer(port, options) as Server;
    this.servers.add(server);
    this.attachAdapterWhenReady();
    return server;
  }

  async close(server: Server): Promise<void> {
    await super.close(server);
    this.servers.delete(server);
    if (this.servers.size === 0) await this.closeRedisClients();
  }

  private attachAdapterWhenReady(): void {
    if (
      this.adapterConstructor ||
      this.pubClient?.status !== 'ready' ||
      this.subClient?.status !== 'ready'
    ) {
      return;
    }

    this.adapterConstructor = createAdapter(this.pubClient, this.subClient);
    for (const server of this.servers) {
      server.adapter(this.adapterConstructor);
    }
    this.adapterLogger.log('Socket.IO comparte eventos mediante Redis.');
  }

  private async closeRedisClients(): Promise<void> {
    const closeOperations: Promise<unknown>[] = [];
    for (const client of [this.pubClient, this.subClient]) {
      if (!client) continue;
      if (client.status === 'ready') {
        closeOperations.push(client.quit().catch(() => client.disconnect()));
      } else {
        client.disconnect();
      }
    }
    this.pubClient = undefined;
    this.subClient = undefined;
    await Promise.all(closeOperations);
  }
}
