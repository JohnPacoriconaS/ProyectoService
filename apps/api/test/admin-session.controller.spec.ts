import {
  ForbiddenException,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AdminSessionController } from '../src/admin-auth/admin-session.controller.js';
import {
  ADMIN_CSRF_COOKIE,
  ADMIN_REFRESH_COOKIE,
  ADMIN_SESSION_COOKIE,
} from '../src/admin-auth/cookies/admin-session-cookie.service.js';

const allowedOrigin = 'http://localhost:5173';
const administrator = {
  id: 'admin-id',
  fullName: 'Admin User',
  email: 'admin@example.test',
  role: 'ADMIN',
};
const issuedSession = {
  accessToken: 'access-token-not-for-response',
  tokenType: 'Bearer',
  expiresIn: 900,
  refreshToken: 'refresh-token-not-for-response',
  refreshExpiresIn: 7200,
  administrator,
};
const generatedCsrf = { token: 'csrf-token-value', expiresAt: 1, expiresIn: 7200 };

function createFixture() {
  const adminAuth = {
    login: vi.fn().mockResolvedValue(issuedSession),
    refresh: vi.fn().mockResolvedValue({
      ...issuedSession,
      accessToken: 'rotated-access-token',
      refreshToken: 'rotated-refresh-token',
    }),
    validateRefreshSession: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn().mockResolvedValue({ ok: true }),
  };
  const tokenValidation = {
    validateAccessToken: vi.fn().mockResolvedValue({
      id: administrator.id,
      fullName: administrator.fullName,
      email: administrator.email,
      role: { name: administrator.role },
    }),
  };
  const csrf = {
    generate: vi.fn().mockReturnValue(generatedCsrf),
    verify: vi.fn().mockReturnValue(true),
    validate: vi.fn().mockReturnValue(true),
  };
  const cookies = {
    setSessionCookies: vi.fn(),
    clearSessionCookies: vi.fn(),
  };
  const origin = { isAllowedOrigin: vi.fn((value: string | undefined) => value === allowedOrigin) };
  const controller = new AdminSessionController(
    adminAuth as never,
    tokenValidation as never,
    csrf as never,
    cookies as never,
    origin as never,
  );
  const request = (overrides: Partial<Request> = {}) => ({
    headers: { origin: allowedOrigin, 'x-csrf-token': generatedCsrf.token },
    cookies: {},
    ip: '127.0.0.1',
    socket: { remoteAddress: '127.0.0.1' },
    ...overrides,
  }) as unknown as Request;
  const response = {
    cookie: vi.fn(),
    clearCookie: vi.fn(),
  } as unknown as Response;

  return { controller, adminAuth, tokenValidation, csrf, cookies, origin, request, response };
}

describe('AdminSessionController', () => {
  it('logs in through the existing service and returns no credentials', async () => {
    const fixture = createFixture();
    const result = await fixture.controller.login(
      { email: ' ADMIN@example.test ', password: 'password' },
      fixture.request(),
      fixture.response,
    );

    expect(fixture.adminAuth.login).toHaveBeenCalledWith('admin@example.test', 'password', '127.0.0.1');
    expect(fixture.csrf.generate).toHaveBeenCalledOnce();
    expect(fixture.cookies.setSessionCookies).toHaveBeenCalledWith(fixture.response, {
      accessToken: issuedSession.accessToken,
      expiresIn: issuedSession.expiresIn,
      refreshToken: issuedSession.refreshToken,
      refreshExpiresIn: issuedSession.refreshExpiresIn,
      csrfToken: generatedCsrf.token,
    });
    expect(result).toEqual({ administrator });
    expect(JSON.stringify(result)).not.toContain('accessToken');
    expect(JSON.stringify(result)).not.toContain('refreshToken');
  });

  it('rejects missing or disallowed Origin before authenticating login', async () => {
    const fixture = createFixture();

    await expect(fixture.controller.login(
      { email: 'admin@example.test', password: 'password' },
      fixture.request({ headers: { origin: undefined } as Request['headers'] }),
      fixture.response,
    )).rejects.toBeInstanceOf(ForbiddenException);
    expect(fixture.adminAuth.login).not.toHaveBeenCalled();
  });

  it('uses the same login schema and authentication error as the Bearer endpoint', async () => {
    const fixture = createFixture();
    await expect(fixture.controller.login(
      { email: 'not-an-email', password: '' },
      fixture.request(),
      fixture.response,
    )).rejects.toBeInstanceOf(UnauthorizedException);
    expect(fixture.adminAuth.login).not.toHaveBeenCalled();
  });

  it('revokes the generated refresh token if setting login cookies fails', async () => {
    const fixture = createFixture();
    fixture.cookies.setSessionCookies.mockImplementation(() => { throw new Error('header failure'); });

    await expect(fixture.controller.login(
      { email: 'admin@example.test', password: 'password' },
      fixture.request(),
      fixture.response,
    )).rejects.toBeInstanceOf(InternalServerErrorException);
    expect(fixture.adminAuth.logout).toHaveBeenCalledWith(issuedSession.refreshToken);
    expect(fixture.cookies.clearSessionCookies).toHaveBeenCalledWith(fixture.response);
  });

  it('checks only the access cookie through the shared admin token validator', async () => {
    const fixture = createFixture();
    const req = fixture.request({
      headers: { authorization: 'Bearer should-not-be-used' } as Request['headers'],
      cookies: { [ADMIN_SESSION_COOKIE]: 'cookie-admin-jwt' },
    });

    await expect(fixture.controller.getSession(req)).resolves.toEqual({ administrator });
    expect(fixture.tokenValidation.validateAccessToken).toHaveBeenCalledWith('cookie-admin-jwt');
    expect(fixture.cookies.setSessionCookies).not.toHaveBeenCalled();
    expect(fixture.adminAuth.refresh).not.toHaveBeenCalled();
  });

  it('does not accept Bearer as a substitute for the access cookie', async () => {
    const fixture = createFixture();
    await expect(fixture.controller.getSession(fixture.request({
      headers: { authorization: 'Bearer valid-admin-jwt' } as Request['headers'],
    }))).rejects.toBeInstanceOf(UnauthorizedException);
    expect(fixture.tokenValidation.validateAccessToken).not.toHaveBeenCalled();
  });

  it('rejects user token claims and inactive administrators', async () => {
    const fixture = createFixture();
    fixture.tokenValidation.validateAccessToken.mockRejectedValueOnce(new UnauthorizedException('user token'));
    await expect(fixture.controller.getSession(fixture.request({
      cookies: { [ADMIN_SESSION_COOKIE]: 'user-jwt' },
    }))).rejects.toBeInstanceOf(UnauthorizedException);

    fixture.tokenValidation.validateAccessToken.mockRejectedValueOnce(new UnauthorizedException('inactive admin'));
    await expect(fixture.controller.getSession(fixture.request({
      cookies: { [ADMIN_SESSION_COOKIE]: 'inactive-admin-jwt' },
    }))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('requires cookie and header CSRF values before refreshing the refresh cookie', async () => {
    const fixture = createFixture();
    fixture.csrf.validate.mockReturnValue(false);

    await expect(fixture.controller.refresh(
      fixture.request({ cookies: { [ADMIN_REFRESH_COOKIE]: 'R'.repeat(64) } }),
      fixture.response,
    )).rejects.toBeInstanceOf(ForbiddenException);
    expect(fixture.csrf.validate).toHaveBeenCalledWith(undefined, generatedCsrf.token);
    expect(fixture.adminAuth.refresh).not.toHaveBeenCalled();
  });

  it('rotates only the refresh cookie and omits tokens from the response', async () => {
    const fixture = createFixture();
    const refreshToken = 'R'.repeat(64);
    const result = await fixture.controller.refresh(
      fixture.request({ cookies: {
        [ADMIN_REFRESH_COOKIE]: refreshToken,
        [ADMIN_CSRF_COOKIE]: generatedCsrf.token,
      } }),
      fixture.response,
    );

    expect(fixture.adminAuth.refresh).toHaveBeenCalledWith(refreshToken);
    expect(fixture.csrf.validate).toHaveBeenCalledWith(generatedCsrf.token, generatedCsrf.token);
    expect(fixture.cookies.setSessionCookies).toHaveBeenCalledWith(fixture.response, {
      accessToken: 'rotated-access-token',
      expiresIn: issuedSession.expiresIn,
      refreshToken: 'rotated-refresh-token',
      refreshExpiresIn: issuedSession.refreshExpiresIn,
      csrfToken: generatedCsrf.token,
    });
    expect(result).toEqual({ administrator });
    expect(JSON.stringify(result)).not.toContain('Token');
  });

  it('returns the existing signed CSRF cookie with a valid refresh session after access expires', async () => {
    const fixture = createFixture();
    fixture.tokenValidation.validateAccessToken.mockRejectedValue(
      new UnauthorizedException('expired'),
    );
    const refreshToken = 'R'.repeat(64);
    const csrfCookie = generatedCsrf.token;
    const req = fixture.request({
      headers: {
        origin: allowedOrigin,
        cookie: `${ADMIN_REFRESH_COOKIE}=${refreshToken}; ${ADMIN_CSRF_COOKIE}=${csrfCookie}`,
      },
      cookies: {
        [ADMIN_REFRESH_COOKIE]: refreshToken,
        [ADMIN_CSRF_COOKIE]: csrfCookie,
      },
    });

    await expect(fixture.controller.getCsrfToken(req)).resolves.toEqual({ csrfToken: csrfCookie });
    expect(fixture.adminAuth.validateRefreshSession).toHaveBeenCalledWith(refreshToken);
    expect(fixture.csrf.verify).toHaveBeenCalledWith(csrfCookie);
    expect(fixture.cookies.setSessionCookies).not.toHaveBeenCalled();
  });

  it('does not use refresh fallback when access validation denies the administrator role', async () => {
    const fixture = createFixture();
    fixture.tokenValidation.validateAccessToken.mockRejectedValue(new ForbiddenException('role denied'));
    await expect(fixture.controller.getCsrfToken(fixture.request({
      headers: {
        origin: allowedOrigin,
        cookie: `${ADMIN_SESSION_COOKIE}=access; ${ADMIN_REFRESH_COOKIE}=${'R'.repeat(64)}; ${ADMIN_CSRF_COOKIE}=${generatedCsrf.token}`,
      },
      cookies: {
        [ADMIN_SESSION_COOKIE]: 'access',
        [ADMIN_REFRESH_COOKIE]: 'R'.repeat(64),
        [ADMIN_CSRF_COOKIE]: generatedCsrf.token,
      },
    }))).rejects.toBeInstanceOf(ForbiddenException);
    expect(fixture.adminAuth.validateRefreshSession).not.toHaveBeenCalled();
    expect(fixture.csrf.verify).not.toHaveBeenCalled();
  });

  it('clears cookies when service refresh rejects an expired or revoked token', async () => {
    const fixture = createFixture();
    fixture.adminAuth.refresh.mockRejectedValue(new UnauthorizedException('expired'));

    await expect(fixture.controller.refresh(
      fixture.request({ cookies: {
        [ADMIN_REFRESH_COOKIE]: 'R'.repeat(64),
        [ADMIN_CSRF_COOKIE]: generatedCsrf.token,
      } }),
      fixture.response,
    )).rejects.toBeInstanceOf(UnauthorizedException);
    expect(fixture.cookies.clearSessionCookies).toHaveBeenCalledWith(fixture.response);
  });

  it('revokes the rotated token if refresh cookies cannot be written', async () => {
    const fixture = createFixture();
    fixture.cookies.setSessionCookies.mockImplementation(() => { throw new Error('header failure'); });

    await expect(fixture.controller.refresh(
      fixture.request({ cookies: {
        [ADMIN_REFRESH_COOKIE]: 'R'.repeat(64),
        [ADMIN_CSRF_COOKIE]: generatedCsrf.token,
      } }),
      fixture.response,
    )).rejects.toBeInstanceOf(InternalServerErrorException);
    expect(fixture.adminAuth.logout).toHaveBeenCalledWith('rotated-refresh-token');
    expect(fixture.cookies.clearSessionCookies).toHaveBeenCalledWith(fixture.response);
  });

  it('requires Origin and CSRF for cookie logout, revokes refresh, and clears cookies', async () => {
    const fixture = createFixture();
    const refreshToken = 'R'.repeat(64);
    await expect(fixture.controller.logout(
      fixture.request({ cookies: {
        [ADMIN_SESSION_COOKIE]: 'access-jwt',
        [ADMIN_REFRESH_COOKIE]: refreshToken,
        [ADMIN_CSRF_COOKIE]: generatedCsrf.token,
      } }),
      fixture.response,
    )).resolves.toEqual({ ok: true });

    expect(fixture.csrf.validate).toHaveBeenCalledWith(generatedCsrf.token, generatedCsrf.token);
    expect(fixture.adminAuth.logout).toHaveBeenCalledWith(refreshToken);
    expect(fixture.cookies.clearSessionCookies).toHaveBeenCalledWith(fixture.response);
  });

  it('allows idempotent logout without a session cookie while still requiring Origin', async () => {
    const fixture = createFixture();
    await expect(fixture.controller.logout(fixture.request(), fixture.response)).resolves.toEqual({ ok: true });
    expect(fixture.csrf.validate).not.toHaveBeenCalled();
    expect(fixture.cookies.clearSessionCookies).toHaveBeenCalledWith(fixture.response);
  });

  it('clears browser cookies even when refresh revocation fails', async () => {
    const fixture = createFixture();
    fixture.adminAuth.logout.mockRejectedValue(new Error('database unavailable'));

    await expect(fixture.controller.logout(
      fixture.request({ cookies: {
        [ADMIN_REFRESH_COOKIE]: 'R'.repeat(64),
        [ADMIN_CSRF_COOKIE]: generatedCsrf.token,
      } }),
      fixture.response,
    )).rejects.toThrow('database unavailable');
    expect(fixture.cookies.clearSessionCookies).toHaveBeenCalledWith(fixture.response);
  });
});
