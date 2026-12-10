import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type {
  CreateSystemInput,
  UpdateSystemInput,
} from '@satisfaccion/schemas';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SystemsService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureUniqueBaseUrl(tx: any, baseUrl: string, excludeId?: string) {
    const origin = new URL(baseUrl).origin;
    const systems = await tx.system.findMany({
      where: {
        active: true,
        baseUrl: { not: null },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true, baseUrl: true },
    });
    const duplicate = systems.some((system: { baseUrl: string | null }) => {
      if (!system.baseUrl) return false;
      try { return new URL(system.baseUrl).origin === origin; }
      catch { return system.baseUrl === baseUrl; }
    });
    if (duplicate) throw new ConflictException('Ya existe otro sistema activo con ese dominio');
  }

  private handleUniqueConflict(error: unknown): never | void {
    if (!(error instanceof Error) || !('code' in error) || error.code !== 'P2002') return;
    const meta = 'meta' in error ? error.meta : undefined;
    const target = JSON.stringify(meta ?? error.message).toLowerCase();
    if (target.includes('baseurl') || target.includes('system_baseurl_key')) {
      throw new ConflictException('Ya existe otro sistema activo con ese dominio');
    }
    throw new ConflictException('El código del sistema ya existe');
  }

  async findAll(pagination: { page: number; limit: number; q?: string; cursor?: string }) {
    const where = {
      active: true,
      ...(pagination.q
        ? { name: { contains: pagination.q, mode: 'insensitive' as const } }
        : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.system.findMany({
        where,
        select: {
          id: true,
          name: true,
          code: true,
          description: true,
          baseUrl: true,
          active: true,
          createdAt: true,
          integration: {
            select: {
              id: true,
              allowedOrigins: true,
              active: true,
              createdAt: true,
            },
          },
          configuration: {
            select: {
              id: true,
              triggerMoments: true,
              frequencyInterval: true,
              maxEvaluations: true,
              frequencyUnit: true,
              promptDelayMinutes: true,
              promptDelaySeconds: true,
              allowSkip: true,
              allowComments: true,
              obligationEnabled: true,
              warnOnExit: true,
              requireOnReentry: true,
              active: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...(pagination.cursor
          ? { cursor: { id: pagination.cursor }, skip: 1, take: pagination.limit + 1 }
          : { skip: (pagination.page - 1) * pagination.limit, take: pagination.limit }),
      }),
      this.prisma.system.count({ where }),
    ]);
    const hasMore = pagination.cursor
      ? data.length > pagination.limit
      : pagination.page * pagination.limit < total;
    if (pagination.cursor && data.length > pagination.limit) data.pop();
    return {
      data,
      nextCursor: hasMore ? data.at(-1)?.id ?? null : null,
      hasMore,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      },
    };
  }

  async findOne(id: string) {
    const system = await this.prisma.system.findFirst({
      where: { id, active: true },
      include: {
        integration: {
          select: { id: true, allowedOrigins: true, active: true, createdAt: true },
        },
        configuration: true,
      },
    });

    if (!system) {
      throw new NotFoundException('Sistema no encontrado');
    }

    return system;
  }

  async create(data: CreateSystemInput, adminId: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const normalizedData = data.baseUrl
          ? { ...data, baseUrl: new URL(data.baseUrl).origin }
          : data;
        if (normalizedData.baseUrl) await this.ensureUniqueBaseUrl(tx, normalizedData.baseUrl);
        const system = await tx.system.create({
          data: normalizedData,
        });

        await tx.auditLog.create({
          data: {
            adminId,
            action: 'CREATE',
            entity: 'System',
            entityId: system.id,
            description: `Creó el sistema ${system.name}`,
          },
        });

        return system;
      });
    } catch (error) {
      this.handleUniqueConflict(error);
      throw error;
    }
  }

  async update(id: string, data: UpdateSystemInput, adminId: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const current = await tx.system.findUnique({
          where: { id },
          select: {
            id: true,
            active: true,
            integration: { select: { id: true } },
          },
        });
        if (!current?.active) throw new NotFoundException('Sistema no encontrado');

        const normalizedData = data.baseUrl
          ? { ...data, baseUrl: new URL(data.baseUrl).origin }
          : data;
        if (normalizedData.baseUrl) await this.ensureUniqueBaseUrl(tx, normalizedData.baseUrl, id);

        const system = await tx.system.update({
          where: { id },
          data: normalizedData,
        });

        if (normalizedData.baseUrl && current.integration) {
          const allowedOrigin = new URL(normalizedData.baseUrl).origin;
          await tx.integration.update({
            where: { id: current.integration.id },
            data: { allowedOrigins: [allowedOrigin] },
          });
        }

        await tx.auditLog.create({
          data: {
            adminId,
            action: 'UPDATE',
            entity: 'System',
            entityId: system.id,
            description: `Actualizó el sistema ${system.name}`,
          },
        });

        return system;
      });
    } catch (error) {
      this.handleUniqueConflict(error);
      throw error;
    }
  }

  async remove(id: string, adminId: string) {
    await this.findOne(id);

    return this.prisma.$transaction(async (tx) => {
      const system = await tx.system.update({
        where: { id },
        data: {
          active: false,
        },
      });

      await tx.auditLog.create({
        data: {
          adminId,
          action: 'DELETE',
          entity: 'System',
          entityId: system.id,
          description: `Desactivó el sistema ${system.name}`,
        },
      });

      return system;
    });
  }
}
