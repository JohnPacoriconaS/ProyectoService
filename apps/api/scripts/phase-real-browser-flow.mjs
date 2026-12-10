import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { parse } from 'dotenv';
import bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';

const root = resolve(import.meta.dirname, '../../..');
const require = createRequire(resolve(root, 'apps/web-vite/package.json'));
const { chromium } = require('@playwright/test');
const dockerEnv = parse(await readFile(resolve(root, 'docker.env.local')));
if (dockerEnv.POSTGRES_DB !== 'upea_dev' || dockerEnv.POSTGRES_USER !== 'upea_dev' || dockerEnv.POSTGRES_PORT !== '55432') {
  throw new Error('Browser flow requires the configured local PostgreSQL service.');
}
const temporaryDatabase = `ps7_ephemeral_${randomBytes(8).toString('hex')}`;
if (!/^ps7_ephemeral_[a-f0-9]{16}$/.test(temporaryDatabase)) throw new Error('Temporary database name rejected.');
const databaseUrl = new URL(`postgresql://${encodeURIComponent(dockerEnv.POSTGRES_USER)}:${encodeURIComponent(dockerEnv.POSTGRES_PASSWORD)}@127.0.0.1:55432/${temporaryDatabase}?schema=public`);
if (databaseUrl.hostname !== '127.0.0.1' || databaseUrl.port !== '55432' || databaseUrl.pathname !== `/${temporaryDatabase}`) {
  throw new Error('Temporary database target rejected.');
}
let db;
let temporaryDatabaseCreated = false;
let apiProcess;
let webProcess;
const qaEmail = `phase7-${randomUUID()}@example.invalid`;
const qaPassword = randomBytes(32).toString('base64url');

let systemId;
let systemCode;
let integrationId;
let qaAdminId;
let roleCreatedByHarness = false;
let demo;
let browser;
const externalUserId = `REALQA-${Date.now().toString(36).toUpperCase()}`;
const name = `Verificación navegador ${randomUUID().slice(0, 8)}`;
systemCode = `REALQA${Date.now().toString(36).toUpperCase()}`.slice(0, 30);
const widgetOrigin = 'http://127.0.0.1:4174';
const checks = [];
function check(name, ok, detail = '') {
  checks.push({ name, ok: Boolean(ok) });
  if (!ok) throw new Error(`Falló: ${name}${detail ? ` (${detail})` : ''}`);
  process.stdout.write(`OK ${name}\n`);
}

function signedS2sRequest(path, apiKey, payload, overrides = {}) {
  const rawBody = Buffer.from(JSON.stringify(payload));
  const timestamp = String(overrides.timestamp ?? Math.floor(Date.now() / 1000));
  const nonce = overrides.nonce ?? randomBytes(24).toString('base64url');
  const canonical = [
    'POST', path, timestamp, nonce,
    createHash('sha256').update(rawBody).digest('hex'),
  ].join('\n');
  const signature = overrides.signature ?? createHmac('sha256', apiKey).update(canonical, 'utf8').digest('hex');
  return {
    rawBody,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'x-request-timestamp': timestamp,
      'x-request-nonce': nonce,
      'x-request-signature': signature,
    },
  };
}

async function postSignedS2s(path, apiKey, payload, options) {
  const signed = signedS2sRequest(path, apiKey, payload, options);
  const response = await fetch(`http://127.0.0.1:3101${path}`, {
    method: 'POST', headers: signed.headers, body: signed.rawBody,
  });
  return { response, signed };
}

function deployTemporaryBaseline() {
  const apiDirectory = resolve(root, 'apps/api');
  const prismaCli = resolve(apiDirectory, 'node_modules/prisma/build/index.js');
  execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy', '--config', 'prisma7.config.ts'], {
    cwd: apiDirectory,
    env: { ...process.env, DATABASE_URL: databaseUrl.toString() },
    stdio: 'inherit',
    windowsHide: true,
  });
}

async function waitForHttp(url, child) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (child.exitCode !== null) throw new Error('A local HTTP service exited during startup.');
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
      if (response.status < 500) return;
    } catch { /* service is starting */ }
    await new Promise((resolveWait) => setTimeout(resolveWait, 250));
  }
  throw new Error('A local HTTP service did not become ready.');
}

function stopProcess(child) {
  if (!child || child.exitCode !== null) return Promise.resolve();
  return new Promise((resolveExit) => {
    child.once('exit', resolveExit);
    child.kill();
  });
}

async function startIsolatedHttpStack() {
  const redisPassword = encodeURIComponent(dockerEnv.REDIS_PASSWORD);
  const apiEnvironment = {
    ...process.env,
    DATABASE_URL: databaseUrl.toString(),
    REDIS_URL: `redis://:${redisPassword}@127.0.0.1:${dockerEnv.REDIS_PORT}`,
    NODE_ENV: 'development',
    HOST: '127.0.0.1',
    PORT: '3101',
    JWT_SECRET: randomBytes(48).toString('base64url'),
    CSRF_SECRET: randomBytes(32).toString('base64url'),
    ADMIN_WEB_ORIGINS: 'http://localhost:5173',
    USER_JWT_TTL_SECONDS: '300',
    TRUST_PROXY: 'loopback',
  };
  apiProcess = spawn(process.execPath, [resolve(root, 'apps/api/dist-release/main.js')], {
    cwd: root, env: apiEnvironment, stdio: 'ignore', windowsHide: true,
  });
  await waitForHttp('http://127.0.0.1:3101/admin-auth/session', apiProcess);

  webProcess = spawn(process.execPath, [
    resolve(root, 'apps/web-vite/node_modules/vite/bin/vite.js'), '--config', 'vite.config.ts',
  ], {
    cwd: resolve(root, 'apps/web-vite'),
    env: { ...process.env, API_PROXY_TARGET: 'http://127.0.0.1:3101' },
    stdio: 'ignore', windowsHide: true,
  });
  await waitForHttp('http://localhost:5173/', webProcess);
}

try {
  execFileSync('docker', [
    'exec', 'proyectoservice-postgres-1', 'pg_isready', '-U', 'upea_dev', '-d', 'upea_dev',
  ], { stdio: 'ignore', windowsHide: true });
  execFileSync('docker', [
    'exec', 'proyectoservice-postgres-1', 'psql', '-U', 'upea_dev', '-d', 'postgres',
    '-v', 'ON_ERROR_STOP=1', '-c', `CREATE DATABASE "${temporaryDatabase}" OWNER upea_dev`,
  ], { stdio: 'ignore', windowsHide: true });
  temporaryDatabaseCreated = true;
  deployTemporaryBaseline();
  db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl.toString() }) });
  await db.$connect();
  const [identity] = await db.$queryRaw`SELECT current_database() AS database, current_user AS role, inet_server_port() AS port`;
  check('Base PostgreSQL temporal y aislada', identity.database === temporaryDatabase && identity.role === 'upea_dev' && identity.port === 5432);
  let role = await db.role.findUnique({ where: { name: 'admin' }, select: { id: true } });
  if (!role) {
    role = await db.role.create({ data: { name: 'admin', description: 'Administrative panel access.' }, select: { id: true } });
    roleCreatedByHarness = true;
  }
  const qaAdmin = await db.adminUser.create({
    data: {
      fullName: 'Temporary Phase 7 Browser Check',
      email: qaEmail,
      passwordHash: await bcrypt.hash(qaPassword, 12),
      role: { connect: { id: role.id } },
    },
    select: { id: true },
  });
  qaAdminId = qaAdmin.id;

  await startIsolatedHttpStack();

  browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}),
  });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  const apiResponses = [];
  page.on('response', (response) => {
    if (response.url().includes('/api/')) apiResponses.push({ status: response.status(), path: new URL(response.url()).pathname });
  });
  await page.goto('http://localhost:5173/admin/sistemas');
  await page.getByLabel('Correo electrónico').fill(qaEmail);
  await page.getByLabel('Contraseña').fill(qaPassword);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page.getByRole('heading', { name: 'Sistemas universitarios' }).waitFor({ timeout: 20000 }).catch(() => {});
  const loginAlert = await page.getByRole('alert').allTextContents().catch(() => []);
  check('Login de administrador desde Chrome', await page.getByRole('heading', { name: 'Sistemas universitarios' }).count() > 0, `${page.url()} ${loginAlert.join(' ')} ${JSON.stringify(apiResponses)}`);
  check('Sesión persistente en cookies HttpOnly', (await context.cookies()).some((cookie) => cookie.name === 'satisfaccion_admin_session' && cookie.httpOnly && cookie.path === '/api'));
  await page.reload();
  await page.getByRole('heading', { name: 'Sistemas universitarios' }).waitFor({ timeout: 20000 }).catch(() => {});
  await page.locator('.table-card').waitFor({ timeout: 15000 }).catch(() => {});
  const reloadAlert = await page.getByRole('alert').allTextContents().catch(() => []);
  check('Restauración de sesión después de recargar', await page.getByRole('heading', { name: 'Sistemas universitarios' }).count() > 0, `${page.url()} ${reloadAlert.join(' ')} ${JSON.stringify(apiResponses)}`);

  await page.getByRole('button', { name: 'Resumen', exact: true }).click();
  await page.locator('.admin-view:not([hidden]) .stats-grid').waitFor({ state: 'visible', timeout: 15000 });
  check('Resumen carga endpoints reales de informes e historial', ['/api/reports/overview', '/api/reports/systems', '/api/reports/ratings', '/api/evaluations/admin-history', '/api/audit'].every((path) => apiResponses.some((item) => item.path === path && item.status === 200)));
  await page.getByRole('button', { name: 'Auditoría', exact: true }).click();
  await page.locator('.admin-view:not([hidden]) .audit-summary').waitFor({ state: 'visible', timeout: 15000 });
  check('Vista Auditoría carga eventos reales', apiResponses.some((item) => item.path === '/api/audit' && item.status === 200));
  await page.getByRole('button', { name: 'Sistemas', exact: true }).click();
  await page.getByRole('heading', { name: 'Sistemas universitarios' }).waitFor({ state: 'visible', timeout: 10000 });
  await page.locator('.table-card').waitFor({ timeout: 15000 }).catch(() => {});
  check('Vista Sistemas activa', await page.getByRole('button', { name: 'Nuevo sistema' }).count() === 1, `${page.url()} headings=${(await page.locator('h1').allTextContents()).join('|')} buttons=${(await page.locator('button').allTextContents()).map((text) => text.trim()).filter(Boolean).slice(0, 15).join('|')}`);
  await page.getByRole('button', { name: 'Nuevo sistema' }).click();
  check('Modal de creación de sistema visible', await page.getByRole('heading', { name: 'Nuevo sistema' }).count() === 1, `url=${page.url()} inputs=${await page.locator('input').count()} dialogs=${await page.getByRole('dialog').count()}`);
  await page.getByLabel('Nombre del servicio').fill(name);
  await page.getByLabel('Código único').fill(systemCode);
  await page.getByLabel('URL base').fill('https://qa.example.invalid');
  await page.getByLabel('Descripción').fill('Fixture efímero de verificación real');
  const createSystemResponse = page.waitForResponse((response) => response.url().endsWith('/api/systems') && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Crear sistema' }).click();
  const createdSystem = await (await createSystemResponse).json();
  systemId = createdSystem.id;
  check('Crear sistema por UI/proxy/API/PostgreSQL', Boolean(systemId));
  await page.getByRole('button', { name: `Editar ${name}` }).click();
  await page.getByLabel('Descripción').fill('Sistema editado desde Chrome');
  const updateSystemResponse = page.waitForResponse((response) => response.url().includes(`/api/systems/${systemId}`) && response.request().method() === 'PATCH');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  check('Editar sistema por UI y API', (await (await updateSystemResponse).json()).description === 'Sistema editado desde Chrome');

  await page.getByRole('button', { name: 'Integraciones' }).click();
  await page.locator('.integration-banner').waitFor({ timeout: 15000 });
  await page.getByRole('button', { name: 'Nueva integración' }).click();
  await page.getByRole('heading', { name: 'Conectar un sistema' }).waitFor({ timeout: 5000 }).catch(() => {});
  check('Formulario modal de integración visible', await page.getByRole('heading', { name: 'Conectar un sistema' }).count() === 1, `selects=${await page.locator('select').count()} buttons=${await page.getByRole('button', { name: 'Crear integración' }).count()} rows=${await page.locator('.data-table tbody tr').count()}`);
  await page.locator('.modal-form select[name="systemId"]').selectOption(systemId);
  await page.getByLabel('Orígenes permitidos').fill(widgetOrigin);
  const createIntegrationResponse = page.waitForResponse((response) => response.url().includes(`/api/integrations/${systemId}`) && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Crear integración' }).click();
  const createdIntegration = await (await createIntegrationResponse).json();
  integrationId = createdIntegration.integration.id;
  let integrationKey = createdIntegration.apiKey;
  check('Crear integración y recibir clave privada una sola vez', Boolean(integrationId && integrationKey));
  const signedProbePath = '/integrations/token';
  const signedProbePayload = { integrationId, externalUserId: `REALQA-HMAC-${randomUUID()}` };
  const signedProbe = await postSignedS2s(signedProbePath, integrationKey, signedProbePayload);
  const signedProbeJson = await signedProbe.response.json();
  check('HMAC válido emite un token de widget temporal', signedProbe.response.status === 201 && typeof signedProbeJson.accessToken === 'string');
  const replayResponse = await fetch(`http://127.0.0.1:3101${signedProbePath}`, {
    method: 'POST', headers: signedProbe.signed.headers, body: signedProbe.signed.rawBody,
  });
  check('Redis rechaza el replay del mismo nonce', replayResponse.status === 401);
  const invalidSignature = await postSignedS2s(signedProbePath, integrationKey, {
    integrationId, externalUserId: `REALQA-BADSIG-${randomUUID()}`,
  }, { signature: '0'.repeat(64) });
  check('HMAC incorrecto es rechazado', invalidSignature.response.status === 401);
  const expiredSignature = await postSignedS2s(signedProbePath, integrationKey, {
    integrationId, externalUserId: `REALQA-EXPIRED-${randomUUID()}`,
  }, { timestamp: Math.floor(Date.now() / 1000) - 301 });
  check('Timestamp vencido es rechazado', expiredSignature.response.status === 401);
  const invalidApiKey = await postSignedS2s(signedProbePath, `${integrationKey}-invalid`, {
    integrationId, externalUserId: `REALQA-INVALIDKEY-${randomUUID()}`,
  });
  check('API key invalida es rechazada', invalidApiKey.response.status === 401);
  const originalIntegrationKey = integrationKey;
  const csrfCookie = (await context.cookies()).find((cookie) => cookie.name === 'satisfaccion_admin_csrf');
  const rotation = await page.evaluate(async ({ targetIntegrationId, csrfToken }) => {
    const response = await fetch(`/api/integrations/${targetIntegrationId}/rotate-key`, {
      method: 'PATCH',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    const body = await response.json();
    return { status: response.status, apiKey: body.apiKey };
  }, { targetIntegrationId: integrationId, csrfToken: csrfCookie?.value ?? '' });
  check('Rotacion real de API key desde sesión administrativa', rotation.status === 200 && typeof rotation.apiKey === 'string');
  const oldKeyAfterRotation = await postSignedS2s(signedProbePath, originalIntegrationKey, {
    integrationId, externalUserId: `REALQA-OLDKEY-${randomUUID()}`,
  });
  check('API key anterior rechazada tras la rotación', oldKeyAfterRotation.response.status === 401);
  integrationKey = rotation.apiKey;
  const newKeyAfterRotation = await postSignedS2s(signedProbePath, integrationKey, {
    integrationId, externalUserId: `REALQA-NEWKEY-${randomUUID()}`,
  });
  check('API key rotada firma una nueva sesión S2S', newKeyAfterRotation.response.status === 201);
  const hmacAuditEvents = await db.auditLog.count({
    where: { entity: 'Integration', entityId: integrationId, action: 'REJECT_S2S_REQUEST' },
  });
  check('Rechazos HMAC quedan auditados sin datos sensibles', hmacAuditEvents >= 3);
  await page.getByRole('button', { name: 'Entendido, ya la guardé' }).click();
  await page.getByRole('button', { name: 'Editar orígenes' }).last().click();
  await page.getByLabel('Orígenes permitidos').fill(`${widgetOrigin}\nhttps://qa-edited.example.invalid`);
  const updateIntegrationResponse = page.waitForResponse((response) => response.url().includes('/api/integrations/') && response.request().method() === 'PATCH');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  const updatedIntegrationHttp = await updateIntegrationResponse;
  await updatedIntegrationHttp.json().catch(() => ({}));
  const persistedIntegration = await db.integration.findUnique({ where: { id: integrationId }, select: { allowedOrigins: true } });
  check('Editar configuración de integración', updatedIntegrationHttp.ok() && persistedIntegration?.allowedOrigins.includes(widgetOrigin), `status=${updatedIntegrationHttp.status()}`);

  await page.getByRole('button', { name: 'Widget', exact: true }).click();
  await page.locator('.widget-settings:visible').waitFor({ timeout: 15000 }).catch(() => {});
  check('Vista de configuración de widget visible', await page.locator('.widget-settings:visible').count() === 1, `h1=${(await page.locator('h1').allTextContents()).join('|')} settings=${await page.locator('.widget-settings').count()} radios=${await page.locator('input[name="widget-trigger-moment"]').count()} errors=${(await page.locator('[role="alert"]').allTextContents()).join('|')} api=${JSON.stringify(apiResponses.slice(-8))}`);
  const widgetForm = page.locator('.widget-settings:visible');
  await widgetForm.locator('select').first().selectOption(systemId);
  await widgetForm.getByText('Momentos de activación').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  check('Secciones de configuración del widget renderizadas', await widgetForm.getByText('Momentos de activación').count() > 0, `text=${(await widgetForm.innerText()).slice(-1000)} alerts=${(await page.locator('[role="alert"]').allTextContents()).join('|')} api=${JSON.stringify(apiResponses.slice(-8))}`);
  check('Opciones de activación del widget cargadas', await widgetForm.locator('.trigger-option').count() === 4, `text=${(await widgetForm.innerText()).slice(0,500)} api=${JSON.stringify(apiResponses.slice(-8))}`);
  await widgetForm.locator('.trigger-option').filter({ hasText: 'A solicitud del sistema' }).click();
  const widgetConfigResponse = page.waitForResponse((response) => response.url().includes(`/api/evaluations/configuration/${systemId}`) && response.request().method() === 'PATCH');
  await page.getByRole('button', { name: 'Guardar configuración' }).click();
  check('Guardar configuración del widget', (await (await widgetConfigResponse).json()).configuration.triggerMoments.includes('MANUAL'));

  demo = spawn(process.execPath, [resolve(root, 'apps/widget/demo/server.mjs')], {
    cwd: root,
    stdio: 'ignore',
    env: { ...process.env, DEMO_API_URL: 'http://127.0.0.1:3101', DEMO_PORT: '4174', DEMO_INTEGRATION_KEYS: JSON.stringify({ MANUAL: { apiKey: integrationKey, integrationId } }) },
  });
  let demoReady = false;
  for (let i = 0; i < 40; i++) {
    try { const response = await fetch(`${widgetOrigin}/demo/config?scenario=MANUAL`); if (response.ok) { demoReady = true; break; } } catch {}
    await new Promise((resolveWait) => setTimeout(resolveWait, 250));
  }
  check('Demo widget conectada a Nest por API key privada servidor-servidor', demoReady);
  const widgetPage = await context.newPage();
  await widgetPage.goto(`${widgetOrigin}/?scenario=MANUAL`);
  const widgetApiRequests = [];
  widgetPage.on('request', (request) => {
    if (request.url().includes('127.0.0.1:3101/evaluations/')) {
      widgetApiRequests.push(`${request.method()} ${new URL(request.url()).pathname}`);
    }
  });
  await widgetPage.locator('#external-user-id').fill(externalUserId);
  await widgetPage.getByRole('button', { name: 'Iniciar sesión de prueba' }).click();
  await widgetPage.getByRole('button', { name: 'Abrir encuesta manualmente' }).waitFor({ state: 'visible' });
  const widgetStartedAt = Date.now();
  await widgetPage.getByRole('button', { name: 'Abrir encuesta manualmente' }).click();
  const rating = widgetPage.locator('[data-satisfaccion-widget-host]');
  await rating.getByRole('button', { name: 'Muy satisfecho' }).waitFor({ state: 'visible', timeout: 15000 });
  const widgetPromptMs = Date.now() - widgetStartedAt;
  await rating.locator('.sat-comment').fill('Comentario de prueba desde Chrome');
  const evalResponse = widgetPage.waitForResponse((response) => response.url().endsWith('/evaluations/submit') && response.request().method() === 'POST');
  await rating.getByRole('button', { name: 'Muy satisfecho' }).click();
  const submittedEvaluation = await evalResponse;
  await submittedEvaluation.json().catch(() => ({}));
  check('Enviar evaluación real desde widget en Chrome', submittedEvaluation.status() === 201, `HTTP ${submittedEvaluation.status()}`);
  await rating.getByText('Tu respuesta quedó registrada.').waitFor({ timeout: 10000 }).catch(() => {});
  process.stdout.write(`METRIC Widget visible en ${widgetPromptMs} ms; ${widgetApiRequests.length} solicitudes a evaluaciones durante la carga y el envio.\n`);
  const persistedUser = await db.user.findUnique({ where: { integrationId_externalUserId: { integrationId, externalUserId } }, select: { id: true } });
  check('Evaluacion persistida en PostgreSQL local', Boolean(persistedUser && await db.satisfactionEvaluation.count({ where: { systemId, user: { integrationId } } }) === 1));

  const externalLogout = await widgetPage.evaluate(async () => {
    const response = await fetch('/demo/logout', { method: 'POST', credentials: 'same-origin' });
    return { status: response.status, body: await response.json() };
  });
  await widgetPage.evaluate(() => window.SatisfaccionWidget.destroy());
  const revokedSession = persistedUser ? await db.widgetSession.findFirst({
    where: { userId: persistedUser.id, integrationId }, orderBy: { createdAt: 'desc' },
    select: { revokedAt: true },
  }) : null;
  check('Logout servidor a servidor revoca la sesión persistida', externalLogout.status === 200 && externalLogout.body.revoked === true && revokedSession?.revokedAt instanceof Date);
  const tokenAfterLogoutStatus = await widgetPage.evaluate(async () => {
    const response = await fetch('/demo/user-token', { method: 'POST', credentials: 'same-origin' });
    return response.status;
  });
  check('El servidor externo ya no renueva tokens después de logout', tokenAfterLogoutStatus === 401);

  const outageResult = await widgetPage.evaluate(async () => {
    let unhandledRejections = 0;
    const onUnhandled = () => { unhandledRejections += 1; };
    window.addEventListener('unhandledrejection', onUnhandled);
    const probe = document.createElement('button');
    let clickHandled = false;
    probe.addEventListener('click', () => { clickHandled = true; });
    document.body.append(probe);
    await window.SatisfaccionWidget?.onLogin({
      apiUrl: 'http://127.0.0.1:65534',
      getUserToken: async () => 'local-widget-test-token-not-a-credential',
      apiTimeoutMs: 500,
    });
    probe.click();
    probe.remove();
    window.removeEventListener('unhandledrejection', onUnhandled);
    return {
      clickHandled,
      unhandledRejections,
      widgetHosts: document.querySelectorAll('[data-satisfaccion-widget-host]').length,
      hostContentStillVisible: document.querySelector('main')?.textContent?.includes('Encuesta de satisfacci'),
    };
  });
  check('Widget falla abierto y no bloquea la app externa sin ProyectoService', outageResult.clickHandled && outageResult.unhandledRejections === 0 && outageResult.widgetHosts === 0 && outageResult.hostContentStillVisible);

  await page.getByRole('button', { name: 'Evaluaciones' }).click();
  const evaluationSearch = page.locator('.admin-view:not([hidden]) input[aria-label*="Buscar sistema"]');
  await evaluationSearch.waitFor({ state: 'visible', timeout: 15000 });
  await evaluationSearch.fill(systemCode);
  await page.getByRole('button', { name: new RegExp(systemCode) }).first().click();
  const displayedExternalUserId = page.locator('.admin-view:not([hidden]) .user-code').filter({ hasText: externalUserId });
  await displayedExternalUserId.waitFor({ timeout: 15000 });
  check('Evaluacion aparece en el panel administrativo', await displayedExternalUserId.count() > 0);

  await page.getByRole('button', { name: 'Reportes' }).click();
  const reportFilter = page.locator('.admin-view:not([hidden]) .report-filter select').first();
  await reportFilter.waitFor({ state: 'visible', timeout: 15000 });
  await reportFilter.selectOption(systemId);
  const reportResponsePromise = page.waitForResponse((response) => response.url().includes('/api/reports/custom?') && response.ok());
  await page.getByRole('button', { name: 'Descargar PDF' }).click();
  const reportResponse = await reportResponsePromise;
  const report = await reportResponse.json();
  check('Reporte filtrado coincide con el fixture persistido', report.totalEvaluations === 1);
  const pdfEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Confirmar y descargar' }).click();
  const pdfDownload = await pdfEvent;
  const pdf = await readFile(await pdfDownload.path());
  const csvEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar CSV' }).click();
  const csvDownload = await csvEvent;
  const csv = await readFile(await csvDownload.path(), 'utf8');
  check('Descarga CSV desde Chrome contiene código del sistema y total', csv.includes(systemCode) && csv.includes(',1,'));
  check('Descarga PDF desde Chrome válida y con datos del fixture', pdf.subarray(0, 5).toString() === '%PDF-' && pdf.includes(Buffer.from(systemCode)) && pdf.includes(Buffer.from('1')));
  check('Rutas API utilizadas desde el navegador vía /api', apiResponses.some((item) => item.path === '/api/systems') && apiResponses.some((item) => item.path.includes('/api/reports/custom')));

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.getByLabel('Correo electrónico').waitFor({ timeout: 10000 });
  const remainingSessionCookies = (await context.cookies()).filter((cookie) => ['satisfaccion_admin_session', 'satisfaccion_admin_refresh', 'satisfaccion_admin_csrf'].includes(cookie.name));
  check('Logout administrativo desde Chrome', await page.getByLabel(/Correo electr/).count() === 1 && remainingSessionCookies.length === 0, `remainingSessionCookies=${remainingSessionCookies.length} api=${JSON.stringify(apiResponses.slice(-5))}`);

  await stopProcess(apiProcess);
  apiProcess = undefined;
  const unavailableServicePage = await context.newPage();
  let externalAppUnhandledRejections = 0;
  await unavailableServicePage.addInitScript(() => {
    window.addEventListener('unhandledrejection', () => {
      window.__unhandledRejections = (window.__unhandledRejections ?? 0) + 1;
    });
  });
  await unavailableServicePage.goto(`${widgetOrigin}/?scenario=MANUAL`);
  await unavailableServicePage.locator('#external-user-id').fill(`REALQA-OFFLINE-${randomUUID()}`);
  await unavailableServicePage.getByRole('button', { name: 'Iniciar sesión de prueba' }).click();
  await unavailableServicePage.getByRole('status').getByText('Sesión iniciada.', { exact: false }).waitFor({ timeout: 3000 });
  await unavailableServicePage.getByRole('button', { name: 'Mostrar durante el uso' }).click();
  await unavailableServicePage.getByRole('status').getByText('Evento DURING procesado', { exact: false }).waitFor({ timeout: 3000 });
  const unavailableServiceResult = await unavailableServicePage.evaluate(() => ({
    unhandledRejections: window.__unhandledRejections ?? 0,
    widgetHosts: document.querySelectorAll('[data-satisfaccion-widget-host]').length,
    externalControlsEnabled: !document.querySelector('#during')?.disabled,
  }));
  externalAppUnhandledRejections = unavailableServiceResult.unhandledRejections;
  check('Sistema externo sigue respondiendo durante la caída real de NestJS', externalAppUnhandledRejections === 0 && unavailableServiceResult.widgetHosts === 0 && unavailableServiceResult.externalControlsEnabled);
} finally {
  if (browser) await browser.close().catch(() => {});
  await stopProcess(demo);
  await stopProcess(webProcess);
  await stopProcess(apiProcess);
  try {
    if (db) {
      const [identity] = await db.$queryRaw`SELECT current_database() AS database, current_user AS role`;
      if (identity?.database !== temporaryDatabase || identity.role !== 'upea_dev') {
        throw new Error('Cleanup target rejected; no database was dropped.');
      }
      if (systemId) await db.$transaction(async (tx) => {
        await tx.evaluationHistory.deleteMany({ where: { evaluation: { is: { systemId } } } });
        if (integrationId) await tx.widgetSession.deleteMany({ where: { integrationId } });
        await tx.widgetObligation.deleteMany({ where: { systemId } });
        await tx.widgetInteraction.deleteMany({ where: { systemId } });
        await tx.satisfactionEvaluation.deleteMany({ where: { systemId } });
        if (integrationId) await tx.user.deleteMany({ where: { integrationId, externalUserId } });
        await tx.widgetConfiguration.deleteMany({ where: { systemId } });
        if (integrationId) {
          await tx.auditLog.deleteMany({ where: { entityId: integrationId } });
          await tx.integration.deleteMany({ where: { id: integrationId, systemId } });
        }
        await tx.auditLog.deleteMany({ where: { entityId: systemId } });
        await tx.system.deleteMany({ where: { id: systemId, code: systemCode } });
      });
      if (qaAdminId) await db.adminUser.deleteMany({ where: { id: qaAdminId, email: qaEmail } });
      if (roleCreatedByHarness) await db.role.deleteMany({ where: { name: 'admin', administrators: { none: {} } } });
      if (systemId) {
        const remaining = await db.system.count({ where: { id: systemId, code: systemCode } });
        check('Temporary browser fixtures cleaned', remaining === 0);
      }
      await db.$disconnect();
      db = undefined;
    }
  } finally {
    if (db) await db.$disconnect().catch(() => {});
    if (temporaryDatabaseCreated) {
      execFileSync('docker', [
        'exec', 'proyectoservice-postgres-1', 'psql', '-U', 'upea_dev', '-d', 'postgres',
        '-v', 'ON_ERROR_STOP=1', '-c', `DROP DATABASE "${temporaryDatabase}" WITH (FORCE)`,
      ], { stdio: 'ignore', windowsHide: true });
      const remaining = execFileSync('docker', [
        'exec', 'proyectoservice-postgres-1', 'psql', '-U', 'upea_dev', '-d', 'postgres',
        '-Atc', `SELECT count(*) FROM pg_database WHERE datname = '${temporaryDatabase}'`,
      ], { encoding: 'utf8', windowsHide: true }).trim();
      check('Temporary PostgreSQL database removed', remaining === '0');
    }
  }
}

const failed = checks.filter((item) => !item.ok);
if (failed.length) process.exitCode = 1;
