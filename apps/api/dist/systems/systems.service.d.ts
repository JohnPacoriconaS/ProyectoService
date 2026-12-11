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
            integration: {
                id: string;
                createdAt: Date;
                allowedOrigins: string[];
                active: boolean;
            } | null;
            id: string;
            createdAt: Date;
            active: boolean;
            name: string;
            code: string;
            description: string | null;
            baseUrl: string | null;
            configuration: {
                id: string;
                createdAt: Date;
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
            createdAt: Date;
            allowedOrigins: string[];
            active: boolean;
        } | null;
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
        } | null;
    } & {
        id: string;
        createdAt: Date;
        active: boolean;
        name: string;
        code: string;
        description: string | null;
        baseUrl: string | null;
    }>;
    create(data: CreateSystemInput, adminId: string): Promise<{
        id: string;
        createdAt: Date;
        active: boolean;
        name: string;
        code: string;
        description: string | null;
        baseUrl: string | null;
    }>;
    update(id: string, data: UpdateSystemInput, adminId: string): Promise<{
        id: string;
        createdAt: Date;
        active: boolean;
        name: string;
        code: string;
        description: string | null;
        baseUrl: string | null;
    }>;
    remove(id: string, adminId: string): Promise<{
        id: string;
        createdAt: Date;
        active: boolean;
        name: string;
        code: string;
        description: string | null;
        baseUrl: string | null;
    }>;
}
