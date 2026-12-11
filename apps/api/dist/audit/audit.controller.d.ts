import { AuditService } from './audit.service.js';
export declare class AuditController {
    private readonly auditService;
    constructor(auditService: AuditService);
    findAll(query: unknown): Promise<{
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
