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
import { Body, BadRequestException, Controller, Get, Patch, Post, Req, UnauthorizedException, UseGuards, } from '@nestjs/common';
import { UpdateAdminProfileSchema, z } from '@satisfaccion/schemas';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminJwtGuard } from './guards/admin-jwt.guard.js';
import { AdminSessionGuard } from './guards/admin-session.guard.js';
import { ADMIN_REFRESH_COOKIE } from './cookies/admin-session-cookie.service.js';
import { Throttle } from '@nestjs/throttler';
const AdminLoginSchema = z.object({
    email: z.string().trim().email().transform((value) => value.toLowerCase()),
    password: z.string().min(1),
});
const RefreshTokenSchema = z.object({ refreshToken: z.string().min(32).max(512) });
let AdminAuthController = class AdminAuthController {
    adminAuthService;
    constructor(adminAuthService) {
        this.adminAuthService = adminAuthService;
    }
    async login(body, request) {
        const result = AdminLoginSchema.safeParse(body);
        if (!result.success) {
            throw new UnauthorizedException('Datos de inicio de sesión inválidos');
        }
        return this.adminAuthService.login(result.data.email, result.data.password, request.ip ?? request.socket?.remoteAddress ?? 'unknown');
    }
    async refresh(body) {
        const result = RefreshTokenSchema.safeParse(body);
        if (!result.success)
            throw new UnauthorizedException('Token de renovación inválido');
        return this.adminAuthService.refresh(result.data.refreshToken);
    }
    async logout(body) {
        const result = RefreshTokenSchema.safeParse(body);
        if (!result.success)
            return { ok: true };
        return this.adminAuthService.logout(result.data.refreshToken);
    }
    me(request) {
        return {
            administrator: {
                id: request.admin.id,
                fullName: request.admin.fullName,
                email: request.admin.email,
                role: request.admin.role.name,
            },
        };
    }
    async updateProfile(body, request) {
        const result = UpdateAdminProfileSchema.safeParse(body);
        if (!result.success)
            throw new BadRequestException(result.error.issues);
        const administrator = await this.adminAuthService.updateProfile(request.admin.id, result.data, request.cookies?.[ADMIN_REFRESH_COOKIE]);
        return { administrator };
    }
};
__decorate([
    Post('login'),
    Throttle({ default: { limit: 10, ttl: 15 * 60_000 } }),
    __param(0, Body()),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AdminAuthController.prototype, "login", null);
__decorate([
    Post('refresh'),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AdminAuthController.prototype, "refresh", null);
__decorate([
    Post('logout'),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AdminAuthController.prototype, "logout", null);
__decorate([
    Get('me'),
    UseGuards(AdminJwtGuard),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminAuthController.prototype, "me", null);
__decorate([
    Patch('profile'),
    UseGuards(AdminSessionGuard),
    __param(0, Body()),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AdminAuthController.prototype, "updateProfile", null);
AdminAuthController = __decorate([
    Controller('admin-auth'),
    __metadata("design:paramtypes", [AdminAuthService])
], AdminAuthController);
export { AdminAuthController };
//# sourceMappingURL=admin-auth.controller.js.map