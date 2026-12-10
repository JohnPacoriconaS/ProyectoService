import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
export declare const ADMIN_SESSION_COOKIE = "satisfaccion_admin_session";
export declare const ADMIN_REFRESH_COOKIE = "satisfaccion_admin_refresh";
export declare const ADMIN_CSRF_COOKIE = "satisfaccion_admin_csrf";
export type AdminSessionCookieValues = {
    accessToken: string;
    expiresIn: number;
    refreshToken: string;
    refreshExpiresIn: number;
    csrfToken: string;
};
export declare class AdminSessionCookieService {
    private readonly secure;
    constructor(config: ConfigService);
    setSessionCookies(response: Response, values: AdminSessionCookieValues): void;
    clearSessionCookies(response: Response): void;
    private options;
    private toMilliseconds;
}
