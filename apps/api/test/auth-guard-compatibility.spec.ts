import { UnauthorizedException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import type { Request } from 'express';
import { AdminAuthController } from '../src/admin-auth/admin-auth.controller.js';
import { AdminJwtGuard } from '../src/admin-auth/guards/admin-jwt.guard.js';
import { AdminSessionGuard } from '../src/admin-auth/guards/admin-session.guard.js';
import { UserJwtGuard } from '../src/auth/guards/user-jwt.guard.js';
import { IntegrationApiKeyGuard } from '../src/integrations/guards/integration-api-key.guard.js';
import { IntegrationHmacGuard } from '../src/integrations/guards/integration-hmac.guard.js';
import { SystemsController } from '../src/systems/systems.controller.js';
import { IntegrationsController } from '../src/integrations/integrations.controller.js';
import { EvaluationsController } from '../src/evaluations/evaluations.controller.js';
import { ReportsController } from '../src/reports/reports.controller.js';
import { AuditController } from '../src/audit/audit.controller.js';
import { RealtimeGateway } from '../src/realtime/realtime.gateway.js';

function createContext(request: object) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as never;
}

function methodHandler(target: object, method: string): object {
  return Object.getOwnPropertyDescriptor(target, method)?.value as object;
}

describe('authentication guard compatibility', () => {
  it('keeps the existing /admin-auth/me route Bearer-strict', () => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, methodHandler(AdminAuthController.prototype, 'me')) as unknown[];
    expect(guards).toContain(AdminJwtGuard);
    expect(guards).not.toContain(AdminSessionGuard);
  });

  it('keeps AdminJwtGuard Bearer-only even when an access cookie is present', async () => {
    const tokenValidation = { validateAccessToken: vi.fn() };
    const guard = new AdminJwtGuard(tokenValidation as never);
    await expect(guard.canActivate(createContext({
      headers: {},
      cookies: { satisfaccion_admin_session: 'admin-cookie-jwt' },
    }))).rejects.toBeInstanceOf(UnauthorizedException);
    expect(tokenValidation.validateAccessToken).not.toHaveBeenCalled();
  });

  it('uses cookie-or-Bearer guard only on existing admin routes', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, SystemsController)).toContain(AdminSessionGuard);
    expect(Reflect.getMetadata(GUARDS_METADATA, ReportsController)).toContain(AdminSessionGuard);
    expect(Reflect.getMetadata(GUARDS_METADATA, AuditController)).toContain(AdminSessionGuard);

    const integrationMethods = ['findAll', 'create', 'deactivate', 'activate', 'update', 'rotateApiKey'] as const;
    for (const method of integrationMethods) {
      expect(Reflect.getMetadata(GUARDS_METADATA, methodHandler(IntegrationsController.prototype, method))).toContain(AdminSessionGuard);
    }
    for (const method of ['getAdminHistory', 'updateConfiguration', 'getAdminWidgetConfiguration'] as const) {
      expect(Reflect.getMetadata(GUARDS_METADATA, methodHandler(EvaluationsController.prototype, method))).toContain(AdminSessionGuard);
    }

    for (const method of ['checkEligibility', 'getHistory', 'submitEvaluation', 'registerInteraction', 'getWidgetConfiguration'] as const) {
      const guards = Reflect.getMetadata(GUARDS_METADATA, methodHandler(EvaluationsController.prototype, method)) as unknown[];
      expect(guards).toContain(UserJwtGuard);
      expect(guards).not.toContain(AdminSessionGuard);
    }
    expect(Reflect.getMetadata(GUARDS_METADATA, methodHandler(IntegrationsController.prototype, 'verify'))).toContain(IntegrationApiKeyGuard);
    const tokenGuards = Reflect.getMetadata(GUARDS_METADATA, methodHandler(IntegrationsController.prototype, 'createUserToken')) as unknown[];
    expect(tokenGuards).toContain(IntegrationApiKeyGuard);
    expect(tokenGuards).toContain(IntegrationHmacGuard);
    expect(Reflect.getMetadata(GUARDS_METADATA, methodHandler(IntegrationsController.prototype, 'revokeWidgetSession'))).toContain(IntegrationHmacGuard);
  });

  it('preserves UserJwtGuard Bearer-only authentication', async () => {
    const user = { id: 'user-id', integrationId: 'integration-id', integration: { systemId: 'system-id' } };
    const jwt = { verifyAsync: vi.fn().mockResolvedValue({
      sub: user.id,
      integrationId: user.integrationId,
      systemId: 'system-id',
      jti: 'session-id',
      scope: 'widget:read widget:write',
    }) };
    const prisma = {
      user: { findFirst: vi.fn().mockResolvedValue(user) },
      widgetSession: { findFirst: vi.fn().mockResolvedValue({ id: 'session-row' }) },
    };
    const guard = new UserJwtGuard(jwt as never, prisma as never);
    const request = { headers: { authorization: 'Bearer user-jwt' } } as Request & { user?: unknown };

    await expect(guard.canActivate(createContext(request))).resolves.toBe(true);
    expect(request.user).toEqual({ id: user.id, integrationId: user.integrationId, systemId: 'system-id' });

    const cookieOnlyGuard = new UserJwtGuard(jwt as never, prisma as never);
    await expect(cookieOnlyGuard.canActivate(createContext({ headers: {}, cookies: { satisfaccion_admin_session: 'jwt' } })))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('preserves IntegrationApiKeyGuard behavior', async () => {
    const integration = { id: 'integration-id' };
    const service = { validateApiKey: vi.fn().mockResolvedValue(integration) };
    const guard = new IntegrationApiKeyGuard(service as never);
    const request = { headers: { 'x-api-key': 'integration-key' } } as Request & { integration?: unknown };

    await expect(guard.canActivate(createContext(request))).resolves.toBe(true);
    expect(request.integration).toEqual(integration);
    expect(service.validateApiKey).toHaveBeenCalledWith('integration-key');
    await expect(guard.canActivate(createContext({ headers: {}, cookies: { satisfaccion_admin_session: 'jwt' } })))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('preserves Socket.IO handshake JWT authentication', async () => {
    const jwt = { verifyAsync: vi.fn().mockResolvedValue({ sub: 'admin-id', tokenType: 'ADMIN' }) };
    const prisma = { adminUser: { findFirst: vi.fn().mockResolvedValue({ id: 'admin-id' }) } };
    const gateway = new RealtimeGateway(jwt as never, prisma as never);
    const client = {
      handshake: { auth: { token: 'socket-bearer-jwt-long-enough' } },
      data: {},
      join: vi.fn(),
      disconnect: vi.fn(),
    };

    await gateway.handleConnection(client as never);
    expect(jwt.verifyAsync).toHaveBeenCalledWith('socket-bearer-jwt-long-enough', {
      audience: 'admin', algorithms: ['HS256'],
    });
    expect(client.data.adminId).toBe('admin-id');
    expect(client.join).toHaveBeenCalledWith('admin:dashboard');
    expect(client.disconnect).not.toHaveBeenCalled();
  });
});
