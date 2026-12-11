import { PrismaService } from '../prisma/prisma.service.js';
export declare class AuditService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findAll(query: {
        action?: string;
        entity?: string;
        page?: number;
        limit?: number;
        cursor?: string;
    }): Promise<{
        data: {
            id: string;
            createdAt: Date;
            description: string | null;
            action: string;
            entity: string;
            admin: {
                id: string;
                fullName: string;
                email: string;
            } | null;
            adminId: string | null;
            entityId: string | null;
            metadata: import("@prisma/client/runtime/client").JsonValue;
        }[];
        nextCursor: string | null;
        hasMore: boolean;
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    findOne(id: string): Promise<{
        admin: {
            id: string;
            fullName: string;
            email: string;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        description: string | null;
        action: string;
        entity: string;
        adminId: string | null;
        entityId: string | null;
        metadata: import("@prisma/client/runtime/client").JsonValue | null;
    }>;
}
