import { createServer } from 'node:http';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { basename, dirname, resolve } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const apiUrl = (process.env.DEMO_API_URL || 'http://127.0.0.1:3001').replace(/\/+$/, '');
const integrationKeys = process.env.DEMO_INTEGRATION_KEYS
  ? JSON.parse(process.env.DEMO_INTEGRATION_KEYS)
  : { LOGIN: process.env.DEMO_INTEGRATION_KEY };
const port = Number(process.env.DEMO_PORT || 4174);
const sessions = new Map();
const localApi = new URL(apiUrl);
if (!['127.0.0.1', 'localhost', '::1'].includes(localApi.hostname) && localApi.protocol !== 'https:') {
  throw new Error('DEMO_API_URL remoto debe usar HTTPS');
}

function send(response, status, data, headers = {}) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  response.end(JSON.stringify(data));
}

async function readJson(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 4096) throw new Error('request-too-large');
  }
  return body ? JSON.parse(body) : {};
}

function sessionId(request) {
  const cookie = request.headers.cookie || '';
  const values = cookie.split(';').map((part) => part.trim()).filter((part) => part.startsWith('satisfaccion_demo='));
  if (values.length !== 1) return undefined;
  return values[0].slice('satisfaccion_demo='.length);
}

function signedHeaders(apiKey, path, rawBody) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = randomBytes(24).toString('base64url');
  const bodyHash = createHash('sha256').update(rawBody).digest('hex');
  const canonical = ['POST', path, timestamp, nonce, bodyHash].join('\n');
  const signature = createHmac('sha256', apiKey).update(canonical, 'utf8').digest('hex');
  return {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
    'x-request-timestamp': timestamp,
    'x-request-nonce': nonce,
    'x-request-signature': signature,
  };
}

async function signedPost(path, apiKey, payload) {
  const rawBody = JSON.stringify(payload);
  return fetch(`${apiUrl}${path}`, {
    method: 'POST',
    headers: signedHeaders(apiKey, path, rawBody),
    body: rawBody,
    cache: 'no-store',
  });
}

async function issueToken(externalUserId, scenario) {
  const integration = integrationKeys[scenario];
  const integrationKey = typeof integration === 'string' ? integration : integration?.apiKey;
  const integrationId = typeof integration === 'object' ? integration?.integrationId : undefined;
  if (typeof integrationKey !== 'string' || typeof integrationId !== 'string') throw new Error('integration-unavailable');
  const result = await signedPost('/integrations/token', integrationKey, { integrationId, externalUserId });
  const data = await result.json().catch(() => ({}));
  if (!result.ok || typeof data.accessToken !== 'string') throw new Error('user-token-rejected');
  const expiresIn = Number.isInteger(data.expiresIn) && data.expiresIn > 0 ? data.expiresIn : 60;
  return { accessToken: data.accessToken, expiresAt: Date.now() + expiresIn * 1000 };
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || '/', `http://127.0.0.1:${port}`);
    if (request.method === 'GET' && url.pathname === '/') {
      const html = await readFile(resolve(root, 'index.html'));
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      response.end(html);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/widget.js') {
      const bundle = await readFile(resolve(root, '../dist/widget.js'));
      response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      response.end(bundle);
      return;
    }
    if (request.method === 'GET' && /^\/widget-ui-[a-zA-Z0-9_-]+\.js$/.test(url.pathname)) {
      const chunk = await readFile(resolve(root, '../dist', basename(url.pathname)));
      response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      response.end(chunk);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/demo/config') {
      const scenario = url.searchParams.get('scenario') || 'LOGIN';
      const integration = integrationKeys[scenario];
      send(response, integration ? 200 : 400, {
        apiUrl,
        scenario: integration ? scenario : undefined,
      });
      return;
    }
    if (url.pathname.startsWith('/demo/') && request.headers.origin !== `http://127.0.0.1:${port}`) {
      send(response, 403, { message: 'Origen de demostración no autorizado.' });
      return;
    }
    if (!Object.values(integrationKeys).some((value) => typeof value?.apiKey === 'string' && typeof value?.integrationId === 'string')) {
      send(response, 503, { message: 'Configura una API key y el integrationId en el servidor local.' });
      return;
    }
    if (request.method === 'POST' && url.pathname === '/demo/login') {
      const body = await readJson(request);
      const scenario = typeof body.scenario === 'string' ? body.scenario : 'LOGIN';
      if (typeof body.externalUserId !== 'string' || !/^[A-Za-z0-9._:-]{1,200}$/.test(body.externalUserId)) {
        send(response, 400, { message: 'Identificador externo inválido.' });
        return;
      }
      const id = randomBytes(32).toString('base64url');
      sessions.set(id, { externalUserId: body.externalUserId, scenario, createdAt: Date.now() });
      send(response, 200, { user: { externalUserId: body.externalUserId } }, {
        'Set-Cookie': `satisfaccion_demo=${id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=1800${localApi.protocol === 'https:' ? '; Secure' : ''}`,
      });
      return;
    }
    if (request.method === 'POST' && url.pathname === '/demo/user-token') {
      const id = sessionId(request);
      const session = id ? sessions.get(id) : undefined;
      if (!session || Date.now() - session.createdAt > 30 * 60 * 1000) {
        if (id) sessions.delete(id);
        send(response, 401, { message: 'Inicia sesión en la demostración.' });
        return;
      }
      if (!session.accessToken || session.expiresAt - Date.now() < 10_000) {
        Object.assign(session, await issueToken(session.externalUserId, session.scenario));
      }
      send(response, 200, { accessToken: session.accessToken });
      return;
    }
    if (request.method === 'POST' && url.pathname === '/demo/logout') {
      const id = sessionId(request);
      const session = id ? sessions.get(id) : undefined;
      let revoked = false;
      if (session && integrationKeys[session.scenario]) {
        try {
          const integration = integrationKeys[session.scenario];
          const integrationKey = typeof integration === 'string' ? integration : integration?.apiKey;
          const integrationId = typeof integration === 'object' ? integration?.integrationId : undefined;
          if (typeof integrationKey === 'string' && typeof integrationId === 'string') {
            const result = await signedPost('/integrations/session/revoke', integrationKey, {
              integrationId,
              externalUserId: session.externalUserId,
            });
            revoked = result.ok;
          }
        } catch {
          revoked = false;
        }
      }
      if (id) sessions.delete(id);
      send(response, 200, { message: 'Sesión de demostración cerrada.', revoked }, {
        'Set-Cookie': `satisfaccion_demo=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${localApi.protocol === 'https:' ? '; Secure' : ''}`,
      });
      return;
    }
    send(response, 404, { message: 'Ruta no encontrada.' });
  } catch (error) {
    const status = error instanceof Error && error.message === 'request-too-large' ? 413 : 502;
    send(response, status, { message: status === 413 ? 'Solicitud demasiado grande.' : 'No se pudo completar la solicitud de demostración.' });
  }
});

server.listen(port, '127.0.0.1', () => {
  process.stdout.write(`Widget demo available at http://127.0.0.1:${port}\n`);
});
