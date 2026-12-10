import { SystemsService } from './systems.service.js';
export declare class SystemsController {
    private readonly systemsService;
    constructor(systemsService: SystemsService);
    findAll(query: unknown): Promise<{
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
    create(body: unknown, request: any): Promise<{
        id: string;
        name: string;
        code: string;
        description: string | null;
        baseUrl: string | null;
        active: boolean;
        createdAt: Date;
    }>;
    update(id: string, body: unknown, request: any): Promise<{
        id: string;
        name: string;
        code: string;
        description: string | null;
        baseUrl: string | null;
        active: boolean;
        createdAt: Date;
    }>;
    remove(id: string, request: any): Promise<{
        id: string;
        name: string;
        code: string;
        description: string | null;
        baseUrl: string | null;
        active: boolean;
        createdAt: Date;
    }>;
}
