var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ConflictException, Injectable, NotFoundException, } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
let SystemsService = class SystemsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async ensureUniqueBaseUrl(tx, baseUrl, excludeId) {
        const origin = new URL(baseUrl).origin;
        const systems = await tx.system.findMany({
            where: {
                active: true,
                baseUrl: { not: null },
                ...(excludeId ? { id: { not: excludeId } } : {}),
            },
            select: { id: true, baseUrl: true },
        });
        const duplicate = systems.some((system) => {
            if (!system.baseUrl)
                return false;
            try {
                return new URL(system.baseUrl).origin === origin;
            }
            catch {
                return system.baseUrl === baseUrl;
            }
        });
        if (duplicate)
            throw new ConflictException('Ya existe otro sistema activo con ese dominio');
    }
    handleUniqueConflict(error) {
        if (!(error instanceof Error) || !('code' in error) || error.code !== 'P2002')
            return;
        const meta = 'meta' in error ? error.meta : undefined;
        const target = JSON.stringify(meta ?? error.message).toLowerCase();
        if (target.includes('baseurl') || target.includes('system_baseurl_key')) {
            throw new ConflictException('Ya existe otro sistema activo con ese dominio');
        }
        throw new ConflictException('El código del sistema ya existe');
    }
    async findAll(pagination) {
        const where = {
            active: true,
            ...(pagination.q
                ? { name: { contains: pagination.q, mode: 'insensitive' } }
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
        if (pagination.cursor && data.length > pagination.limit)
            data.pop();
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
    async findOne(id) {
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
    async create(data, adminId) {
        try {
            return await this.prisma.$transaction(async (tx) => {
                const normalizedData = data.baseUrl
                    ? { ...data, baseUrl: new URL(data.baseUrl).origin }
                    : data;
                if (normalizedData.baseUrl)
                    await this.ensureUniqueBaseUrl(tx, normalizedData.baseUrl);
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
        }
        catch (error) {
            this.handleUniqueConflict(error);
            throw error;
        }
    }
    async update(id, data, adminId) {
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
                if (!current?.active)
                    throw new NotFoundException('Sistema no encontrado');
                const normalizedData = data.baseUrl
                    ? { ...data, baseUrl: new URL(data.baseUrl).origin }
                    : data;
                if (normalizedData.baseUrl)
                    await this.ensureUniqueBaseUrl(tx, normalizedData.baseUrl, id);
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
        }
        catch (error) {
            this.handleUniqueConflict(error);
            throw error;
        }
    }
    async remove(id, adminId) {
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
};
SystemsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], SystemsService);
export { SystemsService };
//# sourceMappingURL=systems.service.js.map