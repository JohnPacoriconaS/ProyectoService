import { Logger } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
export class RedisIoAdapter extends IoAdapter {
    redis;
    adapterLogger = new Logger(RedisIoAdapter.name);
    servers = new Set();
    adapterConstructor;
    pubClient;
    subClient;
    constructor(app, redis) {
        super(app);
        this.redis = redis;
    }
    connectToRedis() {
        const pubClient = this.redis.duplicate('socket publisher');
        const subClient = this.redis.duplicate('socket subscriber');
        if (!pubClient || !subClient)
            return;
        this.pubClient = pubClient;
        this.subClient = subClient;
        const attachWhenReady = () => this.attachAdapterWhenReady();
        pubClient.on('ready', attachWhenReady);
        subClient.on('ready', attachWhenReady);
        pubClient.on('ready', () => this.adapterLogger.log('Redis Socket.IO publisher está listo.'));
        subClient.on('ready', () => this.adapterLogger.log('Redis Socket.IO subscriber está listo.'));
    }
    createIOServer(port, options) {
        const server = super.createIOServer(port, options);
        this.servers.add(server);
        this.attachAdapterWhenReady();
        return server;
    }
    async close(server) {
        await super.close(server);
        this.servers.delete(server);
        if (this.servers.size === 0)
            await this.closeRedisClients();
    }
    attachAdapterWhenReady() {
        if (this.adapterConstructor ||
            this.pubClient?.status !== 'ready' ||
            this.subClient?.status !== 'ready') {
            return;
        }
        this.adapterConstructor = createAdapter(this.pubClient, this.subClient);
        for (const server of this.servers) {
            server.adapter(this.adapterConstructor);
        }
        this.adapterLogger.log('Socket.IO comparte eventos mediante Redis.');
    }
    async closeRedisClients() {
        const closeOperations = [];
        for (const client of [this.pubClient, this.subClient]) {
            if (!client)
                continue;
            if (client.status === 'ready') {
                closeOperations.push(client.quit().catch(() => client.disconnect()));
            }
            else {
                client.disconnect();
            }
        }
        this.pubClient = undefined;
        this.subClient = undefined;
        await Promise.all(closeOperations);
    }
}
//# sourceMappingURL=redis-io.adapter.js.map