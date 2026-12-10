var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CSRF_TOKEN_TTL_SECONDS } from '../csrf/csrf-token.service.js';
export const ADMIN_SESSION_COOKIE = 'satisfaccion_admin_session';
export const ADMIN_REFRESH_COOKIE = 'satisfaccion_admin_refresh';
export const ADMIN_CSRF_COOKIE = 'satisfaccion_admin_csrf';
let AdminSessionCookieService = class AdminSessionCookieService {
    secure;
    constructor(config) {
        this.secure = config.get('NODE_ENV') === 'production';
    }
    setSessionCookies(response, values) {
        response.cookie(ADMIN_SESSION_COOKIE, values.accessToken, this.options('/api', true, this.toMilliseconds(values.expiresIn)));
        response.cookie(ADMIN_REFRESH_COOKIE, values.refreshToken, this.options('/api/admin-auth', true, this.toMilliseconds(values.refreshExpiresIn)));
        response.cookie(ADMIN_CSRF_COOKIE, values.csrfToken, this.options('/api', false, CSRF_TOKEN_TTL_SECONDS * 1000));
    }
    clearSessionCookies(response) {
        response.clearCookie(ADMIN_SESSION_COOKIE, this.options('/api', true));
        response.clearCookie(ADMIN_REFRESH_COOKIE, this.options('/api/admin-auth', true));
        response.clearCookie(ADMIN_CSRF_COOKIE, this.options('/api', false));
    }
    options(path, httpOnly, maxAge) {
        return {
            httpOnly,
            sameSite: 'strict',
            secure: this.secure,
            path,
            ...(maxAge === undefined ? {} : { maxAge }),
        };
    }
    toMilliseconds(seconds) {
        if (!Number.isSafeInteger(seconds) || seconds <= 0) {
            throw new RangeError('La expiración de cookie debe ser un número positivo de segundos');
        }
        return seconds * 1000;
    }
};
AdminSessionCookieService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [ConfigService])
], AdminSessionCookieService);
export { AdminSessionCookieService };
//# sourceMappingURL=admin-session-cookie.service.js.map