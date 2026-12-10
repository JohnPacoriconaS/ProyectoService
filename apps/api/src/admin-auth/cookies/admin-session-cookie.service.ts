import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { CSRF_TOKEN_TTL_SECONDS } from '../csrf/csrf-token.service.js';

export const ADMIN_SESSION_COOKIE = 'satisfaccion_admin_session';
export const ADMIN_REFRESH_COOKIE = 'satisfaccion_admin_refresh';
export const ADMIN_CSRF_COOKIE = 'satisfaccion_admin_csrf';

export type AdminSessionCookieValues = {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresIn: number;
  csrfToken: string;
};

type CookieOptions = {
  httpOnly: boolean;
  sameSite: 'strict';
  secure: boolean;
  path: string;
  maxAge?: number;
};

@Injectable()
export class AdminSessionCookieService {
  private readonly secure: boolean;

  constructor(config: ConfigService) {
    this.secure = config.get<string>('NODE_ENV') === 'production';
  }

  setSessionCookies(response: Response, values: AdminSessionCookieValues): void {
    response.cookie(ADMIN_SESSION_COOKIE, values.accessToken, this.options('/api', true, this.toMilliseconds(values.expiresIn)));
    response.cookie(ADMIN_REFRESH_COOKIE, values.refreshToken, this.options('/api/admin-auth', true, this.toMilliseconds(values.refreshExpiresIn)));
    response.cookie(ADMIN_CSRF_COOKIE, values.csrfToken, this.options('/api', false, CSRF_TOKEN_TTL_SECONDS * 1000));
  }

  clearSessionCookies(response: Response): void {
    response.clearCookie(ADMIN_SESSION_COOKIE, this.options('/api', true));
    response.clearCookie(ADMIN_REFRESH_COOKIE, this.options('/api/admin-auth', true));
    response.clearCookie(ADMIN_CSRF_COOKIE, this.options('/api', false));
  }

  private options(path: string, httpOnly: boolean, maxAge?: number): CookieOptions {
    return {
      httpOnly,
      sameSite: 'strict',
      secure: this.secure,
      path,
      ...(maxAge === undefined ? {} : { maxAge }),
    };
  }

  private toMilliseconds(seconds: number): number {
    if (!Number.isSafeInteger(seconds) || seconds <= 0) {
      throw new RangeError('La expiración de cookie debe ser un número positivo de segundos');
    }
    return seconds * 1000;
  }
}
