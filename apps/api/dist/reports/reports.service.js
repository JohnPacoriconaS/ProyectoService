var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
let ReportsService = class ReportsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async overview() {
        const [users, systems, aggregate] = await Promise.all([
            this.prisma.user.count({ where: { active: true } }),
            this.prisma.system.count({ where: { active: true } }),
            this.prisma.evaluationHistory.aggregate({
                _count: { id: true },
                _avg: { rating: true },
                where: { evaluation: { is: { system: { is: { active: true } } } } },
            }),
        ]);
        return {
            users,
            systems,
            evaluations: aggregate._count.id,
            averageRating: aggregate._avg.rating
                ? Number(aggregate._avg.rating.toFixed(2))
                : 0,
        };
    }
    async systemsReport() {
        const rows = await this.prisma.$queryRaw `
      SELECT s."id", s."name", s."code",
             AVG(h."rating")::double precision AS "averageRating",
             COUNT(h."id")::int AS "totalEvaluations"
      FROM "System" s
      LEFT JOIN "SatisfactionEvaluation" e ON e."systemId" = s."id"
      LEFT JOIN "EvaluationHistory" h ON h."evaluationId" = e."id"
      WHERE s."active" = true
      GROUP BY s."id", s."name", s."code"
      ORDER BY s."name" ASC
    `;
        return rows.map((row) => ({
            system: { id: row.id, name: row.name, code: row.code },
            averageRating: row.averageRating === null ? 0 : Number(row.averageRating.toFixed(2)),
            totalEvaluations: row.totalEvaluations,
        }));
    }
    async ratingsReport() {
        const rows = await this.prisma.evaluationHistory.groupBy({
            by: ['rating'],
            where: { evaluation: { is: { system: { is: { active: true } } } } },
            _count: { id: true },
            orderBy: { rating: 'asc' },
        });
        return [1, 2, 3, 4, 5].map((rating) => ({
            rating,
            total: rows.find((row) => row.rating === rating)?._count.id ?? 0,
        }));
    }
    async customReport(filters) {
        const from = filters.from ? new Date(`${filters.from}T00:00:00.000Z`) : null;
        const toExclusive = filters.to
            ? new Date(new Date(`${filters.to}T00:00:00.000Z`).getTime() + 86_400_000)
            : null;
        const activeSystemFilter = filters.systemId
            ? { id: filters.systemId, active: true }
            : { active: true };
        const where = {
            answeredAt: {
                ...(from ? { gte: from } : {}),
                ...(toExclusive ? { lt: toExclusive } : {}),
            },
            evaluation: { is: { system: { is: activeSystemFilter } } },
        };
        const [aggregate, ratingRows, systemRows, systemRatingRows] = await Promise.all([
            this.prisma.evaluationHistory.aggregate({
                where,
                _count: { id: true },
                _avg: { rating: true },
            }),
            this.prisma.evaluationHistory.groupBy({
                by: ['rating'],
                where,
                _count: { id: true },
            }),
            this.prisma.$queryRaw `
        SELECT s."id", s."name", s."code", s."description", s."baseUrl",
               i."active" AS "integrationActive",
               wc."triggerMoments", wc."frequencyInterval", wc."maxEvaluations", wc."frequencyUnit",
               AVG(h."rating")::double precision AS "averageRating",
               COUNT(h."id")::int AS "totalEvaluations",
               MAX(h."answeredAt") AS "lastEvaluationAt",
               (SELECT COUNT(*)::int FROM "WidgetInteraction" wi
                WHERE wi."systemId" = s."id" AND wi."action" = 'SKIPPED'
                  AND (${from}::timestamptz IS NULL OR wi."occurredAt" >= ${from})
                  AND (${toExclusive}::timestamptz IS NULL OR wi."occurredAt" < ${toExclusive})) AS "skippedEvaluations"
        FROM "System" s
        LEFT JOIN (
          SELECT "systemId", BOOL_OR("active") AS "active"
          FROM "Integration"
          GROUP BY "systemId"
        ) i ON i."systemId" = s."id"
        LEFT JOIN "WidgetConfiguration" wc ON wc."systemId" = s."id"
        LEFT JOIN "SatisfactionEvaluation" e ON e."systemId" = s."id"
        LEFT JOIN "EvaluationHistory" h ON h."evaluationId" = e."id"
          AND (${from}::timestamptz IS NULL OR h."answeredAt" >= ${from})
          AND (${toExclusive}::timestamptz IS NULL OR h."answeredAt" < ${toExclusive})
        WHERE s."active" = true
          AND (${filters.systemId ?? null}::uuid IS NULL OR s."id" = ${filters.systemId ?? null}::uuid)
        GROUP BY s."id", s."name", s."code", s."description", s."baseUrl", i."active",
                 wc."triggerMoments", wc."frequencyInterval", wc."maxEvaluations", wc."frequencyUnit"
        ORDER BY AVG(h."rating") DESC NULLS LAST, COUNT(h."id") DESC, s."name" ASC
      `,
            this.prisma.$queryRaw `
        SELECT e."systemId", h."rating", COUNT(h."id")::int AS "total"
        FROM "EvaluationHistory" h
        JOIN "SatisfactionEvaluation" e ON e."id" = h."evaluationId"
        JOIN "System" s ON s."id" = e."systemId" AND s."active" = true
        WHERE (${filters.systemId ?? null}::uuid IS NULL OR e."systemId" = ${filters.systemId ?? null}::uuid)
          AND (${from}::timestamptz IS NULL OR h."answeredAt" >= ${from})
          AND (${toExclusive}::timestamptz IS NULL OR h."answeredAt" < ${toExclusive})
        GROUP BY e."systemId", h."rating"
      `,
        ]);
        const comparison = from && toExclusive
            ? await this.prisma.evaluationHistory.aggregate({
                where: {
                    answeredAt: { gte: new Date(from.getTime() - (toExclusive.getTime() - from.getTime())), lt: from },
                    evaluation: { is: { system: { is: activeSystemFilter } } },
                },
                _count: { id: true },
                _avg: { rating: true },
            })
            : null;
        return {
            from: filters.from ?? null,
            to: filters.to ?? null,
            systemId: filters.systemId ?? null,
            totalEvaluations: aggregate._count.id,
            averageRating: aggregate._avg.rating
                ? Number(aggregate._avg.rating.toFixed(2))
                : 0,
            previousPeriod: comparison ? {
                totalEvaluations: comparison._count.id,
                averageRating: comparison._avg.rating ? Number(comparison._avg.rating.toFixed(2)) : 0,
            } : null,
            ratings: [1, 2, 3, 4, 5].map((rating) => ({
                rating,
                total: ratingRows.find((row) => row.rating === rating)?._count.id ?? 0,
            })),
            systems: systemRows.map((row) => ({
                system: {
                    id: row.id,
                    name: row.name,
                    code: row.code,
                    description: row.description ?? null,
                    baseUrl: row.baseUrl ?? null,
                    integrationActive: row.integrationActive ?? false,
                    triggerMoments: row.triggerMoments ?? [],
                    frequencyInterval: row.frequencyInterval ?? null,
                    maxEvaluations: row.maxEvaluations ?? null,
                    frequencyUnit: row.frequencyUnit ?? null,
                    skippedEvaluations: row.skippedEvaluations ?? 0,
                    lastEvaluationAt: row.lastEvaluationAt?.toISOString() ?? null,
                    ratings: [1, 2, 3, 4, 5].map((rating) => ({
                        rating,
                        total: systemRatingRows.find((item) => item.systemId === row.id && item.rating === rating)?.total ?? 0,
                    })),
                },
                averageRating: row.averageRating === null ? 0 : Number(row.averageRating.toFixed(2)),
                totalEvaluations: row.totalEvaluations,
            })),
        };
    }
};
ReportsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], ReportsService);
export { ReportsService };
//# sourceMappingURL=reports.service.js.map