import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: {
    action?: string;
    entity?: string;
    page?: number;
    limit?: number;
    cursor?: string;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

    const where = {
      ...(query.action && { action: query.action }),
      ...(query.entity && { entity: query.entity }),
    };

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        select: {
          id: true,
          adminId: true,
          action: true,
          entity: true,
          entityId: true,
          description: true,
          metadata: true,
          createdAt: true,
          admin: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...(query.cursor
          ? { cursor: { id: query.cursor }, skip: 1, take: limit + 1 }
          : { skip: (page - 1) * limit, take: limit }),
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    const hasMore = query.cursor
      ? logs.length > limit
      : page * limit < total;
    if (query.cursor && logs.length > limit) logs.pop();
    return {
      data: logs,
      nextCursor: hasMore ? logs.at(-1)?.id ?? null : null,
      hasMore,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const log = await this.prisma.auditLog.findUnique({
      where: { id },
      include: {
        admin: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });
    if (!log) throw new NotFoundException('Registro de auditoría no encontrado');
    return log;
  }
}
