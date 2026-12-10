import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
export declare class AdminTokenValidationService {
    private readonly jwtService;
    private readonly prisma;
    constructor(jwtService: JwtService, prisma: PrismaService);
    validateAccessToken(token: string): Promise<{
        id: string;
        fullName: string;
        email: string;
        role: {
            name: string;
        };
    }>;
}
