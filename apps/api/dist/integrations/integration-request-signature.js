import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
export function canonicalIntegrationRequest(input) {
    const bodyHash = createHash('sha256').update(input.rawBody).digest('hex');
    return [
        input.method.toUpperCase(),
        input.path,
        input.timestamp,
        input.nonce,
        bodyHash,
    ].join('\n');
}
export function signIntegrationRequest(apiKey, input) {
    return createHmac('sha256', apiKey)
        .update(canonicalIntegrationRequest(input), 'utf8')
        .digest('hex');
}
export function verifyIntegrationSignature(apiKey, input, suppliedSignature) {
    if (!/^[a-f0-9]{64}$/i.test(suppliedSignature))
        return false;
    const expected = Buffer.from(signIntegrationRequest(apiKey, input), 'hex');
    const supplied = Buffer.from(suppliedSignature, 'hex');
    return supplied.length === expected.length && timingSafeEqual(expected, supplied);
}
//# sourceMappingURL=integration-request-signature.js.map