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
    const trustProxy = config.get('TRUST_PROXY');
    if (trustProxy) {
        app.getHttpAdapter().getInstance().set('trust proxy', trustProxy);
    }
    app.use(adminCookieParser);
    app.use(requestIdMiddleware);
    app.use(helmet());
    app.useGlobalFilters(new RequestIdExceptionFilter());
    const redisUrl = config.get('REDIS_URL');
    if (redisUrl) {
        if (config.get('NODE_ENV') === 'production') {
            await app.get(RedisService).waitUntilReady();
        }
        const redisAdapter = new RedisIoAdapter(app, app.get(RedisService));
        redisAdapter.connectToRedis();
        app.useWebSocketAdapter(redisAdapter);
    }
    else {
        logger.warn('REDIS_URL sin configurar: WebSockets y throttling quedan locales a esta instancia.');
    }
    let allowedOriginsCache = new Set();
    let allowedOriginsExpiresAt = 0;
    let allowedOriginsRefresh;
    app.enableCors({
        origin: async (origin, callback) => {
            if (!origin) {
                return callback(null, true);
            }
            if (adminOrigins.isAllowedOrigin(origin)) {
                return callback(null, true);
            }
            try {
                if (Date.now() >= allowedOriginsExpiresAt) {
                    allowedOriginsRefresh ??= prisma.$queryRaw `
            SELECT DISTINCT allowed.origin
            FROM "Integration" AS integration
            JOIN "System" AS system ON system."id" = integration."systemId"
            CROSS JOIN LATERAL unnest(integration."allowedOrigins") AS allowed(origin)
            WHERE integration."active" = true AND system."active" = true
          `.then((origins) => new Set(origins.map(({ origin }) => origin)));
                    try {
                        allowedOriginsCache = await allowedOriginsRefresh;
                        allowedOriginsExpiresAt = Date.now() + 30_000;
                    }
                    finally {
                        allowedOriginsRefresh = undefined;
                    }
                }
                const allowed = allowedOriginsCache.has(origin);
                if (allowed) {
                    return callback(null, true);
                }
                return callback(null, false);
            }
            catch (error) {
                return callback(error, false);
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
    await app.listen(config.get('PORT', 3001), config.get('HOST', '0.0.0.0'));
}
await bootstrap();
//# sourceMappingURL=main.js.map