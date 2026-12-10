var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var IntegrationHmacGuard_1;
import { Injectable, Logger, ServiceUnavailableException, UnauthorizedException, } from '@nestjs/common';
import { RedisService } from '../../redis/redis.service.js';
import { verifyIntegrationSignature } from '../integration-request-signature.js';
import { IntegrationsService } from '../integrations.service.js';
const MAX_CLOCK_SKEW_SECONDS = 300;
const NONCE_TTL_SECONDS = MAX_CLOCK_SKEW_SECONDS * 2;
let IntegrationHmacGuard = IntegrationHmacGuard_1 = class IntegrationHmacGuard {
    redis;
    integrationsService;
    logger = new Logger(IntegrationHmacGuard_1.name);
    constructor(redis, integrationsService) {
        this.redis = redis;
        this.integrationsService = integrationsService;
    }
    async auditRejection(integrationId, event) {
        if (!integrationId)
            return;
        try {
            await this.integrationsService.recordS2sSecurityEvent(integrationId, event);
        }
        catch {
            this.logger.error('Could not persist a server-to-server security event.');
        }
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const apiKey = request.headers['x-api-key'];
        const timestamp = request.headers['x-request-timestamp'];
        const nonce = request.headers['x-request-nonce'];
        const signature = request.headers['x-request-signature'];
        const integrationId = request.integration?.id;
        if (typeof apiKey !== 'string' ||
            typeof timestamp !== 'string' ||
            !/^\d{10}$/.test(timestamp) ||
            typeof nonce !== 'string' ||
            !/^[A-Za-z0-9._-]{16,128}$/.test(nonce) ||
            typeof signature !== 'string' ||
            !Buffer.isBuffer(request.rawBody)) {
            await this.auditRejection(integrationId, 'MALFORMED');
            this.logger.warn('Rejected server-to-server request.');
            throw new UnauthorizedException('Firma de integración requerida');
        }
        const timestampSeconds = Number(timestamp);
        if (!Number.isSafeInteger(timestampSeconds) ||
            Math.abs(Math.floor(Date.now() / 1000) - timestampSeconds) > MAX_CLOCK_SKEW_SECONDS) {
            await this.auditRejection(integrationId, 'EXPIRED');
            this.logger.warn('Rejected server-to-server request.');
            throw new UnauthorizedException('Solicitud de integración vencida');
        }
        if (!verifyIntegrationSignature(apiKey, {
            method: request.method,
            path: request.path,
            timestamp,
            nonce,
            rawBody: request.rawBody,
        }, signature)) {
            await this.auditRejection(integrationId, 'INVALID_SIGNATURE');
            this.logger.warn('Rejected server-to-server request.');
            throw new UnauthorizedException('Firma de integración inválida');
        }
        const client = this.redis.client;
        if (!integrationId || !client || client.status !== 'ready') {
            throw new ServiceUnavailableException('La protección de solicitudes no está disponible');
        }
        let accepted;
        try {
            accepted = await client.set(`s2s:nonce:${integrationId}:${nonce}`, '1', 'EX', NONCE_TTL_SECONDS, 'NX');
        }
        catch {
            throw new ServiceUnavailableException('La protección de solicitudes no está disponible');
        }
        if (accepted !== 'OK') {
            await this.auditRejection(integrationId, 'REPLAY');
            this.logger.warn('Rejected server-to-server request.');
            throw new UnauthorizedException('Solicitud de integración repetida');
        }
        return true;
    }
};
IntegrationHmacGuard = IntegrationHmacGuard_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [RedisService,
        IntegrationsService])
], IntegrationHmacGuard);
export { IntegrationHmacGuard };
//# sourceMappingURL=integration-hmac.guard.js.map