import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';

const EXPECTED_DATABASE = 'upea_test';
const EXPECTED_ROLE = 'upea_test';
const origin = 'http://127.0.0.1:4174';
const apiUrl = (process.env.DEMO_API_URL || 'http://127.0.0.1:3001').replace(/\/+$/, '');
const confirmationPresent = process.argv.includes('--confirm-test-db');
const databaseUrl = process.env.ADMIN_BOOTSTRAP_DATABASE_URL;
if (process.env.NODE_ENV !== 'test' || !confirmationPresent || !databaseUrl) {
  throw new Error('Require NODE_ENV=test, the isolated test URL, and --confirm-test-db.');
}
const parsed = new URL(databaseUrl);
if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') throw new Error('Test target must be PostgreSQL.');
if (!['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname) || parsed.port !== '55432') throw new Error('Test target must be local PostgreSQL on port 55432.');
if (decodeURIComponent(parsed.pathname.slice(1)) !== EXPECTED_DATABASE || decodeURIComponent(parsed.username) !== EXPECTED_ROLE) {
  throw new Error('Test target must be exactly upea_test with the restricted upea_test role.');
}
const api = new URL(apiUrl);
if (api.protocol !== 'https:' && !['127.0.0.1', 'localhost', '::1'].includes(api.hostname)) throw new Error('Remote demo API must use HTTPS.');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
const fixtures = [];
const keys = {};
let demo;
let cleaning = false;

async function deactivateFixtures() {
  if (cleaning) return;
  cleaning = true;
  const systemIds = fixtures.map(({ systemId }) => systemId);
  const integrationIds = fixtures.map(({ integrationId }) => integrationId);
  if (!systemIds.length || !integrationIds.length) return;
  await prisma.$transaction(async (tx) => {
    await tx.evaluationHistory.deleteMany({ where: { evaluation: { is: { systemId: { in: systemIds } } } } });
    await tx.widgetInteraction.deleteMany({ where: { systemId: { in: systemIds } } });
    await tx.satisfactionEvaluation.deleteMany({ where: { systemId: { in: systemIds } } });
    await tx.student.deleteMany({ where: { integrationId: { in: integrationIds } } });
    await tx.widgetConfiguration.deleteMany({ where: { systemId: { in: systemIds } } });
    await tx.integration.deleteMany({ where: { id: { in: integrationIds } } });
    await tx.system.deleteMany({ where: { id: { in: systemIds } } });
  });
}

try {
  await prisma.$connect();
  const [identity] = await prisma.$queryRaw`SELECT current_database() AS database, current_user AS role`;
  if (identity?.database !== EXPECTED_DATABASE || identity.role !== EXPECTED_ROLE) throw new Error('Connected database identity does not match the test target.');

  const suffix = randomBytes(4).toString('hex').toUpperCase();
  for (const trigger of ['LOGIN', 'LOGOUT', 'DURING', 'MANUAL']) {
    const systemCode = `WID${trigger}${suffix}`;
    const integrationKey = `sat_${randomBytes(32).toString('hex')}`;
    const created = await prisma.$transaction(async (tx) => {
      const system = await tx.system.create({ data: { name: `Widget SDK test ${trigger}`, code: systemCode, active: true } });
      const integration = await tx.integration.create({
        data: {
          systemId: system.id,
          apiKeyHash: createHash('sha256').update(integrationKey).digest('hex'),
          allowedOrigins: [origin],
          active: true,
        },
      });
      await tx.widgetConfiguration.create({
        data: {
          systemId: system.id,
          triggerMoments: [trigger],
          frequencyValue: 1,
          frequencyUnit: 'DAY',
          promptDelayMinutes: 0,
          promptDelaySeconds: 0,
          allowSkip: true,
          allowComments: true,
          active: true,
        },
      });
      return { systemId: system.id, integrationId: integration.id, systemCode };
    });
    fixtures.push({ ...created, trigger });
    keys[trigger] = { apiKey: integrationKey, integrationId: created.integrationId };
  }

  const health = await fetch(`${apiUrl}/widget-config`, { cache: 'no-store' });
  if (!health.ok) throw new Error('NestJS widget-config endpoint is not reachable.');
  const demoPort = Number(process.env.DEMO_PORT || 4174);
  demo = spawn(process.execPath, [resolve(process.cwd(), '../widget/demo/server.mjs')], {
    cwd: resolve(process.cwd(), '../widget'),
    env: {
      ...process.env,
      DEMO_API_URL: apiUrl,
      DEMO_PORT: String(demoPort),
      DEMO_INTEGRATION_KEYS: JSON.stringify(keys),
    },
    stdio: 'inherit',
  });
  demo.on('error', () => { process.exitCode = 1; });
  process.stdout.write(`Isolated widget test fixtures ready in ${EXPECTED_DATABASE}.\n`);
  for (const fixture of fixtures) process.stdout.write(`${fixture.trigger}: system=${fixture.systemId}; integration=${fixture.integrationId}; code=${fixture.systemCode}\n`);
  process.stdout.write(`Open ${origin}/?scenario=LOGIN|LOGOUT|DURING|MANUAL in Chrome. Press Ctrl+C to deactivate these test systems.\n`);
  await new Promise((resolveExit) => {
    const stop = () => demo?.kill();
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    demo.once('exit', resolveExit);
  });
} catch (error) {
  process.exitCode = 1;
  process.stderr.write('Widget demo setup failed; the error details were suppressed to protect connection data.\n');
} finally {
  try { await deactivateFixtures(); } catch { process.exitCode = 1; }
  if (demo && demo.exitCode === null) demo.kill();
  await prisma.$disconnect();
}
