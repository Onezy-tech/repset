/**
 * Property-Based Test for WhatsApp Credential Encryption (Node Test Runner)
 * Feature: official-whatsapp-business-api, Property 41: Credential Encryption at Rest
 * Validates: Requirements 17.1
 */

import fc from 'fast-check';
import assert from 'node:assert';
import { before, describe, it } from 'node:test';

// Import from the actual implementation
import { decryptCredential, encryptCredential, generateEncryptionKey } from '../credentialEncryption.js';

// Set up a test encryption key before running tests
before(() => {
    if (!process.env.WHATSAPP_ENCRYPTION_KEY) {
        process.env.WHATSAPP_ENCRYPTION_KEY = generateEncryptionKey();
    }
});

describe('WhatsApp Credential Encryption Property Tests', () => {
    it('Property 41: should encrypt and decrypt System_User_Token correctly', () => {
        fc.assert(
            fc.property(
                fc.stringMatching(/^[A-Za-z0-9_-]{50,200}$/),
                (systemToken) => {
                    const encrypted = encryptCredential(systemToken);
                    assert.notStrictEqual(encrypted.encrypted, systemToken);
                    assert.ok(encrypted.iv);
                    assert.ok(encrypted.tag);

                    const decrypted = decryptCredential(encrypted);
                    assert.strictEqual(decrypted, systemToken);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 41: should encrypt and decrypt WABA_ID correctly', () => {
        fc.assert(
            fc.property(
                fc.stringMatching(/^[0-9]{15}$/),
                (wabaId) => {
                    const encrypted = encryptCredential(wabaId);
                    assert.notStrictEqual(encrypted.encrypted, wabaId);

                    const decrypted = decryptCredential(encrypted);
                    assert.strictEqual(decrypted, wabaId);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 41: should encrypt and decrypt Phone_ID correctly', () => {
        fc.assert(
            fc.property(
                fc.stringMatching(/^[0-9]{15}$/),
                (phoneId) => {
                    const encrypted = encryptCredential(phoneId);
                    assert.notStrictEqual(encrypted.encrypted, phoneId);

                    const decrypted = decryptCredential(encrypted);
                    assert.strictEqual(decrypted, phoneId);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 41: should produce different encrypted values for same plaintext', () => {
        fc.assert(
            fc.property(
                fc.string({ minLength: 10, maxLength: 100 }),
                (credential) => {
                    const encrypted1 = encryptCredential(credential);
                    const encrypted2 = encryptCredential(credential);

                    assert.notStrictEqual(encrypted1.encrypted, encrypted2.encrypted);
                    assert.notStrictEqual(encrypted1.iv, encrypted2.iv);

                    const decrypted1 = decryptCredential(encrypted1);
                    const decrypted2 = decryptCredential(encrypted2);

                    assert.strictEqual(decrypted1, credential);
                    assert.strictEqual(decrypted2, credential);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 41: should handle special characters', () => {
        fc.assert(
            fc.property(
                fc.string({ minLength: 1, maxLength: 200 }),
                (credential) => {
                    const encrypted = encryptCredential(credential);
                    const decrypted = decryptCredential(encrypted);
                    assert.strictEqual(decrypted, credential);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 41: should fail with tampered encrypted data', () => {
        fc.assert(
            fc.property(
                fc.string({ minLength: 10, maxLength: 100 }),
                (credential) => {
                    const encrypted = encryptCredential(credential);

                    const tamperedEncrypted = {
                        ...encrypted,
                        encrypted: encrypted.encrypted.slice(0, -2) + 'XX',
                    };

                    assert.throws(() => decryptCredential(tamperedEncrypted));
                }
            ),
            { numRuns: 50 }
        );
    });

    it('Property 41: should fail with tampered authentication tag', () => {
        fc.assert(
            fc.property(
                fc.string({ minLength: 10, maxLength: 100 }),
                (credential) => {
                    const encrypted = encryptCredential(credential);

                    // Tamper with the authentication tag by flipping bits
                    const tagBuffer = Buffer.from(encrypted.tag, 'hex');
                    const firstByte = tagBuffer[0];
                    if (firstByte !== undefined) {
                        tagBuffer[0] = firstByte ^ 0xFF; // Flip all bits in first byte
                    }
                    const tamperedTag = {
                        ...encrypted,
                        tag: tagBuffer.toString('hex'),
                    };

                    assert.throws(() => decryptCredential(tamperedTag));
                }
            ),
            { numRuns: 50 }
        );
    });
});

console.log('Running Property-Based Tests for WhatsApp Credential Encryption...');
