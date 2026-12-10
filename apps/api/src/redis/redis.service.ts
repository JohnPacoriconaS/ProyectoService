import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly connection?: Redis;

  constructor(config: ConfigService) {
    const redisUrl = config.get<string>('REDIS_URL');
    if (!redisUrl) return;

    this.connection = new Redis(redisUrl, {
      connectTimeout: 5_000,
      commandTimeout: 3_000,
      enableReadyCheck: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      retryStrategy: (attempt) =>
        Math.floor(Math.min(attempt * 500, 5_000) * (0.8 + Math.random() * 0.4)),
    });

    this.connection.on('ready', () => {
      this.logger.log('Redis está listo.');
    });
    this.connection.on('reconnecting', (delay: number) => {
      this.logger.warn(`Redis no está disponible; nuevo intento en ${delay} ms.`);
    });
    this.connection.on('error', () => {
      this.logger.warn('Error de conexión con Redis; ioredis continuará reintentando.');
    });
  }

  get client(): Redis | undefined {
    return this.connection;
  }

  async waitUntilReady(timeoutMs = 10_000): Promise<void> {
    const connection = this.connection;
    if (!connection) throw new Error('REDIS_URL no está configurado');
    if (connection.status === 'ready') return;

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => finish(new Error('Redis no respondió antes del límite de arranque')), timeoutMs);
      const onReady = () => finish();
      const onError = (error: Error) => finish(error);
      const finish = (error?: Error) => {
        clearTimeout(timeout);
        connection.off('ready', onReady);
        connection.off('error', onError);
        if (error) reject(error);
        else resolve();
      };
      connection.once('ready', onReady);
      connection.once('error', onError);
    });
  }

  duplicate(name: string): Redis | undefined {
    if (!this.connection) return undefined;

    const client = this.connection.duplicate({ maxRetriesPerRequest: null });
    client.on('error', () => {
      this.logger.warn(`Error de conexión en el cliente Redis ${name}.`);
    });
    client.on('reconnecting', (delay: number) => {
      this.logger.warn(`Cliente Redis ${name}: reconexión en ${delay} ms.`);
    });
    return client;
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.connection) return;

    if (this.connection.status === 'ready') {
      await this.connection.quit().catch(() => this.connection?.disconnect());
    } else {
      this.connection.disconnect();
    }
  }
}
