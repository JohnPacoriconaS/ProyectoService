import { Reflector } from '@nestjs/core';
import { ThrottlerGuard, type ThrottlerModuleOptions, type ThrottlerStorage } from '@nestjs/throttler';
import { JwtService } from '@nestjs/jwt';
import { IntegrationsService } from '../integrations/integrations.service.js';
export declare class PrincipalThrottlerGuard extends ThrottlerGuard {
    private readonly jwtService;
    private readonly integrationsService;
    constructor(options: ThrottlerModuleOptions, storage: ThrottlerStorage, reflector: Reflector, jwtService: JwtService, integrationsService: IntegrationsService);
    protected getTracker(request: Record<string, any>): Promise<string>;
    private getBearerToken;
    private getAdminCookie;
}
