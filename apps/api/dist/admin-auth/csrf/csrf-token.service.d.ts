import { ConfigService } from '@nestjs/config';
export declare const CSRF_TOKEN_TTL_SECONDS: number;
export type GeneratedCsrfToken = {
    token: string;
    expiresAt: number;
    expiresIn: number;
};
export declare class CsrfTokenService {
    private readonly secret;
    constructor(config: ConfigService);
    generate(): GeneratedCsrfToken;
    verify(token: unknown): boolean;
    validate(cookieToken: unknown, headerToken: unknown): boolean;
    private sign;
}
