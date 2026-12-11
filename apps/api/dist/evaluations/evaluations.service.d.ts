import { PrismaService } from '../prisma/prisma.service.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { AdminEvaluationHistoryQuery, SubmitEvaluationInput, UpdateWidgetConfigurationInput, WidgetInteractionInput } from '@satisfaccion/schemas';
export declare class EvaluationsService {
    private readonly prisma;
    private readonly events;
    constructor(prisma: PrismaService, events: EventEmitter2);
    checkEligibility(userId: string, systemId: string, trigger: string): Promise<{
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
    submitEvaluation(userId: string, systemId: string, data: SubmitEvaluationInput): Promise<{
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
    registerInteraction(userId: string, systemId: string, data: WidgetInteractionInput): Promise<{
        id: string;
        userId: string;
        systemId: string;
        sessionId: string | null;
        action: import("../generated/prisma/enums.js").EvaluationAction;
        occurredAt: Date;
    }>;
    getWidgetConfiguration(systemId: string, userId: string): Promise<{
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
    updateConfiguration(systemId: string, data: UpdateWidgetConfigurationInput, adminId: string): Promise<{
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
    getUserHistory(userId: string, systemId: string, pagination: {
        page: number;
        limit: number;
        cursor?: string;
    }): Promise<{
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
    getAdminHistory(filters: AdminEvaluationHistoryQuery): Promise<{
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
}
