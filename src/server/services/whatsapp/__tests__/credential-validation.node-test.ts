/**
 * Property-Based Test for WhatsApp Credential Validation (Node Test Runner)
 * Feature: official-whatsapp-business-api, Property 4: Credential Format Validation
 * Validates: Requirements 2.2
 */

import fc from 'fast-check';
import assert from 'node:assert';
import { describe, it } from 'node:test';

// Import from the actual implementation
import {
    validateAllCredentials,
    validatePhoneId,
    validateSystemUserToken,
    validateWABAId,
} from '../credentialValidation.js';

describe('WhatsApp Credential Validation Property Tests', () => {
    // Property 4: WABA_ID Format Validation
    it('Property 4: should accept valid 15-digit WABA_IDs', () => {
        fc.assert(
            fc.property(
                fc.stringMatching(/^[0-9]{15}$/),
                (wabaId) => {
                    const result = validateWABAId(wabaId);
                    assert.strictEqual(result.valid, true, `Expected valid WABA_ID but got errors: ${result.errors.join(', ')}`);
                    assert.strictEqual(result.errors.length, 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 4: should reject WABA_IDs with incorrect length', () => {
        fc.assert(
            fc.property(
                fc.oneof(
                    fc.stringMatching(/^[0-9]{1,14}$/),  // Too short
                    fc.stringMatching(/^[0-9]{16,20}$/)  // Too long
                ),
                (wabaId) => {
                    const result = validateWABAId(wabaId);
                    assert.strictEqual(result.valid, false);
                    assert.ok(result.errors.length > 0);
                    assert.ok(result.errors.some(e => e.includes('15-digit')));
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 4: should reject WABA_IDs with non-numeric characters', () => {
        fc.assert(
            fc.property(
                fc.string({ minLength: 15, maxLength: 15 }).filter(s => !/^[0-9]{15}$/.test(s)),
                (wabaId) => {
                    const result = validateWABAId(wabaId);
                    assert.strictEqual(result.valid, false);
                    assert.ok(result.errors.length > 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 4: should reject empty or whitespace WABA_IDs', () => {
        fc.assert(
            fc.property(
                fc.oneof(
                    fc.constant(''),
                    fc.constant('   '),
                    fc.constant('\t\n')
                ),
                (wabaId) => {
                    const result = validateWABAId(wabaId);
                    assert.strictEqual(result.valid, false);
                    assert.ok(result.errors.length > 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    // Property 4: Phone_ID Format Validation
    it('Property 4: should accept valid 15-digit Phone_IDs', () => {
        fc.assert(
            fc.property(
                fc.stringMatching(/^[0-9]{15}$/),
                (phoneId) => {
                    const result = validatePhoneId(phoneId);
                    assert.strictEqual(result.valid, true, `Expected valid Phone_ID but got errors: ${result.errors.join(', ')}`);
                    assert.strictEqual(result.errors.length, 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 4: should reject Phone_IDs with incorrect length', () => {
        fc.assert(
            fc.property(
                fc.oneof(
                    fc.stringMatching(/^[0-9]{1,14}$/),  // Too short
                    fc.stringMatching(/^[0-9]{16,20}$/)  // Too long
                ),
                (phoneId) => {
                    const result = validatePhoneId(phoneId);
                    assert.strictEqual(result.valid, false);
                    assert.ok(result.errors.length > 0);
                    assert.ok(result.errors.some(e => e.includes('15-digit')));
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 4: should reject Phone_IDs with non-numeric characters', () => {
        fc.assert(
            fc.property(
                fc.string({ minLength: 15, maxLength: 15 }).filter(s => !/^[0-9]{15}$/.test(s)),
                (phoneId) => {
                    const result = validatePhoneId(phoneId);
                    assert.strictEqual(result.valid, false);
                    assert.ok(result.errors.length > 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 4: should reject empty or whitespace Phone_IDs', () => {
        fc.assert(
            fc.property(
                fc.oneof(
                    fc.constant(''),
                    fc.constant('   '),
                    fc.constant('\t\n')
                ),
                (phoneId) => {
                    const result = validatePhoneId(phoneId);
                    assert.strictEqual(result.valid, false);
                    assert.ok(result.errors.length > 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    // Property 4: System_User_Token Format Validation
    it('Property 4: should accept valid System_User_Tokens', () => {
        fc.assert(
            fc.property(
                fc.stringMatching(/^[A-Za-z0-9_-]{50,200}$/),
                (token) => {
                    const result = validateSystemUserToken(token);
                    assert.strictEqual(result.valid, true, `Expected valid token but got errors: ${result.errors.join(', ')}`);
                    assert.strictEqual(result.errors.length, 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 4: should reject System_User_Tokens that are too short', () => {
        fc.assert(
            fc.property(
                fc.stringMatching(/^[A-Za-z0-9_-]{1,49}$/),
                (token) => {
                    const result = validateSystemUserToken(token);
                    assert.strictEqual(result.valid, false);
                    assert.ok(result.errors.length > 0);
                    assert.ok(result.errors.some(e => e.includes('too short')));
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 4: should reject System_User_Tokens with invalid characters', () => {
        fc.assert(
            fc.property(
                fc.string({ minLength: 50, maxLength: 100 }).filter(s => /[^A-Za-z0-9_-]/.test(s)),
                (token) => {
                    const result = validateSystemUserToken(token);
                    assert.strictEqual(result.valid, false);
                    assert.ok(result.errors.length > 0);
                    assert.ok(result.errors.some(e => e.includes('invalid characters')));
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 4: should reject empty or whitespace System_User_Tokens', () => {
        fc.assert(
            fc.property(
                fc.oneof(
                    fc.constant(''),
                    fc.constant('   '),
                    fc.constant('\t\n')
                ),
                (token) => {
                    const result = validateSystemUserToken(token);
                    assert.strictEqual(result.valid, false);
                    assert.ok(result.errors.length > 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    // Property 4: Combined Credential Validation
    it('Property 4: should accept all valid credentials together', () => {
        fc.assert(
            fc.property(
                fc.stringMatching(/^[0-9]{15}$/),
                fc.stringMatching(/^[0-9]{15}$/),
                fc.stringMatching(/^[A-Za-z0-9_-]{50,200}$/),
                (wabaId, phoneId, token) => {
                    const result = validateAllCredentials(wabaId, phoneId, token);
                    assert.strictEqual(result.valid, true, `Expected all valid credentials but got errors: ${result.errors.join(', ')}`);
                    assert.strictEqual(result.errors.length, 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 4: should reject if any credential is invalid', () => {
        fc.assert(
            fc.property(
                fc.oneof(
                    // Invalid WABA_ID
                    fc.tuple(
                        fc.string({ minLength: 1, maxLength: 14 }),
                        fc.stringMatching(/^[0-9]{15}$/),
                        fc.stringMatching(/^[A-Za-z0-9_-]{50,200}$/)
                    ),
                    // Invalid Phone_ID
                    fc.tuple(
                        fc.stringMatching(/^[0-9]{15}$/),
                        fc.string({ minLength: 1, maxLength: 14 }),
                        fc.stringMatching(/^[A-Za-z0-9_-]{50,200}$/)
                    ),
                    // Invalid Token
                    fc.tuple(
                        fc.stringMatching(/^[0-9]{15}$/),
                        fc.stringMatching(/^[0-9]{15}$/),
                        fc.string({ minLength: 1, maxLength: 49 })
                    )
                ),
                ([wabaId, phoneId, token]) => {
                    const result = validateAllCredentials(wabaId, phoneId, token);
                    assert.strictEqual(result.valid, false);
                    assert.ok(result.errors.length > 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('Property 4: should accumulate all validation errors', () => {
        fc.assert(
            fc.property(
                fc.constant('invalid'),
                fc.constant('invalid'),
                fc.constant('invalid'),
                (wabaId, phoneId, token) => {
                    const result = validateAllCredentials(wabaId, phoneId, token);
                    assert.strictEqual(result.valid, false);
                    // Should have at least 3 errors (one for each invalid credential)
                    assert.ok(result.errors.length >= 3);
                }
            ),
            { numRuns: 100 }
        );
    });
});

console.log('Running Property-Based Tests for WhatsApp Credential Validation...');
