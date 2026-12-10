import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { Client } from 'pg';
import Redis from 'ioredis';
import { parse } from 'dotenv';

const apiDir = resolve(import.meta.dirname, '..');
const rootDir = resolve(apiDir, '../..');
const apiEnv = parse(await readFile(resolve(apiDir, '.env.test.local')));
const dockerEnv = parse(await readFile(resolve(rootDir, 'docker.env.local')));
const testDb = new URL(apiEnv.ADMIN_BOOTSTRAP_DATABASE_URL ?? '');
if (
  !['localhost', '127.0.0.1', '::1'].includes(testDb.hostname) ||
  testDb.port !== '55432' ||
  decodeURIComponent(testDb.pathname.slice(1)) !== 'upea_test' ||
  decodeURIComponent(testDb.username) !== 'upea_test' ||
  apiEnv.ADMIN_BOOTSTRAP_DATABASE_URL === apiEnv.DATABASE_URL
) throw new Error('Only local PostgreSQL upea_test can be used to start the HTTP probe.');

const [pgImage] = execFileSync('docker', ['inspect', '--format', '{{.Config.Image}}', 'proyectoservice-postgres-1'], { encoding: 'utf8' }).trim().split(/\r?\n/);
const [redisImage] = execFileSync('docker', ['inspect', '--format', '{{.Config.Image}}', 'proyectoservice-redis-1'], { encoding: 'utf8' }).trim().split(/\r?\n/);
const runId = randomBytes(6).toString('hex');
const label = `phase6b-${runId}`;
const names = {
  network: `p6b-net-${runId}`,
  pgContainer: `p6b-pg-${runId}`,
  pgVolume: `p6b-pg-vol-${runId}`,
  redisContainer: `p6b-redis-${runId}`,
  redisVolume: `p6b-redis-vol-${runId}`,
};
const pgPort = 55433;
const redisPort = 56380;
const apiPort = 3015;
const pgPassword = randomBytes(32).toString('base64url');
const redisPassword = randomBytes(32).toString('base64url');
const probeValue = randomBytes(16).toString('hex');
const redisKey = `phase6b:recovery:${runId}`;
let apiProcess;
let pgProbe;
let redisClient;
let redisProbe;
let disposablePgWasStopped = false;
let disposableRedisWasStopped = false;
const created = { network: false, pgVolume: false, redisVolume: false, pgContainer: false, redisContainer: false };

function docker(args) {
  return execFileSync('docker', args, { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}
function hasDockerObject(type, name) {
  try { docker([type, 'inspect', name]); return true; } catch { return false; }
}
async function assertPortFree(port) {
  await new Promise((resolveListen, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => server.close(resolveListen));
  });
}
async function waitFor(predicate, labelText, attempts = 60) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    try { if (await predicate()) return; } catch {}
    await new Promise((resolveWait) => setTimeout(resolveWait, 300));
  }
  throw new Error(`${labelText} did not become ready.`);
}
async function connectPg() {
  const client = new Client({ host: '127.0.0.1', port: pgPort, user: 'p6b', password: pgPassword, database: 'p6b_test', connectionTimeoutMillis: 1000, query_timeout: 2000 });
  await client.connect();
  return client;
}
function startApi() {
  const env = {
    ...process.env,
    ...apiEnv,
    NODE_ENV: 'test',
    DATABASE_URL: apiEnv.ADMIN_BOOTSTRAP_DATABASE_URL,
    HOST: '127.0.0.1',
    PORT: String(apiPort),
    TRUST_PROXY: 'loopback',
    ADMIN_WEB_ORIGINS: `http://127.0.0.1:${apiPort}`,
    JWT_SECRET: randomBytes(48).toString('base64url'),
    CSRF_SECRET: randomBytes(32).toString('base64url'),
    REDIS_URL: `redis://:${encodeURIComponent(redisPassword)}@127.0.0.1:${redisPort}`,
  };
  return spawn(process.execPath, ['dist/main.js'], { cwd: apiDir, env, stdio: 'ignore' });
}
function assert(condition, name) {
  if (!condition) throw new Error(`Failed check: ${name}`);
  console.log(`PASS ${name}`);
}

try {
  for (const [kind, name] of [['network', names.network], ['volume', names.pgVolume], ['volume', names.redisVolume], ['container', names.pgContainer], ['container', names.redisContainer]]) {
    if (hasDockerObject(kind, name)) throw new Error(`Refusing to reuse existing disposable resource ${name}.`);
  }
  await Promise.all([pgPort, redisPort, apiPort].map(assertPortFree));

  docker(['network', 'create', '--label', `codex.phase6b=${label}`, names.network]);
  created.network = true;
  docker(['volume', 'create', '--label', `codex.phase6b=${label}`, names.pgVolume]);
  created.pgVolume = true;
  docker(['volume', 'create', '--label', `codex.phase6b=${label}`, names.redisVolume]);
  created.redisVolume = true;
  docker([
    'run', '--detach', '--name', names.pgContainer,
    '--label', `codex.phase6b=${label}`, '--network', names.network,
    '--publish', `127.0.0.1:${pgPort}:5432`,
    '--mount', `type=volume,source=${names.pgVolume},target=/var/lib/postgresql/data`,
    '--env', 'POSTGRES_USER=p6b', '--env', `POSTGRES_PASSWORD=${pgPassword}`, '--env', 'POSTGRES_DB=p6b_test',
    pgImage,
  ]);
  created.pgContainer = true;
  docker([
    'run', '--detach', '--name', names.redisContainer,
    '--label', `codex.phase6b=${label}`, '--network', names.network,
    '--publish', `127.0.0.1:${redisPort}:6379`,
    '--mount', `type=volume,source=${names.redisVolume},target=/data`,
    redisImage, 'redis-server', '--appendonly', 'yes', '--requirepass', redisPassword,
  ]);
  created.redisContainer = true;

  await waitFor(async () => {
    const client = await connectPg();
    await client.end();
    return true;
  }, 'disposable PostgreSQL');
  pgProbe = await connectPg();
  pgProbe.on('error', () => undefined);
  await pgProbe.query('CREATE TABLE phase6b_probe (id text PRIMARY KEY, payload text NOT NULL)');
  await pgProbe.query('INSERT INTO phase6b_probe (id, payload) VALUES ($1, $2)', [runId, probeValue]);
  const [stored] = (await pgProbe.query('SELECT id, payload FROM phase6b_probe WHERE id = $1', [runId])).rows;
  assert(stored?.payload === probeValue, 'isolated PostgreSQL stores its test row');

  redisProbe = new Redis(`redis://:${encodeURIComponent(redisPassword)}@127.0.0.1:${redisPort}`, { connectTimeout: 1000, commandTimeout: 1000, maxRetriesPerRequest: 1, retryStrategy: () => 200 });
  redisProbe.on('error', () => undefined);
  await waitFor(async () => (await redisProbe.ping()) === 'PONG', 'disposable Redis');
  await redisProbe.set(redisKey, probeValue, 'EX', 1800);
  assert((await redisProbe.get(redisKey)) === probeValue, 'isolated Redis stores its test key');

  apiProcess = startApi();
  await waitFor(async () => {
    if (apiProcess.exitCode !== null) throw new Error('NestJS exited.');
    return (await fetch(`http://127.0.0.1:${apiPort}/widget-config`, { signal: AbortSignal.timeout(1000) })).status === 200;
  }, 'NestJS HTTP probe');
  assert(true, 'HTTP probe succeeds while isolated Redis is available');

  docker(['stop', names.redisContainer]);
  disposableRedisWasStopped = true;
  await new Promise((resolveWait) => setTimeout(resolveWait, 700));
  let redisApiStatus = 0;
  try { redisApiStatus = (await fetch(`http://127.0.0.1:${apiPort}/widget-config`, { signal: AbortSignal.timeout(7000) })).status; } catch {}
  assert(redisApiStatus === 503, 'rate limiting fails closed during disposable Redis outage');
  docker(['start', names.redisContainer]);
  disposableRedisWasStopped = false;
  await waitFor(async () => (await redisProbe.ping()) === 'PONG', 'disposable Redis recovery');
  await waitFor(async () => (await fetch(`http://127.0.0.1:${apiPort}/widget-config`, { signal: AbortSignal.timeout(3000) })).status === 200, 'HTTP recovery after Redis returns');
  assert((await redisProbe.get(redisKey)) === probeValue, 'Redis volume preserved data across restart');
  assert(true, 'HTTP throttling recovers after disposable Redis restart');

  docker(['stop', names.pgContainer]);
  disposablePgWasStopped = true;
  let pgFailedDuringOutage = false;
  try { await pgProbe.query('SELECT payload FROM phase6b_probe WHERE id = $1', [runId]); } catch { pgFailedDuringOutage = true; }
  assert(pgFailedDuringOutage, 'disposable PostgreSQL query fails while service is stopped');
  await pgProbe.end().catch(() => undefined);
  pgProbe = undefined;
  docker(['start', names.pgContainer]);
  disposablePgWasStopped = false;
  await waitFor(async () => {
    const client = await connectPg();
    try { const rows = await client.query('SELECT payload FROM phase6b_probe WHERE id = $1', [runId]); return rows.rows[0]?.payload === probeValue; }
    finally { await client.end(); }
  }, 'disposable PostgreSQL recovery');
  assert(true, 'PostgreSQL volume preserved row integrity across restart');

  const apiStatus = apiProcess.exitCode;
  if (apiStatus !== null) throw new Error('NestJS probe exited unexpectedly.');
  console.log('INFO PostgreSQL outage was tested through a direct client against disposable PostgreSQL; NestJS remained configured for upea_test because historical app migrations are incomplete.');
} finally {
  if (apiProcess && apiProcess.exitCode === null) {
    apiProcess.kill('SIGTERM');
    await new Promise((resolveExit) => apiProcess.once('exit', resolveExit));
  }
  if (redisProbe) redisProbe.disconnect();
  if (pgProbe) await pgProbe.end().catch(() => undefined);
  if (created.pgContainer && disposablePgWasStopped) { try { docker(['start', names.pgContainer]); } catch {} }
  if (created.redisContainer && disposableRedisWasStopped) { try { docker(['start', names.redisContainer]); } catch {} }
  for (const name of [names.pgContainer, names.redisContainer]) {
    if (!created[name === names.pgContainer ? 'pgContainer' : 'redisContainer']) continue;
    try {
      const owner = JSON.parse(docker(['inspect', '--format', '{{json .Config.Labels}}', name]))['codex.phase6b'];
      if (owner === label) docker(['rm', '--force', name]);
    } catch {}
  }
  for (const name of [names.pgVolume, names.redisVolume]) {
    const key = name === names.pgVolume ? 'pgVolume' : 'redisVolume';
    if (!created[key]) continue;
    try {
      const owner = JSON.parse(docker(['volume', 'inspect', '--format', '{{json .Labels}}', name]))['codex.phase6b'];
      if (owner === label) docker(['volume', 'rm', name]);
    } catch {}
  }
  if (created.network) {
    try {
      const owner = JSON.parse(docker(['network', 'inspect', '--format', '{{json .Labels}}', names.network]))['codex.phase6b'];
      if (owner === label) docker(['network', 'rm', names.network]);
    } catch {}
  }
  const leftovers = [
    ['container', names.pgContainer, created.pgContainer],
    ['container', names.redisContainer, created.redisContainer],
    ['volume', names.pgVolume, created.pgVolume],
    ['volume', names.redisVolume, created.redisVolume],
    ['network', names.network, created.network],
  ].filter(([type, name, wasCreated]) => wasCreated && hasDockerObject(type, name));
  if (leftovers.length) throw new Error(`Disposable cleanup incomplete: ${leftovers.map(([, name]) => name).join(', ')}`);
}
