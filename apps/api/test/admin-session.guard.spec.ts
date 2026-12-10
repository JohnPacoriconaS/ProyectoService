import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { AdminSessionGuard, countCookieOccurrences } from '../src/admin-auth/guards/admin-session.guard.js';
import {
  ADMIN_CSRF_COOKIE,
  ADMIN_REFRESH_COOKIE,
  ADMIN_SESSION_COOKIE,
} from '../src/admin-auth/cookies/admin-session-cookie.service.js';

const admin = {
  id: 'admin-id',
  fullName: 'Admin User',
  email: 'admin@example.test',
  role: { name: 'ADMIN' },
};
const originValue = 'http://localhost:5173';
const csrfValue = 'valid-csrf-token';

function createFixture(request: Partial<Request> = {}) {
  const req = {
    method: 'GET',
    headers: {},
    cookies: {},
    ...request,
  } as Request;
  const tokenValidation = { validateAccessToken: vi.fn().mockResolvedValue(admin) };
  const csrf = { validate: vi.fn().mockReturnValue(true) };
  const origins = { isAllowedOrigin: vi.fn((origin: string | undefined) => origin === originValue) };
  const guard = new AdminSessionGuard(tokenValidation as never, csrf as never, origins as never);
  const context = {
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
  return { guard, req, context, tokenValidation, csrf, origins };
}

describe('AdminSessionGuard', () => {
  it('authenticates Bearer and sets both current request properties', async () => {
    const fixture = createFixture({
      headers: { authorization: 'Bearer bearer-jwt' } as Request['headers'],
    });
    await expect(fixture.guard.canActivate(fixture.context)).resolves.toBe(true);
    expect(fixture.tokenValidation.validateAccessToken).toHaveBeenCalledWith('bearer-jwt');
    expect(fixture.req.admin).toEqual(admin);
    expect(fixture.req.user).toEqual(admin);
    expect(fixture.csrf.validate).not.toHaveBeenCalled();
    expect(fixture.origins.isAllowedOrigin).not.toHaveBeenCalled();
  });

  it('returns 401 for invalid Bearer and does not fall back to a valid cookie', async () => {
    const fixture = createFixture({
      headers: { authorization: 'Bearer invalid', origin: originValue } as Request['headers'],
      cookies: { [ADMIN_SESSION_COOKIE]: 'valid-cookie-jwt' },
    });
    fixture.tokenValidation.validateAccessToken.mockRejectedValue(new UnauthorizedException());

    await expect(fixture.guard.canActivate(fixture.context)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(fixture.tokenValidation.validateAccessToken).toHaveBeenCalledOnce();
    expect(fixture.csrf.validate).not.toHaveBeenCalled();
  });

  it('does not use a cookie when an unsupported Authorization scheme is present', async () => {
    const fixture = createFixture({
      headers: { authorization: 'Basic dXNlcjpwYXNz' } as Request['headers'],
      cookies: { [ADMIN_SESSION_COOKIE]: 'valid-cookie-jwt' },
    });
    await expect(fixture.guard.canActivate(fixture.context)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(fixture.tokenValidation.validateAccessToken).not.toHaveBeenCalled();
  });

  it('authenticates access cookie on GET without CSRF', async () => {
    const fixture = createFixture({
      cookies: { [ADMIN_SESSION_COOKIE]: 'cookie-admin-jwt' },
    });
    await expect(fixture.guard.canActivate(fixture.context)).resolves.toBe(true);
    expect(fixture.tokenValidation.validateAccessToken).toHaveBeenCalledWith('cookie-admin-jwt');
    expect(fixture.req.admin).toEqual(admin);
    expect(fixture.req.user).toEqual(admin);
    expect(fixture.csrf.validate).not.toHaveBeenCalled();
  });

  it('rejects invalid access cookie', async () => {
    const fixture = createFixture({ cookies: { [ADMIN_SESSION_COOKIE]: 'invalid-cookie' } });
    fixture.tokenValidation.validateAccessToken.mockRejectedValue(new UnauthorizedException());
    await expect(fixture.guard.canActivate(fixture.context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('does not accept refresh cookie as access authentication', async () => {
    const fixture = createFixture({ cookies: { [ADMIN_REFRESH_COOKIE]: 'R'.repeat(64) } });
    await expect(fixture.guard.canActivate(fixture.context)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(fixture.tokenValidation.validateAccessToken).not.toHaveBeenCalled();
  });

  it('rejects duplicate administrative cookies from the original Cookie header', async () => {
    const duplicateHeader = `${ADMIN_SESSION_COOKIE}=one; ${ADMIN_SESSION_COOKIE}=two`;
    const fixture = createFixture({
      headers: { cookie: duplicateHeader } as Request['headers'],
      cookies: { [ADMIN_SESSION_COOKIE]: 'one' },
    });
    await expect(fixture.guard.canActivate(fixture.context)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(fixture.tokenValidation.validateAccessToken).not.toHaveBeenCalled();
    expect(countCookieOccurrences(duplicateHeader, ADMIN_SESSION_COOKIE)).toBe(2);
  });

  it('requires Origin and CSRF header/cookie for unsafe cookie-authenticated methods', async () => {
    const fixture = createFixture({
      method: 'POST',
      cookies: { [ADMIN_SESSION_COOKIE]: 'cookie-admin-jwt' },
    });
    await expect(fixture.guard.canActivate(fixture.context)).rejects.toBeInstanceOf(ForbiddenException);
    expect(fixture.origins.isAllowedOrigin).toHaveBeenCalledWith(undefined);
    expect(fixture.csrf.validate).not.toHaveBeenCalled();

    const noCsrf = createFixture({
      method: 'PATCH',
      headers: { origin: originValue } as Request['headers'],
      cookies: { [ADMIN_SESSION_COOKIE]: 'cookie-admin-jwt' },
    });
    noCsrf.csrf.validate.mockReturnValue(false);
    await expect(noCsrf.guard.canActivate(noCsrf.context)).rejects.toBeInstanceOf(ForbiddenException);
    expect(noCsrf.csrf.validate).toHaveBeenCalledWith(undefined, undefined);
  });

  it('rejects unauthorized Origin and invalid or mismatched CSRF', async () => {
    const badOrigin = createFixture({
      method: 'DELETE',
      headers: { origin: 'https://attacker.example' } as Request['headers'],
      cookies: { [ADMIN_SESSION_COOKIE]: 'cookie-admin-jwt' },
    });
    await expect(badOrigin.guard.canActivate(badOrigin.context)).rejects.toBeInstanceOf(ForbiddenException);
    expect(badOrigin.csrf.validate).not.toHaveBeenCalled();

    const badCsrf = createFixture({
      method: 'POST',
      headers: { origin: originValue, 'x-csrf-token': 'wrong' } as Request['headers'],
      cookies: { [ADMIN_SESSION_COOKIE]: 'cookie-admin-jwt', [ADMIN_CSRF_COOKIE]: csrfValue },
    });
    badCsrf.csrf.validate.mockReturnValue(false);
    await expect(badCsrf.guard.canActivate(badCsrf.context)).rejects.toBeInstanceOf(ForbiddenException);
    expect(badCsrf.csrf.validate).toHaveBeenCalledWith(csrfValue, 'wrong');
  });

  it('allows cookie-authenticated mutation with allowed Origin and valid CSRF', async () => {
    const fixture = createFixture({
      method: 'PUT',
      headers: { origin: originValue, 'x-csrf-token': csrfValue } as Request['headers'],
      cookies: { [ADMIN_SESSION_COOKIE]: 'cookie-admin-jwt', [ADMIN_CSRF_COOKIE]: csrfValue },
    });
    await expect(fixture.guard.canActivate(fixture.context)).resolves.toBe(true);
    expect(fixture.csrf.validate).toHaveBeenCalledWith(csrfValue, csrfValue);
    expect(fixture.req.admin).toEqual(admin);
  });

  it.each(['HEAD', 'OPTIONS'])('does not require CSRF for %s cookie requests', async (method) => {
    const fixture = createFixture({ method, cookies: { [ADMIN_SESSION_COOKIE]: 'cookie-admin-jwt' } });
    await expect(fixture.guard.canActivate(fixture.context)).resolves.toBe(true);
    expect(fixture.csrf.validate).not.toHaveBeenCalled();
  });

  it('does not require CSRF for Bearer mutations', async () => {
    const fixture = createFixture({
      method: 'POST',
      headers: { authorization: 'Bearer bearer-jwt' } as Request['headers'],
    });
    await expect(fixture.guard.canActivate(fixture.context)).resolves.toBe(true);
    expect(fixture.csrf.validate).not.toHaveBeenCalled();
    expect(fixture.origins.isAllowedOrigin).not.toHaveBeenCalled();
  });
});
