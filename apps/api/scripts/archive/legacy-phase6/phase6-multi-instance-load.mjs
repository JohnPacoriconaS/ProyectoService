import { performance } from 'node:perf_hooks';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';

const databaseUrl = process.env.ADMIN_BOOTSTRAP_DATABASE_URL;
const expectedHost = '127.0.0.1';
if (process.env.NODE_ENV !== 'test' || !process.argv.includes('--confirm-test-db') || !databaseUrl) {
  throw new Error('Require NODE_ENV=test, the isolated test URL, and --confirm-test-db.');
}

const parsed = new URL(databaseUrl);
if (
  !['postgres:', 'postgresql:'].includes(parsed.protocol) ||
  ![expectedHost, 'localhost', '::1'].includes(parsed.hostname) ||
  parsed.port !== '55432' ||
  decodeURIComponent(parsed.pathname.slice(1)) !== 'upea_test' ||
  decodeURIComponent(parsed.username) !== 'upea_test'
) {
  throw new Error('Load validation is restricted to local PostgreSQL upea_test and role upea_test.');
}

const targets = ['http://127.0.0.1:3011', 'http://127.0.0.1:3012'];
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
const percentile = (values, fraction) => {
  const sorted = [...values].sort((a, b) => a - b);
  return Number((sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * fraction) - 1)] ?? 0).toFixed(2));
};

try {
  const [identity] = await prisma.$queryRaw`
    SELECT current_database() AS database, current_user AS role, inet_server_port() AS port
  `;
  if (identity?.database !== 'upea_test' || identity.role !== 'upea_test' || identity.port !== 5432) {
    throw new Error('Database identity did not match the isolated local test target.');
  }

  const levels = [10, 25, 50, 100, 250];
  const results = [];
  for (const [index, concurrency] of levels.entries()) {
    const forwardedAddress = `198.51.100.${20 + index}`;
    const started = performance.now();
    const responses = await Promise.all(Array.from({ length: concurrency }, async (_, requestIndex) => {
      const target = targets[requestIndex % targets.length];
      const requestStarted = performance.now();
      try {
        const response = await fetch(`${target}/widget-config`, {
          headers: { 'X-Forwarded-For': forwardedAddress },
          signal: AbortSignal.timeout(10_000),
        });
        await response.arrayBuffer();
        return { status: response.status, elapsedMs: performance.now() - requestStarted, instance: requestIndex % 2 };
      } catch (error) {
        return { status: 0, elapsedMs: performance.now() - requestStarted, instance: requestIndex % 2, error: error?.constructor?.name ?? 'UnknownError' };
      }
    }));
    const elapsedMs = performance.now() - started;
    const statuses = Object.fromEntries([...new Set(responses.map(({ status }) => status))]
      .sort((a, b) => a - b)
      .map((status) => [String(status), responses.filter((item) => item.status === status).length]));
    const perInstance = targets.map((_, instance) => Object.fromEntries([...new Set(responses.filter((item) => item.instance === instance).map(({ status }) => status))]
      .sort((a, b) => a - b)
      .map((status) => [String(status), responses.filter((item) => item.instance === instance && item.status === status).length])));
    results.push({
      concurrency,
      requests: responses.length,
      statuses,
      perInstance,
      errors: responses.filter(({ status }) => status === 0).length,
      http5xx: responses.filter(({ status }) => status >= 500).length,
      http429: responses.filter(({ status }) => status === 429).length,
      http409: responses.filter(({ status }) => status === 409).length,
      p50Ms: percentile(responses.map(({ elapsedMs }) => elapsedMs), 0.5),
      p95Ms: percentile(responses.map(({ elapsedMs }) => elapsedMs), 0.95),
      p99Ms: responses.length >= 100 ? percentile(responses.map(({ elapsedMs }) => elapsedMs), 0.99) : null,
      rps: Number((responses.length / (elapsedMs / 1000)).toFixed(2)),
      elapsedMs: Number(elapsedMs.toFixed(2)),
    });
  }

  const finalLevel = results.at(-1);
  if (finalLevel.http5xx || finalLevel.errors || !finalLevel.perInstance.every((counts) => counts['200'] > 0 && counts['429'] > 0)) {
    throw new Error('The final load level did not demonstrate healthy, shared rate limiting on both instances.');
  }
  console.log(`PHASE6_RESULT=${JSON.stringify({ database: 'upea_test', redis: 'local-authenticated', targets: targets.length, results })}`);
} finally {
  await prisma.$disconnect();
}
