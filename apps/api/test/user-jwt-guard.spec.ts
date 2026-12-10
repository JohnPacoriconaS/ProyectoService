import { UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { UserJwtGuard } from '../src/auth/guards/user-jwt.guard.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

function makeContext(request: Record<string, unknown>) {
  return { switchToHttp: () => ({ getRequest: () => request }) } as never;
}

const claims = {
  sub: 'user-id',
  integrationId: 'integration-id',
  systemId: 'system-id',
  jti: 'session-id',
  scope: 'widget:read widget:write',
};

describe('UserJwtGuard', () => {
  it('validates the scoped claims, active integration, and persisted non-revoked session', async () => {
    const verifyAsync = vi.fn().mockResolvedValue(claims);
    const userFindFirst = vi.fn().mockResolvedValue({
      id: 'user-id', integrationId: 'integration-id', integration: { systemId: 'system-id' },
    });
    const sessionFindFirst = vi.fn().mockResolvedValue({ id: 'session-record-id' });
    const guard = new UserJwtGuard(
      { verifyAsync } as never,
      { user: { findFirst: userFindFirst }, widgetSession: { findFirst: sessionFindFirst } } as unknown as PrismaService,
    );
    const request: Record<string, any> = {
      method: 'GET', headers: { authorization: 'Bearer valid-test-token' },
    };

    await expect(guard.canActivate(makeContext(request))).resolves.toBe(true);
    expect(verifyAsync).toHaveBeenCalledWith('valid-test-token', {
      audience: 'satisfaccion-widget', issuer: 'proyectoservice', algorithms: ['HS256'],
    });
    expect(sessionFindFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        jti: 'session-id', userId: 'user-id', integrationId: 'integration-id',
        revokedAt: null,
      }),
    }));
    expect(userFindFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: 'user-id', integrationId: 'integration-id', active: true }),
    }));
    expect(request.user).toEqual({ id: 'user-id', integrationId: 'integration-id', systemId: 'system-id' });
  });

  it('rejects missing/revoked sessions and requires write scope for mutating HTTP methods', async () => {
    const sessionFindFirst = vi.fn().mockResolvedValue(null);
    const userFindFirst = vi.fn().mockResolvedValue({ id: 'user-id' });
    const guard = new UserJwtGuard(
      { verifyAsync: vi.fn().mockResolvedValue(claims) } as never,
      { user: { findFirst: userFindFirst }, widgetSession: { findFirst: sessionFindFirst } } as unknown as PrismaService,
    );
    await expect(guard.canActivate(makeContext({
      method: 'GET', headers: { authorization: 'Bearer valid-test-token' },
    }))).rejects.toBeInstanceOf(UnauthorizedException);

    const readOnlyGuard = new UserJwtGuard(
      { verifyAsync: vi.fn().mockResolvedValue({ ...claims, scope: 'widget:read' }) } as never,
      { user: { findFirst: userFindFirst }, widgetSession: { findFirst: vi.fn().mockResolvedValue({ id: 's' }) } } as unknown as PrismaService,
    );
    await expect(readOnlyGuard.canActivate(makeContext({
      method: 'POST', headers: { authorization: 'Bearer read-only-token' },
    }))).rejects.toBeInstanceOf(UnauthorizedException);
  });
});