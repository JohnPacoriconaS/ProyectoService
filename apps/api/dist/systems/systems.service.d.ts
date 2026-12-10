import type { CreateSystemInput, UpdateSystemInput } from '@satisfaccion/schemas';
import { PrismaService } from '../prisma/prisma.service.js';
export declare class SystemsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private ensureUniqueBaseUrl;
    private handleUniqueConflict;
    findAll(pagination: {
        page: number;
        limit: number;
        q?: string;
        cursor?: string;
    }): Promise<{
        data: {
            id: string;
            name: string;
            code: string;
            description: string | null;
            baseUrl: string | null;
            active: boolean;
            createdAt: Date;
            integration: {
                id: string;
                active: boolean;
                createdAt: Date;
                allowedOrigins: string[];
            } | null;
            configuration: {
                id: string;
                active: boolean;
                createdAt: Date;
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
            } | null;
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
    findOne(id: string): Promise<{
        integration: {
            id: string;
            active: boolean;
            createdAt: Date;
            allowedOrigins: string[];
        } | null;
        configuration: {
            id: string;
            active: boolean;
            createdAt: Date;
            systemId: string;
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
        } | null;
    } & {
        id: string;
        name: string;
        code: string;
        description: string | null;
        baseUrl: string | null;
        active: boolean;
        createdAt: Date;
    }>;
    create(data: CreateSystemInput, adminId: string): Promise<{
        id: string;
        name: string;
        code: string;
        description: string | null;
        baseUrl: string | null;
        active: boolean;
        createdAt: Date;
    }>;
    update(id: string, data: UpdateSystemInput, adminId: string): Promise<{
        id: string;
        name: string;
        code: string;
        description: string | null;
        baseUrl: string | null;
        active: boolean;
        createdAt: Date;
    }>;
    remove(id: string, adminId: string): Promise<{
        id: string;
        name: string;
        code: string;
        description: string | null;
        baseUrl: string | null;
        active: boolean;
        createdAt: Date;
    }>;
}
