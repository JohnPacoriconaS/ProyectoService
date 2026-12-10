import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateAdminProfileInput } from '@satisfaccion/schemas';
import { RedisService } from '../redis/redis.service.js';
export declare class AdminAuthService {
    private readonly prisma;
    private readonly jwtService;
    private readonly redisService;
    private readonly failedLogins;
    constructor(prisma: PrismaService, jwtService: JwtService, redisService: RedisService);
    login(email: string, password: string, clientIp: string): Promise<{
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
    refresh(refreshToken: string): Promise<{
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
    validateRefreshSession(refreshToken: string): Promise<void>;
    updateProfile(adminId: string, input: UpdateAdminProfileInput, currentRefreshToken?: string): Promise<{
        id: string;
        fullName: string;
        email: string;
        role: string;
    }>;
    logout(refreshToken: string): Promise<{
        ok: boolean;
    }>;
    private createSession;
    private hashToken;
    private hashNewPassword;
    private getLoginThrottleKeys;
    private assertLoginAllowed;
    private recordLoginFailure;
    private clearLoginFailures;
    private throwLoginThrottle;
    private recordFailureLocally;
}
