import type { RegisterUserInput } from '@satisfaccion/schemas';
import type { CreateIntegrationInput } from '@satisfaccion/schemas';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateIntegrationInput } from '@satisfaccion/schemas';
export declare class IntegrationsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    create(systemId: string, data: CreateIntegrationInput, adminId: string): Promise<{
        message: string;
        integration: {
            id: string;
            active: boolean;
            createdAt: Date;
            systemId: string;
            allowedOrigins: string[];
        };
        apiKey: string;
    }>;
    findAll(pagination: {
        page: number;
        limit: number;
        q?: string;
        cursor?: string;
    }): Promise<{
        data: {
            id: string;
            active: boolean;
            createdAt: Date;
            systemId: string;
            allowedOrigins: string[];
            system: {
                name: string;
                code: string;
            };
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
    update(id: string, data: UpdateIntegrationInput, adminId: string): Promise<{
        message: string;
        integration: {
            id: string;
            active: boolean;
            createdAt: Date;
            systemId: string;
            allowedOrigins: string[];
        };
    }>;
    validateApiKey(apiKey: string): Promise<{
        id: string;
        active: boolean;
        systemId: string;
        allowedOrigins: string[];
        system: {
            id: string;
            name: string;
            code: string;
            active: boolean;
        };
    } | null>;
    registerUser(data: RegisterUserInput, integrationId: string): Promise<{
        id: string;
        active: boolean;
        createdAt: Date;
        integrationId: string;
        externalUserId: string;
        fullName: string | null;
        email: string | null;
    }>;
    createWidgetSession(userId: string, integrationId: string, jti: string, expiresAt: Date): Promise<{
        id: string;
    }>;
    recordS2sSecurityEvent(integrationId: string, event: 'MALFORMED' | 'EXPIRED' | 'INVALID_SIGNATURE' | 'REPLAY'): Promise<void>;
    revokeWidgetSessions(integrationId: string, externalUserId: string): Promise<{
        revokedSessions: number;
        obligationPending: boolean;
    }>;
    deactivate(id: string, adminId: string): Promise<{
        id: string;
        active: boolean;
        createdAt: Date;
        systemId: string;
    }>;
    activate(id: string, adminId: string): Promise<{
        id: string;
        active: boolean;
        createdAt: Date;
        systemId: string;
    }>;
    rotateApiKey(id: string, adminId: string): Promise<{
        message: string;
        apiKey: string;
    }>;
    revealApiKey(id: string, adminId: string): Promise<{
        apiKey: string;
    }>;
}
