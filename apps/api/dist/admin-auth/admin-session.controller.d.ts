import type { Request, Response } from 'express';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminTokenValidationService } from './admin-token-validation.service.js';
import { AdminSessionCookieService } from './cookies/admin-session-cookie.service.js';
import { CsrfTokenService } from './csrf/csrf-token.service.js';
import { AdminOriginService } from './origin/admin-origin.service.js';
export declare class AdminSessionController {
    private readonly adminAuthService;
    private readonly tokenValidation;
    private readonly csrfTokenService;
    private readonly sessionCookieService;
    private readonly adminOriginService;
    constructor(adminAuthService: AdminAuthService, tokenValidation: AdminTokenValidationService, csrfTokenService: CsrfTokenService, sessionCookieService: AdminSessionCookieService, adminOriginService: AdminOriginService);
    login(body: unknown, request: Request, response: Response): Promise<{
        administrator: {
            id: string;
            fullName: string;
            email: string;
            role: string;
        };
    }>;
    getSession(request: Request): Promise<{
        administrator: {
            id: string;
            fullName: string;
            email: string;
            role: string;
        };
    }>;
    getCsrfToken(request: Request): Promise<{
        csrfToken: string | undefined;
    }>;
    refresh(request: Request, response: Response): Promise<{
        administrator: {
            id: string;
            fullName: string;
            email: string;
            role: string;
        };
    }>;
    logout(request: Request, response: Response): Promise<{
        ok: boolean;
    }>;
    private requireAllowedOrigin;
    private requireCsrf;
    private cookieValue;
    private isRefreshTokenShapeValid;
    private clearCookies;
    private revokeAndClear;
}
