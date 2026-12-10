import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';
import { AuditService } from '../dist/audit/audit.service.js';
import { IntegrationsService } from '../dist/integrations/integrations.service.js';
import { ReportsService } from '../dist/reports/reports.service.js';
import { SystemsService } from '../dist/systems/systems.service.js';

const execFileAsync = promisify(execFile);
const expectedDatabase = 'upea_test';
const expectedRole = 'upea_test';
const apiUrl = (process.env.PERF_API_URL || 'http://127.0.0.1:3001').replace(/\/+$/, '');
const databaseUrl = process.env.ADMIN_BOOTSTRAP_DATABASE_URL;
if (process.env.NODE_ENV !== 'test' || !process.argv.includes('--confirm-test-db') || !databaseUrl) {
  throw new Error('Require NODE_ENV=test, the isolated test URL, and --confirm-test-db.');
}
const parsedDatabaseUrl = new URL(databaseUrl);
if (
  !['postgres:', 'postgresql:'].includes(parsedDatabaseUrl.protocol) ||
  !['127.0.0.1', 'localhost', '::1'].includes(parsedDatabaseUrl.hostname) ||
  parsedDatabaseUrl.port !== '55432' ||
  decodeURIComponent(parsedDatabaseUrl.pathname.slice(1)) !== expectedDatabase ||
  decodeURIComponent(parsedDatabaseUrl.username) !== expectedRole
) {
  throw new Error('Performance runs are restricted to local PostgreSQL upea_test and role upea_test.');
}
const nestPid = Number(process.env.PERF_NEST_PID);
if (!Number.isSafeInteger(nestPid) || nestPid <= 0) {
  throw new Error('Run through the local benchmark wrapper so NestJS resources can be measured.');
}
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
const fixture = { systemId: undefined, integrationId: undefined, systemCode: undefined };
const ownedCodes = [];
let cleanupCompleted = false;
const durations = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const percentile = (fraction) => sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * fraction) - 1)] ?? 0;
  return {
    requests: sorted.length,
    p50Ms: Number(percentile(0.5).toFixed(2)),
    p95Ms: Number(percentile(0.95).toFixed(2)),
    p99Ms: sorted.length >= 100 ? Number(percentile(0.99).toFixed(2)) : null,
    maxMs: Number((sorted.at(-1) ?? 0).toFixed(2)),
  };
};

function countStatuses(results) {
  return Object.fromEntries(
    [...new Set(results.map(({ status }) => status))]
      .sort((a, b) => a - b)
      .map((status) => [String(status), results.filter((result) => result.status === status).length]),
  );
}

function countErrorMessages(results) {
  return Object.fromEntries(
    [...new Set(results.map(({ errorMessage }) => errorMessage).filter(Boolean))]
      .map((message) => [message, results.filter((result) => result.errorMessage === message).length]),
  );
}

async function cleanup() {
  if (!fixture.systemId) return { systemRemoved: true, studentsRemoved: 0 };
  const [identity] = await prisma.$queryRaw`SELECT current_database() AS database, current_user AS role`;
  if (identity?.database !== expectedDatabase || identity.role !== expectedRole) {
    throw new Error('Refusing benchmark cleanup outside the isolated test identity.');
  }
  const ownedSystems = await prisma.system.findMany({
    where: { id: fixture.systemId, code: fixture.systemCode },
    select: { id: true },
  });
  const ownedIntegrations = fixture.integrationId ? await prisma.integration.findMany({
    where: { id: fixture.integrationId, systemId: fixture.systemId },
    select: { id: true },
  }) : [];
  if (ownedSystems.length !== 1 || (fixture.integrationId && ownedIntegrations.length !== 1)) {
    throw new Error('Refusing benchmark cleanup because the exact owned fixture relation changed.');
  }
  const students = fixture.integrationId ? await prisma.student.findMany({
    where: { integrationId: fixture.integrationId, institutionalCode: { in: ownedCodes } },
    select: { id: true, institutionalCode: true },
  }) : [];
  if (students.some(({ institutionalCode }) => !ownedCodes.includes(institutionalCode))) {
    throw new Error('Refusing cleanup for an unowned student record.');
  }
  const studentIds = students.map(({ id }) => id);
  await prisma.$transaction(async (tx) => {
    if (studentIds.length) {
      await tx.evaluationHistory.deleteMany({ where: { evaluation: { is: { studentId: { in: studentIds } } } } });
      await tx.widgetInteraction.deleteMany({ where: { studentId: { in: studentIds } } });
      await tx.satisfactionEvaluation.deleteMany({ where: { studentId: { in: studentIds } } });
      await tx.student.deleteMany({
        where: { id: { in: studentIds }, integrationId: fixture.integrationId, institutionalCode: { in: ownedCodes } },
      });
    }
    await tx.widgetConfiguration.deleteMany({ where: { systemId: fixture.systemId } });
    if (fixture.integrationId) await tx.integration.deleteMany({ where: { id: fixture.integrationId, systemId: fixture.systemId } });
    await tx.system.deleteMany({ where: { id: fixture.systemId, code: fixture.systemCode } });
  });
  const [remaining] = await prisma.system.findMany({
    where: { id: fixture.systemId, code: fixture.systemCode },
    select: { id: true },
    take: 1,
  });
  const remainingStudents = fixture.integrationId ? await prisma.student.count({
    where: { integrationId: fixture.integrationId, institutionalCode: { in: ownedCodes } },
  }) : 0;
  if (remaining || remainingStudents !== 0) throw new Error('Benchmark fixture cleanup verification failed.');
  return { systemRemoved: !remaining, studentsRemoved: studentIds.length, ownedStudentCodesRemaining: remainingStudents };
}

async function timeRequest(url, init) {
  const start = performance.now();
  const response = await fetch(url, init);
  const body = await response.text();
  let errorMessage;
  if (!response.ok) {
    try {
      const parsed = JSON.parse(body);
      if (typeof parsed.message === 'string') errorMessage = parsed.message.slice(0, 160);
      else if (Array.isArray(parsed.message)) errorMessage = 'Validation error';
    } catch { errorMessage = 'Non-JSON HTTP error'; }
  }
  return { status: response.status, durationMs: performance.now() - start, errorMessage };
}

async function runConcurrentBatch(name, values, operation) {
  const start = performance.now();
  const results = await Promise.all(values.map((value, index) => operation(value, index)));
  const wallTimeMs = Math.max(performance.now() - start, 1);
  return {
    name,
    ...durations(results.map(({ durationMs }) => durationMs)),
    statusCounts: countStatuses(results),
    errorMessageCounts: countErrorMessages(results),
    httpErrors: results.filter(({ status }) => status >= 400).length,
    requestsPerSecond: Number((results.length / (wallTimeMs / 1000)).toFixed(2)),
    wallTimeMs: Number(wallTimeMs.toFixed(2)),
  };
}

async function readServiceBenchmark(name, service, query) {
  const samples = [];
  for (let index = 0; index < 20; index += 1) {
    const start = performance.now();
    await service.findAll(query);
    samples.push(performance.now() - start);
  }
  return { name, ...durations(samples), requestsPerSecond: Number((samples.length / (samples.reduce((a, b) => a + b, 0) / 1000)).toFixed(2)) };
}

async function sampleServices() {
  if (process.platform !== 'win32') return null;
  const psCommand = `$p=Get-Process -Id ${nestPid} -ErrorAction SilentlyContinue; if ($p) { [PSCustomObject]@{ cpuSeconds=$p.CPU; rssBytes=$p.WorkingSet64 } | ConvertTo-Json -Compress }`;
  const [{ stdout: processOutput }, { stdout: dockerOutput }] = await Promise.all([
    execFileAsync('powershell.exe', ['-NoProfile', '-Command', psCommand], { windowsHide: true }).catch(() => ({ stdout: '' })),
    execFileAsync('docker.exe', ['stats', '--no-stream', '--format', '{{.Name}}|{{.CPUPerc}}|{{.MemUsage}}'], { windowsHide: true }).catch(() => ({ stdout: '' })),
  ]);
  let nest = null;
  try {
    const value = JSON.parse(processOutput.trim());
    if (Number.isFinite(value.cpuSeconds) && Number.isFinite(value.rssBytes)) {
      nest = { cpuSeconds: value.cpuSeconds, rssBytes: value.rssBytes };
    }
  } catch { /* process can exit while the sampler runs */ }
  const containers = [];
  for (const line of dockerOutput.split(/\r?\n/)) {
    const [name, cpuText, memoryText] = line.split('|');
    if (!name || !/^proyectoservice-(postgres|redis)-/i.test(name)) continue;
    const memoryMatch = memoryText?.match(/^\s*([\d.]+)\s*(B|KiB|MiB|GiB|kB|MB|GB)/i);
    if (!memoryMatch) continue;
    const unit = memoryMatch[2].toLowerCase();
    const factor = unit === 'b' ? 1 : unit === 'kib' ? 1024 : unit === 'mib' ? 1024 ** 2 : unit === 'gib' ? 1024 ** 3 : unit === 'kb' ? 1000 : unit === 'mb' ? 1000 ** 2 : 1000 ** 3;
    containers.push({
      name,
      cpuPercent: Number.parseFloat(cpuText ?? '') || 0,
      memoryBytes: Number.parseFloat(memoryMatch[1]) * factor,
    });
  }
  return { nest, containers };
}

const resourceSamples = [];
let samplerBusy = false;
let sampler;

try {
  await prisma.$connect();
  const [identity] = await prisma.$queryRaw`SELECT current_database() AS database, current_user AS role`;
  if (identity?.database !== expectedDatabase || identity.role !== expectedRole) {
    throw new Error('Connected database identity does not match the isolated test target.');
  }

  const suffix = randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase();
  fixture.systemCode = `P5QA${suffix}`;
  const existingCode = await prisma.system.findUnique({ where: { code: fixture.systemCode }, select: { id: true } });
  if (existingCode) throw new Error('Generated benchmark fixture code already exists; no writes were performed.');
  const apiKey = `sat_${randomBytes(32).toString('hex')}`;
  const system = await prisma.system.create({
    data: { name: `Phase 5 benchmark ${suffix}`, code: fixture.systemCode, active: true },
    select: { id: true },
  });
  fixture.systemId = system.id;
  const integration = await prisma.integration.create({
    data: {
      systemId: fixture.systemId,
      apiKeyHash: createHash('sha256').update(apiKey).digest('hex'),
      allowedOrigins: ['http://127.0.0.1:4174'],
      active: true,
    },
    select: { id: true },
  });
  fixture.integrationId = integration.id;
  await prisma.widgetConfiguration.create({
    data: {
      systemId: fixture.systemId,
      triggerMoments: ['MANUAL'],
      frequencyValue: 1,
      frequencyUnit: 'MONTH',
      promptDelayMinutes: 0,
      promptDelaySeconds: 0,
      allowSkip: true,
      allowComments: true,
      active: true,
    },
  });
  process.stdout.write(`Benchmark fixture: code=${fixture.systemCode}; systemId=${fixture.systemId}; integrationId=${fixture.integrationId}\n`);

  const concurrencyLevels = [10, 50, 100, 250];
  const writeCount = concurrencyLevels.reduce((sum, level) => sum + level, 0);
  const studentCount = writeCount + 1;
  const institutionalCodes = Array.from({ length: studentCount }, (_, index) => `p5${suffix}${index.toString(36)}`);
  const existingStudents = await prisma.student.count({ where: { institutionalCode: { in: institutionalCodes } } });
  if (existingStudents !== 0) throw new Error('Generated benchmark student codes already exist; no student writes were performed.');
  ownedCodes.push(...institutionalCodes);

  const tokenSamples = [];
  const students = [];
  const tokenStart = performance.now();
  for (const institutionalCode of institutionalCodes) {
    const start = performance.now();
    const response = await fetch(`${apiUrl}/integrations/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
      body: JSON.stringify({ institutionalCode }),
      cache: 'no-store',
    });
    const durationMs = performance.now() - start;
    tokenSamples.push({ status: response.status, durationMs });
    if (!response.ok) {
      await response.arrayBuffer();
      throw new Error(`Student-token provisioning stopped at HTTP ${response.status}; credentials are suppressed.`);
    }
    const body = await response.json();
    if (typeof body.accessToken !== 'string') throw new Error('Token response did not contain an access token.');
    students.push({ token: body.accessToken, institutionalCode });
  }
  const tokenWallTimeMs = Math.max(performance.now() - tokenStart, 1);
  const tokenIssuance = {
    ...durations(tokenSamples.map(({ durationMs }) => durationMs)),
    statusCounts: countStatuses(tokenSamples),
    httpErrors: tokenSamples.filter(({ status }) => status >= 400).length,
    requestsPerSecond: Number((tokenSamples.length / (tokenWallTimeMs / 1000)).toFixed(2)),
    wallTimeMs: Number(tokenWallTimeMs.toFixed(2)),
  };

  const beforeSample = await sampleServices();
  if (beforeSample) resourceSamples.push(beforeSample);
  sampler = setInterval(() => {
    if (samplerBusy) return;
    samplerBusy = true;
    void sampleServices().then((sample) => { if (sample) resourceSamples.push(sample); }).finally(() => { samplerBusy = false; });
  }, 1000);

  const httpResults = [];
  for (const concurrency of concurrencyLevels) {
    const readBatch = students.slice(0, concurrency);
    httpResults.push(await runConcurrentBatch(`GET /evaluations/configuration (${concurrency})`, readBatch, (student) =>
      timeRequest(`${apiUrl}/evaluations/configuration`, { headers: { Authorization: `Bearer ${student.token}` }, cache: 'no-store' })));
    httpResults.push(await runConcurrentBatch(`GET /evaluations/eligibility (${concurrency})`, readBatch, (student) =>
      timeRequest(`${apiUrl}/evaluations/eligibility?trigger=MANUAL`, { headers: { Authorization: `Bearer ${student.token}` }, cache: 'no-store' })));
  }

  const writeResults = [];
  let writeOffset = 0;
  for (const concurrency of concurrencyLevels) {
    const eligibleBatch = students.slice(writeOffset, writeOffset + concurrency);
    writeOffset += concurrency;
    writeResults.push(await runConcurrentBatch(`POST /evaluations/submit (${concurrency}, independent eligible students)`, eligibleBatch, (student) =>
      timeRequest(`${apiUrl}/evaluations/submit`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${student.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: 5, trigger: 'MANUAL', sessionId: `phase5-${randomUUID()}` }),
      })));
  }

  const duplicateStudent = students.at(-1);
  const duplicateResults = await runConcurrentBatch('POST /evaluations/submit (10 requests, same identity/session)',
    Array.from({ length: 10 }, () => duplicateStudent),
    (student) => timeRequest(`${apiUrl}/evaluations/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${student.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: 4, trigger: 'MANUAL', sessionId: 'phase5-duplicate-same-session' }),
    }));

  const databaseResults = await Promise.all([
    readServiceBenchmark('SystemsService.findAll (offset page 1, limit 20)', new SystemsService(prisma), { page: 1, limit: 20 }),
    readServiceBenchmark('IntegrationsService.findAll (offset page 1, limit 20)', new IntegrationsService(prisma), { page: 1, limit: 20 }),
    readServiceBenchmark('AuditService.findAll (offset page 1, limit 20)', new AuditService(prisma), { page: 1, limit: 20 }),
  ]);
  const reports = new ReportsService(prisma, { emit: () => undefined });
  const reportResults = [];
  for (const [name, operation] of [
    ['overview aggregates', () => reports.overview()],
    ['system aggregate report', () => reports.systemsReport()],
    ['rating distribution aggregate', () => reports.ratingsReport()],
    ['custom date/system report aggregate', () => reports.customReport({})],
  ]) {
    const samples = [];
    for (let index = 0; index < 20; index += 1) {
      const start = performance.now();
      await operation();
      samples.push(performance.now() - start);
    }
    reportResults.push({ name, ...durations(samples), requestsPerSecond: Number((samples.length / (samples.reduce((a, b) => a + b, 0) / 1000)).toFixed(2)) });
  }

  if (sampler) clearInterval(sampler);
  sampler = undefined;
  if (samplerBusy) await new Promise((resolve) => setTimeout(resolve, 100));
  const afterSample = await sampleServices();
  if (afterSample) resourceSamples.push(afterSample);
  const nestSamples = resourceSamples.flatMap(({ nest }) => nest ? [nest] : []);
  const serviceSamples = resourceSamples.flatMap(({ containers }) => containers);
  const serviceSummary = (name) => {
    const samples = serviceSamples.filter((sample) => sample.name.toLowerCase().startsWith(`proyectoservice-${name}-`));
    return samples.length ? {
      samples: samples.length,
      cpuPercentAverage: Number((samples.reduce((sum, sample) => sum + sample.cpuPercent, 0) / samples.length).toFixed(2)),
      cpuPercentMax: Number(Math.max(...samples.map((sample) => sample.cpuPercent)).toFixed(2)),
      memoryUsedMaxMb: Number((Math.max(...samples.map((sample) => sample.memoryBytes)) / 1024 / 1024).toFixed(2)),
    } : null;
  };

  const cleanupResult = await cleanup();
  cleanupCompleted = true;
  process.stdout.write(`PHASE5_RESULT=${JSON.stringify({
    database: identity.database,
    role: identity.role,
    baseline: 'Current code and current local test dataset; no previous version was identified for an A/B comparison.',
    fixture: { systemCode: fixture.systemCode, systemId: fixture.systemId, integrationId: fixture.integrationId, uniqueStudentCount: students.length },
    tokenIssuance,
    concurrentReads: httpResults,
    independentEligibleWrites: writeResults,
    sameIdentityDuplicateProtection: duplicateResults,
    databaseServiceReads: databaseResults,
    reportServiceAggregates: reportResults,
    cleanup: cleanupResult,
    serviceResources: {
      nest: nestSamples.length ? {
        samples: nestSamples.length,
        cpuSecondsDelta: Number(Math.max(0, nestSamples.at(-1).cpuSeconds - nestSamples[0].cpuSeconds).toFixed(3)),
        rssStartMb: Number((nestSamples[0].rssBytes / 1024 / 1024).toFixed(2)),
        rssMaxMb: Number((Math.max(...nestSamples.map((sample) => sample.rssBytes)) / 1024 / 1024).toFixed(2)),
        rssEndMb: Number((nestSamples.at(-1).rssBytes / 1024 / 1024).toFixed(2)),
      } : null,
      postgres: serviceSummary('postgres'),
      redis: serviceSummary('redis'),
      note: 'Nest CPU/RSS sampled from its Windows process. PostgreSQL/Redis are Docker stats snapshots sampled about once per second; service CPU values are instantaneous percentages and memory is maximum observed usage.',
    },
  })}\n`);
} finally {
  if (sampler) clearInterval(sampler);
  try {
    if (!cleanupCompleted) await cleanup();
  } finally {
    await prisma.$disconnect();
  }
}
