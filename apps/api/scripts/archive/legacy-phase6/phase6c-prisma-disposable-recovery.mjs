import { execFileSync, spawn } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';
import { Client } from 'pg';
import Redis from 'ioredis';
import { parse } from 'dotenv';

const apiDir = resolve(import.meta.dirname, '..');
const rootDir = resolve(apiDir, '../..');
const apiEnv = parse(await readFile(resolve(apiDir, '.env.test.local')));
const dockerEnv = parse(await readFile(resolve(rootDir, 'docker.env.local')));
const sourceUrl = new URL(apiEnv.ADMIN_BOOTSTRAP_DATABASE_URL ?? '');
if (!['localhost', '127.0.0.1', '::1'].includes(sourceUrl.hostname) || sourceUrl.port !== '55432' || decodeURIComponent(sourceUrl.pathname.slice(1)) !== 'upea_test' || decodeURIComponent(sourceUrl.username) !== 'upea_test' || apiEnv.ADMIN_BOOTSTRAP_DATABASE_URL === apiEnv.DATABASE_URL) throw new Error('Schema source rejected.');
if (!dockerEnv.POSTGRES_PASSWORD || !dockerEnv.REDIS_PASSWORD) throw new Error('Local Compose credentials unavailable.');

const source = new Client({ connectionString: apiEnv.ADMIN_BOOTSTRAP_DATABASE_URL, connectionTimeoutMillis: 3000 });
await source.connect();
const sourceIdentity = (await source.query('select current_database() database, current_user role, inet_server_port() port')).rows[0];
await source.end();
if (sourceIdentity.database !== 'upea_test' || sourceIdentity.role !== 'upea_test' || sourceIdentity.port !== 5432) throw new Error('Schema source identity rejected.');

const [pgImage] = execFileSync('docker', ['inspect', '--format', '{{.Config.Image}}', 'proyectoservice-postgres-1'], { encoding: 'utf8' }).trim().split(/\r?\n/);
const [redisImage] = execFileSync('docker', ['inspect', '--format', '{{.Config.Image}}', 'proyectoservice-redis-1'], { encoding: 'utf8' }).trim().split(/\r?\n/);
const runId = randomBytes(6).toString('hex');
const label = `phase6c-${runId}`;
const resources = {
  network: `p6c-net-${runId}`,
  pgContainer: `p6c-pg-${runId}`,
  pgVolume: `p6c-pg-vol-${runId}`,
  redisContainer: `p6c-redis-${runId}`,
  redisVolume: `p6c-redis-vol-${runId}`,
};
const pgPort = 55433;
const redisPort = 56380;
const apiPort = 3016;
const pgPassword = randomBytes(32).toString('base64url');
const redisPassword = randomBytes(32).toString('base64url');
const integrationKey = `sat_${randomBytes(32).toString('hex')}`;
const fixtureSystemId = randomUUID();
const fixtureSystemCode = `P6C${runId.toUpperCase()}`;
const fixtureStudentCode = `P6C-STUDENT-${runId}`;
const fixture = { systemId: fixtureSystemId, integrationId: randomUUID(), apiKeyHash: createHash('sha256').update(integrationKey).digest('hex') };
const owned = { network: false, pgVolume: false, redisVolume: false, pgContainer: false, redisContainer: false };
let pgDown = false;
let redisDown = false;
let apiProcess;
let pgClient;
let prisma;
let redisClient;

function docker(args, options = {}) { return execFileSync('docker', args, { encoding: 'utf8', windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], ...options }).trim(); }
function hasDockerObject(kind, name) { try { docker([kind, 'inspect', name]); return true; } catch { return false; } }
function assert(condition, labelText) { if (!condition) throw new Error(`Failed check: ${labelText}`); console.log(`PASS ${labelText}`); }
async function assertPortFree(port) { await new Promise((resolveListen, reject) => { const server = createServer(); server.once('error', reject); server.listen(port, '127.0.0.1', () => server.close(resolveListen)); }); }
async function waitFor(predicate, labelText, attempts = 90, delayMs = 300) { for (let i = 0; i < attempts; i++) { try { if (await predicate()) return; } catch {} await new Promise((resolveWait) => setTimeout(resolveWait, delayMs)); } throw new Error(`${labelText} timed out.`); }
function connectPg() { return new Client({ host: '127.0.0.1', port: pgPort, user: 'p6c', password: pgPassword, database: 'p6c_test', connectionTimeoutMillis: 1000, query_timeout: 3000 }); }
function startApi() {
  const env = { ...process.env, ...apiEnv, NODE_ENV: 'test', DATABASE_URL: `postgresql://p6c:${encodeURIComponent(pgPassword)}@127.0.0.1:${pgPort}/p6c_test`, HOST: '127.0.0.1', PORT: String(apiPort), TRUST_PROXY: 'loopback', ADMIN_WEB_ORIGINS: `http://127.0.0.1:${apiPort}`, JWT_SECRET: randomBytes(48).toString('base64url'), CSRF_SECRET: randomBytes(32).toString('base64url'), REDIS_URL: `redis://:${encodeURIComponent(redisPassword)}@127.0.0.1:${redisPort}` };
  return spawn(process.execPath, ['dist/main.js'], { cwd: apiDir, env, stdio: 'ignore' });
}
async function request(path, method = 'GET', options = {}) {
  return fetch(`http://127.0.0.1:${apiPort}${path}`, { method, headers: options.headers, ...(options.body ? { body: JSON.stringify(options.body) } : {}), signal: AbortSignal.timeout(options.timeout ?? 10_000) });
}

try {
  for (const [kind, name] of [['network', resources.network], ['volume', resources.pgVolume], ['volume', resources.redisVolume], ['container', resources.pgContainer], ['container', resources.redisContainer]]) if (hasDockerObject(kind, name)) throw new Error(`Refusing to reuse ${name}.`);
  await Promise.all([pgPort, redisPort, apiPort].map(assertPortFree));
  docker(['network', 'create', '--label', `codex.phase6c=${label}`, resources.network]); owned.network = true;
  docker(['volume', 'create', '--label', `codex.phase6c=${label}`, resources.pgVolume]); owned.pgVolume = true;
  docker(['volume', 'create', '--label', `codex.phase6c=${label}`, resources.redisVolume]); owned.redisVolume = true;
  docker(['run', '--detach', '--name', resources.pgContainer, '--label', `codex.phase6c=${label}`, '--network', resources.network, '--publish', `127.0.0.1:${pgPort}:5432`, '--mount', `type=volume,source=${resources.pgVolume},target=/var/lib/postgresql/data`, '--env', 'POSTGRES_USER=p6c', '--env', `POSTGRES_PASSWORD=${pgPassword}`, '--env', 'POSTGRES_DB=p6c_test', pgImage]); owned.pgContainer = true;
  docker(['run', '--detach', '--name', resources.redisContainer, '--label', `codex.phase6c=${label}`, '--network', resources.network, '--publish', `127.0.0.1:${redisPort}:6379`, '--mount', `type=volume,source=${resources.redisVolume},target=/data`, redisImage, 'redis-server', '--appendonly', 'yes', '--requirepass', redisPassword]); owned.redisContainer = true;

  await waitFor(async () => { const c = connectPg(); await c.connect(); await c.end(); return true; }, 'empty disposable PostgreSQL');
  const dump = execFileSync('docker', ['exec', '--env', `PGPASSWORD=${dockerEnv.POSTGRES_PASSWORD}`, 'proyectoservice-postgres-1', 'pg_dump', '-U', 'upea_test', '-d', 'upea_test', '--schema-only', '--no-owner', '--no-privileges', '--schema=public'], { encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
  assert(dump.includes('CREATE TABLE') && dump.includes('AdminUser') && dump.includes('SatisfactionEvaluation') && !dump.includes('INSERT INTO'), 'schema-only dump contains application DDL and no data inserts');
  // A fresh PostgreSQL database already has its default public schema. Skip only
  // that no-op schema header; every table/type/index/constraint DDL is restored.
  const restoreDump = dump.split(/\r?\n/).filter((line) => !/^CREATE SCHEMA public;$/i.test(line.trim()) && !/^COMMENT ON SCHEMA public IS /i.test(line.trim())).join('\n');
  const restore = spawn('docker', ['exec', '-i', '--env', `PGPASSWORD=${pgPassword}`, resources.pgContainer, 'psql', '-U', 'p6c', '-d', 'p6c_test', '-v', 'ON_ERROR_STOP=1'], { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
  let restoreError = '';
  restore.stderr.setEncoding('utf8'); restore.stderr.on('data', (chunk) => { restoreError += chunk; });
  restore.stdin.end(restoreDump);
  const restoreStatus = await new Promise((resolveExit, reject) => { restore.once('error', reject); restore.once('exit', (code) => resolveExit(code)); });
  if (restoreStatus !== 0) throw new Error(`Disposable schema restore failed (${restoreStatus}): ${restoreError.slice(-1000)}`);
  pgClient = connectPg(); pgClient.on('error', () => undefined); await pgClient.connect();
  const disposableIdentity = (await pgClient.query('select current_database() database, current_user role, inet_server_port() port')).rows[0];
  assert(disposableIdentity.database === 'p6c_test' && disposableIdentity.role === 'p6c' && disposableIdentity.port === 5432, 'restored PostgreSQL identity is exclusively disposable');
  const schemaCounts = await pgClient.query(`select (select count(*) from information_schema.tables where table_schema='public')::int tables, (select count(*) from pg_indexes where schemaname='public')::int indexes, (select count(*) from information_schema.table_constraints where constraint_schema='public' and constraint_type='FOREIGN KEY')::int foreign_keys, (select count(*) from pg_type where typtype='e')::int enums`);
  assert(schemaCounts.rows[0].tables > 10 && schemaCounts.rows[0].indexes > 10 && schemaCounts.rows[0].foreign_keys > 5 && schemaCounts.rows[0].enums > 0, 'application tables, indexes, foreign keys and enums restored');
  console.log(`SCHEMA_REFERENCE ${JSON.stringify(schemaCounts.rows[0])}`);

  await pgClient.query('INSERT INTO "System" (id,name,code,active) VALUES ($1,$2,$3,true)', [fixture.systemId, 'Fase 6C disposable recovery', fixtureSystemCode]);
  await pgClient.query('INSERT INTO "Integration" (id,"systemId","apiKeyHash","allowedOrigins",active) VALUES ($1,$2,$3,ARRAY[]::text[],true)', [fixture.integrationId, fixture.systemId, fixture.apiKeyHash]);
  await pgClient.query('INSERT INTO "WidgetConfiguration" (id,"systemId","triggerMoments","frequencyValue","frequencyUnit","promptDelayMinutes","promptDelaySeconds","allowSkip","allowComments","active","createdAt","updatedAt") VALUES ($1,$2,ARRAY[\'MANUAL\']::"TriggerMoment"[],1,\'DAY\',0,0,true,true,true,now(),now())', [randomUUID(), fixture.systemId]);

  redisClient = new Redis(`redis://:${encodeURIComponent(redisPassword)}@127.0.0.1:${redisPort}`, { connectTimeout: 1000, commandTimeout: 1000, maxRetriesPerRequest: 1, retryStrategy: () => 200 });
  redisClient.on('error', () => undefined);
  await waitFor(async () => (await redisClient.ping()) === 'PONG', 'disposable Redis readiness');
  apiProcess = startApi();
  await waitFor(async () => { if (apiProcess.exitCode !== null) throw new Error('NestJS exited during startup.'); const r = await request('/widget-config', 'GET', { timeout: 1000 }); return r.status === 200; }, 'NestJS boot with restored schema');
  assert(true, 'NestJS starts with Prisma connected to restored PostgreSQL schema');

  const tokenResponse = await request('/integrations/token', 'POST', { headers: { 'x-api-key': integrationKey, 'content-type': 'application/json' }, body: { institutionalCode: fixtureStudentCode } });
  const tokenBody = await tokenResponse.json();
  assert(tokenResponse.status === 201 && typeof tokenBody.accessToken === 'string', 'real HTTP writes student through Nest/Prisma');
  const studentToken = tokenBody.accessToken;
  const eligibility = await request('/evaluations/eligibility?trigger=MANUAL', 'GET', { headers: { Authorization: `Bearer ${studentToken}` } });
  assert(eligibility.status === 200 && (await eligibility.json()).eligible === true, 'real HTTP read queries restored application schema');
  const submitted = await request('/evaluations/submit', 'POST', { headers: { Authorization: `Bearer ${studentToken}`, 'content-type': 'application/json' }, body: { rating: 5, trigger: 'MANUAL', sessionId: `p6c-${runId}` } });
  assert(submitted.status === 201, 'real HTTP evaluation write succeeds before outage');
  prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: `postgresql://p6c:${encodeURIComponent(pgPassword)}@127.0.0.1:${pgPort}/p6c_test` }) });
  const identity = await prisma.$queryRaw`SELECT current_database() AS database, current_user AS role`;
  assert(identity[0]?.database === 'p6c_test' && identity[0]?.role === 'p6c', 'Prisma reference connection targets disposable PostgreSQL');
  let beforeOutage = await prisma.evaluationHistory.count({ where: { evaluation: { is: { systemId: fixture.systemId } } } });
  assert(beforeOutage === 1, 'Prisma confirms pre-outage HTTP write persisted');
  await pgClient.end(); pgClient = undefined;

  docker(['stop', resources.pgContainer]); pgDown = true;
  let outageStatus = 'network-error';
  try { const response = await request('/evaluations/history', 'GET', { headers: { Authorization: `Bearer ${studentToken}` }, timeout: 8000 }); outageStatus = String(response.status); await response.arrayBuffer(); } catch {}
  console.log(`OUTAGE_HTTP status=${outageStatus}`);
  assert(outageStatus !== '200', 'Nest/Prisma route fails while disposable PostgreSQL is unavailable');
  docker(['start', resources.pgContainer]); pgDown = false;

  let recoveredWithoutRestart = false;
  try {
    await waitFor(async () => {
      const response = await request('/evaluations/history', 'GET', { headers: { Authorization: `Bearer ${studentToken}` }, timeout: 4000 });
      if (response.status !== 200) return false;
      const body = await response.json();
      return body.data?.length === 1;
    }, 'Nest/Prisma recovery without process restart', 40, 500);
    recoveredWithoutRestart = true;
  } catch {}
  if (!recoveredWithoutRestart) {
    if (apiProcess.exitCode === null) { apiProcess.kill('SIGTERM'); await new Promise((resolveExit) => apiProcess.once('exit', resolveExit)); }
    apiProcess = startApi();
    await waitFor(async () => { if (apiProcess.exitCode !== null) throw new Error('Restarted NestJS exited.'); const response = await request('/evaluations/history', 'GET', { headers: { Authorization: `Bearer ${studentToken}` }, timeout: 4000 }); if (response.status !== 200) return false; const body = await response.json(); return body.data?.length === 1; }, 'Nest/Prisma recovery after Nest restart', 60, 500);
  }
  console.log(`RECOVERY_MODE ${recoveredWithoutRestart ? 'automatic Prisma pool reconnection; Nest process unchanged' : 'Nest process restart required after PostgreSQL outage'}`);
  assert(true, 'pre-outage persisted row remains readable after PostgreSQL recovery');
  const secondTokenResponse = await request('/integrations/token', 'POST', { headers: { 'x-api-key': integrationKey, 'content-type': 'application/json' }, body: { institutionalCode: `${fixtureStudentCode}-AFTER` } });
  const secondTokenBody = await secondTokenResponse.json();
  assert(secondTokenResponse.status === 201, 'post-recovery HTTP write succeeds through Nest/Prisma');
  const secondSubmit = await request('/evaluations/submit', 'POST', { headers: { Authorization: `Bearer ${secondTokenBody.accessToken}`, 'content-type': 'application/json' }, body: { rating: 4, trigger: 'MANUAL', sessionId: `p6c-after-${runId}` } });
  assert(secondSubmit.status === 201, 'post-recovery evaluation writes through Nest/Prisma');
  const finalHistoryCount = await prisma.evaluationHistory.count({ where: { evaluation: { is: { systemId: fixture.systemId } } } });
  assert(finalHistoryCount === 2, 'Prisma verifies both pre-outage and post-recovery writes persisted');
  console.log(`PRISMA_RECOVERY ${JSON.stringify({ outageHttp: outageStatus, recoveredWithoutRestart, persistedBefore: beforeOutage, persistedAfter: finalHistoryCount, schema: schemaCounts.rows[0] })}`);
} finally {
  if (apiProcess && apiProcess.exitCode === null) { apiProcess.kill('SIGTERM'); await new Promise((resolveExit) => apiProcess.once('exit', resolveExit)); }
  if (prisma) await prisma.$disconnect().catch(() => undefined);
  if (redisClient) redisClient.disconnect();
  if (pgClient) await pgClient.end().catch(() => undefined);
  if (owned.pgContainer && pgDown) { try { docker(['start', resources.pgContainer]); } catch {} }
  if (owned.redisContainer && redisDown) { try { docker(['start', resources.redisContainer]); } catch {} }
  for (const [resource, kind] of [[resources.pgContainer, 'pgContainer'], [resources.redisContainer, 'redisContainer']]) if (owned[kind]) {
    try { const owner = JSON.parse(docker(['inspect', '--format', '{{json .Config.Labels}}', resource]))['codex.phase6c']; if (owner === label) docker(['rm', '--force', resource]); } catch {}
  }
  for (const [resource, kind] of [[resources.pgVolume, 'pgVolume'], [resources.redisVolume, 'redisVolume']]) if (owned[kind]) {
    try { const owner = JSON.parse(docker(['volume', 'inspect', '--format', '{{json .Labels}}', resource]))['codex.phase6c']; if (owner === label) docker(['volume', 'rm', resource]); } catch {}
  }
  if (owned.network) { try { const owner = JSON.parse(docker(['network', 'inspect', '--format', '{{json .Labels}}', resources.network]))['codex.phase6c']; if (owner === label) docker(['network', 'rm', resources.network]); } catch {} }
  const leftovers = [['container', resources.pgContainer, owned.pgContainer], ['container', resources.redisContainer, owned.redisContainer], ['volume', resources.pgVolume, owned.pgVolume], ['volume', resources.redisVolume, owned.redisVolume], ['network', resources.network, owned.network]].filter(([kind, name, wasOwned]) => wasOwned && hasDockerObject(kind, name));
  if (leftovers.length) throw new Error(`Disposable cleanup incomplete: ${leftovers.map(([, name]) => name).join(', ')}`);
}
