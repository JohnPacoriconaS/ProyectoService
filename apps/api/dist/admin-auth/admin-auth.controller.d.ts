import type { Request } from 'express';
import { AdminAuthService } from './admin-auth.service.js';
export declare class AdminAuthController {
    private readonly adminAuthService;
    constructor(adminAuthService: AdminAuthService);
    login(body: unknown, request: any): Promise<{
        accessToken: string;
        tokenType: string;
        expiresIn: number;
        refreshToken: string;
        refreshExpiresIn: number;
        administrator: {
            id: string;
            fullName: string;
            email: string;
            role: string;
        };
    }>;
    refresh(body: unknown): Promise<{
        accessToken: string;
        tokenType: string;
        expiresIn: number;
        refreshToken: string;
        refreshExpiresIn: number;
        administrator: {
            id: string;
            fullName: string;
            email: string;
            role: string;
        };
    }>;
    logout(body: unknown): Promise<{
        ok: boolean;
    }>;
    me(request: any): {
        administrator: {
            id: any;
            fullName: any;
            email: any;
            role: any;
        };
    };
    updateProfile(body: unknown, request: Request & {
        admin: {
            id: string;
        };
    }): Promise<{
        administrator: {
            id: string;
            fullName: string;
            email: string;
            role: string;
        };
    }>;
}
