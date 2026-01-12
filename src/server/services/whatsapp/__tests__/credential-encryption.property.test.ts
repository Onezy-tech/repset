/**
 * Property-Based Test for WhatsApp Credential Encryption
 * Feature: official-whatsapp-business-api, Property 41: Credential Encryption at Rest
 * Validates: Requirements 17.1
 * 
 * This test verifies that WhatsApp credentials (System_User_Token, WABA_ID, Phone_ID)
 * are encrypted at rest in the database and can be decrypted correctly.
 */

import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { decryptCredential, encryptCredential, generateEncryptionKey } from '../credentialEncryption';

// Set up a test encryption key before running tests
beforeAll(() => {
    if (!process.env.WHATSAPP_ENCRYPTION_KEY) {
        process.env.WHATSAPP_ENCRYPTION_KEY = generateEncryptionKey();
    }
});

describe('WhatsApp Credential Encryption Property Tests', () => {
    describe('Property 41: Credential Encryption at Rest', () => {
        it('should encrypt and decrypt System_User_Token correctly for all valid tokens', () => {
            fc.assert(
                fc.property(
                    // Generate random System_User_Token (alphanumeric string, 50-200 chars)
                    fc.stringMatching(/^[A-Za-z0-9_-]{50,200}$/),
                    (systemToken) => {
                        // Encrypt the token
                        const encrypted = encryptCredential(systemToken);

                        // Verify encrypted data is different from plaintext
                        expect(encrypted.encrypted).not.toBe(systemToken);
                        expect(encrypted.iv).toBeTruthy();
                        expect(encrypted.tag).toBeTruthy();

                        // Decrypt the token
                        const decrypted = decryptCredential(encrypted);

                        // Verify decrypted matches original
                        expect(decrypted).toBe(systemToken);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should encrypt and decrypt WABA_ID correctly for all valid IDs', () => {
            fc.assert(
                fc.property(
                    // Generate random WABA_ID (15-digit number)
                    fc.stringMatching(/^[0-9]{15}$/),
                    (wabaId) => {
                        // Encrypt the WABA_ID
                        const encrypted = encryptCredential(wabaId);

                        // Verify encrypted data is different from plaintext
                        expect(encrypted.encrypted).not.toBe(wabaId);

                        // Decrypt the WABA_ID
                        const decrypted = decryptCredential(encrypted);

                        // Verify decrypted matches original
                        expect(decrypted).toBe(wabaId);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should encrypt and decrypt Phone_ID correctly for all valid IDs', () => {
            fc.assert(
                fc.property(
                    // Generate random Phone_ID (15-digit number)
                    fc.stringMatching(/^[0-9]{15}$/),
                    (phoneId) => {
                        // Encrypt the Phone_ID
                        const encrypted = encryptCredential(phoneId);

                        // Verify encrypted data is different from plaintext
                        expect(encrypted.encrypted).not.toBe(phoneId);

                        // Decrypt the Phone_ID
                        const decrypted = decryptCredential(encrypted);

                        // Verify decrypted matches original
                        expect(decrypted).toBe(phoneId);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should produce different encrypted values for the same plaintext (due to random IV)', () => {
            fc.assert(
                fc.property(
                    fc.string({ minLength: 10, maxLength: 100 }),
                    (credential) => {
                        // Encrypt the same credential twice
                        const encrypted1 = encryptCredential(credential);
                        const encrypted2 = encryptCredential(credential);

                        // Verify encrypted values are different (due to different IVs)
                        expect(encrypted1.encrypted).not.toBe(encrypted2.encrypted);
                        expect(encrypted1.iv).not.toBe(encrypted2.iv);

                        // But both should decrypt to the same value
                        const decrypted1 = decryptCredential(encrypted1);
                        const decrypted2 = decryptCredential(encrypted2);

                        expect(decrypted1).toBe(credential);
                        expect(decrypted2).toBe(credential);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should handle empty strings correctly', () => {
            const encrypted = encryptCredential('');
            const decrypted = decryptCredential(encrypted);
            expect(decrypted).toBe('');
        });

        it('should handle special characters in credentials', () => {
            fc.assert(
                fc.property(
                    fc.string({ minLength: 1, maxLength: 200 }),
                    (credential) => {
                        const encrypted = encryptCredential(credential);
                        const decrypted = decryptCredential(encrypted);
                        expect(decrypted).toBe(credential);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should fail decryption with tampered encrypted data', () => {
            fc.assert(
                fc.property(
                    fc.string({ minLength: 10, maxLength: 100 }),
                    (credential) => {
                        const encrypted = encryptCredential(credential);

                        // Tamper with the encrypted data
                        const tamperedEncrypted = {
                            ...encrypted,
                            encrypted: encrypted.encrypted.slice(0, -2) + 'XX',
                        };

                        // Decryption should fail
                        expect(() => decryptCredential(tamperedEncrypted)).toThrow();
                    }
                ),
                { numRuns: 50 }
            );
        });

        it('should fail decryption with tampered authentication tag', () => {
            fc.assert(
                fc.property(
                    fc.string({ minLength: 10, maxLength: 100 }),
                    (credential) => {
                        const encrypted = encryptCredential(credential);

                        // Tamper with the authentication tag
                        const tamperedTag = {
                            ...encrypted,
                            tag: encrypted.tag.slice(0, -2) + 'XX',
                        };

                        // Decryption should fail
                        expect(() => decryptCredential(tamperedTag)).toThrow();
                    }
                ),
                { numRuns: 50 }
            );
        });
    });
});
