import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcrypt';
import { createHash, randomUUID } from 'node:crypto';
import { AdminAuthController } from '../../src/admin-auth/admin-auth.controller.js';
import { AdminAuthService } from '../../src/admin-auth/admin-auth.service.js';
import { AdminSessionController } from '../../src/admin-auth/admin-session.controller.js';
import { AdminTokenValidationService } from '../../src/admin-auth/admin-token-validation.service.js';
import { AdminJwtGuard } from '../../src/admin-auth/guards/admin-jwt.guard.js';
import { AdminSessionGuard } from '../../src/admin-auth/guards/admin-session.guard.js';
import { AdminSessionCookieService } from '../../src/admin-auth/cookies/admin-session-cookie.service.js';
import { CsrfTokenService } from '../../src/admin-auth/csrf/csrf-token.service.js';
import { AdminOriginService } from '../../src/admin-auth/origin/admin-origin.service.js';
import { UserJwtGuard } from '../../src/auth/guards/user-jwt.guard.js';
import { IntegrationApiKeyGuard } from '../../src/integrations/guards/integration-api-key.guard.js';
import { IntegrationHmacGuard } from '../../src/integrations/guards/integration-hmac.guard.js';
import { RedisService } from '../../src/redis/redis.service.js';
import { SystemsController } from '../../src/systems/systems.controller.js';
import { SystemsService } from '../../src/systems/systems.service.js';
import { IntegrationsController } from '../../src/integrations/integrations.controller.js';
import { IntegrationsService } from '../../src/integrations/integrations.service.js';
import { EvaluationsController } from '../../src/evaluations/evaluations.controller.js';
import { EvaluationsService } from '../../src/evaluations/evaluations.service.js';
import { ReportsController } from '../../src/reports/reports.controller.js';
import { ReportsService } from '../../src/reports/reports.service.js';
import { AuditController } from '../../src/audit/audit.controller.js';
import { AuditService } from '../../src/audit/audit.service.js';
import { WidgetConfigController } from '../../src/widget-config/widget-config.controller.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { adminCookieParser } from '../../src/admin-auth/cookies/admin-cookie-parser.js';

export const TEST_ADMIN_ORIGIN = 'http://localhost:5173';
export const TEST_ADMIN_EMAIL = 'admin@example.test';
export const TEST_ADMIN_PASSWORD = 'correct-test-password';
export const TEST_SYSTEM_ID = 'c4e54380-41c4-4fd4-9380-e711c89e0f09';
export const TEST_INTEGRATION_ID = 'ba65a58d-6c75-49f1-a69e-0cf4a1108d42';
const TEST_JWT_SECRET = 'integration-test-jwt-secret-not-used-outside-tests';
const TEST_CSRF_SECRET = Buffer.alloc(32, 0x2a).toString('base64url');

type RefreshRecord = {
  id: string;
  adminId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
  familyExpiresAt: Date;
  createdAt: Date;
  revokedAt: Date | null;
};

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function createAdminHttpTestApp(nodeEnvironment = 'production') {
  const passwordHash = await bcrypt.hash(TEST_ADMIN_PASSWORD, 4);
  let adminActive = true;
  let adminRoleName = 'ADMIN';
  const refreshRecords = new Map<string, RefreshRecord>();
  const admin = {
    id: 'integration-admin-id',
    fullName: 'Integration Admin',
    email: TEST_ADMIN_EMAIL,
    passwordHash,
    active: true,
    role: { name: adminRoleName },
  };
  const prisma = {
    adminUser: {
      findUnique: vi.fn(async ({ where }: { where: { email?: string; id?: string } }) => {
        if (where.email === admin.email && adminActive) return { ...admin, active: true };
        if (where.id === admin.id && adminActive) return { ...admin, active: true };
        return null;
      }),
      findFirst: vi.fn(async ({ where }: { where: { id?: string; active?: boolean } }) =>
        where.id === admin.id && adminActive && where.active !== false
          ? { id: admin.id, fullName: admin.fullName, email: admin.email, role: admin.role }
          : null),
      update: vi.fn(async ({ data }: { data: Partial<typeof admin> }) => {
        Object.assign(admin, data);
        return {
          id: admin.id,
          fullName: admin.fullName,
          email: admin.email,
          role: { name: admin.role.name },
        };
      }),
    },
    adminRefreshToken: {
      findUnique: vi.fn(async ({ where }: { where: { tokenHash: string } }) => {
        const record = refreshRecords.get(where.tokenHash);
        return record ? { ...record, admin: { ...admin, active: adminActive } } : null;
      }),
      deleteMany: vi.fn(async ({ where }: { where: any }) => {
        let count = 0;
        for (const [hash, record] of refreshRecords) {
          if (Object.entries(where).every(([key, value]) => {
            if (
              key === 'tokenHash' &&
              typeof value === 'object' &&
              value !== null &&
              'not' in value
            ) {
              return record.tokenHash !== value.not;
            }
            return record[key as keyof RefreshRecord] === value;
          })) {
            refreshRecords.delete(hash);
            count += 1;
          }
        }
        return { count };
      }),
      updateMany: vi.fn(async ({ where, data }: {
        where: { id: string; revokedAt: null; expiresAt: { gt: Date } };
        data: { revokedAt: Date };
      }) => {
        const record = [...refreshRecords.values()].find((candidate) => candidate.id === where.id);
        if (!record || record.revokedAt !== null || record.expiresAt <= where.expiresAt.gt) return { count: 0 };
        record.revokedAt = data.revokedAt;
        return { count: 1 };
      }),
      create: vi.fn(async ({ data }: { data: Omit<RefreshRecord, 'id' | 'createdAt' | 'revokedAt'> }) => {
        const record: RefreshRecord = {
          ...data,
          id: randomUUID(),
          createdAt: new Date(),
          revokedAt: null,
        };
        refreshRecords.set(record.tokenHash, record);
        return record;
      }),
    },
    user: {
      findFirst: vi.fn(async ({ where }: { where: { id: string; integrationId?: string } }) =>
        where.id === 'integration-user-id'
          ? { id: where.id, integrationId: where.integrationId, integration: { systemId: TEST_SYSTEM_ID } }
          : null),
    },
    widgetSession: {
      findFirst: vi.fn(async ({ where }: { where: { jti: string } }) =>
        where.jti === 'test-widget-session' ? { id: 'test-widget-session-row' } : null),
    },
    integration: {
      findFirst: vi.fn(async ({ where }: { where: { id: string } }) =>
        where.id === TEST_INTEGRATION_ID ? { id: where.id } : null),
    },
    auditLog: {
      create: vi.fn().mockResolvedValue({ id: 'audit-profile-id' }),
    },
    $transaction: vi.fn(async <T>(operation: (transaction: any) => Promise<T>) =>
      operation({
        adminRefreshToken: prismaAdminRefreshTokenRef(),
        adminUser: prismaAdminUserRef(),
        auditLog: prismaAuditLogRef(),
      })),
  };
  // Assigned after the object is initialized so the transaction uses the exact same fake delegates.
  function prismaAdminRefreshTokenRef() {
    return prisma.adminRefreshToken;
  }
  function prismaAdminUserRef() {
    return prisma.adminUser;
  }
  function prismaAuditLogRef() {
    return prisma.auditLog;
  }

  const systems = {
    findAll: vi.fn().mockResolvedValue({ data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } }),
    findOne: vi.fn().mockResolvedValue({ id: TEST_SYSTEM_ID, name: 'Test system' }),
    create: vi.fn().mockResolvedValue({ id: TEST_SYSTEM_ID }),
    update: vi.fn().mockResolvedValue({ id: TEST_SYSTEM_ID }),
    remove: vi.fn().mockResolvedValue({ id: TEST_SYSTEM_ID }),
  };
  const integration = {
    findAll: vi.fn().mockResolvedValue({ data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } }),
    validateApiKey: vi.fn().mockResolvedValue({
      id: TEST_INTEGRATION_ID,
      systemId: TEST_SYSTEM_ID,
      active: true,
      system: { id: TEST_SYSTEM_ID, name: 'Test system', code: 'TEST' },
    }),
    create: vi.fn().mockResolvedValue({ id: TEST_INTEGRATION_ID }),
    deactivate: vi.fn().mockResolvedValue({ id: TEST_INTEGRATION_ID }),
    activate: vi.fn().mockResolvedValue({ id: TEST_INTEGRATION_ID }),
    update: vi.fn().mockResolvedValue({ id: TEST_INTEGRATION_ID }),
    rotateApiKey: vi.fn().mockResolvedValue({ apiKey: 'test-api-key' }),
    registerUser: vi.fn().mockResolvedValue({ id: 'integration-user-id', externalUserId: 'TEST-1' }),
    createWidgetSession: vi.fn().mockResolvedValue({ id: 'test-widget-session-row' }),
    recordS2sSecurityEvent: vi.fn().mockResolvedValue(undefined),
    revokeWidgetSessions: vi.fn().mockResolvedValue({ revokedSessions: 1, obligationPending: false }),
  };
  const evaluations = {
    getAdminHistory: vi.fn().mockResolvedValue({ data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } }),
    updateConfiguration: vi.fn().mockResolvedValue({ configuration: { active: true } }),
    getAdminWidgetConfiguration: vi.fn().mockResolvedValue({ configuration: { active: true } }),
    checkEligibility: vi.fn().mockResolvedValue({ eligible: true }),
    getUserHistory: vi.fn().mockResolvedValue({ data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } }),
    submitEvaluation: vi.fn().mockResolvedValue({ id: 'evaluation-id' }),
    registerInteraction: vi.fn().mockResolvedValue({ ok: true }),
    getWidgetConfiguration: vi.fn().mockResolvedValue({ configuration: { active: true } }),
  };
  const reports = {
    overview: vi.fn().mockResolvedValue({ users: 0, systems: 0, evaluations: 0, averageRating: 0 }),
    systemsReport: vi.fn().mockResolvedValue([]),
    ratingsReport: vi.fn().mockResolvedValue([]),
    customReport: vi.fn().mockResolvedValue({ systems: [] }),
  };
  const audit = {
    findAll: vi.fn().mockResolvedValue({ data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } }),
    findOne: vi.fn().mockResolvedValue({ id: 'audit-id' }),
  };
  const config = {
    getOrThrow: vi.fn((key: string) => {
      if (key === 'CSRF_SECRET') return TEST_CSRF_SECRET;
      if (key === 'ADMIN_WEB_ORIGINS') return TEST_ADMIN_ORIGIN;
      throw new Error(`Missing test config: ${key}`);
    }),
    get: vi.fn((key: string, fallback?: unknown) => {
      if (key === 'NODE_ENV') return nodeEnvironment;
      if (key === 'USER_JWT_TTL_SECONDS') return 300;
      if (key === 'WIDGET_API_URL') return 'https://api.example.test';
      if (key === 'WIDGET_SDK_URL') return 'https://cdn.example.test/widget.js';
      return fallback;
    }),
  };

  const moduleRef = await Test.createTestingModule({
    imports: [JwtModule.register({ secret: TEST_JWT_SECRET })],
    controllers: [
      AdminAuthController,
      AdminSessionController,
      SystemsController,
      IntegrationsController,
      EvaluationsController,
      ReportsController,
      AuditController,
      WidgetConfigController,
    ],
    providers: [
      AdminAuthService,
      AdminTokenValidationService,
      AdminJwtGuard,
      AdminSessionGuard,
      CsrfTokenService,
      AdminSessionCookieService,
      AdminOriginService,
      UserJwtGuard,
      IntegrationApiKeyGuard,
      IntegrationHmacGuard,
      { provide: RedisService, useValue: { client: {
        status: 'ready',
        set: vi.fn().mockResolvedValue('OK'),
        get: vi.fn().mockResolvedValue(null),
        del: vi.fn().mockResolvedValue(1),
        eval: vi.fn().mockResolvedValue(1),
      } } },
      { provide: ConfigService, useValue: config },
      { provide: PrismaService, useValue: prisma },
      { provide: SystemsService, useValue: systems },
      { provide: IntegrationsService, useValue: integration },
      { provide: EvaluationsService, useValue: evaluations },
      { provide: ReportsService, useValue: reports },
      { provide: AuditService, useValue: audit },
    ],
  }).compile();

  const app = moduleRef.createNestApplication({ rawBody: true });
  app.use(adminCookieParser);
  await app.init();

  return {
    app,
    moduleRef,
    prisma,
    services: { systems, integration, evaluations, reports, audit },
    get adminActive() { return adminActive; },
    set adminActive(value: boolean) { adminActive = value; },
    get adminRoleName() { return adminRoleName; },
    set adminRoleName(value: string) {
      adminRoleName = value;
      admin.role.name = value;
    },
    clearDatabase() {
      refreshRecords.clear();
      adminActive = true;
      adminRoleName = 'ADMIN';
      admin.role.name = adminRoleName;
      admin.fullName = 'Integration Admin';
      admin.email = TEST_ADMIN_EMAIL;
      admin.passwordHash = passwordHash;
      vi.clearAllMocks();
    },
    expireRefreshToken(token: string) {
      const record = refreshRecords.get(hashRefreshToken(token));
      if (record) record.expiresAt = new Date(Date.now() - 1000);
    },
    refreshTokenExists(token: string) {
      return refreshRecords.has(hashRefreshToken(token));
    },
    refreshRecordCount() {
      return refreshRecords.size;
    },
  };
}
