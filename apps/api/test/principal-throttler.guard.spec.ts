import { Reflector } from '@nestjs/core';
import type { JwtService } from '@nestjs/jwt';
import type { ThrottlerModuleOptions, ThrottlerStorage } from '@nestjs/throttler';
import { describe, expect, it, vi } from 'vitest';
import { PrincipalThrottlerGuard } from '../src/redis/principal-throttler.guard.js';
import type { IntegrationsService } from '../src/integrations/integrations.service.js';

class TestablePrincipalThrottlerGuard extends PrincipalThrottlerGuard {
  tracker(request: Record<string, unknown>) {
    return this.getTracker(request);
  }
}

function makeGuard(options: { jwt?: ReturnType<typeof vi.fn>; validateApiKey?: ReturnType<typeof vi.fn> } = {}) {
  const jwt = { verifyAsync: options.jwt ?? vi.fn() };
  const integrations = { validateApiKey: options.validateApiKey ?? vi.fn() };
  const throttlerOptions = { throttlers: [{ name: 'default', ttl: 60_000, limit: 120 }] } as ThrottlerModuleOptions;
  const storage = { increment: vi.fn() } as unknown as ThrottlerStorage;
  return {
    guard: new TestablePrincipalThrottlerGuard(
      throttlerOptions, storage, new Reflector(), jwt as unknown as JwtService,
      integrations as unknown as IntegrationsService,
    ),
    jwt,
    integrations,
  };
}

describe('PrincipalThrottlerGuard', () => {
  it('uses the authenticated user subject instead of a shared client IP', async () => {
    const jwt = vi.fn().mockResolvedValue({ sub: 'user-id', integrationId: 'i', systemId: 's' });
    const { guard } = makeGuard({ jwt });

    await expect(guard.tracker({
      originalUrl: '/evaluations/eligibility',
      ip: '10.0.0.8',
      headers: { authorization: 'Bearer test-token' },
    })).resolves.toBe('user:user-id');
    expect(jwt).toHaveBeenCalledWith('test-token', {
      audience: 'satisfaccion-widget', issuer: 'proyectoservice', algorithms: ['HS256'],
    });
  });

  it('uses a verified API-key integration bucket and reuses the validated integration', async () => {
    const integration = { id: 'integration-id', systemId: 'system-id' };
    const validateApiKey = vi.fn().mockResolvedValue(integration);
    const { guard, integrations } = makeGuard({ validateApiKey });
    const request: Record<string, any> = {
      originalUrl: '/integrations/token',
      ip: '10.0.0.8',
      headers: { 'x-api-key': 'private-test-key' },
    };

    await expect(guard.tracker(request)).resolves.toBe('integration:integration-id');
    expect(integrations.validateApiKey).toHaveBeenCalledWith('private-test-key');
    expect(request.integrationKeyChecked).toBe(true);
    expect(request.integration).toBe(integration);
  });

  it('falls back to the address bucket for invalid credentials and no longer exposes anonymous token issuance', async () => {
    const validateApiKey = vi.fn().mockResolvedValue(null);
    const { guard } = makeGuard({ validateApiKey });
    const invalidRequest: Record<string, any> = {
      originalUrl: '/integrations/token', ip: '10.0.0.8', headers: { 'x-api-key': 'invalid' },
    };

    await expect(guard.tracker(invalidRequest)).resolves.toBe('10.0.0.8');
    expect(invalidRequest.integrationKeyChecked).toBe(true);
    expect(invalidRequest.integration).toBeUndefined();
    await expect(guard.tracker({
      originalUrl: '/integrations/550e8400-e29b-41d4-a716-446655440000/widget-token',
      ip: '10.0.0.8', headers: {},
    })).resolves.toBe('10.0.0.8');
  });

  it('keeps invalid user tokens on the address bucket', async () => {
    const { guard } = makeGuard({ jwt: vi.fn().mockRejectedValue(new Error('invalid')) });
    await expect(guard.tracker({
      originalUrl: '/evaluations/submit', ip: '10.0.0.9', headers: { authorization: 'Bearer invalid' },
    })).resolves.toBe('10.0.0.9');
  });
});
