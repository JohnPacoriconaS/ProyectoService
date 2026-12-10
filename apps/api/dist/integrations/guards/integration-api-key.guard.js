var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var IntegrationApiKeyGuard_1;
import { Injectable, Logger, UnauthorizedException, } from '@nestjs/common';
import { IntegrationsService } from '../integrations.service.js';
let IntegrationApiKeyGuard = IntegrationApiKeyGuard_1 = class IntegrationApiKeyGuard {
    integrationsService;
    logger = new Logger(IntegrationApiKeyGuard_1.name);
    constructor(integrationsService) {
        this.integrationsService = integrationsService;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        if (request.integrationKeyChecked === true) {
            if (!request.integration) {
                this.logger.warn('Rejected integration API-key request.');
                throw new UnauthorizedException('API Key inválida o integración inactiva');
            }
            return true;
        }
        const apiKey = request.headers['x-api-key'];
        if (typeof apiKey !== 'string' || !apiKey) {
            this.logger.warn('Rejected integration API-key request.');
            throw new UnauthorizedException('API Key requerida');
        }
        const integration = await this.integrationsService.validateApiKey(apiKey);
        if (!integration) {
            this.logger.warn('Rejected integration API-key request.');
            throw new UnauthorizedException('API Key inválida o integración inactiva');
        }
        request.integration = integration;
        return true;
    }
};
IntegrationApiKeyGuard = IntegrationApiKeyGuard_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [IntegrationsService])
], IntegrationApiKeyGuard);
export { IntegrationApiKeyGuard };
//# sourceMappingURL=integration-api-key.guard.js.map