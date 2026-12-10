import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  HttpCode,
  InternalServerErrorException,
  HttpStatus,
  Post,
  Delete,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { z } from '@satisfaccion/schemas';
import type { Request, Response } from 'express';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminTokenValidationService } from './admin-token-validation.service.js';
import {
  ADMIN_CSRF_COOKIE,
  ADMIN_REFRESH_COOKIE,
  ADMIN_SESSION_COOKIE,
  AdminSessionCookieService,
} from './cookies/admin-session-cookie.service.js';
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

@Controller('admin-auth/session')
export class AdminSessionController {
  constructor(
    private readonly adminAuthService: AdminAuthService,
    private readonly tokenValidation: AdminTokenValidationService,
    private readonly csrfTokenService: CsrfTokenService,
    private readonly sessionCookieService: AdminSessionCookieService,
    private readonly adminOriginService: AdminOriginService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 15 * 60_000 } })
  async login(
    @Body() body: unknown,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.requireAllowedOrigin(request);
    const credentials = AdminLoginSchema.safeParse(body);
    if (!credentials.success) {
      throw new UnauthorizedException('Datos de inicio de sesión inválidos');
    }

    // Generate CSRF before creating a persistent refresh session so crypto/config errors
    // cannot leave an orphaned token family in the database.
    const csrf = this.csrfTokenService.generate();
    const session = await this.adminAuthService.login(
      credentials.data.email,
      credentials.data.password,
      request.ip ?? request.socket.remoteAddress ?? 'unknown',
    );

    try {
      this.sessionCookieService.setSessionCookies(response, {
        accessToken: session.accessToken,
        expiresIn: session.expiresIn,
        refreshToken: session.refreshToken,
        refreshExpiresIn: session.refreshExpiresIn,
        csrfToken: csrf.token,
      });
    } catch {
      await this.revokeAndClear(session.refreshToken, response);
      throw new InternalServerErrorException('No se pudo establecer la sesión administrativa');
    }

    return { administrator: session.administrator };
  }

  @Get()
  async getSession(@Req() request: Request) {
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

  @Get('csrf')
  @Header('Cache-Control', 'no-store')
  async getCsrfToken(@Req() request: Request) {
    this.requireAllowedOrigin(request);

    if (
      countCookieOccurrences(request.headers.cookie, ADMIN_SESSION_COOKIE) > 1 ||
      countCookieOccurrences(request.headers.cookie, ADMIN_REFRESH_COOKIE) > 1 ||
      countCookieOccurrences(request.headers.cookie, ADMIN_CSRF_COOKIE) > 1
    ) {
      throw new UnauthorizedException('Cookies de sesión duplicadas');
    }

    const accessCookie = this.cookieValue(request, ADMIN_SESSION_COOKIE);
    let accessSessionValid = false;
    if (accessCookie && accessCookie.length <= 8192) {
      try {
        await this.tokenValidation.validateAccessToken(accessCookie);
        accessSessionValid = true;
      } catch (error) {
        if (!(error instanceof UnauthorizedException)) throw error;
      }
    }

    if (!accessSessionValid) {
      const refreshCookie = this.cookieValue(request, ADMIN_REFRESH_COOKIE);
      if (
        !refreshCookie ||
        refreshCookie.length < MIN_REFRESH_TOKEN_LENGTH ||
        refreshCookie.length > MAX_REFRESH_TOKEN_LENGTH
      ) {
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

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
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
    } catch (error) {
      if (error instanceof UnauthorizedException) this.clearCookies(response);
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
    } catch {
      await this.revokeAndClear(session.refreshToken, response);
      throw new InternalServerErrorException('No se pudo actualizar la sesión administrativa');
    }

    return { administrator: session.administrator };
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.requireAllowedOrigin(request);

    const accessToken = this.cookieValue(request, ADMIN_SESSION_COOKIE);
    const refreshToken = this.cookieValue(request, ADMIN_REFRESH_COOKIE);
    if (accessToken || refreshToken) this.requireCsrf(request);

    try {
      if (refreshToken && this.isRefreshTokenShapeValid(refreshToken)) {
        await this.adminAuthService.logout(refreshToken);
      }
    } finally {
      this.clearCookies(response);
    }
    return { ok: true };
  }

  private requireAllowedOrigin(request: Request): void {
    if (!this.adminOriginService.isAllowedOrigin(request.headers.origin)) {
      throw new ForbiddenException('Origen administrativo no autorizado');
    }
  }

  private requireCsrf(request: Request): void {
    const csrfCookie = this.cookieValue(request, ADMIN_CSRF_COOKIE);
    const csrfHeader = request.headers['x-csrf-token'];
    if (!this.csrfTokenService.validate(csrfCookie, csrfHeader)) {
      throw new ForbiddenException('Validación CSRF fallida');
    }
  }

  private cookieValue(request: Request, name: string): string | undefined {
    const value: unknown = request.cookies?.[name];
    return typeof value === 'string' ? value : undefined;
  }

  private isRefreshTokenShapeValid(value: string): boolean {
    return value.length >= MIN_REFRESH_TOKEN_LENGTH && value.length <= MAX_REFRESH_TOKEN_LENGTH;
  }

  private clearCookies(response: Response): void {
    this.sessionCookieService.clearSessionCookies(response);
  }

  private async revokeAndClear(refreshToken: string, response: Response): Promise<void> {
    try {
      await this.adminAuthService.logout(refreshToken);
    } catch {
      // Do not expose a token or let a cleanup failure replace the session setup error.
    }
    try {
      this.clearCookies(response);
    } catch {
      // Preserve the original failure if the response has already started.
    }
  }
}
