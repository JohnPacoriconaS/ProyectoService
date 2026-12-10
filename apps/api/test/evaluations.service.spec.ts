import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { EvaluationTriggerSchema, UpdateWidgetConfigurationSchema } from '@satisfaccion/schemas';
import { EvaluationsService } from '../src/evaluations/evaluations.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

function makeService(options: {
  allowSkip?: boolean;
  maxEvaluations?: number;
  completedCount?: number;
  obligationPending?: boolean;
} = {}) {
  const configuration = {
    active: true,
    triggerMoments: ['LOGIN', 'LOGOUT', 'DURING', 'MANUAL'],
    frequencyInterval: 1,
    maxEvaluations: options.maxEvaluations ?? 1,
    frequencyUnit: 'MONTH',
    obligationEnabled: true,
    requireOnReentry: true,
    allowSkip: options.allowSkip ?? true,
    allowComments: true,
  };
  const transaction = {
    $queryRaw: vi.fn().mockResolvedValue([]),
    widgetConfiguration: { findUnique: vi.fn().mockResolvedValue(configuration) },
    widgetObligation: {
      findUnique: vi.fn().mockResolvedValue(options.obligationPending ? { resolvedAt: null } : null),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    satisfactionEvaluation: { upsert: vi.fn().mockResolvedValue({ id: 'evaluation-id' }) },
    evaluationHistory: { count: vi.fn().mockResolvedValue(options.completedCount ?? 0) },
    widgetInteraction: { create: vi.fn().mockResolvedValue({ id: 'interaction-id' }) },
  };
  const transactionMock = vi.fn(async (callback: (tx: typeof transaction) => unknown) => callback(transaction));
  const prisma = { $transaction: transactionMock } as unknown as PrismaService;
  return {
    service: new EvaluationsService(prisma, { emit: vi.fn() } as never),
    prisma,
    transaction,
    transactionMock,
  };
}

describe('widget triggers and calendar frequency limits', () => {
  it('accepts all configured triggers and yearly frequency settings', () => {
    for (const trigger of ['LOGIN', 'LOGOUT', 'DURING', 'MANUAL']) {
      expect(EvaluationTriggerSchema.parse(trigger)).toBe(trigger);
    }
    expect(EvaluationTriggerSchema.safeParse('AUTOMATIC').success).toBe(false);
    expect(UpdateWidgetConfigurationSchema.parse({
      frequencyInterval: 3,
      frequencyUnit: 'MONTH',
      maxEvaluations: 1,
      obligationEnabled: true,
      requireOnReentry: true,
    })).toMatchObject({ frequencyInterval: 3, frequencyUnit: 'MONTH', maxEvaluations: 1 });
    expect(UpdateWidgetConfigurationSchema.safeParse({
      obligationEnabled: false, requireOnReentry: true,
    }).success).toBe(false);
  });

  it('records an allowed skip without creating a fake evaluation or rolling timestamp', async () => {
    const { service, transaction } = makeService();
    await service.registerInteraction('user-id', 'system-id', {
      action: 'SKIPPED', trigger: 'MANUAL', sessionId: 'session-1',
    });
    expect(transaction.widgetInteraction.create).toHaveBeenCalledWith({
      data: { userId: 'user-id', systemId: 'system-id', action: 'SKIPPED', sessionId: 'session-1' },
    });
    expect(transaction.satisfactionEvaluation.upsert).not.toHaveBeenCalled();
  });

  it('rejects skip when disabled', async () => {
    const { service, transaction } = makeService({ allowSkip: false });
    await expect(service.registerInteraction('user-id', 'system-id', {
      action: 'SKIPPED', trigger: 'LOGIN', sessionId: 'session-1',
    })).rejects.toBeInstanceOf(ConflictException);
    expect(transaction.widgetInteraction.create).not.toHaveBeenCalled();
  });

  it('resolves a pending logout obligation after an allowed skip', async () => {
    const { service, transaction } = makeService({ obligationPending: true, completedCount: 1, maxEvaluations: 1 });
    await service.registerInteraction('user-id', 'system-id', {
      action: 'SKIPPED', trigger: 'LOGIN', sessionId: 'session-2',
    });
    expect(transaction.widgetObligation.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: { resolution: 'SKIPPED', resolvedAt: expect.any(Date) },
    }));
  });

  it('blocks ordinary interactions after the configured maximum', async () => {
    const { service, transaction } = makeService({ maxEvaluations: 2, completedCount: 2 });
    await expect(service.registerInteraction('user-id', 'system-id', {
      action: 'SHOWN', trigger: 'LOGIN', sessionId: 'session-full',
    })).rejects.toBeInstanceOf(ConflictException);
    expect(transaction.widgetInteraction.create).not.toHaveBeenCalled();
  });

  it('allows a required pending evaluation even after reaching the normal quota', async () => {
    const { service, transaction } = makeService({ obligationPending: true, completedCount: 1, maxEvaluations: 1 });
    await service.registerInteraction('user-id', 'system-id', {
      action: 'SHOWN', trigger: 'LOGIN', sessionId: 'session-obligation',
    });
    expect(transaction.widgetInteraction.create).toHaveBeenCalledOnce();
  });

  it('takes the PostgreSQL advisory lock and maps transaction conflicts to HTTP 409', async () => {
    const { service, transaction, transactionMock } = makeService();
    await service.registerInteraction('user-id', 'system-id', {
      action: 'SHOWN', trigger: 'DURING', sessionId: 'session-lock',
    });
    expect(transaction.$queryRaw.mock.calls[0]?.[0].join('')).toContain('pg_advisory_xact_lock');

    transactionMock.mockRejectedValueOnce(Object.assign(new Error('serialization conflict'), { code: 'P2034' }));
    await expect(service.registerInteraction('user-id', 'system-id', {
      action: 'SHOWN', trigger: 'DURING', sessionId: 'session-2',
    })).rejects.toBeInstanceOf(ConflictException);
  });
});