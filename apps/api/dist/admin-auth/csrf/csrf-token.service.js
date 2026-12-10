var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
const TOKEN_VERSION = 'v1';
const NONCE_BYTES = 32;
const SIGNATURE_BYTES = 32;
const MAX_TOKEN_LENGTH = 256;
export const CSRF_TOKEN_TTL_SECONDS = 2 * 60 * 60;
let CsrfTokenService = class CsrfTokenService {
    secret;
    constructor(config) {
        const secret = config.getOrThrow('CSRF_SECRET');
        const decoded = Buffer.from(secret, 'base64url');
        if (!/^[A-Za-z0-9_-]{43,}$/.test(secret) ||
            decoded.length < NONCE_BYTES ||
            decoded.toString('base64url') !== secret) {
            throw new Error('CSRF_SECRET debe ser Base64URL canónico y contener al menos 32 bytes');
        }
        this.secret = decoded;
    }
    generate() {
        const expiresAt = Math.floor(Date.now() / 1000) + CSRF_TOKEN_TTL_SECONDS;
        const nonce = randomBytes(NONCE_BYTES).toString('base64url');
        const payload = Buffer.from(`${TOKEN_VERSION}.${expiresAt}.${nonce}`).toString('base64url');
        const signature = this.sign(payload).toString('base64url');
        return {
            token: `${payload}.${signature}`,
            expiresAt,
            expiresIn: CSRF_TOKEN_TTL_SECONDS,
        };
    }
    verify(token) {
        if (typeof token !== 'string' || token.length === 0 || token.length > MAX_TOKEN_LENGTH) {
            return false;
        }
        const parts = token.split('.');
        if (parts.length !== 2)
            return false;
        const [encodedPayload, encodedSignature] = parts;
        if (!/^[A-Za-z0-9_-]+$/.test(encodedPayload) ||
            !/^[A-Za-z0-9_-]{43}$/.test(encodedSignature)) {
            return false;
        }
        const payloadBytes = Buffer.from(encodedPayload, 'base64url');
        const signature = Buffer.from(encodedSignature, 'base64url');
        if (payloadBytes.toString('base64url') !== encodedPayload ||
            signature.length !== SIGNATURE_BYTES ||
            signature.toString('base64url') !== encodedSignature) {
            return false;
        }
        const payload = payloadBytes.toString('utf8');
        const match = /^v1\.([1-9]\d{0,11})\.([A-Za-z0-9_-]{43})$/.exec(payload);
        if (!match)
            return false;
        const expiresAt = Number(match[1]);
        const nonce = Buffer.from(match[2], 'base64url');
        if (!Number.isSafeInteger(expiresAt) ||
            nonce.length !== NONCE_BYTES ||
            nonce.toString('base64url') !== match[2]) {
            return false;
        }
        const expectedSignature = this.sign(encodedPayload);
        if (signature.length !== expectedSignature.length || !timingSafeEqual(signature, expectedSignature)) {
            return false;
        }
        return expiresAt > Math.floor(Date.now() / 1000);
    }
    validate(cookieToken, headerToken) {
        if (typeof cookieToken !== 'string' ||
            typeof headerToken !== 'string' ||
            cookieToken.length === 0 ||
            cookieToken.length > MAX_TOKEN_LENGTH ||
            headerToken.length !== cookieToken.length) {
            return false;
        }
        const cookieBytes = Buffer.from(cookieToken, 'utf8');
        const headerBytes = Buffer.from(headerToken, 'utf8');
        return timingSafeEqual(cookieBytes, headerBytes) && this.verify(cookieToken);
    }
    sign(encodedPayload) {
        return createHmac('sha256', this.secret).update(encodedPayload, 'ascii').digest();
    }
};
CsrfTokenService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [ConfigService])
], CsrfTokenService);
export { CsrfTokenService };
//# sourceMappingURL=csrf-token.service.js.map