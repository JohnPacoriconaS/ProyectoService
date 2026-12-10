import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { CsrfTokenService } from '../src/admin-auth/csrf/csrf-token.service.js';

function createService(secret = randomBytes(32).toString('base64url')) {
  const config = {
    getOrThrow: vi.fn().mockReturnValue(secret),
  } as unknown as ConfigService;
  return new CsrfTokenService(config);
}

describe('CsrfTokenService', () => {
  it('generates a versioned, expiring token with a valid signature', () => {
    const service = createService();
    const generated = service.generate();
    const [payloadPart] = generated.token.split('.');
    const payload = Buffer.from(payloadPart, 'base64url').toString('utf8');

    expect(payload).toMatch(/^v1\.\d+\.[A-Za-z0-9_-]{43}$/);
    expect(generated.expiresAt).toBeGreaterThan(Math.floor(Date.now() / 1000));
    expect(generated.expiresIn).toBe(2 * 60 * 60);
    expect(service.verify(generated.token)).toBe(true);
    expect(service.validate(generated.token, generated.token)).toBe(true);
  });

  it('rejects a token with an invalid signature or a different signing secret', () => {
    const service = createService();
    const generated = service.generate();
    const [payload, signature] = generated.token.split('.');
    const changedSignature = `${signature[0] === 'A' ? 'B' : 'A'}${signature.slice(1)}`;

    expect(service.verify(`${payload}.${changedSignature}`)).toBe(false);
    expect(createService().verify(generated.token)).toBe(false);
  });

  it('rejects an expired token', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-07T12:00:00.000Z'));
    try {
      const service = createService();
      const generated = service.generate();
      vi.advanceTimersByTime((generated.expiresIn + 1) * 1000);
      expect(service.verify(generated.token)).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    '',
    'not-a-token',
    'a.b.c',
    '....',
    `${'A'.repeat(300)}.signature`,
    '!!!!.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  ])('rejects malformed token %s', (token) => {
    expect(createService().verify(token)).toBe(false);
  });

  it('requires the CSRF header to match the cookie token', () => {
    const service = createService();
    const first = service.generate().token;
    const second = service.generate().token;

    expect(service.validate(first, first)).toBe(true);
    expect(service.validate(first, second)).toBe(false);
    expect(service.validate(first, `${first}x`)).toBe(false);
    expect(service.validate(undefined, first)).toBe(false);
  });

  it('rejects malformed CSRF secrets at construction', () => {
    const config = {
      getOrThrow: vi.fn().mockReturnValue('not-a-valid-secret'),
    } as unknown as ConfigService;

    expect(() => new CsrfTokenService(config)).toThrow(/CSRF_SECRET/);
  });
});
