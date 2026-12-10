import { ReportsService } from './reports.service.js';
export declare class ReportsController {
    private readonly reportsService;
    constructor(reportsService: ReportsService);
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
    customReport(query: unknown): Promise<{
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
