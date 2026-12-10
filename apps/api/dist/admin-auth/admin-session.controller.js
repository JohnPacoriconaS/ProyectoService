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
import { Body, Controller, ForbiddenException, Get, Header, HttpCode, InternalServerErrorException, HttpStatus, Post, Delete, Req, Res, UnauthorizedException, } from '@nestjs/common';
import { z } from '@satisfaccion/schemas';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminTokenValidationService } from './admin-token-validation.service.js';
import { ADMIN_CSRF_COOKIE, ADMIN_REFRESH_COOKIE, ADMIN_SESSION_COOKIE, AdminSessionCookieService, } from './cookies/admin-session-cookie.service.js';
import { CsrfTokenService } from './csrf/csrf-token.service.js';
import { AdminOriginService } from './origin/admin-origin.service.js';
import { countCookieOccurrences } from './guards/admin-session.guard.js';
import { Throttle } from '@nestjs/throttler';
const AdminLoginSchema = z.object({
    email: z.string().trim().email().transform((value) => value.toLowerCase()),
    password: z.string().min(1),
});
const MIN_REFRESH_TOKEN_LENGTH = 32;
const MAX_REFRESH_TOKEN_LENGTH = 512;
let AdminSessionController = class AdminSessionController {
    adminAuthService;
    tokenValidation;
    csrfTokenService;
    sessionCookieService;
    adminOriginService;
    constructor(adminAuthService, tokenValidation, csrfTokenService, sessionCookieService, adminOriginService) {
        this.adminAuthService = adminAuthService;
        this.tokenValidation = tokenValidation;
        this.csrfTokenService = csrfTokenService;
        this.sessionCookieService = sessionCookieService;
        this.adminOriginService = adminOriginService;
    }
    async login(body, request, response) {
        this.requireAllowedOrigin(request);
        const credentials = AdminLoginSchema.safeParse(body);
        if (!credentials.success) {
            throw new UnauthorizedException('Datos de inicio de sesión inválidos');
        }
        const csrf = this.csrfTokenService.generate();
        const session = await this.adminAuthService.login(credentials.data.email, credentials.data.password, request.ip ?? request.socket.remoteAddress ?? 'unknown');
        try {
            this.sessionCookieService.setSessionCookies(response, {
                accessToken: session.accessToken,
                expiresIn: session.expiresIn,
                refreshToken: session.refreshToken,
                refreshExpiresIn: session.refreshExpiresIn,
                csrfToken: csrf.token,
            });
        }
        catch {
            await this.revokeAndClear(session.refreshToken, response);
            throw new InternalServerErrorException('No se pudo establecer la sesión administrativa');
        }
        return { administrator: session.administrator };
    }
    async getSession(request) {
        const accessToken = this.cookieValue(request, ADMIN_SESSION_COOKIE);
        if (!accessToken || accessToken.length > 8192) {
            throw new UnauthorizedException('Sesión no encontrada');
        }
        const admin = await this.tokenValidation.validateAccessToken(accessToken);
        return {
            administrator: {
                id: admin.id,
                fullName: admin.fullName,
                email: admin.email,
                role: admin.role.name,
            },
        };
    }
    async getCsrfToken(request) {
        this.requireAllowedOrigin(request);
        if (countCookieOccurrences(request.headers.cookie, ADMIN_SESSION_COOKIE) > 1 ||
            countCookieOccurrences(request.headers.cookie, ADMIN_REFRESH_COOKIE) > 1 ||
            countCookieOccurrences(request.headers.cookie, ADMIN_CSRF_COOKIE) > 1) {
            throw new UnauthorizedException('Cookies de sesión duplicadas');
        }
        const accessCookie = this.cookieValue(request, ADMIN_SESSION_COOKIE);
        let accessSessionValid = false;
        if (accessCookie && accessCookie.length <= 8192) {
            try {
                await this.tokenValidation.validateAccessToken(accessCookie);
                accessSessionValid = true;
            }
            catch (error) {
                if (!(error instanceof UnauthorizedException))
                    throw error;
            }
        }
        if (!accessSessionValid) {
            const refreshCookie = this.cookieValue(request, ADMIN_REFRESH_COOKIE);
            if (!refreshCookie ||
                refreshCookie.length < MIN_REFRESH_TOKEN_LENGTH ||
                refreshCookie.length > MAX_REFRESH_TOKEN_LENGTH) {
                throw new UnauthorizedException('Sesión administrativa no encontrada');
            }
            await this.adminAuthService.validateRefreshSession(refreshCookie);
        }
        if (countCookieOccurrences(request.headers.cookie, ADMIN_CSRF_COOKIE) !== 1) {
            throw new ForbiddenException('Token CSRF no disponible');
        }
        const csrfToken = this.cookieValue(request, ADMIN_CSRF_COOKIE);
        if (!this.csrfTokenService.verify(csrfToken)) {
            throw new ForbiddenException('Token CSRF inválido o expirado');
        }
        return { csrfToken };
    }
    async refresh(request, response) {
        this.requireAllowedOrigin(request);
        const refreshToken = this.cookieValue(request, ADMIN_REFRESH_COOKIE);
        if (!refreshToken) {
            this.clearCookies(response);
            throw new UnauthorizedException('Sesión no encontrada');
        }
        this.requireCsrf(request);
        if (refreshToken.length < MIN_REFRESH_TOKEN_LENGTH || refreshToken.length > MAX_REFRESH_TOKEN_LENGTH) {
            this.clearCookies(response);
            throw new UnauthorizedException('Token de renovación inválido');
        }
        const csrf = this.csrfTokenService.generate();
        let session;
        try {
            session = await this.adminAuthService.refresh(refreshToken);
        }
        catch (error) {
            if (error instanceof UnauthorizedException)
                this.clearCookies(response);
            throw error;
        }
        try {
            this.sessionCookieService.setSessionCookies(response, {
                accessToken: session.accessToken,
                expiresIn: session.expiresIn,
                refreshToken: session.refreshToken,
                refreshExpiresIn: session.refreshExpiresIn,
                csrfToken: csrf.token,
            });
        }
        catch {
            await this.revokeAndClear(session.refreshToken, response);
            throw new InternalServerErrorException('No se pudo actualizar la sesión administrativa');
        }
        return { administrator: session.administrator };
    }
    async logout(request, response) {
        this.requireAllowedOrigin(request);
        const accessToken = this.cookieValue(request, ADMIN_SESSION_COOKIE);
        const refreshToken = this.cookieValue(request, ADMIN_REFRESH_COOKIE);
        if (accessToken || refreshToken)
            this.requireCsrf(request);
        try {
            if (refreshToken && this.isRefreshTokenShapeValid(refreshToken)) {
                await this.adminAuthService.logout(refreshToken);
            }
        }
        finally {
            this.clearCookies(response);
        }
        return { ok: true };
    }
    requireAllowedOrigin(request) {
        if (!this.adminOriginService.isAllowedOrigin(request.headers.origin)) {
            throw new ForbiddenException('Origen administrativo no autorizado');
        }
    }
    requireCsrf(request) {
        const csrfCookie = this.cookieValue(request, ADMIN_CSRF_COOKIE);
        const csrfHeader = request.headers['x-csrf-token'];
        if (!this.csrfTokenService.validate(csrfCookie, csrfHeader)) {
            throw new ForbiddenException('Validación CSRF fallida');
        }
    }
    cookieValue(request, name) {
        const value = request.cookies?.[name];
        return typeof value === 'string' ? value : undefined;
    }
    isRefreshTokenShapeValid(value) {
        return value.length >= MIN_REFRESH_TOKEN_LENGTH && value.length <= MAX_REFRESH_TOKEN_LENGTH;
    }
    clearCookies(response) {
        this.sessionCookieService.clearSessionCookies(response);
    }
    async revokeAndClear(refreshToken, response) {
        try {
            await this.adminAuthService.logout(refreshToken);
        }
        catch {
        }
        try {
            this.clearCookies(response);
        }
        catch {
        }
    }
};
__decorate([
    Post('login'),
    HttpCode(HttpStatus.OK),
    Throttle({ default: { limit: 10, ttl: 15 * 60_000 } }),
    __param(0, Body()),
    __param(1, Req()),
    __param(2, Res({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object]),
    __metadata("design:returntype", Promise)
], AdminSessionController.prototype, "login", null);
__decorate([
    Get(),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AdminSessionController.prototype, "getSession", null);
__decorate([
    Get('csrf'),
    Header('Cache-Control', 'no-store'),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AdminSessionController.prototype, "getCsrfToken", null);
__decorate([
    Post('refresh'),
    HttpCode(HttpStatus.OK),
    __param(0, Req()),
    __param(1, Res({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AdminSessionController.prototype, "refresh", null);
__decorate([
    Delete(),
    HttpCode(HttpStatus.OK),
    __param(0, Req()),
    __param(1, Res({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AdminSessionController.prototype, "logout", null);
AdminSessionController = __decorate([
    Controller('admin-auth/session'),
    __metadata("design:paramtypes", [AdminAuthService,
        AdminTokenValidationService,
        CsrfTokenService,
        AdminSessionCookieService,
        AdminOriginService])
], AdminSessionController);
export { AdminSessionController };
//# sourceMappingURL=admin-session.controller.js.map