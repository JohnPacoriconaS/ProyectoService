var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ForbiddenException, Injectable, UnauthorizedException, } from '@nestjs/common';
import { ADMIN_CSRF_COOKIE, ADMIN_REFRESH_COOKIE, ADMIN_SESSION_COOKIE, } from '../cookies/admin-session-cookie.service.js';
import { CsrfTokenService } from '../csrf/csrf-token.service.js';
import { AdminOriginService } from '../origin/admin-origin.service.js';
import { AdminTokenValidationService } from '../admin-token-validation.service.js';
const ADMIN_COOKIE_NAMES = [ADMIN_SESSION_COOKIE, ADMIN_REFRESH_COOKIE, ADMIN_CSRF_COOKIE];
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
export function countCookieOccurrences(cookieHeader, cookieName) {
    if (!cookieHeader)
        return 0;
    return cookieHeader.split(';').reduce((count, part) => {
        const separator = part.indexOf('=');
        if (separator < 0)
            return count;
        return count + (part.slice(0, separator).trim() === cookieName ? 1 : 0);
    }, 0);
}
let AdminSessionGuard = class AdminSessionGuard {
    tokenValidation;
    csrfTokenService;
    adminOriginService;
    constructor(tokenValidation, csrfTokenService, adminOriginService) {
        this.tokenValidation = tokenValidation;
        this.csrfTokenService = csrfTokenService;
        this.adminOriginService = adminOriginService;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const authorization = request.headers.authorization;
        if (authorization !== undefined) {
            if (!authorization.startsWith('Bearer ')) {
                throw new UnauthorizedException('Token requerido');
            }
            const admin = await this.tokenValidation.validateAccessToken(authorization.substring(7));
            request.admin = admin;
            request.user = admin;
            return true;
        }
        const cookieHeader = request.headers.cookie;
        if (ADMIN_COOKIE_NAMES.some((name) => countCookieOccurrences(cookieHeader, name) > 1)) {
            throw new UnauthorizedException('Cookies administrativas duplicadas');
        }
        const accessToken = request.cookies?.[ADMIN_SESSION_COOKIE];
        if (typeof accessToken !== 'string' || accessToken.length === 0) {
            throw new UnauthorizedException('Token requerido');
        }
        const admin = await this.tokenValidation.validateAccessToken(accessToken);
        if (!SAFE_METHODS.has(request.method.toUpperCase())) {
            if (!this.adminOriginService.isAllowedOrigin(request.headers.origin)) {
                throw new ForbiddenException('Origen administrativo no autorizado');
            }
            const csrfCookie = request.cookies?.[ADMIN_CSRF_COOKIE];
            const csrfHeader = request.headers['x-csrf-token'];
            if (!this.csrfTokenService.validate(csrfCookie, csrfHeader)) {
                throw new ForbiddenException('Validación CSRF fallida');
            }
        }
        request.admin = admin;
        request.user = admin;
        return true;
    }
};
AdminSessionGuard = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [AdminTokenValidationService,
        CsrfTokenService,
        AdminOriginService])
], AdminSessionGuard);
export { AdminSessionGuard };
//# sourceMappingURL=admin-session.guard.js.map