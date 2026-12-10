import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { Response } from 'supertest';
import { RealtimeGateway } from '../src/realtime/realtime.gateway.js';
import {
  ADMIN_CSRF_COOKIE,
  ADMIN_REFRESH_COOKIE,
  ADMIN_SESSION_COOKIE,
  AdminSessionCookieService,
} from '../src/admin-auth/cookies/admin-session-cookie.service.js';
import { CsrfTokenService } from '../src/admin-auth/csrf/csrf-token.service.js';
import { signIntegrationRequest } from '../src/integrations/integration-request-signature.js';
import {
  createAdminHttpTestApp,
  TEST_ADMIN_EMAIL,
  TEST_ADMIN_ORIGIN,
  TEST_ADMIN_PASSWORD,
  TEST_INTEGRATION_ID,
  TEST_SYSTEM_ID,
} from './helpers/admin-http-test-app.js';

type HttpFixture = Awaited<ReturnType<typeof createAdminHttpTestApp>>;

function setCookies(response: Response): string[] {
  const value = response.headers['set-cookie'];
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function cookiePairs(response: Response): string[] {
  return setCookies(response).map((cookie) => cookie.split(';', 1)[0]);
}

function cookieValue(response: Response, name: string): string {
  const pair = cookiePairs(response).find((entry) => entry.startsWith(`${name}=`));
  if (!pair) throw new Error(`Expected ${name} cookie`);
  return pair.slice(name.length + 1);
}

function findSetCookie(response: Response, name: string): string {
  const cookie = setCookies(response).find((entry) => entry.startsWith(`${name}=`));
  if (!cookie) throw new Error(`Expected Set-Cookie for ${name}`);
  return cookie;
}

async function loginForCookies(app: INestApplication): Promise<Response> {
  return request(app.getHttpServer())
    .post('/admin-auth/session/login')
    .set('Origin', TEST_ADMIN_ORIGIN)
    .send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD });
}

async function makeAdminBearer(jwt: JwtService): Promise<string> {
  return jwt.signAsync(
    { sub: 'integration-admin-id', role: 'ADMIN', tokenType: 'ADMIN' },
    { audience: 'admin', algorithm: 'HS256', expiresIn: '10m' },
  );
}

describe('Administrative auth HTTP integration (Nest + Express)', () => {
  let fixture: HttpFixture;
  let app: INestApplication;
  let jwt: JwtService;

  beforeAll(async () => {
    fixture = await createAdminHttpTestApp('production');
    app = fixture.app;
    jwt = fixture.moduleRef.get(JwtService);
  });

  beforeEach(() => {
    fixture.clearDatabase();
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  describe('POST /admin-auth/session/login', () => {
    it('sets all session cookies with production attributes and returns no tokens', async () => {
      const response = await loginForCookies(app);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        administrator: {
          id: 'integration-admin-id',
          fullName: 'Integration Admin',
          email: TEST_ADMIN_EMAIL,
          role: 'ADMIN',
        },
      });
      expect(JSON.stringify(response.body)).not.toMatch(/accessToken|refreshToken/);

      const access = findSetCookie(response, ADMIN_SESSION_COOKIE);
      const refresh = findSetCookie(response, ADMIN_REFRESH_COOKIE);
      const csrf = findSetCookie(response, ADMIN_CSRF_COOKIE);
      expect(access).toMatch(/HttpOnly/i);
      expect(refresh).toMatch(/HttpOnly/i);
      expect(refresh).toContain('Path=/api/admin-auth');
      expect(csrf).not.toMatch(/HttpOnly/i);
      for (const cookie of [access, refresh, csrf]) {
        expect(cookie).toMatch(/SameSite=Strict/i);
        expect(cookie).toMatch(/Secure/i);
        expect(cookie).not.toMatch(/(?:^|;\s*)Domain=/i);
      }
      expect(access).toContain('Path=/api');
      expect(csrf).toContain('Path=/api');
      expect(fixture.refreshRecordCount()).toBe(1);
    });

    it('rejects incorrect credentials without creating cookies or a refresh session', async () => {
      const response = await request(app.getHttpServer())
        .post('/admin-auth/session/login')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .send({ email: TEST_ADMIN_EMAIL, password: 'incorrect-password' });

      expect(response.status).toBe(401);
      expect(setCookies(response)).toHaveLength(0);
      expect(fixture.refreshRecordCount()).toBe(0);
    });

    it.each([
      ['missing', undefined],
      ['unauthorized', 'https://attacker.example'],
    ])('rejects %s Origin without creating a session', async (_label, origin) => {
      let call = request(app.getHttpServer()).post('/admin-auth/session/login');
      if (origin) call = call.set('Origin', origin);
      const response = await call.send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD });

      expect(response.status).toBe(403);
      expect(fixture.refreshRecordCount()).toBe(0);
    });

    it('revokes a newly created refresh token if cookie writing fails partway through', async () => {
      const cookieService = fixture.moduleRef.get(AdminSessionCookieService);
      const originalSetCookies = cookieService.setSessionCookies.bind(cookieService);
      const setCookiesSpy = vi.spyOn(cookieService, 'setSessionCookies').mockImplementation((response, values) => {
        originalSetCookies(response, values);
        throw new Error('simulated response cookie failure');
      });

      try {
        const response = await loginForCookies(app);
        expect(response.status).toBe(500);
        expect(fixture.refreshRecordCount()).toBe(0);
        expect(JSON.stringify(response.body)).not.toMatch(/accessToken|refreshToken/);
      } finally {
        setCookiesSpy.mockRestore();
      }
    });
  });

  describe('GET /admin-auth/session', () => {
    it('accepts only a valid access cookie and does not expose credentials or rotate session', async () => {
      const login = await loginForCookies(app);
      const before = fixture.refreshRecordCount();
      const response = await request(app.getHttpServer())
        .get('/admin-auth/session')
        .set('Cookie', cookiePairs(login));

      expect(response.status).toBe(200);
      expect(response.body.administrator.id).toBe('integration-admin-id');
      expect(JSON.stringify(response.body)).not.toMatch(/accessToken|refreshToken/);
      expect(setCookies(response)).toHaveLength(0);
      expect(fixture.refreshRecordCount()).toBe(before);
    });

    it('rejects missing and malformed access cookies', async () => {
      await request(app.getHttpServer()).get('/admin-auth/session').expect(401);
      await request(app.getHttpServer())
        .get('/admin-auth/session')
        .set('Cookie', `${ADMIN_SESSION_COOKIE}=not-a-jwt`)
        .expect(401);
    });

    it('rejects expired, widget, and inactive-admin access tokens', async () => {
      const expired = await jwt.signAsync(
        { sub: 'integration-admin-id', tokenType: 'ADMIN' },
        { audience: 'admin', algorithm: 'HS256', expiresIn: '-1s' },
      );
      const widget = await jwt.signAsync(
        {
          sub: 'widget-user-id',
          integrationId: TEST_INTEGRATION_ID,
          systemId: TEST_SYSTEM_ID,
          jti: 'widget-session-jti',
          scope: 'widget:read widget:write',
        },
        { audience: 'satisfaccion-widget', issuer: 'proyectoservice', algorithm: 'HS256', expiresIn: '5m' },
      );
      await request(app.getHttpServer()).get('/admin-auth/session').set('Cookie', `${ADMIN_SESSION_COOKIE}=${expired}`).expect(401);
      await request(app.getHttpServer()).get('/admin-auth/session').set('Cookie', `${ADMIN_SESSION_COOKIE}=${widget}`).expect(401);

      const validAdmin = await makeAdminBearer(jwt);
      fixture.adminActive = false;
      await request(app.getHttpServer()).get('/admin-auth/session').set('Cookie', `${ADMIN_SESSION_COOKIE}=${validAdmin}`).expect(401);
    });

    it('does not use Bearer as a substitute for the access cookie', async () => {
      const bearer = await makeAdminBearer(jwt);
      await request(app.getHttpServer())
        .get('/admin-auth/session')
        .set('Authorization', `Bearer ${bearer}`)
        .expect(401);
    });
  });

  describe('GET /admin-auth/session/csrf', () => {
    it('returns only the signed CSRF cookie for an active cookie session without rotating cookies', async () => {
      const login = await loginForCookies(app);
      const refreshCount = fixture.refreshRecordCount();
      const response = await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookiePairs(login));

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ csrfToken: cookieValue(login, ADMIN_CSRF_COOKIE) });
      expect(fixture.moduleRef.get(CsrfTokenService).verify(response.body.csrfToken)).toBe(true);
      expect(JSON.stringify(response.body)).not.toMatch(/accessToken|refreshToken/);
      expect(setCookies(response)).toHaveLength(0);
      expect(fixture.refreshRecordCount()).toBe(refreshCount);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(findSetCookie(login, ADMIN_CSRF_COOKIE)).toContain('Path=/api');
    });

    it('bootstraps CSRF from the live refresh session after access expires, then refreshes and resumes protected requests', async () => {
      const login = await loginForCookies(app);
      const cookies = cookiePairs(login).filter((pair) => !pair.startsWith(`${ADMIN_SESSION_COOKIE}=`));
      const refreshCount = fixture.refreshRecordCount();

      const csrfResponse = await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookies);

      expect(csrfResponse.status).toBe(200);
      expect(csrfResponse.body).toEqual({ csrfToken: cookieValue(login, ADMIN_CSRF_COOKIE) });
      expect(JSON.stringify(csrfResponse.body)).not.toMatch(/accessToken|refreshToken/);
      expect(setCookies(csrfResponse)).toHaveLength(0);
      expect(fixture.refreshRecordCount()).toBe(refreshCount);

      const refreshResponse = await request(app.getHttpServer())
        .post('/admin-auth/session/refresh')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookies)
        .set('X-CSRF-Token', csrfResponse.body.csrfToken)
        .expect(200);
      const rotatedCookies = cookiePairs(refreshResponse);
      expect(cookieValue(refreshResponse, ADMIN_REFRESH_COOKIE)).not.toBe(cookieValue(login, ADMIN_REFRESH_COOKIE));
      expect(fixture.refreshTokenExists(cookieValue(login, ADMIN_REFRESH_COOKIE))).toBe(false);

      await request(app.getHttpServer())
        .get('/admin-auth/session')
        .set('Cookie', rotatedCookies)
        .expect(200);
      await request(app.getHttpServer())
        .post('/systems')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', rotatedCookies)
        .set('X-CSRF-Token', cookieValue(refreshResponse, ADMIN_CSRF_COOKIE))
        .send({ name: 'Refreshed session system', code: 'REFRESHED' })
        .expect(201);
    });

    it('recovers CSRF when an expired access JWT is still present with a valid refresh cookie', async () => {
      const login = await loginForCookies(app);
      const expiredAccess = await jwt.signAsync(
        { sub: 'integration-admin-id', role: 'ADMIN', tokenType: 'ADMIN' },
        { audience: 'admin', algorithm: 'HS256', expiresIn: '-1s' },
      );
      const cookies = cookiePairs(login)
        .filter((pair) => !pair.startsWith(`${ADMIN_SESSION_COOKIE}=`))
        .concat(`${ADMIN_SESSION_COOKIE}=${expiredAccess}`);

      const response = await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookies)
        .expect(200);

      expect(response.body).toEqual({ csrfToken: cookieValue(login, ADMIN_CSRF_COOKIE) });
      expect(setCookies(response)).toHaveLength(0);
      expect(fixture.refreshTokenExists(cookieValue(login, ADMIN_REFRESH_COOKIE))).toBe(true);
    });

    it('rejects CSRF bootstrap when the refresh session is expired or the administrator is inactive', async () => {
      const login = await loginForCookies(app);
      const expiredAccess = await jwt.signAsync(
        { sub: 'integration-admin-id', role: 'ADMIN', tokenType: 'ADMIN' },
        { audience: 'admin', algorithm: 'HS256', expiresIn: '-1s' },
      );
      const cookies = cookiePairs(login)
        .filter((pair) => !pair.startsWith(`${ADMIN_SESSION_COOKIE}=`))
        .concat(`${ADMIN_SESSION_COOKIE}=${expiredAccess}`);

      fixture.expireRefreshToken(cookieValue(login, ADMIN_REFRESH_COOKIE));
      await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookies)
        .expect(401);

      const latestLogin = await loginForCookies(app);
      const latestCookies = cookiePairs(latestLogin)
        .filter((pair) => !pair.startsWith(`${ADMIN_SESSION_COOKIE}=`))
        .concat(`${ADMIN_SESSION_COOKIE}=${expiredAccess}`);
      fixture.adminActive = false;
      await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', latestCookies)
        .expect(401);
    });

    it('rejects absent access cookies, invalid access cookies, and Bearer-only requests', async () => {
      await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .expect(401);
      await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', `${ADMIN_SESSION_COOKIE}=invalid; ${ADMIN_CSRF_COOKIE}=csrf`)
        .expect(401);

      const bearer = await makeAdminBearer(jwt);
      await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Authorization', `Bearer ${bearer}`)
        .expect(401);
    });

    it('rejects missing or unauthorized Origin even with a valid session', async () => {
      const login = await loginForCookies(app);
      await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Cookie', cookiePairs(login))
        .expect(403);
      await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', 'https://attacker.example')
        .set('Cookie', cookiePairs(login))
        .expect(403);
    });

    it('rejects a missing or malformed CSRF cookie even if a header/body token is supplied', async () => {
      const login = await loginForCookies(app);
      const accessOnly = cookiePairs(login).filter((pair) => !pair.startsWith(`${ADMIN_CSRF_COOKIE}=`));
      await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', accessOnly)
        .set('X-CSRF-Token', cookieValue(login, ADMIN_CSRF_COOKIE))
        .send({ csrfToken: cookieValue(login, ADMIN_CSRF_COOKIE) })
        .expect(403);

      await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', [
          `${ADMIN_SESSION_COOKIE}=${cookieValue(login, ADMIN_SESSION_COOKIE)}`,
          `${ADMIN_CSRF_COOKIE}=malformed-csrf`,
        ])
        .expect(403);
    });

    it('rejects an expired CSRF cookie and an inactive administrator', async () => {
      const login = await loginForCookies(app);
      const longLivedAccess = await jwt.signAsync(
        { sub: 'integration-admin-id', role: 'ADMIN', tokenType: 'ADMIN' },
        { audience: 'admin', algorithm: 'HS256', expiresIn: '8h' },
      );
      const cookiesWithLongAccess = cookiePairs(login)
        .filter((pair) => !pair.startsWith(`${ADMIN_SESSION_COOKIE}=`))
        .concat(`${ADMIN_SESSION_COOKIE}=${longLivedAccess}`);
      const originalNow = Date.now();
      const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(originalNow + 3 * 60 * 60 * 1000);
      try {
        await request(app.getHttpServer())
          .get('/admin-auth/session/csrf')
          .set('Origin', TEST_ADMIN_ORIGIN)
          .set('Cookie', cookiesWithLongAccess)
          .expect(403);
      } finally {
        nowSpy.mockRestore();
      }

      fixture.adminActive = false;
      await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookiePairs(login))
        .expect(401);
    });

    it('allows the issued token through a guarded write and rejects the previous token after refresh rotation', async () => {
      const login = await loginForCookies(app);
      const oldCsrf = cookieValue(login, ADMIN_CSRF_COOKIE);
      const initialBootstrap = await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookiePairs(login));

      const write = (cookies: string[], csrf: string) => request(app.getHttpServer())
        .post('/systems')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookies)
        .set('X-CSRF-Token', csrf)
        .send({ name: 'CSRF test system', code: 'CSRFTEST' });

      expect(initialBootstrap.status).toBe(200);
      expect(await write(cookiePairs(login), initialBootstrap.body.csrfToken).then((response) => response.status)).toBe(201);
      expect(fixture.services.systems.create).toHaveBeenCalledWith(
        { name: 'CSRF test system', code: 'CSRFTEST' },
        'integration-admin-id',
      );

      const refresh = await request(app.getHttpServer())
        .post('/admin-auth/session/refresh')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookiePairs(login))
        .set('X-CSRF-Token', oldCsrf);
      expect(refresh.status).toBe(200);
      const rotatedCookies = cookiePairs(refresh);
      const staleWrite = await write(rotatedCookies, oldCsrf);
      expect(staleWrite.status).toBe(403);

      const nextBootstrap = await request(app.getHttpServer())
        .get('/admin-auth/session/csrf')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', rotatedCookies);
      expect(nextBootstrap.status).toBe(200);
      expect(nextBootstrap.body.csrfToken).not.toBe(oldCsrf);
      expect(await write(rotatedCookies, nextBootstrap.body.csrfToken).then((response) => response.status)).toBe(201);
    });
  });

  describe('GET /widget-config', () => {
    it('returns public widget integration addresses without caching', async () => {
      const response = await request(app.getHttpServer()).get('/widget-config').expect(200);
      expect(response.body).toEqual({
        apiUrl: 'https://api.example.test',
        sdkUrl: 'https://cdn.example.test/widget.js',
      });
      expect(response.headers['cache-control']).toBe('no-store, max-age=0');
    });
  });

  describe('PATCH /admin-auth/profile', () => {
    it('updates profile with cookie authentication and preserves only the current refresh family', async () => {
      const login = await loginForCookies(app);
      const refreshToken = cookieValue(login, ADMIN_REFRESH_COOKIE);
      const response = await request(app.getHttpServer())
        .patch('/admin-auth/profile')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookiePairs(login))
        .set('X-CSRF-Token', cookieValue(login, ADMIN_CSRF_COOKIE))
        .send({ fullName: 'Updated Admin', email: 'updated@example.test' });

      expect(response.status).toBe(200);
      expect(response.body.administrator).toEqual({
        id: 'integration-admin-id',
        fullName: 'Updated Admin',
        email: 'updated@example.test',
        role: 'ADMIN',
      });
      expect(JSON.stringify(response.body)).not.toMatch(/passwordHash|currentPassword|newPassword/);
      expect(fixture.refreshTokenExists(refreshToken)).toBe(true);
    });

    it('requires CSRF for cookie writes and verifies the current password before password changes', async () => {
      const login = await loginForCookies(app);
      const cookies = cookiePairs(login);
      const noCsrf = await request(app.getHttpServer())
        .patch('/admin-auth/profile')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookies)
        .send({ fullName: 'Updated Admin', email: 'updated@example.test' });
      expect(noCsrf.status).toBe(403);

      const wrongPassword = await request(app.getHttpServer())
        .patch('/admin-auth/profile')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookies)
        .set('X-CSRF-Token', cookieValue(login, ADMIN_CSRF_COOKIE))
        .send({
          fullName: 'Updated Admin',
          email: TEST_ADMIN_EMAIL,
          currentPassword: 'wrong-password',
          newPassword: 'replacement-password',
        });
      expect(wrongPassword.status).toBe(401);
      expect(fixture.refreshRecordCount()).toBe(1);
    });
  });

  describe('POST /admin-auth/session/refresh', () => {
    async function sessionCookies() {
      const login = await loginForCookies(app);
      return {
        login,
        cookies: cookiePairs(login),
        refresh: cookieValue(login, ADMIN_REFRESH_COOKIE),
        csrf: cookieValue(login, ADMIN_CSRF_COOKIE),
      };
    }

    it('rotates refresh and emits new cookies without returning token values', async () => {
      const session = await sessionCookies();
      const response = await request(app.getHttpServer())
        .post('/admin-auth/session/refresh')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', session.cookies)
        .set('X-CSRF-Token', session.csrf)
        .send({ refreshToken: 'body-value-must-be-ignored' });

      expect(response.status).toBe(200);
      expect(response.body.administrator.id).toBe('integration-admin-id');
      expect(JSON.stringify(response.body)).not.toMatch(/accessToken|refreshToken/);
      const rotatedRefresh = cookieValue(response, ADMIN_REFRESH_COOKIE);
      expect(rotatedRefresh).not.toBe(session.refresh);
      expect(fixture.refreshTokenExists(session.refresh)).toBe(false);
      expect(fixture.refreshTokenExists(rotatedRefresh)).toBe(true);
      expect(findSetCookie(response, ADMIN_SESSION_COOKIE)).toMatch(/HttpOnly/i);
      expect(findSetCookie(response, ADMIN_REFRESH_COOKIE)).toContain('Path=/api/admin-auth');
      expect(findSetCookie(response, ADMIN_CSRF_COOKIE)).not.toMatch(/HttpOnly/i);
    });

    it('rejects replay of the previous refresh token and clears the cookies', async () => {
      const session = await sessionCookies();
      const rotated = await request(app.getHttpServer())
        .post('/admin-auth/session/refresh')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', session.cookies)
        .set('X-CSRF-Token', session.csrf);
      expect(rotated.status).toBe(200);

      const replay = await request(app.getHttpServer())
        .post('/admin-auth/session/refresh')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', session.cookies)
        .set('X-CSRF-Token', session.csrf);
      expect(replay.status).toBe(401);
      expect(setCookies(replay).filter((cookie) => cookie.startsWith(`${ADMIN_SESSION_COOKIE}=`))).toHaveLength(1);
      expect(setCookies(replay).some((cookie) => cookie.startsWith(`${ADMIN_REFRESH_COOKIE}=`))).toBe(true);
      expect(fixture.refreshTokenExists(session.refresh)).toBe(false);
    });

    it('allows only one of two simultaneous refresh requests to rotate a token', async () => {
      const session = await sessionCookies();
      const sendRefresh = () => request(app.getHttpServer())
        .post('/admin-auth/session/refresh')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', session.cookies)
        .set('X-CSRF-Token', session.csrf);

      const responses = await Promise.all([sendRefresh(), sendRefresh()]);
      expect(responses.map(({ status }) => status).sort((left, right) => left - right)).toEqual([200, 401]);
      const winner = responses.find(({ status }) => status === 200);
      expect(winner).toBeDefined();
      expect(fixture.refreshTokenExists(session.refresh)).toBe(false);
      expect(fixture.refreshRecordCount()).toBe(1);
      expect(fixture.refreshTokenExists(cookieValue(winner!, ADMIN_REFRESH_COOKIE))).toBe(true);
    });

    it.each([
      ['missing Origin', undefined, true],
      ['unauthorized Origin', 'https://attacker.example', true],
      ['missing CSRF', TEST_ADMIN_ORIGIN, false],
    ])('rejects %s', async (_label, origin, includeCsrf) => {
      const session = await sessionCookies();
      let call = request(app.getHttpServer())
        .post('/admin-auth/session/refresh')
        .set('Cookie', session.cookies);
      if (origin) call = call.set('Origin', origin);
      if (includeCsrf) call = call.set('X-CSRF-Token', session.csrf);
      const response = await call;
      expect(response.status).toBe(403);
      expect(fixture.refreshTokenExists(session.refresh)).toBe(true);
    });

    it('rejects a mismatched CSRF header without consuming the refresh token', async () => {
      const session = await sessionCookies();
      const response = await request(app.getHttpServer())
        .post('/admin-auth/session/refresh')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', session.cookies)
        .set('X-CSRF-Token', 'wrong-csrf-value');
      expect(response.status).toBe(403);
      expect(fixture.refreshTokenExists(session.refresh)).toBe(true);
    });

    it('rejects invalid and expired refresh cookies and clears invalid sessions', async () => {
      const session = await sessionCookies();
      const invalid = await request(app.getHttpServer())
        .post('/admin-auth/session/refresh')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', [`${ADMIN_REFRESH_COOKIE}=${'x'.repeat(64)}`, `${ADMIN_CSRF_COOKIE}=${session.csrf}`])
        .set('X-CSRF-Token', session.csrf);
      expect(invalid.status).toBe(401);
      expect(setCookies(invalid).some((cookie) => cookie.startsWith(`${ADMIN_REFRESH_COOKIE}=`))).toBe(true);

      fixture.expireRefreshToken(session.refresh);
      const expired = await request(app.getHttpServer())
        .post('/admin-auth/session/refresh')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', session.cookies)
        .set('X-CSRF-Token', session.csrf);
      expect(expired.status).toBe(401);
      expect(fixture.refreshTokenExists(session.refresh)).toBe(false);
    });
  });

  describe('DELETE /admin-auth/session', () => {
    it('revokes refresh and clears all cookies with matching paths and attributes', async () => {
      const login = await loginForCookies(app);
      const refreshToken = cookieValue(login, ADMIN_REFRESH_COOKIE);
      const csrf = cookieValue(login, ADMIN_CSRF_COOKIE);
      const response = await request(app.getHttpServer())
        .delete('/admin-auth/session')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookiePairs(login))
        .set('X-CSRF-Token', csrf);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: true });
      expect(fixture.refreshTokenExists(refreshToken)).toBe(false);
      const cleared = setCookies(response);
      expect(cleared).toHaveLength(3);
      expect(findSetCookie(response, ADMIN_SESSION_COOKIE)).toContain('Path=/api');
      expect(findSetCookie(response, ADMIN_REFRESH_COOKIE)).toContain('Path=/api/admin-auth');
      expect(findSetCookie(response, ADMIN_CSRF_COOKIE)).toContain('Path=/api');
      for (const cookie of cleared) {
        expect(cookie).toMatch(/SameSite=Strict/i);
        expect(cookie).toMatch(/Secure/i);
        expect(cookie).not.toMatch(/(?:^|;\s*)Domain=/i);
      }
    });

    it('requires CSRF for an authenticated cookie logout and checks Origin', async () => {
      const login = await loginForCookies(app);
      const noCsrf = await request(app.getHttpServer())
        .delete('/admin-auth/session')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookiePairs(login));
      expect(noCsrf.status).toBe(403);
      expect(fixture.refreshTokenExists(cookieValue(login, ADMIN_REFRESH_COOKIE))).toBe(true);

      const badOrigin = await request(app.getHttpServer())
        .delete('/admin-auth/session')
        .set('Origin', 'https://attacker.example')
        .set('Cookie', cookiePairs(login))
        .set('X-CSRF-Token', cookieValue(login, ADMIN_CSRF_COOKIE));
      expect(badOrigin.status).toBe(403);
      expect(fixture.refreshTokenExists(cookieValue(login, ADMIN_REFRESH_COOKIE))).toBe(true);
    });

    it('supports logout without a session and repeated logout', async () => {
      const first = await request(app.getHttpServer())
        .delete('/admin-auth/session')
        .set('Origin', TEST_ADMIN_ORIGIN);
      expect(first.status).toBe(200);
      expect(setCookies(first)).toHaveLength(3);

      const login = await loginForCookies(app);
      const cookies = cookiePairs(login);
      const csrf = cookieValue(login, ADMIN_CSRF_COOKIE);
      const logout = () => request(app.getHttpServer())
        .delete('/admin-auth/session')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookies)
        .set('X-CSRF-Token', csrf);
      expect((await logout()).status).toBe(200);
      expect((await logout()).status).toBe(200);
    });
  });

  describe('administrative routes and Bearer regressions', () => {
    it('accepts and forwards integration search and pagination query parameters', async () => {
      const login = await loginForCookies(app);
      fixture.services.integration.findAll.mockClear();

      const response = await request(app.getHttpServer())
        .get('/integrations?page=2&limit=10&q=Servicio')
        .set('Cookie', cookiePairs(login));

      expect(response.status).toBe(200);
      expect(fixture.services.integration.findAll).toHaveBeenCalledWith({
        page: 2,
        limit: 10,
        q: 'Servicio',
      });
    });

    it.each([
      ['/systems', 'systems'],
      ['/integrations', 'integrations'],
      ['/evaluations/admin-history', 'evaluations'],
      ['/reports/overview', 'reports'],
      ['/audit', 'audit'],
    ])('accepts Bearer and cookie on %s', async (path, controller) => {
      const bearer = await makeAdminBearer(jwt);
      const login = await loginForCookies(app);
      const bearerResponse = await request(app.getHttpServer()).get(path).set('Authorization', `Bearer ${bearer}`);
      const cookieResponse = await request(app.getHttpServer()).get(path).set('Cookie', cookiePairs(login));

      expect(bearerResponse.status).toBe(200);
      expect(cookieResponse.status).toBe(200);
      const targetSpy = {
        systems: fixture.services.systems.findAll,
        integrations: fixture.services.integration.findAll,
        evaluations: fixture.services.evaluations.getAdminHistory,
        reports: fixture.services.reports.overview,
        audit: fixture.services.audit.findAll,
      }[controller];
      expect(targetSpy).toHaveBeenCalledTimes(2);
    });

    it('requires CSRF on cookie-authenticated writes but not Bearer writes', async () => {
      const login = await loginForCookies(app);
      const cookies = cookiePairs(login);
      const csrf = cookieValue(login, ADMIN_CSRF_COOKIE);
      const withoutCsrf = await request(app.getHttpServer())
        .delete(`/systems/${TEST_SYSTEM_ID}`)
        .set('Cookie', cookies)
        .set('Origin', TEST_ADMIN_ORIGIN);
      expect(withoutCsrf.status).toBe(403);

      const withCsrf = await request(app.getHttpServer())
        .delete(`/systems/${TEST_SYSTEM_ID}`)
        .set('Cookie', cookies)
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('X-CSRF-Token', csrf);
      expect(withCsrf.status).toBe(200);

      const bearer = await makeAdminBearer(jwt);
      const bearerWrite = await request(app.getHttpServer())
        .delete(`/systems/${TEST_SYSTEM_ID}`)
        .set('Authorization', `Bearer ${bearer}`);
      expect(bearerWrite.status).toBe(200);
    });

    it('rejects invalid CSRF, invalid Bearer with valid cookie, and inactive admins', async () => {
      const login = await loginForCookies(app);
      const cookies = cookiePairs(login);
      const badCsrf = await request(app.getHttpServer())
        .delete(`/systems/${TEST_SYSTEM_ID}`)
        .set('Cookie', cookies)
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('X-CSRF-Token', 'wrong-csrf');
      expect(badCsrf.status).toBe(403);

      const fallbackAttempt = await request(app.getHttpServer())
        .get('/systems')
        .set('Authorization', 'Bearer invalid-token')
        .set('Cookie', cookies);
      expect(fallbackAttempt.status).toBe(401);

      fixture.adminActive = false;
      expect((await request(app.getHttpServer()).get('/systems').set('Cookie', cookies)).status).toBe(401);
      const bearer = await makeAdminBearer(jwt);
      expect((await request(app.getHttpServer()).get('/systems').set('Authorization', `Bearer ${bearer}`)).status).toBe(401);
    });

    it('fails closed when an administrator has a role outside the existing admin role', async () => {
      const cookieLogin = await loginForCookies(app);
      const bearer = await makeAdminBearer(jwt);
      const refreshToken = cookieValue(cookieLogin, ADMIN_REFRESH_COOKIE);
      fixture.adminRoleName = 'viewer';

      expect((await request(app.getHttpServer())
        .get('/systems')
        .set('Cookie', cookiePairs(cookieLogin))).status).toBe(403);
      expect((await request(app.getHttpServer())
        .get('/systems')
        .set('Authorization', `Bearer ${bearer}`)).status).toBe(403);
      expect((await request(app.getHttpServer())
        .get('/admin-auth/me')
        .set('Authorization', `Bearer ${bearer}`)).status).toBe(403);

      const refresh = await request(app.getHttpServer())
        .post('/admin-auth/session/refresh')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .set('Cookie', cookiePairs(cookieLogin))
        .set('X-CSRF-Token', cookieValue(cookieLogin, ADMIN_CSRF_COOKIE));
      expect(refresh.status).toBe(401);
      expect(fixture.refreshTokenExists(refreshToken)).toBe(false);

      const deniedLogin = await request(app.getHttpServer())
        .post('/admin-auth/session/login')
        .set('Origin', TEST_ADMIN_ORIGIN)
        .send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD });
      expect(deniedLogin.status).toBe(403);
      expect(setCookies(deniedLogin)).toHaveLength(0);
    });

    it('keeps /admin-auth/me Bearer-strict and legacy Bearer endpoint contracts', async () => {
      const cookieLogin = await loginForCookies(app);
      expect((await request(app.getHttpServer()).get('/admin-auth/me').set('Cookie', cookiePairs(cookieLogin))).status).toBe(401);

      const legacyLogin = await request(app.getHttpServer())
        .post('/admin-auth/login')
        .send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD });
      expect(legacyLogin.status).toBe(201);
      expect(legacyLogin.body).toMatchObject({ tokenType: 'Bearer', expiresIn: 900, refreshExpiresIn: expect.any(Number) });
      expect(legacyLogin.body.accessToken).toEqual(expect.any(String));
      expect(legacyLogin.body.refreshToken).toEqual(expect.any(String));

      const me = await request(app.getHttpServer())
        .get('/admin-auth/me')
        .set('Authorization', `Bearer ${legacyLogin.body.accessToken}`);
      expect(me.status).toBe(200);
      expect(me.body.administrator.id).toBe('integration-admin-id');

      const legacyRefresh = await request(app.getHttpServer())
        .post('/admin-auth/refresh')
        .send({ refreshToken: legacyLogin.body.refreshToken });
      expect(legacyRefresh.status).toBe(201);
      expect(legacyRefresh.body.refreshToken).not.toBe(legacyLogin.body.refreshToken);

      const legacyLogout = await request(app.getHttpServer())
        .post('/admin-auth/logout')
        .send({ refreshToken: legacyRefresh.body.refreshToken });
      expect(legacyLogout.status).toBe(201);
      expect(legacyLogout.body).toEqual({ ok: true });
    });

    it('keeps widget sessions scoped and requires HMAC for server-to-server token issuance', async () => {
      const publicToken = await request(app.getHttpServer())
        .post(`/integrations/${TEST_INTEGRATION_ID}/widget-token`)
        .set('Origin', TEST_ADMIN_ORIGIN)
        .send({ externalUserId: 'untrusted-browser-id' });
      expect(publicToken.status).toBe(404);

      const unsignedToken = await request(app.getHttpServer())
        .post('/integrations/token')
        .send({ externalUserId: 'verified-user-42' });
      expect(unsignedToken.status).toBe(401);

      const integrationKey = 'api-key-fixture';
      const payload = { integrationId: TEST_INTEGRATION_ID, externalUserId: 'verified-user-42' };
      const rawBody = Buffer.from(JSON.stringify(payload));
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const nonce = `e2e-${randomUUID()}`;
      const signature = signIntegrationRequest(integrationKey, {
        method: 'POST', path: '/integrations/token', timestamp, nonce, rawBody,
      });
      const issued = await request(app.getHttpServer())
        .post('/integrations/token')
        .set('Content-Type', 'application/json')
        .set('x-api-key', integrationKey)
        .set('x-request-timestamp', timestamp)
        .set('x-request-nonce', nonce)
        .set('x-request-signature', signature)
        .send(rawBody.toString('utf8'));
      expect(issued.status).toBe(201);
      expect(issued.body).toMatchObject({ tokenType: 'Bearer', expiresIn: 300, user: { id: 'integration-user-id' } });
      expect(fixture.services.integration.registerUser).toHaveBeenCalledWith(payload, TEST_INTEGRATION_ID);
      const issuedClaims = await jwt.verifyAsync(issued.body.accessToken, {
        audience: 'satisfaccion-widget', issuer: 'proyectoservice',
      });
      expect(issuedClaims).toMatchObject({
        sub: 'integration-user-id', integrationId: TEST_INTEGRATION_ID,
        systemId: TEST_SYSTEM_ID, scope: 'widget:read widget:write',
      });

      const wrongIntegration = { ...payload, integrationId: '198a9801-c7f1-4aa1-9379-5903d1cf741a' };
      const wrongBody = Buffer.from(JSON.stringify(wrongIntegration));
      const wrongTimestamp = Math.floor(Date.now() / 1000).toString();
      const wrongNonce = `e2e-${randomUUID()}`;
      const wrongSignature = signIntegrationRequest(integrationKey, {
        method: 'POST', path: '/integrations/token', timestamp: wrongTimestamp,
        nonce: wrongNonce, rawBody: wrongBody,
      });
      const mismatch = await request(app.getHttpServer())
        .post('/integrations/token')
        .set('Content-Type', 'application/json')
        .set('x-api-key', integrationKey)
        .set('x-request-timestamp', wrongTimestamp)
        .set('x-request-nonce', wrongNonce)
        .set('x-request-signature', wrongSignature)
        .send(wrongBody.toString('utf8'));
      expect(mismatch.status).toBe(401);
      expect(fixture.services.integration.registerUser).toHaveBeenCalledTimes(1);

      const widgetToken = await jwt.signAsync({
        sub: 'integration-user-id',
        integrationId: TEST_INTEGRATION_ID,
        systemId: TEST_SYSTEM_ID,
        scope: 'widget:read widget:write',
      }, {
        audience: 'satisfaccion-widget',
        issuer: 'proyectoservice',
        algorithm: 'HS256',
        expiresIn: '5m',
        jwtid: 'test-widget-session',
      });
      await request(app.getHttpServer())
        .get('/systems')
        .set('Authorization', `Bearer ${widgetToken}`)
        .expect(401);

      const widgetConfiguration = await request(app.getHttpServer())
        .get('/evaluations/configuration')
        .set('Authorization', `Bearer ${widgetToken}`);
      expect(widgetConfiguration.status).toBe(200);

      const integrationVerification = await request(app.getHttpServer())
        .get('/integrations/verify')
        .set('x-api-key', 'api-key-fixture');
      expect(integrationVerification.status).toBe(200);
      expect(integrationVerification.body.system.code).toBe('TEST');
      await request(app.getHttpServer())
        .get('/integrations/verify')
        .set('Cookie', `${ADMIN_SESSION_COOKIE}=admin-cookie-only`)
        .expect(401);
    });
  });

  it('keeps Socket.IO admin handshake JWT authentication unchanged', async () => {
    const bearer = await makeAdminBearer(jwt);
    const gateway = new RealtimeGateway(jwt, fixture.prisma as never);
    const client = {
      handshake: { auth: { token: bearer } },
      data: {},
      join: vi.fn(),
      disconnect: vi.fn(),
    };

    await gateway.handleConnection(client as never);
    expect(client.data.adminId).toBe('integration-admin-id');
    expect(client.join).toHaveBeenCalledWith('admin:dashboard');
    expect(client.disconnect).not.toHaveBeenCalled();
  });
});
