import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';
import { PrismaPg } from '@prisma/adapter-pg';
import { JwtService } from '@nestjs/jwt';
import { PrismaClient } from '../dist/generated/prisma/client.js';
import { parse } from 'dotenv';
import { performance } from 'node:perf_hooks';

const apiDir = resolve(import.meta.dirname, '..');
const rootDir = resolve(apiDir, '../..');
const apiEnv = parse(await readFile(resolve(apiDir, '.env.test.local')));
const dockerEnv = parse(await readFile(resolve(rootDir, 'docker.env.local')));
const target = new URL(apiEnv.ADMIN_BOOTSTRAP_DATABASE_URL ?? '');
if (
  !['127.0.0.1', 'localhost', '::1'].includes(target.hostname) ||
  target.port !== '55432' ||
  decodeURIComponent(target.pathname.slice(1)) !== 'upea_test' ||
  decodeURIComponent(target.username) !== 'upea_test' ||
  apiEnv.ADMIN_BOOTSTRAP_DATABASE_URL === apiEnv.DATABASE_URL
) throw new Error('Isolated PostgreSQL target rejected.');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: apiEnv.ADMIN_BOOTSTRAP_DATABASE_URL }) });
const [identity] = await prisma.$queryRaw`SELECT current_database() AS database, current_user AS role, inet_server_port() AS port`;
if (identity?.database !== 'upea_test' || identity.role !== 'upea_test' || identity.port !== 5432) {
  await prisma.$disconnect();
  throw new Error('Connected PostgreSQL identity rejected.');
}
await prisma.$disconnect();

const port = 3013;
const secondPort = 3014;
const origin = `http://127.0.0.1:${port}`;
const secondOrigin = `http://127.0.0.1:${secondPort}`;
const baseEnv = {
  ...process.env,
  ...apiEnv,
  NODE_ENV: 'test',
  DATABASE_URL: apiEnv.ADMIN_BOOTSTRAP_DATABASE_URL,
  HOST: '127.0.0.1',
  PORT: String(port),
  TRUST_PROXY: 'loopback',
  ADMIN_WEB_ORIGINS: `${origin},http://127.0.0.1:5173,http://localhost:5173`,
  JWT_SECRET: randomBytes(48).toString('base64url'),
  CSRF_SECRET: randomBytes(32).toString('base64url'),
  REDIS_URL: `redis://:${encodeURIComponent(dockerEnv.REDIS_PASSWORD)}@127.0.0.1:56379`,
};
if (!dockerEnv.REDIS_PASSWORD) throw new Error('Local test Redis configuration missing.');

async function readHidden(prompt) {
  process.stdout.write(prompt);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  let value = '';
  return await new Promise((resolveValue, reject) => {
    const finish = (error) => {
      process.stdin.off('data', onData);
      process.stdin.setRawMode(false);
      process.stdout.write('\n');
      if (error) reject(error);
      else resolveValue(value);
    };
    const onData = (chunk) => {
      for (const char of chunk.toString('utf8')) {
        if (char === '\u0003') return finish(new Error('Cancelled.'));
        if (char === '\r' || char === '\n') return finish();
        if (char === '\u007f' || char === '\b') value = value.slice(0, -1);
        else if (char >= ' ' && char !== '\u007f') value += char;
      }
    };
    process.stdin.on('data', onData);
  });
}

const email = 'fase6c-qa-20261207@example.invalid';
const password = await readHidden('Contraseña de la cuenta de prueba (entrada oculta): ');
let server;
let secondServer;
let fixtureSystemId;
let fixtureSystemCode;
let fixtureIntegrationId;
const fixtureSystemIds = [];
const fixtureSystemCodes = [];
const fixtureIntegrationIds = [];
const fixtureStudentIds = [];
const cookieValues = new Map();
function updateCookies(response) {
  for (const header of response.headers.getSetCookie()) {
    const pair = header.split(';', 1)[0];
    const separator = pair.indexOf('=');
    if (separator > 0) {
      const name = pair.slice(0, separator);
      const value = pair.slice(separator + 1);
      if (value) cookieValues.set(name, value);
      else cookieValues.delete(name);
    }
  }
}
function cookieHeader(names) {
  return names.filter((name) => cookieValues.has(name)).map((name) => `${name}=${cookieValues.get(name)}`).join('; ');
}
async function request(path, method = 'GET', { body, csrf = false, headers = {} } = {}) {
  const response = await fetch(`${origin}${path}`, {
    method,
    headers: {
      Origin: origin,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookieHeader(['satisfaccion_admin_session', 'satisfaccion_admin_refresh', 'satisfaccion_admin_csrf'])
        ? { Cookie: cookieHeader(['satisfaccion_admin_session', 'satisfaccion_admin_refresh', 'satisfaccion_admin_csrf']) }
        : {}),
      ...(csrf && cookieValues.has('satisfaccion_admin_csrf')
        ? { 'X-CSRF-Token': cookieValues.get('satisfaccion_admin_csrf') }
        : {}),
      ...headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(10_000),
  });
  updateCookies(response);
  let json;
  try { json = await response.json(); } catch { json = undefined; }
  return { status: response.status, json, setCookies: response.headers.getSetCookie() };
}
function createPacketReader(socket) {
  const messages = [];
  const waiters = [];
  socket.addEventListener('message', ({ data }) => {
    const packet = String(data);
    if (packet === '2') socket.send('3');
    messages.push(packet);
    for (let index = waiters.length - 1; index >= 0; index--) {
      const waiter = waiters[index];
      if (waiter.test(packet)) {
        waiters.splice(index, 1);
        clearTimeout(waiter.timer);
        waiter.resolve(packet);
      }
    }
  });
  return {
    messages,
    next(test, timeoutMs = 7000) {
      const buffered = messages.find(test);
      if (buffered) return Promise.resolve(buffered);
      return new Promise((resolvePacket, reject) => {
        const waiter = {
          test,
          resolve: resolvePacket,
          timer: setTimeout(() => {
            const index = waiters.indexOf(waiter);
            if (index >= 0) waiters.splice(index, 1);
            reject(new Error('Socket.IO packet timeout.'));
          }, timeoutMs),
        };
        waiters.push(waiter);
      });
    },
  };
}
function parseRealtimeEvent(packet) {
  const prefix = '42/admin-live,';
  if (!packet.startsWith(prefix)) return undefined;
  const [name, payload] = JSON.parse(packet.slice(prefix.length));
  return name === 'evaluation.submitted' ? payload : undefined;
}
function sampleApiProcess() {
  const output = execFileSync('powershell.exe', [
    '-NoProfile', '-Command',
    `$p=Get-Process -Id ${server.pid}; [Console]::WriteLine(\"$($p.CPU),$($p.WorkingSet64)\")`,
  ], { encoding: 'utf8', windowsHide: true }).trim();
  const [cpuSeconds, workingSetBytes] = output.split(',').map(Number);
  return { cpuSeconds, rssMiB: Number((workingSetBytes / (1024 * 1024)).toFixed(2)) };
}
function percentile(values, fraction) {
  const sorted = [...values].sort((left, right) => left - right);
  return Number((sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * fraction) - 1)] ?? 0).toFixed(2));
}
async function openAdminSocket(accessToken) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/socket.io/?EIO=4&transport=websocket`);
  const packets = createPacketReader(socket);
  await new Promise((resolveOpen, reject) => {
    socket.addEventListener('open', resolveOpen, { once: true });
    socket.addEventListener('error', () => reject(new Error('Socket.IO transport failed.')), { once: true });
  });
  await packets.next((packet) => packet.startsWith('0{'));
  socket.send(`40/admin-live,${JSON.stringify({ token: accessToken })}`);
  const connectAck = await packets.next((packet) => packet.startsWith('40/admin-live,'));
  return { socket, packets, connectAck };
}
function assert(condition, step) {
  if (!condition) throw new Error(`Failed step: ${step}`);
  console.log(`PASS ${step}`);
}

try {
  server = spawn(process.execPath, ['dist/main.js'], { cwd: apiDir, env: baseEnv, stdio: 'ignore' });
  secondServer = spawn(process.execPath, ['dist/main.js'], { cwd: apiDir, env: { ...baseEnv, PORT: String(secondPort) }, stdio: 'ignore' });
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null || secondServer.exitCode !== null) throw new Error('A NestJS instance exited during startup.');
    try {
      const [responseA, responseB] = await Promise.all([
        fetch(`${origin}/widget-config`, { signal: AbortSignal.timeout(1000) }),
        fetch(`${secondOrigin}/widget-config`, { signal: AbortSignal.timeout(1000) }),
      ]);
      if (responseA.status === 200 && responseB.status === 200) { ready = true; break; }
    } catch { await new Promise((resolveWait) => setTimeout(resolveWait, 300)); }
  }
  assert(ready, 'two NestJS test instances ready on loopback');
  await new Promise((resolveWait) => setTimeout(resolveWait, 1500));

  let result = await request('/admin-auth/session/login', 'POST', { body: { email, password: randomBytes(24).toString('base64url') } });
  assert(result.status === 401, 'invalid administrative credentials rejected');
  result = await request('/admin-auth/session/login', 'POST', { body: { email, password } });
  assert(result.status === 200, 'administrative login against PostgreSQL');
  assert(result.json?.administrator && !('accessToken' in (result.json ?? {})) && !('refreshToken' in (result.json ?? {})), 'login returns administrator without token JSON');
  assert(
    result.setCookies.length === 3 &&
    result.setCookies.some((c) => c.startsWith('satisfaccion_admin_session=') && /Path=\/api(?:;|$)/i.test(c) && /HttpOnly/i.test(c) && /SameSite=Strict/i.test(c) && !/Domain=/i.test(c) && !/Secure/i.test(c)) &&
    result.setCookies.some((c) => c.startsWith('satisfaccion_admin_refresh=') && /Path=\/api\/admin-auth(?:;|$)/i.test(c) && /HttpOnly/i.test(c) && /SameSite=Strict/i.test(c) && !/Domain=/i.test(c) && !/Secure/i.test(c)) &&
    result.setCookies.some((c) => c.startsWith('satisfaccion_admin_csrf=') && /Path=\/api(?:;|$)/i.test(c) && !/HttpOnly/i.test(c) && /SameSite=Strict/i.test(c) && !/Domain=/i.test(c) && !/Secure/i.test(c)),
    'login issues cookies with required development attributes',
  );

  result = await request('/admin-auth/session');
  assert(result.status === 200 && result.json?.administrator && !('accessToken' in (result.json ?? {})), 'session reads access cookie without Bearer');
  const currentAccess = cookieValues.get('satisfaccion_admin_session');
  const expiredAccess = new JwtService({ secret: baseEnv.JWT_SECRET }).sign(
    { sub: result.json.administrator.id, role: 'admin', tokenType: 'ADMIN' },
    { audience: 'admin', algorithm: 'HS256', expiresIn: '-1s' },
  );
  cookieValues.set('satisfaccion_admin_session', expiredAccess);
  result = await request('/admin-auth/session/csrf');
  const firstCsrf = result.json?.csrfToken;
  assert(result.status === 200 && typeof firstCsrf === 'string', 'CSRF recovery with expired access and live refresh');
  cookieValues.set('satisfaccion_admin_session', currentAccess);
  result = await request('/admin-auth/session/refresh', 'POST', { csrf: true, headers: { 'X-CSRF-Token': 'invalid-token' } });
  assert(result.status === 403, 'refresh rejects incorrect CSRF header');
  const originalRefresh = cookieValues.get('satisfaccion_admin_refresh');
  result = await request('/admin-auth/session/refresh', 'POST', { csrf: true });
  assert(result.status === 200 && result.json?.administrator && !('refreshToken' in (result.json ?? {})), 'refresh rotates cookies without token JSON');
  const rotatedState = new Map(cookieValues);
  cookieValues.set('satisfaccion_admin_refresh', originalRefresh);
  result = await request('/admin-auth/session/refresh', 'POST', { csrf: true });
  assert(result.status === 401, 'rotated refresh token replay rejected');
  // The failed replay clears its response cookies; restore the last legitimate client cookie jar.
  cookieValues.clear();
  for (const [name, value] of rotatedState) cookieValues.set(name, value);
  result = await request('/admin-auth/session/csrf');
  assert(result.status === 200, 'CSRF token can be read while refresh session remains valid');
  const csrfAfterRotation = result.json.csrfToken;
  assert(csrfAfterRotation !== firstCsrf, 'refresh replaces the CSRF token');
  cookieValues.set('satisfaccion_admin_csrf', csrfAfterRotation);

  const concurrentState = new Map(cookieValues);
  const concurrentCookie = [...concurrentState].map(([name, value]) => `${name}=${value}`).join('; ');
  const concurrentCsrf = concurrentState.get('satisfaccion_admin_csrf');
  const concurrentRefresh = await Promise.all([0, 1].map(() => fetch(`${origin}/admin-auth/session/refresh`, {
    method: 'POST',
    headers: { Origin: origin, Cookie: concurrentCookie, 'X-CSRF-Token': concurrentCsrf },
    signal: AbortSignal.timeout(10_000),
  })));
  const concurrentStatuses = concurrentRefresh.map(({ status }) => status).sort((a, b) => a - b);
  assert(concurrentStatuses[0] === 200 && concurrentStatuses[1] === 401, 'concurrent refresh admits one rotation and rejects its loser');
  const winner = concurrentRefresh.find(({ status }) => status === 200);
  const winnerBody = await winner.json();
  assert(winnerBody?.administrator && !('accessToken' in winnerBody) && !('refreshToken' in winnerBody), 'concurrent refresh winner exposes no tokens');
  updateCookies(winner);
  const winningRefresh = cookieValues.get('satisfaccion_admin_refresh');
  assert(winningRefresh !== concurrentState.get('satisfaccion_admin_refresh'), 'concurrent winner receives a new refresh token');
  result = await request('/admin-auth/session/csrf');
  assert(result.status === 200 && result.json?.csrfToken !== csrfAfterRotation, 'concurrent rotation replaces CSRF token');
  cookieValues.set('satisfaccion_admin_csrf', result.json.csrfToken);

  fixtureSystemCode = `P6B${randomBytes(4).toString('hex').toUpperCase()}`;
  result = await request('/systems', 'POST', {
    csrf: true,
    body: { name: `Fase 6B QA ${fixtureSystemCode}`, code: fixtureSystemCode },
  });
  fixtureSystemId = result.json?.id;
  if (fixtureSystemId) fixtureSystemIds.push(fixtureSystemId);
  fixtureSystemCodes.push(fixtureSystemCode);
  assert(result.status === 201 && typeof fixtureSystemId === 'string', 'create isolated system over authenticated HTTP');
  result = await request(`/systems/${fixtureSystemId}`);
  assert(result.status === 200 && result.json?.code === fixtureSystemCode, 'read created system');
  result = await request(`/systems/${fixtureSystemId}`, 'PATCH', {
    csrf: true,
    body: { description: 'Fase 6B isolated verification' },
  });
  assert(result.status === 200 && result.json?.description === 'Fase 6B isolated verification', 'update created system');

  result = await request(`/integrations/${fixtureSystemId}`, 'POST', {
    csrf: true,
    body: { allowedOrigins: [origin] },
  });
  fixtureIntegrationId = result.json?.integration?.id;
  if (fixtureIntegrationId) fixtureIntegrationIds.push(fixtureIntegrationId);
  const oldApiKey = result.json?.apiKey;
  assert(result.status === 201 && typeof fixtureIntegrationId === 'string' && typeof oldApiKey === 'string', 'create isolated integration over authenticated HTTP');
  result = await request(`/integrations/${fixtureIntegrationId}`, 'PATCH', {
    csrf: true,
    body: { allowedOrigins: [origin, 'https://qa.example.test'] },
  });
  assert(result.status === 200 && result.json?.integration?.allowedOrigins?.includes('https://qa.example.test'), 'update integration configuration');
  result = await request(`/integrations/${fixtureIntegrationId}/rotate-key`, 'PATCH', { csrf: true });
  const newApiKey = result.json?.apiKey;
  assert(result.status === 200 && typeof newApiKey === 'string' && newApiKey !== oldApiKey, 'rotate integration API key');
  result = await request('/integrations/verify', 'GET', { headers: { 'x-api-key': oldApiKey } });
  assert(result.status === 401, 'old integration API key rejected after rotation');
  result = await request('/integrations/verify', 'GET', { headers: { 'x-api-key': newApiKey } });
  assert(result.status === 200, 'new integration API key accepted');

  const secondSystemCode = `P6B${randomBytes(4).toString('hex').toUpperCase()}`;
  result = await request('/systems', 'POST', {
    csrf: true,
    body: { name: `Fase 6B QA ${secondSystemCode}`, code: secondSystemCode },
  });
  const secondSystemId = result.json?.id;
  assert(result.status === 201 && typeof secondSystemId === 'string', 'create second isolated system');
  fixtureSystemIds.push(secondSystemId);
  fixtureSystemCodes.push(secondSystemCode);
  result = await request(`/integrations/${secondSystemId}`, 'POST', {
    csrf: true,
    body: { allowedOrigins: [origin] },
  });
  const secondIntegrationId = result.json?.integration?.id;
  const secondApiKey = result.json?.apiKey;
  assert(result.status === 201 && typeof secondIntegrationId === 'string' && typeof secondApiKey === 'string', 'create second isolated integration');
  fixtureIntegrationIds.push(secondIntegrationId);
  result = await request(`/evaluations/configuration/${fixtureSystemId}`, 'PATCH', {
    csrf: true,
    body: { triggerMoments: ['MANUAL'], frequencyValue: 1, frequencyUnit: 'DAY', active: true },
  });
  assert(result.status === 200, 'configure first isolated system for evaluations');
  result = await request(`/evaluations/configuration/${secondSystemId}`, 'PATCH', {
    csrf: true,
    body: { triggerMoments: ['MANUAL'], frequencyValue: 1, frequencyUnit: 'DAY', active: true },
  });
  assert(result.status === 200, 'configure second isolated system for evaluations');
  const studentCodeA = `P6B-A-${randomBytes(5).toString('hex')}`;
  const studentCodeB = `P6B-B-${randomBytes(5).toString('hex')}`;
  const studentCodeC = `P6B-C-${randomBytes(5).toString('hex')}`;
  const studentCodeD = `P6B-D-${randomBytes(5).toString('hex')}`;
  const tokenAResponse = await request('/integrations/token', 'POST', {
    body: { institutionalCode: studentCodeA },
    headers: { 'x-api-key': newApiKey },
  });
  const tokenA = tokenAResponse;
  const tokenBResponse = await request('/integrations/token', 'POST', {
    body: { institutionalCode: studentCodeB },
    headers: { 'x-api-key': secondApiKey },
  });
  const tokenCResponse = await request('/integrations/token', 'POST', {
    body: { institutionalCode: studentCodeC },
    headers: { 'x-api-key': newApiKey },
  });
  const tokenDResponse = await request('/integrations/token', 'POST', {
    body: { institutionalCode: studentCodeD },
    headers: { 'x-api-key': newApiKey },
  });
  assert(tokenA.status === 201 && typeof tokenA.json?.accessToken === 'string', 'register first student in its integration');
  assert(tokenBResponse.status === 201 && typeof tokenBResponse.json?.accessToken === 'string', 'register second student in its integration');
  assert(tokenCResponse.status === 201 && tokenDResponse.status === 201, 'register Socket.IO test students in system A');
  const studentIdA = tokenA.json.student.id;
  const studentIdB = tokenBResponse.json.student.id;
  const studentIdC = tokenCResponse.json.student.id;
  const studentIdD = tokenDResponse.json.student.id;
  fixtureStudentIds.push(studentIdA, studentIdB, studentIdC, studentIdD);
  result = await request('/integrations/token', 'POST', {
    body: { institutionalCode: studentCodeB },
    headers: { 'x-api-key': newApiKey },
  });
  assert(result.status === 409, 'integration A cannot issue a token for student B');

  const studentRequestAt = (baseUrl, path, method, body, accessToken) => fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(10_000),
  });
  const studentRequest = (path, method, body, accessToken) => studentRequestAt(origin, path, method, body, accessToken);
  const eligibilityA = await studentRequest('/evaluations/eligibility?trigger=MANUAL', 'GET', undefined, tokenA.json.accessToken);
  const eligibilityB = await studentRequest('/evaluations/eligibility?trigger=MANUAL', 'GET', undefined, tokenBResponse.json.accessToken);
  const eligibilityBodyA = await eligibilityA.json();
  const eligibilityBodyB = await eligibilityB.json();
  assert(eligibilityA.status === 200 && eligibilityBodyA.system.id === fixtureSystemId, 'student A eligibility is scoped to system A');
  assert(eligibilityB.status === 200 && eligibilityBodyB.system.id === secondSystemId, 'student B eligibility is scoped to system B');

  const firstSocket = await openAdminSocket(cookieValues.get('satisfaccion_admin_session'));
  if (firstSocket.socket.readyState !== WebSocket.OPEN) {
    const packetTypes = firstSocket.packets.messages.map((packet) =>
      packet.startsWith('0') ? 'engine-open' :
      packet.startsWith('40/admin-live,') ? 'namespace-connect' :
      packet.startsWith('41/admin-live') ? 'namespace-disconnect' :
      packet.startsWith('44/admin-live') ? 'namespace-error' :
      packet.startsWith('42/admin-live,') ? 'event' : 'other',
    );
    console.log(`Socket diagnostic: state=${firstSocket.socket.readyState}; packets=${packetTypes.join(',')}`);
  }
  assert(firstSocket.connectAck && firstSocket.socket.readyState === WebSocket.OPEN, 'admin client connected to Socket.IO instance A');
  const firstEventWait = firstSocket.packets.next((packet) => Boolean(parseRealtimeEvent(packet)));
  const socketEvaluationC = await studentRequestAt(secondOrigin, '/evaluations/submit', 'POST', {
    rating: 4, trigger: 'MANUAL', sessionId: `phase6b-socket-${randomBytes(6).toString('hex')}`,
  }, tokenCResponse.json.accessToken);
  const socketEvaluationBodyC = await socketEvaluationC.json();
  const firstEventPacket = await firstEventWait;
  const firstRealtimeEvent = parseRealtimeEvent(firstEventPacket);
  await new Promise((resolveWait) => setTimeout(resolveWait, 300));
  assert(socketEvaluationC.status === 201 && firstRealtimeEvent?.evaluationId === socketEvaluationBodyC.evaluation?.id && firstRealtimeEvent?.systemId === fixtureSystemId, 'evaluation persisted by instance B arrives through Redis adapter at client A');
  assert(firstSocket.packets.messages.filter((packet) => parseRealtimeEvent(packet)).length === 1, 'first cross-instance event delivered once');
  await new Promise((resolveClose) => {
    firstSocket.socket.addEventListener('close', resolveClose, { once: true });
    firstSocket.socket.close();
  });
  const reconnectedSocket = await openAdminSocket(cookieValues.get('satisfaccion_admin_session'));
  assert(reconnectedSocket.socket.readyState === WebSocket.OPEN, 'admin Socket.IO client reconnects to instance A');
  const secondEventWait = reconnectedSocket.packets.next((packet) => Boolean(parseRealtimeEvent(packet)));
  const socketEvaluationD = await studentRequestAt(secondOrigin, '/evaluations/submit', 'POST', {
    rating: 3, trigger: 'MANUAL', sessionId: `phase6b-socket-${randomBytes(6).toString('hex')}`,
  }, tokenDResponse.json.accessToken);
  const socketEvaluationBodyD = await socketEvaluationD.json();
  const secondEventPacket = await secondEventWait;
  const secondRealtimeEvent = parseRealtimeEvent(secondEventPacket);
  await new Promise((resolveWait) => setTimeout(resolveWait, 300));
  assert(socketEvaluationD.status === 201 && secondRealtimeEvent?.evaluationId === socketEvaluationBodyD.evaluation?.id, 'reconnected client receives next evaluation from instance B');
  assert(reconnectedSocket.packets.messages.filter((packet) => parseRealtimeEvent(packet)).length === 1, 'reconnected event delivered once without duplicates');
  await new Promise((resolveClose) => {
    reconnectedSocket.socket.addEventListener('close', resolveClose, { once: true });
    reconnectedSocket.socket.close();
  });

  const sessionA = `phase6b-${randomBytes(8).toString('hex')}`;
  const sessionB = `phase6b-${randomBytes(8).toString('hex')}`;
  const evaluationA = await studentRequest('/evaluations/submit', 'POST', {
    rating: 5, trigger: 'MANUAL', sessionId: sessionA, systemId: secondSystemId, studentId: studentIdB,
  }, tokenA.json.accessToken);
  const evaluationB = await studentRequest('/evaluations/submit', 'POST', {
    rating: 2, trigger: 'MANUAL', sessionId: sessionB,
  }, tokenBResponse.json.accessToken);
  const evaluationBodyA = await evaluationA.json();
  const evaluationBodyB = await evaluationB.json();
  assert(evaluationA.status === 201 && evaluationBodyA.evaluation?.systemId === fixtureSystemId && evaluationBodyA.evaluation?.studentId === studentIdA, 'student A submission ignores forged system/student identifiers');
  assert(evaluationB.status === 201 && evaluationBodyB.evaluation?.systemId === secondSystemId && evaluationBodyB.evaluation?.studentId === studentIdB, 'student B evaluation persists in system B');
  const [historyA, historyB] = await Promise.all([
    studentRequest('/evaluations/history', 'GET', undefined, tokenA.json.accessToken),
    studentRequest('/evaluations/history', 'GET', undefined, tokenBResponse.json.accessToken),
  ]);
  const historyBodyA = await historyA.json();
  const historyBodyB = await historyB.json();
  assert(historyA.status === 200 && historyBodyA.data?.length === 1 && historyBodyA.data[0].rating === 5, 'student A history excludes student B');
  assert(historyB.status === 200 && historyBodyB.data?.length === 1 && historyBodyB.data[0].rating === 2, 'student B history excludes student A');
  const reference = new PrismaClient({ adapter: new PrismaPg({ connectionString: apiEnv.ADMIN_BOOTSTRAP_DATABASE_URL }) });
  let referenceCounts;
  try {
    const [referenceIdentity] = await reference.$queryRaw`SELECT current_database() AS database, current_user AS role`;
    if (referenceIdentity?.database !== 'upea_test' || referenceIdentity.role !== 'upea_test') throw new Error('Reference query target rejected.');
    referenceCounts = await Promise.all(fixtureSystemIds.map((systemId) => reference.evaluationHistory.count({
      where: { evaluation: { is: { systemId } } },
    })));
    const [persistedA, persistedB] = await Promise.all([
      reference.satisfactionEvaluation.findUnique({ where: { studentId_systemId: { studentId: studentIdA, systemId: fixtureSystemId } } }),
      reference.satisfactionEvaluation.findUnique({ where: { studentId_systemId: { studentId: studentIdB, systemId: secondSystemId } } }),
    ]);
    assert(referenceCounts[0] === 3 && referenceCounts[1] === 1 && persistedA?.rating === 5 && persistedB?.rating === 2, 'read-only PostgreSQL reference confirms evaluation ownership and totals');
  } finally {
    await reference.$disconnect();
  }

  result = await request('/reports/overview');
  assert(result.status === 200 && typeof result.json?.systems === 'number', 'read persisted administrative report overview');
  result = await request('/reports/systems');
  assert(result.status === 200 && Array.isArray(result.json) && result.json.some((row) => row.system?.id === fixtureSystemId), 'system report includes persisted test system');
  result = await request(`/reports/custom?systemId=${fixtureSystemId}`);
  assert(result.status === 200 && result.json?.systemId === fixtureSystemId && result.json?.totalEvaluations === referenceCounts[0], 'filtered report matches PostgreSQL system A reference');
  result = await request(`/reports/custom?systemId=${secondSystemId}`);
  assert(result.status === 200 && result.json?.systemId === secondSystemId && result.json?.totalEvaluations === referenceCounts[1], 'filtered report matches PostgreSQL system B reference');
  result = await request('/audit?entity=System&limit=100');
  assert(result.status === 200 && result.json?.data?.some((row) => row.entityId === fixtureSystemId), 'audit endpoint includes persisted test system event');

  // Phase 6C adds write load over HTTP with real PostgreSQL persistence. Tokens are
  // provisioned before each wave so the measured wave covers eligibility + submission.
  const writeTasks = [];
  for (let index = 0; index < 91; index++) {
    const institutionalCode = `P6C-${randomBytes(6).toString('hex')}`;
    const issued = await request('/integrations/token', 'POST', {
      body: { institutionalCode },
      headers: { 'x-api-key': newApiKey },
    });
    assert(issued.status === 201 && typeof issued.json?.accessToken === 'string', `provision isolated concurrent-write student ${index + 1}`);
    const studentId = issued.json.student.id;
    fixtureStudentIds.push(studentId);
    writeTasks.push({ token: issued.json.accessToken, studentId, systemId: fixtureSystemId });
  }
  const writeWaves = [];
  let writeTaskOffset = 0;
  for (const concurrency of [5, 10, 25, 50]) {
    const waveTasks = writeTasks.slice(writeTaskOffset, writeTaskOffset + concurrency);
    writeTaskOffset += concurrency;
    const started = performance.now();
    const samples = await Promise.all(waveTasks.map(async (task, index) => {
      const headers = { Authorization: `Bearer ${task.token}` };
      const eligibilityStart = performance.now();
      let eligibility;
      try {
        eligibility = await fetch(`${origin}/evaluations/eligibility?trigger=MANUAL`, { headers, signal: AbortSignal.timeout(15_000) });
        await eligibility.arrayBuffer();
      } catch {
        return { eligibilityStatus: 'network', submitStatus: 'network', elapsedMs: performance.now() - eligibilityStart };
      }
      const submitStart = performance.now();
      let submitted;
      try {
        submitted = await fetch(`${secondOrigin}/evaluations/submit`, {
          method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ rating: (index % 5) + 1, trigger: 'MANUAL', sessionId: `phase6c-${randomBytes(8).toString('hex')}` }),
          signal: AbortSignal.timeout(15_000),
        });
        await submitted.arrayBuffer();
      } catch {
        return { eligibilityStatus: eligibility.status, submitStatus: 'network', elapsedMs: performance.now() - eligibilityStart };
      }
      return { eligibilityStatus: eligibility.status, submitStatus: submitted.status, elapsedMs: performance.now() - eligibilityStart, submitLatencyMs: performance.now() - submitStart };
    }));
    const durations = samples.flatMap((sample) => [sample.elapsedMs, ...(sample.submitLatencyMs === undefined ? [] : [sample.submitLatencyMs])]);
    const statuses = {};
    for (const sample of samples) {
      const key = `${sample.eligibilityStatus}/${sample.submitStatus}`;
      statuses[key] = (statuses[key] ?? 0) + 1;
    }
    const durationMs = performance.now() - started;
    const apiSample = sampleApiProcess();
    writeWaves.push({ concurrency, operations: samples.length * 2, statuses, durationMs: Number(durationMs.toFixed(2)), p50Ms: percentile(durations, .50), p95Ms: percentile(durations, .95), p99Ms: percentile(durations, .99), rps: Number((samples.length * 2 / (durationMs / 1000)).toFixed(2)), apiCpuSeconds: apiSample.cpuSeconds, apiRssMiB: apiSample.rssMiB });
    console.log(`WRITE_WAVE ${JSON.stringify(writeWaves.at(-1))}`);
    assert(samples.length === concurrency && samples.every((sample) => sample.eligibilityStatus === 200 && sample.submitStatus === 201), `concurrent eligibility and evaluation writes at ${concurrency}`);
  }
  const duplicateTask = writeTasks[90];
  const duplicateSessionId = `phase6c-duplicate-${randomBytes(8).toString('hex')}`;
  const duplicateResults = await Promise.all([0, 1].map(() => fetch(`${origin}/evaluations/submit`, {
    method: 'POST', headers: { Authorization: `Bearer ${duplicateTask.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ rating: 4, trigger: 'MANUAL', sessionId: duplicateSessionId }), signal: AbortSignal.timeout(15_000),
  })));
  const duplicateStatuses = duplicateResults.map((response) => response.status).sort((a, b) => a - b);
  assert(duplicateStatuses[0] === 201 && duplicateStatuses[1] === 409, 'parallel duplicate evaluation has one persisted winner and one controlled conflict');
  const referenceWriteCounts = await reference.satisfactionEvaluation.count({ where: { systemId: fixtureSystemId } });
  const referenceWriteHistory = await reference.evaluationHistory.count({ where: { evaluation: { is: { systemId: fixtureSystemId } } } });
  const referenceWriteIntegrity = await reference.$queryRaw`SELECT count(*)::int AS count FROM "EvaluationHistory" history JOIN "SatisfactionEvaluation" evaluation ON evaluation.id = history."evaluationId" JOIN "Person" person ON person.id = evaluation."personId" JOIN "Integration" integration ON integration.id = person."integrationId" WHERE evaluation."systemId" = ${fixtureSystemId}::uuid AND integration."systemId" = evaluation."systemId"`;
  assert(referenceWriteCounts === 94 && referenceWriteHistory === 94 && referenceWriteIntegrity[0]?.count === 94, 'PostgreSQL reference confirms all write fixtures and their student/system relations');
  console.log(`WRITE_REFERENCE ${JSON.stringify({ evaluations: referenceWriteCounts, histories: referenceWriteHistory, duplicateStatuses, relatedRows: referenceWriteIntegrity[0].count })}`);
  const reportAfterWrites = await request(`/reports/custom?systemId=${fixtureSystemId}`);
  assert(reportAfterWrites.status === 200 && reportAfterWrites.json?.totalEvaluations === referenceWriteCounts, 'custom report API total matches PostgreSQL reference after write load');

  // Run the actual reports screen in Chrome through Vite's same-origin /api proxy.
  const viteEntry = resolve(rootDir, 'apps/web-vite/node_modules/vite/bin/vite.js');
  const viteProcess = spawn(process.execPath, [viteEntry, '--host', '127.0.0.1', '--port', '5173', '--strictPort'], {
    cwd: resolve(rootDir, 'apps/web-vite'),
    env: { ...process.env, API_PROXY_TARGET: secondOrigin },
    stdio: 'ignore',
  });
  let browser;
  try {
    let viteReady = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      if (viteProcess.exitCode !== null) throw new Error('Vite test server exited before ready.');
      try { const response = await fetch('http://127.0.0.1:5173'); if (response.ok) { viteReady = true; break; } } catch {}
      await new Promise((resolveWait) => setTimeout(resolveWait, 300));
    }
    assert(viteReady, 'Vite same-origin proxy ready for real backend');
    const { chromium } = createRequire(resolve(rootDir, 'apps/web-vite/package.json'))('@playwright/test');
    browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' });
    const page = await browser.newPage({ acceptDownloads: true });
    await page.goto('http://127.0.0.1:5173/admin/reportes');
    await page.getByLabel('Correo electrónico').fill(email);
    await page.getByLabel('Contraseña').fill(password);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await page.getByRole('button', { name: 'Reportes' }).waitFor({ state: 'visible' });
    await page.goto('http://127.0.0.1:5173/admin/reportes');
    await page.locator('.report-filter select').selectOption(fixtureSystemId);
    const csvDownloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /descargar csv/i }).click();
    const csvDownload = await csvDownloadPromise;
    const csvPath = await csvDownload.path();
    const csvText = await readFile(csvPath, 'utf8');
    assert(csvText.includes('Tipo,Sistema,Codigo,Promedio,Total evaluaciones') && csvText.includes(fixtureSystemCode) && csvText.includes(',94,') && !csvText.includes(secondSystemCode), 'Chrome CSV export contains expected header, API/DB total and no other system');
    const pdfPreview = page.waitForEvent('download');
    await page.getByRole('button', { name: /descargar pdf/i }).click();
    await page.getByTitle('Vista previa del informe PDF').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: 'Confirmar y descargar' }).click();
    const pdfDownload = await pdfPreview;
    const pdfPath = await pdfDownload.path();
    const pdfBytes = await readFile(pdfPath);
    const pdfLatin1 = pdfBytes.toString('latin1');
    assert(pdfBytes.length > 1000 && pdfLatin1.startsWith('%PDF-') && pdfLatin1.includes('%%EOF') && pdfLatin1.includes('INFORME INDIVIDUAL DE SATISFACCI') && pdfLatin1.includes(fixtureSystemCode) && pdfLatin1.includes('94') && !pdfLatin1.includes(secondSystemCode), 'Chrome PDF export has valid structure, title, API/DB total and only the isolated system');
    console.log(`BROWSER_EXPORT ${JSON.stringify({ apiTotal: reportAfterWrites.json.totalEvaluations, databaseTotal: referenceWriteCounts, csv: { name: csvDownload.suggestedFilename(), bytes: Buffer.byteLength(csvText), hasHeader: csvText.includes('Tipo,Sistema,Codigo,Promedio,Total evaluaciones'), hasSystem: csvText.includes(fixtureSystemCode), hasTotal: csvText.includes(`,${reportAfterWrites.json.totalEvaluations},`), excludesOtherSystem: !csvText.includes(secondSystemCode) }, pdf: { name: pdfDownload.suggestedFilename(), bytes: pdfBytes.length, validHeader: pdfLatin1.startsWith('%PDF-'), validEof: pdfLatin1.includes('%%EOF'), hasTitle: pdfLatin1.includes('INFORME INDIVIDUAL DE SATISFACCI'), hasSystem: pdfLatin1.includes(fixtureSystemCode), hasTotal: pdfLatin1.includes(String(reportAfterWrites.json.totalEvaluations)), excludesOtherSystem: !pdfLatin1.includes(secondSystemCode) } })}`);
  } finally {
    if (browser) await browser.close();
    if (viteProcess.exitCode === null) {
      viteProcess.kill('SIGTERM');
      await new Promise((resolveExit) => viteProcess.once('exit', resolveExit));
    }
  }

  const adminCookieSnapshot = [...cookieValues].map(([name, value]) => `${name}=${value}`).join('; ');
  const workload = [
    { url: `${origin}/evaluations/eligibility?trigger=MANUAL`, token: tokenA.json.accessToken },
    { url: `${secondOrigin}/evaluations/eligibility?trigger=MANUAL`, token: tokenBResponse.json.accessToken },
    { url: `${origin}/evaluations/configuration`, token: tokenCResponse.json.accessToken },
    { url: `${secondOrigin}/evaluations/history`, token: tokenDResponse.json.accessToken },
    { url: `${origin}/reports/custom?systemId=${fixtureSystemId}`, cookie: adminCookieSnapshot },
  ];
  const apiBefore = sampleApiProcess();
  const loadResults = [];
  for (const concurrency of [5, 10, 25]) {
    const started = performance.now();
    const samples = await Promise.all(Array.from({ length: concurrency }, async (_, index) => {
      const task = workload[index % workload.length];
      const requestStarted = performance.now();
      try {
        const response = await fetch(task.url, {
          headers: task.token ? { Authorization: `Bearer ${task.token}` } : { Cookie: task.cookie },
          signal: AbortSignal.timeout(10_000),
        });
        await response.arrayBuffer();
        return { status: response.status, elapsedMs: performance.now() - requestStarted };
      } catch {
        return { status: 0, elapsedMs: performance.now() - requestStarted };
      }
    }));
    const elapsedMs = performance.now() - started;
    const statuses = Object.fromEntries([...new Set(samples.map(({ status }) => status))]
      .sort((a, b) => a - b)
      .map((status) => [String(status), samples.filter((sample) => sample.status === status).length]));
    const result = {
      concurrency,
      statuses,
      errors: samples.filter(({ status }) => status === 0).length,
      http5xx: samples.filter(({ status }) => status >= 500).length,
      http429: samples.filter(({ status }) => status === 429).length,
      p50Ms: percentile(samples.map(({ elapsedMs }) => elapsedMs), 0.5),
      p95Ms: percentile(samples.map(({ elapsedMs }) => elapsedMs), 0.95),
      p99Ms: percentile(samples.map(({ elapsedMs }) => elapsedMs), 0.99),
      rps: Number((samples.length / (elapsedMs / 1000)).toFixed(2)),
    };
    loadResults.push(result);
    console.log(`LOAD ${JSON.stringify(result)}`);
    if (result.errors || result.http5xx || result.http429 || result.p95Ms > 1500) break;
  }
  const apiAfter = sampleApiProcess();
  const dockerStats = execFileSync('docker', [
    'stats', '--no-stream', '--format', '{{.Name}}|{{.CPUPerc}}|{{.MemUsage}}',
    'proyectoservice-postgres-1', 'proyectoservice-redis-1',
  ], { encoding: 'utf8', windowsHide: true }).trim().split(/\r?\n/);
  console.log(`RESOURCE ${JSON.stringify({ apiCpuSecondsBefore: apiBefore.cpuSeconds, apiCpuSecondsAfter: apiAfter.cpuSeconds, apiRssMiBBefore: apiBefore.rssMiB, apiRssMiBAfter: apiAfter.rssMiB, dockerStats })}`);
  assert(loadResults.length > 0 && loadResults[0].statuses['200'] === 5, 'database-backed progressive load starts with all HTTP 200');

  result = await request(`/integrations/${fixtureIntegrationId}/deactivate`, 'PATCH', { csrf: true });
  assert(result.status === 200, 'deactivate test integration');
  result = await request('/integrations/verify', 'GET', { headers: { 'x-api-key': newApiKey } });
  assert(result.status === 401, 'deactivated integration API key rejected');
  result = await request(`/systems/${fixtureSystemId}`, 'DELETE', { csrf: true });
  assert(result.status === 200 && result.json?.active === false, 'deactivate test system');

  result = await request('/admin-auth/session', 'DELETE', { csrf: true });
  assert(result.status === 200 && result.json?.ok === true, 'logout revokes refresh session');
  assert(
    result.setCookies.length === 3 &&
    result.setCookies.some((c) => c.startsWith('satisfaccion_admin_session=') && /Path=\/api(?:;|$)/i.test(c) && /HttpOnly/i.test(c) && /SameSite=Strict/i.test(c) && !/Domain=/i.test(c)) &&
    result.setCookies.some((c) => c.startsWith('satisfaccion_admin_refresh=') && /Path=\/api\/admin-auth(?:;|$)/i.test(c) && /HttpOnly/i.test(c) && /SameSite=Strict/i.test(c) && !/Domain=/i.test(c)) &&
    result.setCookies.some((c) => c.startsWith('satisfaccion_admin_csrf=') && /Path=\/api(?:;|$)/i.test(c) && !/HttpOnly/i.test(c) && /SameSite=Strict/i.test(c) && !/Domain=/i.test(c)),
    'logout clears all three cookies with matching paths and security attributes',
  );
  result = await request('/admin-auth/session/refresh', 'POST', { csrf: true });
  assert(result.status === 401, 'refresh after logout rejected');
} finally {
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
    await new Promise((resolveExit) => server.once('exit', resolveExit));
  }
  if (secondServer && secondServer.exitCode === null) {
    secondServer.kill('SIGTERM');
    await new Promise((resolveExit) => secondServer.once('exit', resolveExit));
  }
  const cleanup = new PrismaClient({ adapter: new PrismaPg({ connectionString: apiEnv.ADMIN_BOOTSTRAP_DATABASE_URL }) });
  try {
    const [cleanupIdentity] = await cleanup.$queryRaw`SELECT current_database() AS database, current_user AS role`;
    if (cleanupIdentity?.database !== 'upea_test' || cleanupIdentity.role !== 'upea_test') {
      throw new Error('Fixture cleanup target rejected.');
    }
    await cleanup.$transaction(async (tx) => {
      const testAdmin = await tx.adminUser.findUnique({ where: { email }, select: { id: true } });
      if (testAdmin) {
        await tx.adminRefreshToken.deleteMany({ where: { adminId: testAdmin.id } });
        await tx.auditLog.deleteMany({ where: { adminId: testAdmin.id } });
      }
      if (fixtureSystemId) {
        await tx.evaluationHistory.deleteMany({ where: { evaluation: { is: { systemId: { in: fixtureSystemIds } } } } });
        await tx.widgetInteraction.deleteMany({ where: { systemId: { in: fixtureSystemIds } } });
        await tx.satisfactionEvaluation.deleteMany({ where: { systemId: { in: fixtureSystemIds } } });
        await tx.student.deleteMany({ where: { id: { in: fixtureStudentIds } } });
        await tx.widgetConfiguration.deleteMany({ where: { systemId: { in: fixtureSystemIds } } });
        await tx.auditLog.deleteMany({ where: { entityId: { in: [...fixtureIntegrationIds, ...fixtureSystemIds] } } });
        await tx.integration.deleteMany({ where: { id: { in: fixtureIntegrationIds }, systemId: { in: fixtureSystemIds } } });
        for (let index = 0; index < fixtureSystemIds.length; index++) {
          await tx.system.deleteMany({ where: { id: fixtureSystemIds[index], code: fixtureSystemCodes[index] } });
        }
      }
      await tx.adminUser.deleteMany({ where: { email } });
    });
    if (fixtureSystemId) {
      const [remainingSystem, remainingIntegration, remainingStudents, remainingEvaluations] = await Promise.all([
        cleanup.system.count({ where: { id: { in: fixtureSystemIds }, code: { in: fixtureSystemCodes } } }),
        cleanup.integration.count({ where: { id: { in: fixtureIntegrationIds }, systemId: { in: fixtureSystemIds } } }),
        cleanup.student.count({ where: { id: { in: fixtureStudentIds } } }),
        cleanup.satisfactionEvaluation.count({ where: { systemId: { in: fixtureSystemIds } } }),
      ]);
      assert(remainingSystem === 0 && remainingIntegration === 0 && remainingStudents === 0 && remainingEvaluations === 0, 'exact system, integration, student and evaluation fixtures cleaned');
    }
    assert(await cleanup.adminUser.count({ where: { email } }) === 0, 'test administrator and its session/audit fixtures cleaned');
  } finally {
    await cleanup.$disconnect();
  }
}
