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

@Module({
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
export class AdminAuthModule {}
