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
import { BadRequestException, Body, Controller, Get, UnauthorizedException, Param, ParseUUIDPipe, Header, Post, Patch, Req, UseGuards, Query, } from '@nestjs/common';
import { RegisterUserSchema, RevokeWidgetSessionSchema, CreateIntegrationSchema, UpdateIntegrationSchema, IntegrationsQuerySchema, } from '@satisfaccion/schemas';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { IntegrationsService } from './integrations.service.js';
import { IntegrationApiKeyGuard } from './guards/integration-api-key.guard.js';
import { AdminSessionGuard } from '../admin-auth/guards/admin-session.guard.js';
import { Throttle } from '@nestjs/throttler';
import { randomUUID } from 'node:crypto';
import { IntegrationHmacGuard } from './guards/integration-hmac.guard.js';
let IntegrationsController = class IntegrationsController {
    integrationsService;
    jwtService;
    configService;
    constructor(integrationsService, jwtService, configService) {
        this.integrationsService = integrationsService;
        this.jwtService = jwtService;
        this.configService = configService;
    }
    findAll(query) {
        const result = IntegrationsQuerySchema.safeParse(query);
        if (!result.success)
            throw new BadRequestException(result.error.issues);
        return this.integrationsService.findAll(result.data);
    }
    revealApiKey(id, request) {
        return this.integrationsService.revealApiKey(id, request.admin.id);
    }
    verify(request) {
        return {
            message: 'Integración autenticada correctamente',
            system: {
                id: request.integration.system.id,
                name: request.integration.system.name,
                code: request.integration.system.code,
            },
        };
    }
    async createUserToken(request, body) {
        const result = RegisterUserSchema.safeParse(body);
        if (!result.success)
            throw new BadRequestException(result.error.issues);
        const integration = request.integration;
        if (result.data.integrationId !== integration.id) {
            throw new UnauthorizedException('La integración firmante no coincide');
        }
        const expiresIn = this.configService.get('USER_JWT_TTL_SECONDS', 300);
        const user = await this.integrationsService.registerUser(result.data, integration.id);
        const jti = randomUUID();
        const accessToken = await this.jwtService.signAsync({
            sub: user.id,
            integrationId: integration.id,
            systemId: integration.systemId,
            scope: 'widget:read widget:write',
        }, {
            audience: 'satisfaccion-widget',
            issuer: 'proyectoservice',
            algorithm: 'HS256',
            expiresIn,
            jwtid: jti,
        });
        await this.integrationsService.createWidgetSession(user.id, integration.id, jti, new Date(Date.now() + expiresIn * 1000));
        return {
            accessToken,
            tokenType: 'Bearer',
            expiresIn,
            user: { id: user.id },
        };
    }
    async revokeWidgetSession(request, body) {
        const result = RevokeWidgetSessionSchema.safeParse(body);
        if (!result.success)
            throw new BadRequestException(result.error.issues);
        if (result.data.integrationId !== request.integration.id) {
            throw new UnauthorizedException('La integración firmante no coincide');
        }
        return this.integrationsService.revokeWidgetSessions(request.integration.id, result.data.externalUserId);
    }
    create(systemId, body, request) {
        const result = CreateIntegrationSchema.safeParse(body);
        if (!result.success) {
            throw new BadRequestException(result.error.issues);
        }
        return this.integrationsService.create(systemId, result.data, request.admin.id);
    }
    deactivate(id, request) {
        return this.integrationsService.deactivate(id, request.admin.id);
    }
    activate(id, request) {
        return this.integrationsService.activate(id, request.admin.id);
    }
    update(id, body, request) {
        const result = UpdateIntegrationSchema.safeParse(body);
        if (!result.success) {
            throw new BadRequestException(result.error.issues);
        }
        return this.integrationsService.update(id, result.data, request.admin.id);
    }
    rotateApiKey(id, request) {
        return this.integrationsService.rotateApiKey(id, request.admin.id);
    }
};
__decorate([
    Get(),
    UseGuards(AdminSessionGuard),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], IntegrationsController.prototype, "findAll", null);
__decorate([
    Get(':id/key'),
    Header('Cache-Control', 'no-store, private'),
    UseGuards(AdminSessionGuard),
    __param(0, Param('id', ParseUUIDPipe)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], IntegrationsController.prototype, "revealApiKey", null);
__decorate([
    Get('verify'),
    UseGuards(IntegrationApiKeyGuard),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], IntegrationsController.prototype, "verify", null);
__decorate([
    Post('token'),
    Throttle({ default: { limit: 60, ttl: 60_000 } }),
    UseGuards(IntegrationApiKeyGuard, IntegrationHmacGuard),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], IntegrationsController.prototype, "createUserToken", null);
__decorate([
    Post('session/revoke'),
    Throttle({ default: { limit: 60, ttl: 60_000 } }),
    UseGuards(IntegrationApiKeyGuard, IntegrationHmacGuard),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], IntegrationsController.prototype, "revokeWidgetSession", null);
__decorate([
    Post(':systemId'),
    UseGuards(AdminSessionGuard),
    __param(0, Param('systemId', ParseUUIDPipe)),
    __param(1, Body()),
    __param(2, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", void 0)
], IntegrationsController.prototype, "create", null);
__decorate([
    Patch(':id/deactivate'),
    UseGuards(AdminSessionGuard),
    __param(0, Param('id', ParseUUIDPipe)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], IntegrationsController.prototype, "deactivate", null);
__decorate([
    Patch(':id/activate'),
    UseGuards(AdminSessionGuard),
    __param(0, Param('id', ParseUUIDPipe)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], IntegrationsController.prototype, "activate", null);
__decorate([
    Patch(':id'),
    UseGuards(AdminSessionGuard),
    __param(0, Param('id', ParseUUIDPipe)),
    __param(1, Body()),
    __param(2, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", void 0)
], IntegrationsController.prototype, "update", null);
__decorate([
    Patch(':id/rotate-key'),
    UseGuards(AdminSessionGuard),
    __param(0, Param('id', ParseUUIDPipe)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], IntegrationsController.prototype, "rotateApiKey", null);
IntegrationsController = __decorate([
    Controller('integrations'),
    __metadata("design:paramtypes", [IntegrationsService,
        JwtService,
        ConfigService])
], IntegrationsController);
export { IntegrationsController };
//# sourceMappingURL=integrations.controller.js.map