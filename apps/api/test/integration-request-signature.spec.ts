import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  canonicalIntegrationRequest,
  signIntegrationRequest,
  verifyIntegrationSignature,
} from '../src/integrations/integration-request-signature.js';
import { IntegrationHmacGuard } from '../src/integrations/guards/integration-hmac.guard.js';

const apiKey = 'private-test-integration-key';

function makeGuard(client: unknown) {
  return new IntegrationHmacGuard(
    { client } as never,
    { recordS2sSecurityEvent: vi.fn().mockResolvedValue(undefined) } as never,
  );
}

function makeRequest(overrides: Record<string, unknown> = {}) {
  const rawBody = Buffer.from('{"externalUserId":"member-42"}');
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = 'nonce-for-this-request-123';
  const input = { method: 'POST', path: '/integrations/token', timestamp, nonce, rawBody };
  return {
    method: input.method,
    path: input.path,
    rawBody,
    integration: { id: 'integration-id' },
    headers: {
      'x-api-key': apiKey,
      'x-request-timestamp': timestamp,
      'x-request-nonce': nonce,
      'x-request-signature': signIntegrationRequest(apiKey, input),
    },
    ...overrides,
  };
}

function context(request: Record<string, any>) {
  return { switchToHttp: () => ({ getRequest: () => request }) } as never;
}

describe('server-to-server request signatures', () => {
  it('signs the exact body, method, path, timestamp and nonce', () => {
    const input = {
      method: 'POST', path: '/integrations/token', timestamp: '1796731200',
      nonce: 'nonce-12345678901234567890', rawBody: Buffer.from('{"externalUserId":"42"}'),
    };
    const signature = signIntegrationRequest(apiKey, input);
    expect(verifyIntegrationSignature(apiKey, input, signature)).toBe(true);
    expect(verifyIntegrationSignature(`${apiKey}-other`, input, signature)).toBe(false);
    expect(verifyIntegrationSignature(apiKey, { ...input, rawBody: Buffer.from('{}') }, signature)).toBe(false);
    expect(verifyIntegrationSignature(apiKey, input, 'malformed')).toBe(false);
    expect(canonicalIntegrationRequest(input)).toContain('\n/integrations/token\n1796731200\n');
  });

  it('accepts a signed fresh request once and rejects nonce replay', async () => {
    const set = vi.fn().mockResolvedValueOnce('OK').mockResolvedValueOnce(null);
    const guard = makeGuard({ status: 'ready', set });
    const request = makeRequest();
    await expect(guard.canActivate(context(request))).resolves.toBe(true);
    await expect(guard.canActivate(context(request))).rejects.toBeInstanceOf(UnauthorizedException);
    expect(set).toHaveBeenCalledWith(
      's2s:nonce:integration-id:nonce-for-this-request-123', '1', 'EX', 600, 'NX',
    );
  });

  it('rejects expired and incorrectly signed requests before consuming their nonce', async () => {
    const set = vi.fn().mockResolvedValue('OK');
    const guard = makeGuard({ status: 'ready', set });
    const expired = makeRequest();
    const oldTimestamp = String(Math.floor(Date.now() / 1000) - 301);
    expired.headers['x-request-timestamp'] = oldTimestamp;
    await expect(guard.canActivate(context(expired))).rejects.toBeInstanceOf(UnauthorizedException);

    const invalid = makeRequest();
    invalid.headers['x-request-signature'] = '0'.repeat(64);
    await expect(guard.canActivate(context(invalid))).rejects.toBeInstanceOf(UnauthorizedException);
    expect(set).not.toHaveBeenCalled();
  });

  it('fails closed when Redis replay protection is unavailable', async () => {
    const guard = makeGuard(undefined);
    await expect(guard.canActivate(context(makeRequest()))).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
