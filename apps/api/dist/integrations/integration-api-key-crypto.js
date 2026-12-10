import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { ServiceUnavailableException } from '@nestjs/common';
const VERSION = 'v1';
function encryptionKey() {
    const masterSecret = process.env.INTEGRATION_API_KEY_ENCRYPTION_SECRET ?? process.env.JWT_SECRET;
    if (!masterSecret || masterSecret.length < 32) {
        throw new ServiceUnavailableException('Falta configurar la clave de cifrado de las integraciones');
    }
    return createHash('sha256')
        .update('proyectoservice:integration-api-key:v1:', 'utf8')
        .update(masterSecret, 'utf8')
        .digest();
}
export function encryptIntegrationApiKey(apiKey) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
    const ciphertext = Buffer.concat([cipher.update(apiKey, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return [VERSION, iv.toString('base64url'), tag.toString('base64url'), ciphertext.toString('base64url')].join('.');
}
export function decryptIntegrationApiKey(encrypted) {
    const [version, ivEncoded, tagEncoded, ciphertextEncoded] = encrypted.split('.');
    if (version !== VERSION || !ivEncoded || !tagEncoded || !ciphertextEncoded) {
        throw new ServiceUnavailableException('La API key no se puede descifrar con la configuración actual');
    }
    try {
        const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(ivEncoded, 'base64url'));
        decipher.setAuthTag(Buffer.from(tagEncoded, 'base64url'));
        return Buffer.concat([
            decipher.update(Buffer.from(ciphertextEncoded, 'base64url')),
            decipher.final(),
        ]).toString('utf8');
    }
    catch {
        throw new ServiceUnavailableException('La API key no se puede descifrar con la configuración actual');
    }
}
//# sourceMappingURL=integration-api-key-crypto.js.map