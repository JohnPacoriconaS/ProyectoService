import assert from 'node:assert/strict';
import { createServer as createHttpServer } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createServer as createViteServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { createAdminSessionClient } from '../vite-proxy-example/src/admin-session-client.mjs';

const configFile = fileURLToPath(new URL('../vite.proxy.config.mjs', import.meta.url));
const ADMIN_ORIGIN = 'http://localhost:5173';
const COOKIE_NAMES = {
  access: 'satisfaccion_admin_session',
  refresh: 'satisfaccion_admin_refresh',
  csrf: 'satisfaccion_admin_csrf',
};
const privateSentinels = {
  API_URL: process.env.API_URL,
  API_PROXY_TARGET: process.env.API_PROXY_TARGET,
  CSRF_SECRET: process.env.CSRF_SECRET,
  JWT_SECRET: process.env.JWT_SECRET,
};
const requests = [];
let apiServer;
let viteServer;
let viteOrigin;
let privateApiTarget;
let csrfValue = 'csrf-v1-fixture';

function readRequestCookies(request) {
  return Object.fromEntries(
    (request.headers.cookie ?? '').split(';').map((part) => {
      const [name, ...value] = part.trim().split('=');
      return [name, value.join('=')];
    }).filter(([name]) => name),
  );
}

function setSessionCookies(response, clear = false) {
  const suffix = clear ? '; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT' : '';
  response.setHeader('Set-Cookie', [
    `${COOKIE_NAMES.access}=${clear ? '' : 'access-fixture'}; Path=/api; HttpOnly; SameSite=Strict${suffix}`,
    `${COOKIE_NAMES.refresh}=${clear ? '' : 'refresh-fixture'}; Path=/api/admin-auth; HttpOnly; SameSite=Strict${suffix}`,
    `${COOKIE_NAMES.csrf}=${clear ? '' : csrfValue}; Path=/api; SameSite=Strict${suffix}`,
  ]);
}

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
}

function createBrowserFetch(origin, cookieJar) {
  return async (input, options = {}) => {
    const url = new URL(input, ADMIN_ORIGIN);
    const method = (options.method ?? 'GET').toUpperCase();
    const headers = new Headers(options.headers);

    // Browsers attach Origin to unsafe methods. Same-origin GET intentionally omits it.
    if (!['GET', 'HEAD'].includes(method) && !headers.has('Origin')) {
      headers.set('Origin', ADMIN_ORIGIN);
    }
    const cookieHeader = [...cookieJar.entries()]
      .filter(([, cookie]) => url.pathname.startsWith(cookie.path))
      .map(([name, cookie]) => `${name}=${cookie.value}`)
      .join('; ');
    if (cookieHeader) headers.set('Cookie', cookieHeader);

    const response = await fetch(`${origin}${url.pathname}${url.search}`, {
      ...options,
      method,
      headers,
    });

    for (const setCookie of response.headers.getSetCookie()) {
      const [pair, ...attributes] = setCookie.split(';');
      const separator = pair.indexOf('=');
      if (separator < 0) continue;
      const name = pair.slice(0, separator);
      const value = pair.slice(separator + 1);
      if (attributes.some((attribute) => /^\s*Max-Age=0\s*$/i.test(attribute))) {
        cookieJar.delete(name);
      } else {
        const path = attributes.find((attribute) => /^\s*Path=/i.test(attribute))?.split('=', 2)[1]?.trim() ?? '/';
        cookieJar.set(name, { value, path });
      }
    }
    return response;
  };
}

describe('Vite same-origin proxy and example session flow', () => {
  before(async () => {
    apiServer = createHttpServer((request, response) => {
      const cookies = readRequestCookies(request);
      requests.push({
        method: request.method,
        url: request.url,
        origin: request.headers.origin,
        cookie: request.headers.cookie,
        csrf: request.headers['x-csrf-token'],
      });

      if (request.url === '/admin-auth/session/login' && request.method === 'POST') {
        csrfValue = 'csrf-v1-fixture';
        setSessionCookies(response);
        return sendJson(response, 200, { administrator: { id: 'admin-fixture' } });
      }

      if (request.url === '/admin-auth/session' && request.method === 'GET') {
        return cookies[COOKIE_NAMES.access]
          ? sendJson(response, 200, { administrator: { id: 'admin-fixture' } })
          : sendJson(response, 401, { message: 'Sesión requerida' });
      }

      if (request.url === '/admin-auth/session/csrf' && request.method === 'GET') {
        if (
          request.headers.origin !== ADMIN_ORIGIN ||
          cookies[COOKIE_NAMES.access] !== 'access-fixture' ||
          !cookies[COOKIE_NAMES.csrf]
        ) {
          return sendJson(response, 403, { message: 'Origen, sesión o CSRF inválido' });
        }
        return sendJson(response, 200, { csrfToken: cookies[COOKIE_NAMES.csrf] });
      }

      if (request.url === '/admin-auth/session/refresh' && request.method === 'POST') {
        if (
          request.headers.origin !== ADMIN_ORIGIN ||
          request.headers['x-csrf-token'] !== cookies[COOKIE_NAMES.csrf]
        ) {
          return sendJson(response, 403, { message: 'CSRF inválido' });
        }
        csrfValue = 'csrf-v2-fixture';
        setSessionCookies(response);
        return sendJson(response, 200, { administrator: { id: 'admin-fixture' } });
      }

      if (request.url === '/systems' && request.method === 'POST') {
        if (
          request.headers.origin !== ADMIN_ORIGIN ||
          request.headers['x-csrf-token'] !== cookies[COOKIE_NAMES.csrf]
        ) {
          return sendJson(response, 403, { message: 'CSRF inválido' });
        }
        // Simulate the real controller accepting the guard, then rejecting the empty
        // CreateSystemSchema body before any service/database write.
        return sendJson(response, 400, { message: 'El cuerpo vacío no crea sistemas' });
      }

      if (request.url === '/admin-auth/session' && request.method === 'DELETE') {
        if (request.headers['x-csrf-token'] !== cookies[COOKIE_NAMES.csrf]) {
          return sendJson(response, 403, { message: 'CSRF inválido' });
        }
        setSessionCookies(response, true);
        return sendJson(response, 200, { ok: true });
      }

      if (request.url === '/cookie-attributes') {
        response.setHeader('Set-Cookie', [
          `${COOKIE_NAMES.access}=secure-fixture; Path=/api; HttpOnly; SameSite=Strict; Secure`,
          `${COOKIE_NAMES.refresh}=secure-refresh; Path=/api/admin-auth; HttpOnly; SameSite=Strict; Secure`,
          `${COOKIE_NAMES.csrf}=secure-csrf; Path=/api; SameSite=Strict; Secure`,
        ]);
      }

      return sendJson(response, 200, { method: request.method, path: request.url });
    });
    await new Promise((resolve) => apiServer.listen(0, '127.0.0.1', resolve));
    const apiAddress = apiServer.address();
    assert.ok(apiAddress && typeof apiAddress === 'object');

    privateApiTarget = `http://127.0.0.1:${apiAddress.port}`;
    process.env.API_PROXY_TARGET = privateApiTarget;
    process.env.API_URL = 'http://private-api-url.invalid';
    process.env.CSRF_SECRET = 'private-csrf-test-sentinel';
    process.env.JWT_SECRET = 'private-jwt-test-sentinel';

    viteServer = await createViteServer({
      configFile,
      logLevel: 'silent',
      server: { host: '127.0.0.1', port: 0, strictPort: false },
    });
    await viteServer.listen();
    const viteAddress = viteServer.httpServer?.address();
    assert.ok(viteAddress && typeof viteAddress === 'object');
    viteOrigin = `http://127.0.0.1:${viteAddress.port}`;
  });

  after(async () => {
    await viteServer?.close();
    if (apiServer) {
      await new Promise((resolve, reject) => {
        apiServer.close((error) => error ? reject(error) : resolve());
      });
    }
    for (const [key, value] of Object.entries(privateSentinels)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it('rewrites login, preserves Origin and passes Set-Cookie attributes unchanged', async () => {
    const response = await fetch(`${viteOrigin}/api/admin-auth/session/login`, {
      method: 'POST',
      headers: { Origin: ADMIN_ORIGIN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.test', password: 'fixture-only' }),
    });

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { administrator: { id: 'admin-fixture' } });
    assert.deepEqual(requests.at(-1), {
      method: 'POST',
      url: '/admin-auth/session/login',
      origin: ADMIN_ORIGIN,
      cookie: undefined,
      csrf: undefined,
    });
    assert.deepEqual(response.headers.getSetCookie(), [
      `${COOKIE_NAMES.access}=access-fixture; Path=/api; HttpOnly; SameSite=Strict`,
      `${COOKIE_NAMES.refresh}=refresh-fixture; Path=/api/admin-auth; HttpOnly; SameSite=Strict`,
      `${COOKIE_NAMES.csrf}=csrf-v1-fixture; Path=/api; SameSite=Strict`,
    ]);

    const attributes = await fetch(`${viteOrigin}/api/cookie-attributes`);
    assert.deepEqual(attributes.headers.getSetCookie(), [
      `${COOKIE_NAMES.access}=secure-fixture; Path=/api; HttpOnly; SameSite=Strict; Secure`,
      `${COOKIE_NAMES.refresh}=secure-refresh; Path=/api/admin-auth; HttpOnly; SameSite=Strict; Secure`,
      `${COOKIE_NAMES.csrf}=secure-csrf; Path=/api; SameSite=Strict; Secure`,
    ]);
  });

  it('forwards session and system paths without changing Nest routes', async () => {
    const session = await fetch(`${viteOrigin}/api/admin-auth/session`, {
      headers: { Cookie: `${COOKIE_NAMES.access}=access-fixture` },
    });
    assert.deepEqual(await session.json(), { administrator: { id: 'admin-fixture' } });
    assert.equal(requests.at(-1)?.url, '/admin-auth/session');
    assert.equal(requests.at(-1)?.cookie, `${COOKIE_NAMES.access}=access-fixture`);

    const systems = await fetch(`${viteOrigin}/api/systems?page=1&limit=20`);
    assert.deepEqual(await systems.json(), { method: 'GET', path: '/systems?page=1&limit=20' });
  });

  it('the Vite example logs in, obtains CSRF, uses it for a guarded write, refreshes it, and clears it on logout', async () => {
    const cookieJar = new Map();
    const client = createAdminSessionClient(createBrowserFetch(viteOrigin, cookieJar));

    const administrator = await client.login('admin@example.test', 'fixture-only');
    assert.deepEqual(administrator, { id: 'admin-fixture' });
    assert.equal(client.hasCsrfToken(), true);

    const csrfBootstrapRequest = requests.findLast((entry) => entry.url === '/admin-auth/session/csrf');
    assert.equal(csrfBootstrapRequest?.origin, ADMIN_ORIGIN);
    assert.match(csrfBootstrapRequest?.cookie ?? '', new RegExp(`${COOKIE_NAMES.access}=access-fixture`));

    const firstWrite = await client.writeProbe();
    assert.equal(firstWrite.status, 400);
    const firstWriteRequest = requests.findLast((entry) => entry.url === '/systems');
    assert.equal(firstWriteRequest?.csrf, 'csrf-v1-fixture');
    assert.match(firstWriteRequest?.cookie ?? '', new RegExp(`${COOKIE_NAMES.csrf}=csrf-v1-fixture`));

    await client.refresh();
    assert.equal(client.hasCsrfToken(), true);
    const refreshRequest = requests.findLast((entry) => entry.url === '/admin-auth/session/refresh');
    assert.equal(refreshRequest?.csrf, 'csrf-v1-fixture');
    assert.equal(requests.findLast((entry) => entry.url === '/admin-auth/session/csrf')?.cookie?.includes('csrf-v2-fixture'), true);

    const secondWrite = await client.writeProbe();
    assert.equal(secondWrite.status, 400);
    assert.equal(requests.findLast((entry) => entry.url === '/systems')?.csrf, 'csrf-v2-fixture');

    await client.logout();
    assert.equal(client.hasCsrfToken(), false);
    assert.equal([...cookieJar.keys()].length, 0);
  });

  it('does not expose server-only API or secret variables in transformed client code', async () => {
    const response = await fetch(`${viteOrigin}/src/env-boundary-check.js`);
    assert.equal(response.status, 200);
    const transformed = await response.text();
    for (const value of [
      'http://private-api-url.invalid',
      privateApiTarget,
      'private-csrf-test-sentinel',
      'private-jwt-test-sentinel',
    ]) {
      assert.equal(transformed.includes(value), false);
    }
  });
});
