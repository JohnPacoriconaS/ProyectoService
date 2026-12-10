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
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { isTransactionWriteConflict } from '../prisma/prisma-errors.js';
import { decryptIntegrationApiKey, encryptIntegrationApiKey } from './integration-api-key-crypto.js';
let IntegrationsService = class IntegrationsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(systemId, data, adminId) {
        const system = await this.prisma.system.findUnique({
            where: { id: systemId },
        });
        if (!system) {
            throw new NotFoundException('Sistema universitario no encontrado');
        }
        if (!system.active) {
            throw new ConflictException('No se puede integrar un sistema inactivo');
        }
        const apiKey = `sat_${randomBytes(32).toString('hex')}`;
        const apiKeyHash = createHash('sha256').update(apiKey).digest('hex');
        try {
            const integration = await this.prisma.$transaction(async (tx) => {
                const createdIntegration = await tx.integration.create({
                    data: {
                        systemId,
                        apiKeyHash,
                        apiKeyEncrypted: encryptIntegrationApiKey(apiKey),
                        allowedOrigins: data.allowedOrigins,
                    },
                    select: {
                        id: true,
                        systemId: true,
                        allowedOrigins: true,
                        active: true,
                        createdAt: true,
                    },
                });
                await tx.auditLog.create({
                    data: {
                        adminId,
                        action: 'CREATE',
                        entity: 'Integration',
                        entityId: createdIntegration.id,
                        description: `Creó una integración para ${system.name}`,
                    },
                });
                return createdIntegration;
            });
            return {
                message: 'Integración creada correctamente',
                integration,
                apiKey,
            };
        }
        catch (error) {
            if (error instanceof Error && 'code' in error && error.code === 'P2002') {
                throw new ConflictException('Este sistema ya tiene una integración registrada');
            }
            throw error;
        }
    }
    async findAll(pagination) {
        const where = pagination.q
            ? {
                system: {
                    OR: [
                        { name: { contains: pagination.q, mode: 'insensitive' } },
                        { code: { contains: pagination.q, mode: 'insensitive' } },
                    ],
                },
            }
            : {};
        const [data, total] = await Promise.all([
            this.prisma.integration.findMany({
                where,
                select: {
                    id: true,
                    systemId: true,
                    allowedOrigins: true,
                    active: true,
                    createdAt: true,
                    system: {
                        select: {
                            name: true,
                            code: true,
                        },
                    },
                },
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                ...(pagination.cursor
                    ? { cursor: { id: pagination.cursor }, skip: 1, take: pagination.limit + 1 }
                    : { skip: (pagination.page - 1) * pagination.limit, take: pagination.limit }),
            }),
            this.prisma.integration.count({ where }),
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
    async update(id, data, adminId) {
        const integration = await this.prisma.integration.findUnique({
            where: { id },
            include: {
                system: {
                    select: { name: true },
                },
            },
        });
        if (!integration) {
            throw new NotFoundException('Integración no encontrada');
        }
        const updatedIntegration = await this.prisma.$transaction(async (tx) => {
            const updated = await tx.integration.update({
                where: { id },
                data,
                select: {
                    id: true,
                    systemId: true,
                    allowedOrigins: true,
                    active: true,
                    createdAt: true,
                },
            });
            await tx.auditLog.create({
                data: {
                    adminId,
                    action: 'UPDATE',
                    entity: 'Integration',
                    entityId: integration.id,
                    description: `Actualizó los dominios permitidos de ${integration.system.name}`,
                },
            });
            return updated;
        });
        return {
            message: 'Integración actualizada correctamente',
            integration: updatedIntegration,
        };
    }
    async validateApiKey(apiKey) {
        const apiKeyHash = createHash('sha256').update(apiKey).digest('hex');
        const integration = await this.prisma.integration.findUnique({
            where: { apiKeyHash },
            select: {
                id: true,
                systemId: true,
                active: true,
                allowedOrigins: true,
                system: {
                    select: { id: true, name: true, code: true, active: true },
                },
            },
        });
        if (!integration || !integration.active || !integration.system.active) {
            return null;
        }
        return integration;
    }
    async registerUser(data, integrationId) {
        try {
            return await this.prisma.$transaction(async (tx) => {
                const existing = await tx.user.findUnique({
                    where: {
                        integrationId_externalUserId: {
                            integrationId,
                            externalUserId: data.externalUserId,
                        },
                    },
                    select: { id: true, active: true },
                });
                if (existing && !existing.active) {
                    throw new ConflictException('El usuario está desactivado');
                }
                if (existing) {
                    return tx.user.update({
                        where: { id: existing.id },
                        data: { fullName: data.fullName, email: data.email },
                    });
                }
                return tx.user.create({ data: { ...data, integrationId } });
            }, { isolationLevel: 'Serializable' });
        }
        catch (error) {
            if (isTransactionWriteConflict(error)) {
                throw new ConflictException('El registro del usuario cambió en otra solicitud; vuelve a intentarlo');
            }
            throw error;
        }
    }
    async createWidgetSession(userId, integrationId, jti, expiresAt) {
        return this.prisma.$transaction(async (tx) => {
            const session = await tx.widgetSession.create({
                data: { userId, integrationId, jti, expiresAt },
                select: { id: true },
            });
            await tx.auditLog.create({
                data: {
                    action: 'ISSUE_WIDGET_SESSION',
                    entity: 'Integration',
                    entityId: integrationId,
                    description: 'A widget session was issued through authenticated server-to-server integration.',
                    metadata: { protocol: 'HMAC-SHA256' },
                },
            });
            return session;
        });
    }
    async recordS2sSecurityEvent(integrationId, event) {
        await this.prisma.auditLog.create({
            data: {
                action: 'REJECT_S2S_REQUEST',
                entity: 'Integration',
                entityId: integrationId,
                description: 'A signed server-to-server request was rejected.',
                metadata: { protocol: 'HMAC-SHA256', event },
            },
        });
    }
    async revokeWidgetSessions(integrationId, externalUserId) {
        const user = await this.prisma.user.findUnique({
            where: { integrationId_externalUserId: { integrationId, externalUserId } },
            select: { id: true, integration: { select: { systemId: true } } },
        });
        if (!user) {
            await this.prisma.auditLog.create({
                data: {
                    action: 'REVOKE_WIDGET_SESSION',
                    entity: 'Integration',
                    entityId: integrationId,
                    description: 'A server-to-server logout notification found no active user session.',
                    metadata: { protocol: 'HMAC-SHA256', revokedSessions: 0 },
                },
            });
            return { revokedSessions: 0, obligationPending: false };
        }
        return this.prisma.$transaction(async (tx) => {
            const systemId = user.integration.systemId;
            await tx.$queryRaw `SELECT pg_advisory_xact_lock(hashtextextended(${`${user.id}:${systemId}`}, 0)) IS NULL AS locked`;
            const now = new Date();
            const revoked = await tx.widgetSession.updateMany({
                where: { userId: user.id, integrationId, revokedAt: null, expiresAt: { gt: now } },
                data: { revokedAt: now },
            });
            const configuration = await tx.widgetConfiguration.findUnique({
                where: { systemId },
                select: { obligationEnabled: true, requireOnReentry: true },
            });
            const obligationPending = Boolean(configuration?.obligationEnabled && configuration.requireOnReentry);
            if (obligationPending) {
                await tx.widgetObligation.upsert({
                    where: { userId_systemId: { userId: user.id, systemId } },
                    create: { userId: user.id, systemId, integrationId },
                    update: { resolution: null, resolvedAt: null },
                });
            }
            await tx.auditLog.create({
                data: {
                    action: 'REVOKE_WIDGET_SESSION',
                    entity: 'Integration',
                    entityId: integrationId,
                    description: 'Widget sessions were revoked after an authenticated server-to-server logout notification.',
                    metadata: { protocol: 'HMAC-SHA256', revokedSessions: revoked.count, obligationPending },
                },
            });
            return { revokedSessions: revoked.count, obligationPending };
        });
    }
    async deactivate(id, adminId) {
        const integration = await this.prisma.integration.findUnique({
            where: { id },
            include: {
                system: {
                    select: { name: true },
                },
            },
        });
        if (!integration) {
            throw new NotFoundException('Integración no encontrada');
        }
        if (!integration.active) {
            throw new ConflictException('La integración ya está desactivada');
        }
        return this.prisma.$transaction(async (tx) => {
            const updatedIntegration = await tx.integration.update({
                where: { id },
                data: { active: false },
                select: { id: true, systemId: true, active: true, createdAt: true },
            });
            await tx.auditLog.create({
                data: {
                    adminId,
                    action: 'DELETE',
                    entity: 'Integration',
                    entityId: integration.id,
                    description: `Desactivó la integración de ${integration.system.name}`,
                },
            });
            return updatedIntegration;
        });
    }
    async activate(id, adminId) {
        const integration = await this.prisma.integration.findUnique({
            where: { id },
            include: {
                system: {
                    select: {
                        name: true,
                        active: true,
                    },
                },
            },
        });
        if (!integration) {
            throw new NotFoundException('Integración no encontrada');
        }
        if (!integration.system.active) {
            throw new ConflictException('No se puede activar la integración de un sistema inactivo');
        }
        if (integration.active) {
            throw new ConflictException('La integración ya está activa');
        }
        return this.prisma.$transaction(async (tx) => {
            const updatedIntegration = await tx.integration.update({
                where: { id },
                data: { active: true },
                select: { id: true, systemId: true, active: true, createdAt: true },
            });
            await tx.auditLog.create({
                data: {
                    adminId,
                    action: 'UPDATE',
                    entity: 'Integration',
                    entityId: integration.id,
                    description: `Activó la integración de ${integration.system.name}`,
                },
            });
            return updatedIntegration;
        });
    }
    async rotateApiKey(id, adminId) {
        const integration = await this.prisma.integration.findUnique({
            where: { id },
            include: {
                system: {
                    select: {
                        name: true,
                        active: true,
                    },
                },
            },
        });
        if (!integration) {
            throw new NotFoundException('Integración no encontrada');
        }
        if (!integration.active || !integration.system.active) {
            throw new ConflictException('No se puede renovar la API Key de una integración inactiva');
        }
        const apiKey = `sat_${randomBytes(32).toString('hex')}`;
        const apiKeyHash = createHash('sha256').update(apiKey).digest('hex');
        const apiKeyEncrypted = encryptIntegrationApiKey(apiKey);
        await this.prisma.$transaction(async (tx) => {
            await tx.integration.update({
                where: { id },
                data: { apiKeyHash, apiKeyEncrypted },
            });
            await tx.auditLog.create({
                data: {
                    adminId,
                    action: 'UPDATE',
                    entity: 'Integration',
                    entityId: integration.id,
                    description: `Renovó la API Key de ${integration.system.name}`,
                },
            });
        });
        return {
            message: 'API Key renovada correctamente',
            apiKey,
        };
    }
    async revealApiKey(id, adminId) {
        const integration = await this.prisma.integration.findUnique({
            where: { id },
            select: {
                id: true,
                apiKeyEncrypted: true,
                system: { select: { name: true } },
            },
        });
        if (!integration)
            throw new NotFoundException('Integración no encontrada');
        if (!integration.apiKeyEncrypted) {
            throw new ConflictException('Esta clave anterior no se puede recuperar. Genera una nueva API key para poder verla.');
        }
        const apiKey = decryptIntegrationApiKey(integration.apiKeyEncrypted);
        await this.prisma.auditLog.create({
            data: {
                adminId,
                action: 'VIEW_SECRET',
                entity: 'Integration',
                entityId: integration.id,
                description: `Consultó la API key de la integración de ${integration.system.name}`,
            },
        });
        return { apiKey };
    }
};
IntegrationsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], IntegrationsService);
export { IntegrationsService };
//# sourceMappingURL=integrations.service.js.map