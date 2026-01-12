/**
 * WhatsApp Credential Encryption Service
 * 
 * Provides encryption and decryption utilities for WhatsApp Business API credentials
 * using AES-256-GCM encryption algorithm.
 * 
 * Requirements: 2.7, 17.1
 */

import crypto from 'crypto';

/**
 * Encryption configuration for WhatsApp credentials
 */
const ENCRYPTION_CONFIG = {
    algorithm: 'aes-256-gcm' as const,
    keyLength: 32, // 256 bits
    ivLength: 16,  // 128 bits
    tagLength: 16, // 128 bits
    aad: 'whatsapp-credentials', // Additional authenticated data
} as const;

/**
 * Encrypted credential data structure
 */
export interface EncryptedCredential {
    encrypted: string; // Hex-encoded encrypted data
    iv: string;        // Hex-encoded initialization vector
    tag: string;       // Hex-encoded authentication tag
}

/**
 * Get the encryption key from environment variable
 * @throws {Error} If WHATSAPP_ENCRYPTION_KEY is not set or invalid
 */
function getEncryptionKey(): Buffer {
    const key = process.env.WHATSAPP_ENCRYPTION_KEY;

    if (!key) {
        throw new Error(
            'WHATSAPP_ENCRYPTION_KEY environment variable is not set. ' +
            'Please generate a 256-bit hex key and set it in your environment.'
        );
    }

    const keyBuffer = Buffer.from(key, 'hex');

    if (keyBuffer.length !== ENCRYPTION_CONFIG.keyLength) {
        throw new Error(
            `Invalid WHATSAPP_ENCRYPTION_KEY length. Expected ${ENCRYPTION_CONFIG.keyLength} bytes (${ENCRYPTION_CONFIG.keyLength * 2} hex characters), ` +
            `got ${keyBuffer.length} bytes.`
        );
    }

    return keyBuffer;
}

/**
 * Encrypt a WhatsApp credential using AES-256-GCM
 * 
 * @param plaintext - The credential to encrypt (System_User_Token, WABA_ID, or Phone_ID)
 * @returns Encrypted credential with IV and authentication tag
 * 
 * @example
 * ```typescript
 * const encrypted = encryptCredential('my-secret-token');
 * // Store encrypted.encrypted, encrypted.iv, and encrypted.tag in database
 * ```
 */
export function encryptCredential(plaintext: string): EncryptedCredential {
    const encryptionKey = getEncryptionKey();
    const iv = crypto.randomBytes(ENCRYPTION_CONFIG.ivLength);

    const cipher = crypto.createCipheriv(
        ENCRYPTION_CONFIG.algorithm,
        encryptionKey,
        iv
    ) as crypto.CipherGCM;

    // Set additional authenticated data for extra security
    cipher.setAAD(Buffer.from(ENCRYPTION_CONFIG.aad));

    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const tag = cipher.getAuthTag();

    return {
        encrypted,
        iv: iv.toString('hex'),
        tag: tag.toString('hex'),
    };
}

/**
 * Decrypt a WhatsApp credential using AES-256-GCM
 * 
 * @param encryptedData - The encrypted credential data with IV and tag
 * @returns Decrypted plaintext credential
 * @throws {Error} If decryption fails (tampered data, wrong key, etc.)
 * 
 * @example
 * ```typescript
 * const decrypted = decryptCredential({
 *   encrypted: '...',
 *   iv: '...',
 *   tag: '...'
 * });
 * ```
 */
export function decryptCredential(encryptedData: EncryptedCredential): string {
    const encryptionKey = getEncryptionKey();
    const iv = Buffer.from(encryptedData.iv, 'hex');
    const tag = Buffer.from(encryptedData.tag, 'hex');

    const decipher = crypto.createDecipheriv(
        ENCRYPTION_CONFIG.algorithm,
        encryptionKey,
        iv
    ) as crypto.DecipherGCM;

    // Set additional authenticated data (must match encryption)
    decipher.setAAD(Buffer.from(ENCRYPTION_CONFIG.aad));
    decipher.setAuthTag(tag);

    let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
}

/**
 * Generate a new encryption key for use in WHATSAPP_ENCRYPTION_KEY
 * This is a utility function for initial setup
 * 
 * @returns A 256-bit hex-encoded encryption key
 * 
 * @example
 * ```typescript
 * const key = generateEncryptionKey();
 * console.log('Set this in your .env file:');
 * console.log(`WHATSAPP_ENCRYPTION_KEY=${key}`);
 * ```
 */
export function generateEncryptionKey(): string {
    return crypto.randomBytes(ENCRYPTION_CONFIG.keyLength).toString('hex');
}
