import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { IntegrationsService } from './integrations.service.js';
export declare class IntegrationsController {
    private readonly integrationsService;
    private readonly jwtService;
    private readonly configService;
    constructor(integrationsService: IntegrationsService, jwtService: JwtService, configService: ConfigService);
    findAll(query: unknown): Promise<{
        data: {
            id: string;
            systemId: string;
            allowedOrigins: string[];
            active: boolean;
            createdAt: Date;
            system: {
                code: string;
                name: string;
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
    revealApiKey(id: string, request: any): Promise<{
        apiKey: string;
    }>;
    verify(request: any): {
        message: string;
        system: {
            id: any;
            name: any;
            code: any;
        };
    };
    createUserToken(request: any, body: unknown): Promise<{
        accessToken: string;
        tokenType: string;
        expiresIn: number;
        user: {
            id: string;
        };
    }>;
    revokeWidgetSession(request: any, body: unknown): Promise<{
        revokedSessions: number;
        obligationPending: boolean;
    }>;
    create(systemId: string, body: unknown, request: any): Promise<{
        message: string;
        integration: {
            id: string;
            systemId: string;
            allowedOrigins: string[];
            active: boolean;
            createdAt: Date;
        };
        apiKey: string;
    }>;
    deactivate(id: string, request: any): Promise<{
        id: string;
        systemId: string;
        active: boolean;
        createdAt: Date;
    }>;
    activate(id: string, request: any): Promise<{
        id: string;
        systemId: string;
        active: boolean;
        createdAt: Date;
    }>;
    update(id: string, body: unknown, request: any): Promise<{
        message: string;
        integration: {
            id: string;
            systemId: string;
            allowedOrigins: string[];
            active: boolean;
            createdAt: Date;
        };
    }>;
    rotateApiKey(id: string, request: any): Promise<{
        message: string;
        apiKey: string;
    }>;
}
