import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export interface IntegrationSignatureInput {
  method: string;
  path: string;
  timestamp: string;
  nonce: string;
  rawBody: Buffer;
}

export function canonicalIntegrationRequest(input: IntegrationSignatureInput): string {
  const bodyHash = createHash('sha256').update(input.rawBody).digest('hex');
  return [
    input.method.toUpperCase(),
    input.path,
    input.timestamp,
    input.nonce,
    bodyHash,
  ].join('\n');
}

export function signIntegrationRequest(
  apiKey: string,
  input: IntegrationSignatureInput,
): string {
  return createHmac('sha256', apiKey)
    .update(canonicalIntegrationRequest(input), 'utf8')
    .digest('hex');
}

export function verifyIntegrationSignature(
  apiKey: string,
  input: IntegrationSignatureInput,
  suppliedSignature: string,
): boolean {
  if (!/^[a-f0-9]{64}$/i.test(suppliedSignature)) return false;
  const expected = Buffer.from(signIntegrationRequest(apiKey, input), 'hex');
  const supplied = Buffer.from(suppliedSignature, 'hex');
  return supplied.length === expected.length && timingSafeEqual(expected, supplied);
}
