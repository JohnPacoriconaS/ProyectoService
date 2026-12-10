var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AdminAuthModule } from './admin-auth/admin-auth.module.js';
import { SystemsModule } from './systems/systems.module.js';
import { IntegrationsModule } from './integrations/integrations.module.js';
import { EvaluationsModule } from './evaluations/evaluations.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { AuditModule } from './audit/audit.module.js';
import { WidgetConfigModule } from './widget-config/widget-config.module.js';
import { z } from '@satisfaccion/schemas';
import { ThrottlerModule } from '@nestjs/throttler';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { APP_GUARD } from '@nestjs/core';
import { RealtimeModule } from './realtime/realtime.module.js';
import { RedisModule } from './redis/redis.module.js';
import { RedisService } from './redis/redis.service.js';
import { RedisThrottlerStorage } from './redis/redis-throttler.storage.js';
import { LocalThrottlerStorage } from './redis/local-throttler.storage.js';
import { normalizeAdminWebOrigins } from './admin-auth/origin/admin-origin.service.js';
import { PrincipalThrottlerGuard } from './redis/principal-throttler.guard.js';
let AppModule = class AppModule {
};
AppModule = __decorate([
    Module({
        imports: [
            AuditModule,
            ReportsModule,
            EventEmitterModule.forRoot(),
            RealtimeModule,
            RedisModule,
            ThrottlerModule.forRootAsync({
                imports: [RedisModule],
                inject: [RedisService],
                useFactory: (redis) => ({
                    throttlers: [{ name: 'default', ttl: 60_000, limit: 120 }],
                    storage: redis.client
                        ? new RedisThrottlerStorage(redis.client)
                        : new LocalThrottlerStorage(),
                }),
            }),
            ConfigModule.forRoot({
                isGlobal: true,
                validate: (config) => z.object({
                    DATABASE_URL: z.string().min(1),
                    DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(50).default(20),
                    JWT_SECRET: z.string().min(32),
                    CSRF_SECRET: z.string()
                        .min(43)
                        .regex(/^[A-Za-z0-9_-]+$/, 'CSRF_SECRET debe usar Base64URL sin padding')
                        .refine((secret) => {
                        const decoded = Buffer.from(secret, 'base64url');
                        return decoded.length >= 32 && decoded.toString('base64url') === secret;
                    }, 'CSRF_SECRET debe codificar al menos 32 bytes aleatorios'),
                    ADMIN_WEB_ORIGINS: z.string().min(1).superRefine((origins, context) => {
                        try {
                            normalizeAdminWebOrigins(origins);
                        }
                        catch (error) {
                            context.addIssue({
                                code: 'custom',
                                message: error instanceof Error ? error.message : 'ADMIN_WEB_ORIGINS no es válido',
                            });
                        }
                    }).transform((origins) => normalizeAdminWebOrigins(origins).join(',')),
                    USER_JWT_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(300),
                    INTEGRATION_API_KEY_ENCRYPTION_SECRET: z.string().min(32).optional(),
                    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
                    HOST: z.string().min(1).default('0.0.0.0'),
                    NODE_ENV: z.string().optional(),
                    REDIS_URL: z.string().url().optional(),
                    TRUST_PROXY: z.string().trim().min(1).optional(),
                }).passthrough().superRefine((values, context) => {
                    if (values.CSRF_SECRET === values.JWT_SECRET) {
                        context.addIssue({
                            code: 'custom',
                            path: ['CSRF_SECRET'],
                            message: 'CSRF_SECRET debe ser distinto de JWT_SECRET',
                        });
                    }
                    if (values.NODE_ENV === 'production' && !values.REDIS_URL) {
                        context.addIssue({
                            code: 'custom',
                            path: ['REDIS_URL'],
                            message: 'REDIS_URL es obligatorio en producción para limitar solicitudes y compartir sesiones en tiempo real',
                        });
                    }
                }).parse(config),
            }),
            JwtModule.registerAsync({
                global: true,
                inject: [ConfigService],
                useFactory: (configService) => ({
                    secret: configService.getOrThrow('JWT_SECRET'),
                    signOptions: {
                        expiresIn: '5m',
                    },
                }),
            }),
            PrismaModule,
            AuthModule,
            AdminAuthModule,
            SystemsModule,
            IntegrationsModule,
            EvaluationsModule,
            WidgetConfigModule,
        ],
        providers: [{ provide: APP_GUARD, useClass: PrincipalThrottlerGuard }],
    })
], AppModule);
export { AppModule };
//# sourceMappingURL=app.module.js.map