import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  ADMIN_CSRF_COOKIE,
  ADMIN_REFRESH_COOKIE,
  ADMIN_SESSION_COOKIE,
} from '../cookies/admin-session-cookie.service.js';
import { CsrfTokenService } from '../csrf/csrf-token.service.js';
import { AdminOriginService } from '../origin/admin-origin.service.js';
import { AdminTokenValidationService } from '../admin-token-validation.service.js';

const ADMIN_COOKIE_NAMES = [ADMIN_SESSION_COOKIE, ADMIN_REFRESH_COOKIE, ADMIN_CSRF_COOKIE];
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function countCookieOccurrences(cookieHeader: string | undefined, cookieName: string): number {
  if (!cookieHeader) return 0;
  return cookieHeader.split(';').reduce((count, part) => {
    const separator = part.indexOf('=');
    if (separator < 0) return count;
    return count + (part.slice(0, separator).trim() === cookieName ? 1 : 0);
  }, 0);
}

@Injectable()
export class AdminSessionGuard implements CanActivate {
  constructor(
    private readonly tokenValidation: AdminTokenValidationService,
    private readonly csrfTokenService: CsrfTokenService,
    private readonly adminOriginService: AdminOriginService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & {
      admin?: unknown;
      user?: unknown;
    }>();
    const authorization = request.headers.authorization;

    // A supplied Authorization header selects Bearer authentication. Invalid or
    // unsupported schemes never fall through to a valid cookie.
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
}
