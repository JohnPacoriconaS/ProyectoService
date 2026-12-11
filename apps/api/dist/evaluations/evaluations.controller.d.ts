import { EvaluationsService } from './evaluations.service.js';
export declare class EvaluationsController {
    private readonly evaluationsService;
    constructor(evaluationsService: EvaluationsService);
    checkEligibility(request: any, trigger: string): Promise<{
        system: {
            id: string;
            name: string;
            code: string;
        };
        configuration: {
            triggerMoments: import("../generated/prisma/enums.js").TriggerMoment[];
            allowSkip: boolean;
            allowComments: boolean;
            frequencyInterval: number;
            maxEvaluations: number;
            frequencyUnit: import("../generated/prisma/enums.js").FrequencyUnit;
            obligationEnabled: boolean;
            warnOnExit: boolean;
            requireOnReentry: boolean;
        };
        obligation: {
            pending: boolean;
        };
        period: {
            startsAt: Date;
            endsAt: Date;
            completedCount: number;
        };
        remainingEvaluations: number;
        reason?: string | undefined;
        eligible: boolean;
    }>;
    getHistory(request: any, query: unknown): Promise<{
        data: {
            id: string;
            rating: number;
            comment: string | null;
            answeredAt: Date;
        }[];
        nextCursor: string | null;
        hasMore: boolean;
        pagination: {
            total: number;
            totalPages: number;
            page: number;
            limit: number;
            cursor?: string;
        };
    }>;
    submitEvaluation(request: any, body: unknown): Promise<{
        message: string;
        evaluation: {
            id: string;
            userId: string;
            createdAt: Date;
            systemId: string;
            rating: number | null;
            comment: string | null;
            updatedAt: Date;
            lastEvaluatedAt: Date | null;
        };
        nextEligibleAt: Date;
        period: {
            startsAt: Date;
            endsAt: Date;
            completedCount: number;
        };
    }>;
    registerInteraction(request: any, body: unknown): Promise<{
        id: string;
        userId: string;
        systemId: string;
        sessionId: string | null;
        action: import("../generated/prisma/enums.js").EvaluationAction;
        occurredAt: Date;
    }>;
    getWidgetConfiguration(request: any): Promise<{
        system: {
            id: string;
            name: string;
            code: string;
        };
        configuration: {
            triggerMoments: import("../generated/prisma/enums.js").TriggerMoment[];
            frequencyInterval: number;
            maxEvaluations: number;
            frequencyUnit: import("../generated/prisma/enums.js").FrequencyUnit;
            promptDelayMinutes: number;
            promptDelaySeconds: number;
            allowSkip: boolean;
            allowComments: boolean;
            obligationEnabled: boolean;
            warnOnExit: boolean;
            requireOnReentry: boolean;
            obligationPending: boolean;
        };
    }>;
    getAdminHistory(query: unknown): Promise<{
        data: {
            id: string;
            rating: number;
            comment: string | null;
            evaluation: {
                system: {
                    id: string;
                    name: string;
                    code: string;
                };
                user: {
                    externalUserId: string;
                    fullName: string | null;
                };
            };
            answeredAt: Date;
        }[];
        nextCursor: string | null;
        hasMore: boolean;
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
    }>;
    updateConfiguration(systemId: string, body: unknown, request: any): Promise<{
        message: string;
        configuration: {
            id: string;
            createdAt: Date;
            systemId: string;
            active: boolean;
            triggerMoments: import("../generated/prisma/enums.js").TriggerMoment[];
            frequencyInterval: number;
            maxEvaluations: number;
            frequencyUnit: import("../generated/prisma/enums.js").FrequencyUnit;
            promptDelayMinutes: number;
            promptDelaySeconds: number;
            allowSkip: boolean;
            allowComments: boolean;
            obligationEnabled: boolean;
            warnOnExit: boolean;
            requireOnReentry: boolean;
            updatedAt: Date;
        };
    }>;
    getAdminWidgetConfiguration(systemId: string): Promise<{
        configuration: {
            id: string;
            createdAt: Date;
            systemId: string;
            active: boolean;
            triggerMoments: import("../generated/prisma/enums.js").TriggerMoment[];
            frequencyInterval: number;
            maxEvaluations: number;
            frequencyUnit: import("../generated/prisma/enums.js").FrequencyUnit;
            promptDelayMinutes: number;
            promptDelaySeconds: number;
            allowSkip: boolean;
            allowComments: boolean;
            obligationEnabled: boolean;
            warnOnExit: boolean;
            requireOnReentry: boolean;
            updatedAt: Date;
        };
    }>;
}
