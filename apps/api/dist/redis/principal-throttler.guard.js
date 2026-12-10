var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectThrottlerOptions, InjectThrottlerStorage, ThrottlerGuard, } from '@nestjs/throttler';
import { JwtService } from '@nestjs/jwt';
import { IntegrationsService } from '../integrations/integrations.service.js';
let PrincipalThrottlerGuard = class PrincipalThrottlerGuard extends ThrottlerGuard {
    jwtService;
    integrationsService;
    constructor(options, storage, reflector, jwtService, integrationsService) {
        super(options, storage, reflector);
        this.jwtService = jwtService;
        this.integrationsService = integrationsService;
    }
    async getTracker(request) {
        const path = String(request.originalUrl ?? request.url ?? '');
        const ip = String(request.ip ?? request.socket?.remoteAddress ?? 'unknown');
        const apiKey = request.headers?.['x-api-key'];
        if (path.startsWith('/integrations') && typeof apiKey === 'string' && apiKey.length > 0) {
            request.integrationKeyChecked = true;
            const integration = await this.integrationsService.validateApiKey(apiKey);
            request.integration = integration ?? undefined;
            if (integration)
                return `integration:${integration.id}`;
            return ip;
        }
        const token = this.getBearerToken(request) ?? this.getAdminCookie(request);
        if (token && path.startsWith('/evaluations/')) {
            try {
                const claims = await this.jwtService.verifyAsync(token, {
                    audience: 'satisfaccion-widget',
                    issuer: 'proyectoservice',
                    algorithms: ['HS256'],
                });
                if (typeof claims.sub === 'string' &&
                    typeof claims.integrationId === 'string' &&
                    typeof claims.systemId === 'string') {
                    return `user:${claims.sub}`;
                }
            }
            catch {
            }
        }
        if (token && (path.startsWith('/admin-auth/') || /^\/(systems|integrations|evaluations|reports|audit)(?:\/|\?|$)/.test(path))) {
            try {
                const claims = await this.jwtService.verifyAsync(token, {
                    audience: 'admin',
                    algorithms: ['HS256'],
                });
                if (typeof claims.sub === 'string' && claims.tokenType === 'ADMIN') {
                    return `admin:${claims.sub}`;
                }
            }
            catch {
            }
        }
        return ip;
    }
    getBearerToken(request) {
        const authorization = request.headers?.authorization;
        return typeof authorization === 'string' && authorization.startsWith('Bearer ')
            ? authorization.slice(7)
            : undefined;
    }
    getAdminCookie(request) {
        const token = request.cookies?.satisfaccion_admin_session;
        return typeof token === 'string' ? token : undefined;
    }
};
PrincipalThrottlerGuard = __decorate([
    Injectable(),
    __param(0, InjectThrottlerOptions()),
    __param(1, InjectThrottlerStorage()),
    __metadata("design:paramtypes", [Object, Object, Reflector,
        JwtService,
        IntegrationsService])
], PrincipalThrottlerGuard);
export { PrincipalThrottlerGuard };
//# sourceMappingURL=principal-throttler.guard.js.map