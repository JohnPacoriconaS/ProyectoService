import { describe, expect, it, vi } from 'vitest';
import { IntegrationsService } from '../src/integrations/integrations.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { ConflictException } from '@nestjs/common';

describe('IntegrationsService', () => {
  it('applies the system name/code query to both page data and count', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const count = vi.fn().mockResolvedValue(0);
    const prisma = {
      integration: { findMany, count },
    } as unknown as PrismaService;
    const service = new IntegrationsService(prisma);

    const result = await service.findAll({ page: 2, limit: 10, q: 'Servicio' });

    const expectedWhere = {
      system: {
        OR: [
          { name: { contains: 'Servicio', mode: 'insensitive' } },
          { code: { contains: 'Servicio', mode: 'insensitive' } },
        ],
      },
    };
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expectedWhere,
      skip: 10,
      take: 10,
    }));
    expect(count).toHaveBeenCalledWith({ where: expectedWhere });
    expect(result.pagination).toEqual({ page: 2, limit: 10, total: 0, totalPages: 0 });
  });

  it('uses a stable cursor window and returns the next cursor without changing page metadata', async () => {
    const rows = [
      { id: 'first-id' },
      { id: 'second-id' },
      { id: 'lookahead-id' },
    ];
    const findMany = vi.fn().mockResolvedValue(rows);
    const count = vi.fn().mockResolvedValue(58);
    const prisma = { integration: { findMany, count } } as unknown as PrismaService;
    const service = new IntegrationsService(prisma);

    const result = await service.findAll({ page: 1, limit: 2, cursor: 'cursor-id' });

    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      cursor: { id: 'cursor-id' },
      skip: 1,
      take: 3,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }));
    expect(result.data).toEqual([{ id: 'first-id' }, { id: 'second-id' }]);
    expect(result.nextCursor).toBe('second-id');
    expect(result.hasMore).toBe(true);
    expect(result.pagination).toEqual({ page: 1, limit: 2, total: 58, totalPages: 29 });
  });

  it('validates an API key without fetching its stored hash or unrelated integration columns', async () => {
    const findUnique = vi.fn().mockResolvedValue({
      id: 'integration-id',
      systemId: 'system-id',
      active: true,
      allowedOrigins: ['https://institution.example'],
      system: { id: 'system-id', name: 'Institution', code: 'INST', active: true },
    });
    const service = new IntegrationsService({ integration: { findUnique } } as unknown as PrismaService);

    const result = await service.validateApiKey('private-test-api-key');

    expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { apiKeyHash: expect.any(String) },
      select: {
        id: true, systemId: true, active: true, allowedOrigins: true,
        system: { select: { id: true, name: true, code: true, active: true } },
      },
    }));
    expect(result).not.toHaveProperty('apiKeyHash');
  });

  it('stores widget sessions and their audit event in one transaction without storing the token id in audit data', async () => {
    const sessionCreate = vi.fn().mockResolvedValue({ id: 'session-row-id' });
    const auditCreate = vi.fn().mockResolvedValue({ id: 'audit-row-id' });
    const transaction = vi.fn(async (operation: (tx: unknown) => Promise<unknown>) => operation({
      widgetSession: { create: sessionCreate },
      auditLog: { create: auditCreate },
    }));
    const service = new IntegrationsService({ $transaction: transaction } as unknown as PrismaService);

    await expect(service.createWidgetSession(
      'user-id', 'integration-id', 'sensitive-jti-fixture', new Date('2026-12-08T00:00:00.000Z'),
    )).resolves.toEqual({ id: 'session-row-id' });

    expect(transaction).toHaveBeenCalledOnce();
    expect(sessionCreate).toHaveBeenCalledWith({
      data: { userId: 'user-id', integrationId: 'integration-id', jti: 'sensitive-jti-fixture', expiresAt: new Date('2026-12-08T00:00:00.000Z') },
      select: { id: true },
    });
    const auditData = auditCreate.mock.calls[0]?.[0].data;
    expect(auditData).toMatchObject({
      action: 'ISSUE_WIDGET_SESSION', entity: 'Integration', entityId: 'integration-id',
      metadata: { protocol: 'HMAC-SHA256' },
    });
    expect(JSON.stringify(auditData)).not.toContain('sensitive-jti-fixture');
  });

  it('persists rejected HMAC events without including secrets or request identities', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'audit-row-id' });
    const service = new IntegrationsService({ auditLog: { create } } as unknown as PrismaService);

    await service.recordS2sSecurityEvent('integration-id', 'REPLAY');

    expect(create).toHaveBeenCalledWith({
      data: {
        action: 'REJECT_S2S_REQUEST', entity: 'Integration', entityId: 'integration-id',
        description: expect.any(String), metadata: { protocol: 'HMAC-SHA256', event: 'REPLAY' },
      },
    });
    expect(JSON.stringify(create.mock.calls[0]?.[0])).not.toMatch(/apiKey|signature|externalUserId|token/i);
  });

  it('maps adapter-level serializable user registration conflicts to HTTP 409', async () => {
    const transaction = vi.fn().mockRejectedValue(Object.assign(new Error('adapter conflict'), {
      name: 'DriverAdapterError',
      cause: { kind: 'TransactionWriteConflict', originalCode: '40001' },
    }));
    const service = new IntegrationsService({ $transaction: transaction } as unknown as PrismaService);

    await expect(service.registerUser({ integrationId: 'integration-id', externalUserId: 'QA-1' }, 'integration-id'))
      .rejects.toBeInstanceOf(ConflictException);
  });
});
