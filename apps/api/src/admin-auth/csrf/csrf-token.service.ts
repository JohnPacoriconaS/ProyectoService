import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const TOKEN_VERSION = 'v1';
const NONCE_BYTES = 32;
const SIGNATURE_BYTES = 32;
const MAX_TOKEN_LENGTH = 256;
// Keep CSRF valid through the refresh-token idle lifetime so an expired access
// token can still be refreshed with its matching CSRF cookie.
export const CSRF_TOKEN_TTL_SECONDS = 2 * 60 * 60;

export type GeneratedCsrfToken = {
  token: string;
  expiresAt: number;
  expiresIn: number;
};

@Injectable()
export class CsrfTokenService {
  private readonly secret: Buffer;

  constructor(config: ConfigService) {
    const secret = config.getOrThrow<string>('CSRF_SECRET');
    const decoded = Buffer.from(secret, 'base64url');
    if (
      !/^[A-Za-z0-9_-]{43,}$/.test(secret) ||
      decoded.length < NONCE_BYTES ||
      decoded.toString('base64url') !== secret
    ) {
      throw new Error('CSRF_SECRET debe ser Base64URL canónico y contener al menos 32 bytes');
    }
    this.secret = decoded;
  }

  generate(): GeneratedCsrfToken {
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

  verify(token: unknown): boolean {
    if (typeof token !== 'string' || token.length === 0 || token.length > MAX_TOKEN_LENGTH) {
      return false;
    }

    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [encodedPayload, encodedSignature] = parts;
    if (
      !/^[A-Za-z0-9_-]+$/.test(encodedPayload) ||
      !/^[A-Za-z0-9_-]{43}$/.test(encodedSignature)
    ) {
      return false;
    }

    const payloadBytes = Buffer.from(encodedPayload, 'base64url');
    const signature = Buffer.from(encodedSignature, 'base64url');
    if (
      payloadBytes.toString('base64url') !== encodedPayload ||
      signature.length !== SIGNATURE_BYTES ||
      signature.toString('base64url') !== encodedSignature
    ) {
      return false;
    }

    const payload = payloadBytes.toString('utf8');
    const match = /^v1\.([1-9]\d{0,11})\.([A-Za-z0-9_-]{43})$/.exec(payload);
    if (!match) return false;

    const expiresAt = Number(match[1]);
    const nonce = Buffer.from(match[2], 'base64url');
    if (
      !Number.isSafeInteger(expiresAt) ||
      nonce.length !== NONCE_BYTES ||
      nonce.toString('base64url') !== match[2]
    ) {
      return false;
    }

    const expectedSignature = this.sign(encodedPayload);
    if (signature.length !== expectedSignature.length || !timingSafeEqual(signature, expectedSignature)) {
      return false;
    }

    return expiresAt > Math.floor(Date.now() / 1000);
  }

  validate(cookieToken: unknown, headerToken: unknown): boolean {
    if (
      typeof cookieToken !== 'string' ||
      typeof headerToken !== 'string' ||
      cookieToken.length === 0 ||
      cookieToken.length > MAX_TOKEN_LENGTH ||
      headerToken.length !== cookieToken.length
    ) {
      return false;
    }

    const cookieBytes = Buffer.from(cookieToken, 'utf8');
    const headerBytes = Buffer.from(headerToken, 'utf8');
    return timingSafeEqual(cookieBytes, headerBytes) && this.verify(cookieToken);
  }

  private sign(encodedPayload: string): Buffer {
    return createHmac('sha256', this.secret).update(encodedPayload, 'ascii').digest();
  }
}
