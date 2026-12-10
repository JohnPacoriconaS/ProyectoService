import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { AdminTokenValidationService } from '../src/admin-auth/admin-token-validation.service.js';

const activeAdmin = {
  id: 'admin-id',
  fullName: 'Admin User',
  email: 'admin@example.test',
  role: { name: 'ADMIN' },
};

function createService(payload: unknown = { sub: activeAdmin.id, tokenType: 'ADMIN' }, admin = activeAdmin) {
  const jwt = { verifyAsync: vi.fn().mockResolvedValue(payload) };
  const prisma = { adminUser: { findFirst: vi.fn().mockResolvedValue(admin) } };
  return {
    service: new AdminTokenValidationService(jwt as never, prisma as never),
    jwt,
    prisma,
  };
}

describe('AdminTokenValidationService', () => {
  it('validates admin JWT with the established audience and algorithm', async () => {
    const fixture = createService();
    await expect(fixture.service.validateAccessToken('valid-jwt')).resolves.toEqual(activeAdmin);
    expect(fixture.jwt.verifyAsync).toHaveBeenCalledWith('valid-jwt', {
      audience: 'admin',
      algorithms: ['HS256'],
    });
    expect(fixture.prisma.adminUser.findFirst).toHaveBeenCalledWith({
      where: { id: activeAdmin.id, active: true },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: { select: { name: true } },
      },
    });
  });

  it('rejects invalid and expired tokens', async () => {
    const fixture = createService();
    fixture.jwt.verifyAsync.mockRejectedValue(new Error('jwt expired'));
    await expect(fixture.service.validateAccessToken('expired-jwt')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(fixture.prisma.adminUser.findFirst).not.toHaveBeenCalled();
  });

  it('rejects widget claims and missing administrator subject', async () => {
    const widget = createService({
      sub: 'user-id',
      integrationId: 'integration-id',
      systemId: 'system-id',
      jti: 'widget-session-jti',
      scope: 'widget:read widget:write',
    });
    await expect(widget.service.validateAccessToken('widget-jwt')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(widget.prisma.adminUser.findFirst).not.toHaveBeenCalled();

    const noSubject = createService({ tokenType: 'ADMIN' });
    await expect(noSubject.service.validateAccessToken('bad-claims')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an inactive or missing administrator', async () => {
    const fixture = createService({ sub: activeAdmin.id, tokenType: 'ADMIN' }, null);
    await expect(fixture.service.validateAccessToken('inactive-admin-jwt')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an active account whose role is outside the current admin role catalog', async () => {
    const viewer = createService(
      { sub: activeAdmin.id, tokenType: 'ADMIN' },
      { ...activeAdmin, role: { name: 'viewer' } },
    );
    await expect(viewer.service.validateAccessToken('viewer-jwt')).rejects.toBeInstanceOf(ForbiddenException);
  });
});
