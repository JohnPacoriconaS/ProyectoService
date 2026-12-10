import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import test from 'node:test';

const fakeKey = 'synthetic-test-integration-key';
const fakeIntegrationId = 'ba65a58d-6c75-49f1-a69e-0cf4a1108d42';
let demoProcess;
let mockApi;
let demoOrigin;
const integrationRequests = [];

async function freePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function waitUntilReady(url) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try { if ((await fetch(url)).ok) return; } catch { /* server is starting */ }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('Demo server failed to start');
}

test.before(async () => {
  mockApi = createServer(async (request, response) => {
    let rawBody = '';
    for await (const chunk of request) rawBody += chunk;
    integrationRequests.push({
      path: request.url,
      key: request.headers['x-api-key'],
      timestamp: request.headers['x-request-timestamp'],
      nonce: request.headers['x-request-nonce'],
      signature: request.headers['x-request-signature'],
      rawBody,
      body: JSON.parse(rawBody || '{}'),
    });
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ accessToken: 'synthetic-user-token-for-test-only', expiresIn: 300 }));
  });
  mockApi.listen(0, '127.0.0.1');
  await once(mockApi, 'listening');
  const apiPort = mockApi.address().port;
  const demoPort = await freePort();
  demoOrigin = `http://127.0.0.1:${demoPort}`;
  demoProcess = spawn(process.execPath, ['demo/server.mjs'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, DEMO_API_URL: `http://127.0.0.1:${apiPort}`, DEMO_INTEGRATION_KEYS: JSON.stringify({ LOGIN: { apiKey: fakeKey, integrationId: fakeIntegrationId } }), DEMO_PORT: String(demoPort) },
    stdio: 'ignore',
  });
  await waitUntilReady(`${demoOrigin}/demo/config`);
});

test.after(async () => {
  demoProcess?.kill();
  if (demoProcess) await once(demoProcess, 'exit').catch(() => undefined);
  if (mockApi?.listening) await new Promise((resolve) => mockApi.close(resolve));
});

test('demo login does not wait for ProjectService and lazily signs backend token requests', async () => {
  const externalUserId = 'QA-EXTERNAL-001';
  const login = await fetch(`${demoOrigin}/demo/login`, {
    method: 'POST',
    headers: { Origin: demoOrigin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ externalUserId }),
  });
  assert.equal(login.status, 200);
  assert.deepEqual(await login.json(), { user: { externalUserId } });
  const setCookie = login.headers.get('set-cookie');
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Strict/);
  assert.doesNotMatch(setCookie, /Secure/);
  assert.equal(integrationRequests.length, 0);

  const cookie = setCookie.split(';', 1)[0];
  const tokenResponse = await fetch(`${demoOrigin}/demo/user-token`, {
    method: 'POST',
    headers: { Origin: demoOrigin, Cookie: cookie },
  });
  assert.equal(tokenResponse.status, 200);
  assert.equal((await tokenResponse.json()).accessToken, 'synthetic-user-token-for-test-only');
  const issued = integrationRequests[0];
  assert.equal(issued.key, fakeKey);
  assert.equal(issued.path, '/integrations/token');
  assert.deepEqual(issued.body, { integrationId: fakeIntegrationId, externalUserId });
  assert.match(issued.timestamp, /^\d{10}$/);
  assert.match(issued.nonce, /^[A-Za-z0-9_-]{16,128}$/);
  const canonical = [
    'POST', issued.path, issued.timestamp, issued.nonce,
    createHash('sha256').update(issued.rawBody).digest('hex'),
  ].join('\n');
  assert.equal(issued.signature, createHmac('sha256', fakeKey).update(canonical).digest('hex'));

  const logout = await fetch(`${demoOrigin}/demo/logout`, {
    method: 'POST',
    headers: { Origin: demoOrigin, Cookie: cookie },
  });
  assert.equal(logout.status, 200);
  assert.equal((await logout.json()).revoked, true);
  assert.equal(integrationRequests[1].path, '/integrations/session/revoke');
  assert.deepEqual(integrationRequests[1].body, { integrationId: fakeIntegrationId, externalUserId });
});

test('demo rejects cross-origin mutation and token requests', async () => {
  const response = await fetch(`${demoOrigin}/demo/login`, {
    method: 'POST',
    headers: { Origin: 'https://attacker.invalid', 'Content-Type': 'application/json' },
    body: JSON.stringify({ externalUserId: 'QA-EXTERNAL-001' }),
  });
  assert.equal(response.status, 403);
});
