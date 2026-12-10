import { PrismaService } from '../prisma/prisma.service.js';
import type { ReportQuery } from '@satisfaccion/schemas';
export declare class ReportsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    overview(): Promise<{
        users: number;
        systems: number;
        evaluations: number;
        averageRating: number;
    }>;
    systemsReport(): Promise<{
        system: {
            id: string;
            name: string;
            code: string;
        };
        averageRating: number;
        totalEvaluations: number;
    }[]>;
    ratingsReport(): Promise<{
        rating: number;
        total: number;
    }[]>;
    customReport(filters: ReportQuery): Promise<{
        from: string | null;
        to: string | null;
        systemId: string | null;
        totalEvaluations: number;
        averageRating: number;
        previousPeriod: {
            totalEvaluations: number;
            averageRating: number;
        } | null;
        ratings: {
            rating: number;
            total: number;
        }[];
        systems: {
            system: {
                id: string;
                name: string;
                code: string;
                description: string | null;
                baseUrl: string | null;
                integrationActive: boolean;
                triggerMoments: string[];
                frequencyInterval: number | null;
                maxEvaluations: number | null;
                frequencyUnit: string | null;
                skippedEvaluations: number;
                lastEvaluationAt: string | null;
                ratings: {
                    rating: number;
                    total: number;
                }[];
            };
            averageRating: number;
            totalEvaluations: number;
        }[];
    }>;
}
