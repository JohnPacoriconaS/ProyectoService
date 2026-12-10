
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module.js';
import { PrismaService } from './prisma/prisma.service.js';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { RedisIoAdapter } from './realtime/redis-io.adapter.js';
import { RedisService } from './redis/redis.service.js';
import { adminCookieParser } from './admin-auth/cookies/admin-cookie-parser.js';
import { requestIdMiddleware } from './http/request-id.middleware.js';
import { RequestIdExceptionFilter } from './http/request-id-exception.filter.js';
import { AdminOriginService } from './admin-auth/origin/admin-origin.service.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  app.enableShutdownHooks();

  const prisma = app.get(PrismaService);
  const config = app.get(ConfigService);
  const adminOrigins = app.get(AdminOriginService);
  const logger = new Logger('Bootstrap');
  const trustProxy = config.get<string>('TRUST_PROXY');
  if (trustProxy) {
    app.getHttpAdapter().getInstance().set('trust proxy', trustProxy);
  }
  app.use(adminCookieParser);
  app.use(requestIdMiddleware);
  app.use(helmet());
  app.useGlobalFilters(new RequestIdExceptionFilter());
  const redisUrl = config.get<string>('REDIS_URL');
  if (redisUrl) {
    if (config.get<string>('NODE_ENV') === 'production') {
      await app.get(RedisService).waitUntilReady();
    }
    const redisAdapter = new RedisIoAdapter(app, app.get(RedisService));
    redisAdapter.connectToRedis();
    app.useWebSocketAdapter(redisAdapter);
  } else {
    logger.warn('REDIS_URL sin configurar: WebSockets y throttling quedan locales a esta instancia.');
  }
  let allowedOriginsCache = new Set<string>();
  let allowedOriginsExpiresAt = 0;
  let allowedOriginsRefresh: Promise<Set<string>> | undefined;

  app.enableCors({
    origin: async (
      origin: string | undefined,
      callback: (error: Error | null, allow?: boolean) => void,
    ) => {
      // Permitir herramientas sin origen, como Thunder Client
      if (!origin) {
        return callback(null, true);
      }

      if (adminOrigins.isAllowedOrigin(origin)) {
        return callback(null, true);
      }

      try {
        if (Date.now() >= allowedOriginsExpiresAt) {
          allowedOriginsRefresh ??= prisma.$queryRaw<Array<{ origin: string }>>`
            SELECT DISTINCT allowed.origin
            FROM "Integration" AS integration
            JOIN "System" AS system ON system."id" = integration."systemId"
            CROSS JOIN LATERAL unnest(integration."allowedOrigins") AS allowed(origin)
            WHERE integration."active" = true AND system."active" = true
          `.then((origins) => new Set(origins.map(({ origin }) => origin)));
          try {
            allowedOriginsCache = await allowedOriginsRefresh;
            allowedOriginsExpiresAt = Date.now() + 30_000;
          } finally {
            allowedOriginsRefresh = undefined;
          }
        }
        const allowed = allowedOriginsCache.has(origin);

        if (allowed) {
          return callback(null, true);
        }

        return callback(null, false);
      } catch (error) {
        return callback(error as Error, false);
      }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Cache-Control',
      'x-api-key',
      'ngrok-skip-browser-warning',
    ],
    exposedHeaders: ['X-Request-Id'],
  });

  await app.listen(config.get<number>('PORT', 3001), config.get<string>('HOST', '0.0.0.0'));
}

await bootstrap();


