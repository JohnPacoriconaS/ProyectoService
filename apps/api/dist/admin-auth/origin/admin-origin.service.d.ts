import { ConfigService } from '@nestjs/config';
export declare function normalizeAdminWebOrigins(value: string): string[];
export declare class AdminOriginService {
    private readonly allowedOrigins;
    constructor(config: ConfigService);
    isAllowedOrigin(origin: string | undefined): boolean;
}
