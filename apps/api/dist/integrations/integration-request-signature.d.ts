export interface IntegrationSignatureInput {
    method: string;
    path: string;
    timestamp: string;
    nonce: string;
    rawBody: Buffer;
}
export declare function canonicalIntegrationRequest(input: IntegrationSignatureInput): string;
export declare function signIntegrationRequest(apiKey: string, input: IntegrationSignatureInput): string;
export declare function verifyIntegrationSignature(apiKey: string, input: IntegrationSignatureInput, suppliedSignature: string): boolean;
