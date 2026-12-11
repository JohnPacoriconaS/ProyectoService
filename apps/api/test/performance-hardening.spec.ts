import { describe, expect, it, vi } from 'vitest';
import {
  AuditQuerySchema,
  AdminEvaluationHistoryQuerySchema,
  SystemsQuerySchema,
} from '@satisfaccion/schemas';
import { SystemsService } from '../src/systems/systems.service.js';
import { AuditService } from '../src/audit/audit.service.js';
import { EvaluationsService } from '../src/evaluations/evaluations.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('bounded and cursor-based administrative reads', () => {
  it('rejects excessive page offsets and malformed cursors', () => {
    expect(SystemsQuerySchema.safeParse({ page: 10_001 }).success).toBe(false);
    expect(AuditQuerySchema.safeParse({ limit: 101 }).success).toBe(false);
    expect(AdminEvaluationHistoryQuerySchema.safeParse({ cursor: 'invalid' }).success).toBe(false);
    expect(SystemsQuerySchema.parse({ cursor: '550e8400-e29b-41d4-a716-446655440000' }).cursor)
      .toBe('550e8400-e29b-41d4-a716-446655440000');
  });

  it('uses a look-ahead row for system cursor pagination', async () => {
    const rows = [{ id: 'first' }, { id: 'second' }, { id: 'extra' }];
    const findMany = vi.fn().mockResolvedValue(rows);
    const count = vi.fn().mockResolvedValue(18);
    const service = new SystemsService({ system: { findMany, count } } as unknown as PrismaService);

    const result = await service.findAll({ page: 1, limit: 2, cursor: 'cursor-id' });

    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      cursor: { id: 'cursor-id' }, skip: 1, take: 3,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }));
    expect(result.data).toEqual([{ id: 'first' }, { id: 'second' }]);
    expect(result.nextCursor).toBe('second');
    expect(result.hasMore).toBe(true);
  });

  it('uses a stable cursor and excludes extra audit rows from the response', async () => {
    const rows = [{ id: 'first', createdAt: new Date(2) }, { id: 'second', createdAt: new Date(1) }, { id: 'extra' }];
    const findMany = vi.fn().mockResolvedValue(rows);
    const count = vi.fn().mockResolvedValue(3);
    const service = new AuditService({ auditLog: { findMany, count } } as unknown as PrismaService);

    const result = await service.findAll({ page: 1, limit: 2, cursor: 'cursor-id' });

    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      cursor: { id: 'cursor-id' }, skip: 1, take: 3,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }));
    expect(result.data.map((row) => row.id)).toEqual(['first', 'second']);
    expect(result.nextCursor).toBe('second');
  });

  it('uses a stable cursor for administrative evaluation history', async () => {
    const rows = [{ id: 'first' }, { id: 'second' }, { id: 'extra' }];
    const findMany = vi.fn().mockResolvedValue(rows);
    const count = vi.fn().mockResolvedValue(4);
    const service = new EvaluationsService({
      evaluationHistory: { findMany, count },
    } as unknown as PrismaService, { emit: vi.fn() } as never);

    const result = await service.getAdminHistory({ page: 1, limit: 2, cursor: 'cursor-id' });

    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      cursor: { id: 'cursor-id' }, skip: 1, take: 3,
      orderBy: [{ answeredAt: 'desc' }, { id: 'desc' }],
      select: expect.objectContaining({
        evaluation: expect.objectContaining({
          select: expect.objectContaining({
            user: { select: { externalUserId: true, fullName: true } },
          }),
        }),
      }),
    }));
    expect(result.data.map((row) => row.id)).toEqual(['first', 'second']);
    expect(result.nextCursor).toBe('second');
  });
});
