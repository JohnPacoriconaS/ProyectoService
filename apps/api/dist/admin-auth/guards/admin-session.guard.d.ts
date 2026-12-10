import { CanActivate, ExecutionContext } from '@nestjs/common';
import { CsrfTokenService } from '../csrf/csrf-token.service.js';
import { AdminOriginService } from '../origin/admin-origin.service.js';
import { AdminTokenValidationService } from '../admin-token-validation.service.js';
export declare function countCookieOccurrences(cookieHeader: string | undefined, cookieName: string): number;
export declare class AdminSessionGuard implements CanActivate {
    private readonly tokenValidation;
    private readonly csrfTokenService;
    private readonly adminOriginService;
    constructor(tokenValidation: AdminTokenValidationService, csrfTokenService: CsrfTokenService, adminOriginService: AdminOriginService);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
