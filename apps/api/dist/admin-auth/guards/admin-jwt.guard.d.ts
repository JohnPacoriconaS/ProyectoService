import { CanActivate, ExecutionContext } from '@nestjs/common';
import { AdminTokenValidationService } from '../admin-token-validation.service.js';
export declare class AdminJwtGuard implements CanActivate {
    private readonly tokenValidation;
    constructor(tokenValidation: AdminTokenValidationService);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
