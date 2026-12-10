import { CanActivate, ExecutionContext } from '@nestjs/common';
import { RedisService } from '../../redis/redis.service.js';
import { IntegrationsService } from '../integrations.service.js';
export declare class IntegrationHmacGuard implements CanActivate {
    private readonly redis;
    private readonly integrationsService;
    private readonly logger;
    constructor(redis: RedisService, integrationsService: IntegrationsService);
    private auditRejection;
    canActivate(context: ExecutionContext): Promise<boolean>;
}
