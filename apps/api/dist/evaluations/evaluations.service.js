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
import { isTransactionWriteConflict } from '../prisma/prisma-errors.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { getEvaluationPeriod } from './evaluation-period.js';
let EvaluationsService = class EvaluationsService {
    prisma;
    events;
    constructor(prisma, events) {
        this.prisma = prisma;
        this.events = events;
    }
    async checkEligibility(userId, systemId, trigger) {
        const system = await this.prisma.system.findFirst({
            where: { id: systemId, active: true },
            select: {
                id: true,
                name: true,
                code: true,
                configuration: {
                    select: {
                        active: true,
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
                    },
                },
            },
        });
        if (!system || !system.configuration?.active) {
            throw new NotFoundException('Sistema o configuración no disponible');
        }
        const [obligation, period] = await Promise.all([
            this.prisma.widgetObligation.findUnique({
                where: { userId_systemId: { userId, systemId } },
                select: { resolvedAt: true },
            }),
            Promise.resolve(getEvaluationPeriod(new Date(), system.configuration.frequencyInterval, system.configuration.frequencyUnit)),
        ]);
        const obligationPending = Boolean(system.configuration.obligationEnabled &&
            system.configuration.requireOnReentry &&
            obligation &&
            obligation.resolvedAt === null);
        const completedCount = await this.prisma.evaluationHistory.count({
            where: {
                evaluation: { is: { userId, systemId } },
                answeredAt: { gte: period.start, lt: period.end },
            },
        });
        const triggerAllowed = system.configuration.triggerMoments.includes(trigger);
        const eligible = obligationPending || (triggerAllowed && completedCount < system.configuration.maxEvaluations);
        return {
            eligible,
            ...(triggerAllowed || obligationPending ? {} : { reason: 'TRIGGER_NOT_ALLOWED' }),
            system: { id: system.id, name: system.name, code: system.code },
            configuration: {
                triggerMoments: system.configuration.triggerMoments,
                allowSkip: system.configuration.allowSkip,
                allowComments: system.configuration.allowComments,
                frequencyInterval: system.configuration.frequencyInterval,
                maxEvaluations: system.configuration.maxEvaluations,
                frequencyUnit: system.configuration.frequencyUnit,
                obligationEnabled: system.configuration.obligationEnabled,
                warnOnExit: system.configuration.warnOnExit,
                requireOnReentry: system.configuration.requireOnReentry,
            },
            obligation: { pending: obligationPending },
            period: { startsAt: period.start, endsAt: period.end, completedCount },
            remainingEvaluations: Math.max(0, system.configuration.maxEvaluations - completedCount),
        };
    }
    async submitEvaluation(userId, systemId, data) {
        try {
            const result = await this.prisma.$transaction(async (tx) => {
                await tx.$queryRaw `SELECT pg_advisory_xact_lock(hashtextextended(${`${userId}:${systemId}`}, 0)) IS NULL AS locked`;
                const [system, configuration, obligation] = await Promise.all([
                    tx.system.findFirst({ where: { id: systemId, active: true }, select: { id: true } }),
                    tx.widgetConfiguration.findUnique({ where: { systemId } }),
                    tx.widgetObligation.findUnique({ where: { userId_systemId: { userId, systemId } }, select: { resolvedAt: true } }),
                ]);
                if (!system || !configuration?.active) {
                    throw new NotFoundException('Sistema o configuración no disponible');
                }
                const obligationPending = Boolean(configuration.obligationEnabled && configuration.requireOnReentry && obligation?.resolvedAt === null);
                if (!configuration.triggerMoments.includes(data.trigger) && !obligationPending) {
                    throw new ConflictException('El trigger de evaluación no está habilitado');
                }
                const now = new Date();
                const period = getEvaluationPeriod(now, configuration.frequencyInterval, configuration.frequencyUnit);
                const completedCount = await tx.evaluationHistory.count({
                    where: {
                        evaluation: { is: { userId, systemId } },
                        answeredAt: { gte: period.start, lt: period.end },
                    },
                });
                if (completedCount >= configuration.maxEvaluations && !obligationPending) {
                    throw new ConflictException({
                        message: 'Se alcanzó el máximo de evaluaciones para este periodo',
                        periodEndsAt: period.end,
                        maxEvaluations: configuration.maxEvaluations,
                    });
                }
                const comment = configuration.allowComments ? data.comment : undefined;
                const evaluation = await tx.satisfactionEvaluation.upsert({
                    where: { userId_systemId: { userId, systemId } },
                    create: { userId, systemId, rating: data.rating, comment, lastEvaluatedAt: now },
                    update: { rating: data.rating, comment, lastEvaluatedAt: now },
                });
                await tx.evaluationHistory.create({
                    data: { evaluationId: evaluation.id, rating: data.rating, comment, answeredAt: now },
                });
                await tx.widgetInteraction.create({
                    data: { userId, systemId, action: 'SUBMITTED', sessionId: data.sessionId },
                });
                await tx.widgetObligation.updateMany({
                    where: { userId, systemId, resolvedAt: null },
                    data: { resolution: 'SUBMITTED', resolvedAt: now },
                });
                return {
                    message: 'Evaluación registrada correctamente',
                    evaluation,
                    nextEligibleAt: period.end,
                    period: { startsAt: period.start, endsAt: period.end, completedCount: completedCount + 1 },
                };
            });
            this.events.emit('evaluation.submitted', {
                systemId,
                evaluationId: result.evaluation.id,
                rating: result.evaluation.rating,
                answeredAt: result.evaluation.lastEvaluatedAt?.toISOString() ?? null,
            });
            return result;
        }
        catch (error) {
            if (isTransactionWriteConflict(error)) {
                throw new ConflictException('La evaluación cambió en otra solicitud; vuelve a intentarlo');
            }
            if (error instanceof Error && 'code' in error && error.code === 'P2002') {
                throw new ConflictException('Esta sesión ya registró una evaluación');
            }
            throw error;
        }
    }
    async registerInteraction(userId, systemId, data) {
        try {
            return await this.prisma.$transaction(async (tx) => {
                await tx.$queryRaw `SELECT pg_advisory_xact_lock(hashtextextended(${`${userId}:${systemId}`}, 0)) IS NULL AS locked`;
                const [configuration, obligation] = await Promise.all([
                    tx.widgetConfiguration.findUnique({ where: { systemId } }),
                    tx.widgetObligation.findUnique({ where: { userId_systemId: { userId, systemId } }, select: { resolvedAt: true } }),
                ]);
                if (!configuration?.active)
                    throw new NotFoundException('Configuración no disponible');
                const obligationPending = Boolean(configuration.obligationEnabled && configuration.requireOnReentry && obligation?.resolvedAt === null);
                if (!configuration.triggerMoments.includes(data.trigger) && !obligationPending) {
                    throw new ConflictException('El trigger de evaluación no está habilitado');
                }
                if (data.action === 'SKIPPED' && !configuration.allowSkip) {
                    throw new ConflictException('No está permitido omitir la evaluación');
                }
                const period = getEvaluationPeriod(new Date(), configuration.frequencyInterval, configuration.frequencyUnit);
                const completedCount = await tx.evaluationHistory.count({
                    where: {
                        evaluation: { is: { userId, systemId } },
                        answeredAt: { gte: period.start, lt: period.end },
                    },
                });
                if (completedCount >= configuration.maxEvaluations && !obligationPending) {
                    throw new ConflictException('Se alcanzó el máximo de evaluaciones para este periodo');
                }
                const interaction = await tx.widgetInteraction.create({
                    data: { userId, systemId, action: data.action, sessionId: data.sessionId },
                });
                if (data.action === 'SKIPPED' && obligationPending) {
                    await tx.widgetObligation.updateMany({
                        where: { userId, systemId, resolvedAt: null },
                        data: { resolution: 'SKIPPED', resolvedAt: new Date() },
                    });
                }
                return interaction;
            });
        }
        catch (error) {
            if (isTransactionWriteConflict(error)) {
                throw new ConflictException('La interacción cambió en otra solicitud; vuelve a intentarlo');
            }
            if (error instanceof Error && 'code' in error && error.code === 'P2002') {
                throw new ConflictException('Esta interacción ya fue registrada para la sesión');
            }
            throw error;
        }
    }
    async getWidgetConfiguration(systemId, userId) {
        const system = await this.prisma.system.findFirst({
            where: { id: systemId, active: true },
            select: {
                id: true,
                name: true,
                code: true,
                configuration: {
                    select: {
                        active: true,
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
                    },
                },
            },
        });
        if (!system || !system.configuration?.active) {
            throw new NotFoundException('Sistema o configuración no disponible');
        }
        const obligation = await this.prisma.widgetObligation.findUnique({
            where: { userId_systemId: { userId, systemId } },
            select: { resolvedAt: true },
        });
        const obligationPending = Boolean(system.configuration.obligationEnabled &&
            system.configuration.requireOnReentry &&
            obligation &&
            obligation.resolvedAt === null);
        return {
            system: { id: system.id, name: system.name, code: system.code },
            configuration: {
                triggerMoments: system.configuration.triggerMoments,
                frequencyInterval: system.configuration.frequencyInterval,
                maxEvaluations: system.configuration.maxEvaluations,
                frequencyUnit: system.configuration.frequencyUnit,
                promptDelayMinutes: system.configuration.promptDelayMinutes,
                promptDelaySeconds: system.configuration.promptDelaySeconds,
                allowSkip: system.configuration.allowSkip,
                allowComments: system.configuration.allowComments,
                obligationEnabled: system.configuration.obligationEnabled,
                warnOnExit: system.configuration.warnOnExit,
                requireOnReentry: system.configuration.requireOnReentry,
                obligationPending,
            },
        };
    }
    async getAdminWidgetConfiguration(systemId) {
        const system = await this.prisma.system.findUnique({
            where: { id: systemId },
            include: { configuration: true },
        });
        if (!system)
            throw new NotFoundException('Sistema universitario no encontrado');
        if (!system.configuration) {
            throw new NotFoundException('El sistema todavía no tiene configuración del widget');
        }
        return { configuration: system.configuration };
    }
    async updateConfiguration(systemId, data, adminId) {
        const system = await this.prisma.system.findUnique({ where: { id: systemId } });
        if (!system)
            throw new NotFoundException('Sistema universitario no encontrado');
        return this.prisma.$transaction(async (tx) => {
            const configuration = await tx.widgetConfiguration.upsert({
                where: { systemId },
                create: { systemId, ...data },
                update: data,
            });
            await tx.auditLog.create({
                data: {
                    adminId,
                    action: 'UPDATE',
                    entity: 'WidgetConfiguration',
                    entityId: configuration.id,
                    description: `Actualizó la configuración de evaluaciones de ${system.name}`,
                },
            });
            return { message: 'Configuración guardada correctamente', configuration };
        });
    }
    async getUserHistory(userId, systemId, pagination) {
        const where = { evaluation: { is: { userId, systemId } } };
        const [data, total] = await Promise.all([
            this.prisma.evaluationHistory.findMany({
                where,
                orderBy: [{ answeredAt: 'desc' }, { id: 'desc' }],
                ...(pagination.cursor
                    ? { cursor: { id: pagination.cursor }, skip: 1, take: pagination.limit + 1 }
                    : { skip: (pagination.page - 1) * pagination.limit, take: pagination.limit }),
                select: { id: true, rating: true, comment: true, answeredAt: true },
            }),
            this.prisma.evaluationHistory.count({ where }),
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
            pagination: { ...pagination, total, totalPages: Math.ceil(total / pagination.limit) },
        };
    }
    async getAdminHistory(filters) {
        const where = {
            evaluation: {
                is: {
                    ...(filters.systemId ? { systemId: filters.systemId } : {}),
                    ...(filters.externalUserId
                        ? {
                            user: {
                                is: {
                                    externalUserId: {
                                        contains: filters.externalUserId,
                                        mode: 'insensitive',
                                    },
                                },
                            },
                        }
                        : {}),
                },
            },
        };
        const [data, total] = await Promise.all([
            this.prisma.evaluationHistory.findMany({
                where,
                orderBy: [{ answeredAt: 'desc' }, { id: 'desc' }],
                ...(filters.cursor
                    ? { cursor: { id: filters.cursor }, skip: 1, take: filters.limit + 1 }
                    : { skip: (filters.page - 1) * filters.limit, take: filters.limit }),
                select: {
                    id: true,
                    rating: true,
                    comment: true,
                    answeredAt: true,
                    evaluation: {
                        select: {
                            user: { select: { externalUserId: true, fullName: true } },
                            system: { select: { id: true, name: true, code: true } },
                        },
                    },
                },
            }),
            this.prisma.evaluationHistory.count({ where }),
        ]);
        const hasMore = filters.cursor
            ? data.length > filters.limit
            : filters.page * filters.limit < total;
        if (filters.cursor && data.length > filters.limit)
            data.pop();
        return {
            data,
            nextCursor: hasMore ? data.at(-1)?.id ?? null : null,
            hasMore,
            pagination: {
                page: filters.page,
                limit: filters.limit,
                total,
                totalPages: Math.ceil(total / filters.limit),
            },
        };
    }
};
EvaluationsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        EventEmitter2])
], EvaluationsService);
export { EvaluationsService };
//# sourceMappingURL=evaluations.service.js.map