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
            createdAt: Date;
            systemId: string;
            allowedOrigins: string[];
            active: boolean;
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
            system: {
                name: string;
                code: string;
            };
            id: string;
            createdAt: Date;
            systemId: string;
            allowedOrigins: string[];
            active: boolean;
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
            createdAt: Date;
            systemId: string;
            allowedOrigins: string[];
            active: boolean;
        };
    }>;
    validateApiKey(apiKey: string): Promise<{
        system: {
            id: string;
            active: boolean;
            name: string;
            code: string;
        };
        id: string;
        systemId: string;
        allowedOrigins: string[];
        active: boolean;
    } | null>;
    registerUser(data: RegisterUserInput, integrationId: string): Promise<{
        id: string;
        integrationId: string;
        createdAt: Date;
        active: boolean;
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
        createdAt: Date;
        systemId: string;
        active: boolean;
    }>;
    activate(id: string, adminId: string): Promise<{
        id: string;
        createdAt: Date;
        systemId: string;
        active: boolean;
    }>;
    rotateApiKey(id: string, adminId: string): Promise<{
        message: string;
        apiKey: string;
    }>;
    revealApiKey(id: string, adminId: string): Promise<{
        apiKey: string;
    }>;
}
