import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import {
  ADMIN_CSRF_COOKIE,
  ADMIN_REFRESH_COOKIE,
  ADMIN_SESSION_COOKIE,
  AdminSessionCookieService,
} from '../src/admin-auth/cookies/admin-session-cookie.service.js';
import { CSRF_TOKEN_TTL_SECONDS } from '../src/admin-auth/csrf/csrf-token.service.js';

function createService(environment: string) {
  const config = {
    get: vi.fn().mockImplementation((key: string) => key === 'NODE_ENV' ? environment : undefined),
  } as unknown as ConfigService;
  return new AdminSessionCookieService(config);
}

function createResponse() {
  return {
    cookie: vi.fn(),
    clearCookie: vi.fn(),
  } as unknown as Response & {
    cookie: ReturnType<typeof vi.fn>;
    clearCookie: ReturnType<typeof vi.fn>;
  };
}

const sessionValues = {
  accessToken: 'access-placeholder',
  expiresIn: 900,
  refreshToken: 'refresh-placeholder',
  refreshExpiresIn: 7200,
  csrfToken: 'csrf-placeholder',
};

describe('AdminSessionCookieService', () => {
  it('sets HttpOnly session cookies and a readable CSRF cookie in development', () => {
    const response = createResponse();
    createService('development').setSessionCookies(response, sessionValues);

    expect(response.cookie).toHaveBeenNthCalledWith(1, ADMIN_SESSION_COOKIE, sessionValues.accessToken, {
      httpOnly: true, sameSite: 'strict', secure: false, path: '/api', maxAge: 900_000,
    });
    expect(response.cookie).toHaveBeenNthCalledWith(2, ADMIN_REFRESH_COOKIE, sessionValues.refreshToken, {
      httpOnly: true, sameSite: 'strict', secure: false, path: '/api/admin-auth', maxAge: 7_200_000,
    });
    expect(response.cookie).toHaveBeenNthCalledWith(3, ADMIN_CSRF_COOKIE, sessionValues.csrfToken, {
      httpOnly: false, sameSite: 'strict', secure: false, path: '/api', maxAge: CSRF_TOKEN_TTL_SECONDS * 1000,
    });
    for (const [, , options] of response.cookie.mock.calls) {
      expect(options).not.toHaveProperty('domain');
    }
  });

  it('sets Secure on all cookies in production', () => {
    const response = createResponse();
    createService('production').setSessionCookies(response, sessionValues);

    expect(response.cookie.mock.calls.map(([, , options]) => options.secure)).toEqual([true, true, true]);
  });

  it('clears cookies with the exact matching paths and security attributes', () => {
    const response = createResponse();
    createService('production').clearSessionCookies(response);

    expect(response.clearCookie).toHaveBeenNthCalledWith(1, ADMIN_SESSION_COOKIE, {
      httpOnly: true, sameSite: 'strict', secure: true, path: '/api',
    });
    expect(response.clearCookie).toHaveBeenNthCalledWith(2, ADMIN_REFRESH_COOKIE, {
      httpOnly: true, sameSite: 'strict', secure: true, path: '/api/admin-auth',
    });
    expect(response.clearCookie).toHaveBeenNthCalledWith(3, ADMIN_CSRF_COOKIE, {
      httpOnly: false, sameSite: 'strict', secure: true, path: '/api',
    });
  });

  it('rejects non-positive or non-integer expiry values', () => {
    const response = createResponse();
    expect(() => createService('development').setSessionCookies(response, {
      ...sessionValues,
      expiresIn: 0,
    })).toThrow(RangeError);
  });
});
