var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var RedisService_1;
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
let RedisService = RedisService_1 = class RedisService {
    logger = new Logger(RedisService_1.name);
    connection;
    constructor(config) {
        const redisUrl = config.get('REDIS_URL');
        if (!redisUrl)
            return;
        this.connection = new Redis(redisUrl, {
            connectTimeout: 5_000,
            commandTimeout: 3_000,
            enableReadyCheck: true,
            enableOfflineQueue: false,
            maxRetriesPerRequest: 1,
            retryStrategy: (attempt) => Math.floor(Math.min(attempt * 500, 5_000) * (0.8 + Math.random() * 0.4)),
        });
        this.connection.on('ready', () => {
            this.logger.log('Redis está listo.');
        });
        this.connection.on('reconnecting', (delay) => {
            this.logger.warn(`Redis no está disponible; nuevo intento en ${delay} ms.`);
        });
        this.connection.on('error', () => {
            this.logger.warn('Error de conexión con Redis; ioredis continuará reintentando.');
        });
    }
    get client() {
        return this.connection;
    }
    async waitUntilReady(timeoutMs = 10_000) {
        const connection = this.connection;
        if (!connection)
            throw new Error('REDIS_URL no está configurado');
        if (connection.status === 'ready')
            return;
        await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => finish(new Error('Redis no respondió antes del límite de arranque')), timeoutMs);
            const onReady = () => finish();
            const onError = (error) => finish(error);
            const finish = (error) => {
                clearTimeout(timeout);
                connection.off('ready', onReady);
                connection.off('error', onError);
                if (error)
                    reject(error);
                else
                    resolve();
            };
            connection.once('ready', onReady);
            connection.once('error', onError);
        });
    }
    duplicate(name) {
        if (!this.connection)
            return undefined;
        const client = this.connection.duplicate({ maxRetriesPerRequest: null });
        client.on('error', () => {
            this.logger.warn(`Error de conexión en el cliente Redis ${name}.`);
        });
        client.on('reconnecting', (delay) => {
            this.logger.warn(`Cliente Redis ${name}: reconexión en ${delay} ms.`);
        });
        return client;
    }
    async onModuleDestroy() {
        if (!this.connection)
            return;
        if (this.connection.status === 'ready') {
            await this.connection.quit().catch(() => this.connection?.disconnect());
        }
        else {
            this.connection.disconnect();
        }
    }
};
RedisService = RedisService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [ConfigService])
], RedisService);
export { RedisService };
//# sourceMappingURL=redis.service.js.map