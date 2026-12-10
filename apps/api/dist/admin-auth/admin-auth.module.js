var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { AdminAuthController } from './admin-auth.controller.js';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminJwtGuard } from './guards/admin-jwt.guard.js';
import { CsrfTokenService } from './csrf/csrf-token.service.js';
import { AdminSessionCookieService } from './cookies/admin-session-cookie.service.js';
import { AdminOriginService } from './origin/admin-origin.service.js';
import { AdminSessionController } from './admin-session.controller.js';
import { AdminTokenValidationService } from './admin-token-validation.service.js';
import { AdminSessionGuard } from './guards/admin-session.guard.js';
let AdminAuthModule = class AdminAuthModule {
};
AdminAuthModule = __decorate([
    Module({
        controllers: [AdminAuthController, AdminSessionController],
        providers: [
            AdminAuthService,
            AdminJwtGuard,
            AdminSessionGuard,
            AdminTokenValidationService,
            CsrfTokenService,
            AdminSessionCookieService,
            AdminOriginService,
        ],
        exports: [
            AdminAuthService,
            AdminJwtGuard,
            AdminSessionGuard,
            AdminTokenValidationService,
            CsrfTokenService,
            AdminSessionCookieService,
            AdminOriginService,
        ],
    })
], AdminAuthModule);
export { AdminAuthModule };
//# sourceMappingURL=admin-auth.module.js.map