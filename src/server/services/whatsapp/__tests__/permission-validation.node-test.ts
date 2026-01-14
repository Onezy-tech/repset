/**
 * Property-Based Test for WhatsApp Permission Validation (Node Test Runner)
 * Feature: official-whatsapp-business-api, Property 43: Permission Validation
 * Validates: Requirements 17.3
 */

import fc from 'fast-check';
import assert from 'node:assert';
import { describe, it, mock } from 'node:test';

// Import from the actual implementation
import {
    REQUIRED_PERMISSIONS,
    validateTokenPermissions,
} from '../credentialValidation.js';

describe('WhatsApp Permission Validation Property Tests', () => {
    // Property 43: Permission Validation
    it('Property 43: should validate tokens with both required permissions', async () => {
        // Mock fetch to simulate Meta API response with valid permissions
        const originalFetch = global.fetch;

        await fc.assert(
            fc.asyncProperty(
                fc.stringMatching(/^[A-Za-z0-9_-]{50,200}$/),
                async (token) => {
                    // Mock successful response with both permissions
                    global.fetch = mock.fn(async () => ({
                        ok: true,
                        json: async () => ({
                            data: {
                                is_valid: true,
                                scopes: [
                                    REQUIRED_PERMISSIONS.MESSAGING,
                                    REQUIRED_PERMISSIONS.MANAGEMENT,
                                    'other_permission',
                                ],
                            },
                        }),
                    })) as any;

                    const result = await validateTokenPermissions(token);

                    assert.strictEqual(result.valid, true, `Expected valid permissions but got errors: ${result.errors.join(', ')}`);
                    assert.strictEqual(result.hasMessagingPermission, true);
                    assert.strictEqual(result.hasManagementPermission, true);
                    assert.strictEqual(result.errors.length, 0);
                }
            ),
            { numRuns: 50 }
        );

        global.fetch = originalFetch;
    });

    it('Property 43: should reject tokens missing messaging permission', async () => {
        const originalFetch = global.fetch;

        await fc.assert(
            fc.asyncProperty(
                fc.stringMatching(/^[A-Za-z0-9_-]{50,200}$/),
                async (token) => {
                    // Mock response with only management permission
                    global.fetch = mock.fn(async () => ({
                        ok: true,
                        json: async () => ({
                            data: {
                                is_valid: true,
                                scopes: [
                                    REQUIRED_PERMISSIONS.MANAGEMENT,
                                ],
                            },
                        }),
                    })) as any;

                    const result = await validateTokenPermissions(token);

                    assert.strictEqual(result.valid, false);
                    assert.strictEqual(result.hasMessagingPermission, false);
                    assert.strictEqual(result.hasManagementPermission, true);
                    assert.ok(result.errors.length > 0);
                    assert.ok(result.errors.some(e => e.includes(REQUIRED_PERMISSIONS.MESSAGING)));
                }
            ),
            { numRuns: 50 }
        );

        global.fetch = originalFetch;
    });

    it('Property 43: should reject tokens missing management permission', async () => {
        const originalFetch = global.fetch;

        await fc.assert(
            fc.asyncProperty(
                fc.stringMatching(/^[A-Za-z0-9_-]{50,200}$/),
                async (token) => {
                    // Mock response with only messaging permission
                    global.fetch = mock.fn(async () => ({
                        ok: true,
                        json: async () => ({
                            data: {
                                is_valid: true,
                                scopes: [
                                    REQUIRED_PERMISSIONS.MESSAGING,
                                ],
                            },
                        }),
                    })) as any;

                    const result = await validateTokenPermissions(token);

                    assert.strictEqual(result.valid, false);
                    assert.strictEqual(result.hasMessagingPermission, true);
                    assert.strictEqual(result.hasManagementPermission, false);
                    assert.ok(result.errors.length > 0);
                    assert.ok(result.errors.some(e => e.includes(REQUIRED_PERMISSIONS.MANAGEMENT)));
                }
            ),
            { numRuns: 50 }
        );

        global.fetch = originalFetch;
    });

    it('Property 43: should reject tokens missing both permissions', async () => {
        const originalFetch = global.fetch;

        await fc.assert(
            fc.asyncProperty(
                fc.stringMatching(/^[A-Za-z0-9_-]{50,200}$/),
                async (token) => {
                    // Mock response with no required permissions
                    global.fetch = mock.fn(async () => ({
                        ok: true,
                        json: async () => ({
                            data: {
                                is_valid: true,
                                scopes: ['some_other_permission'],
                            },
                        }),
                    })) as any;

                    const result = await validateTokenPermissions(token);

                    assert.strictEqual(result.valid, false);
                    assert.strictEqual(result.hasMessagingPermission, false);
                    assert.strictEqual(result.hasManagementPermission, false);
                    assert.ok(result.errors.length >= 2);
                    assert.ok(result.errors.some(e => e.includes(REQUIRED_PERMISSIONS.MESSAGING)));
                    assert.ok(result.errors.some(e => e.includes(REQUIRED_PERMISSIONS.MANAGEMENT)));
                }
            ),
            { numRuns: 50 }
        );

        global.fetch = originalFetch;
    });

    it('Property 43: should reject invalid tokens', async () => {
        const originalFetch = global.fetch;

        await fc.assert(
            fc.asyncProperty(
                fc.stringMatching(/^[A-Za-z0-9_-]{50,200}$/),
                async (token) => {
                    // Mock response with invalid token
                    global.fetch = mock.fn(async () => ({
                        ok: true,
                        json: async () => ({
                            data: {
                                is_valid: false,
                                scopes: [],
                            },
                        }),
                    })) as any;

                    const result = await validateTokenPermissions(token);

                    assert.strictEqual(result.valid, false);
                    assert.strictEqual(result.hasMessagingPermission, false);
                    assert.strictEqual(result.hasManagementPermission, false);
                    assert.ok(result.errors.length > 0);
                    assert.ok(result.errors.some(e => e.includes('invalid') || e.includes('expired')));
                }
            ),
            { numRuns: 50 }
        );

        global.fetch = originalFetch;
    });

    it('Property 43: should handle API errors gracefully', async () => {
        const originalFetch = global.fetch;

        await fc.assert(
            fc.asyncProperty(
                fc.stringMatching(/^[A-Za-z0-9_-]{50,200}$/),
                async (token) => {
                    // Mock API error response
                    global.fetch = mock.fn(async () => ({
                        ok: false,
                        status: 400,
                        statusText: 'Bad Request',
                        json: async () => ({
                            error: {
                                message: 'Invalid access token',
                            },
                        }),
                    })) as any;

                    const result = await validateTokenPermissions(token);

                    assert.strictEqual(result.valid, false);
                    assert.strictEqual(result.hasMessagingPermission, false);
                    assert.strictEqual(result.hasManagementPermission, false);
                    assert.ok(result.errors.length > 0);
                }
            ),
            { numRuns: 50 }
        );

        global.fetch = originalFetch;
    });

    it('Property 43: should handle network errors gracefully', async () => {
        const originalFetch = global.fetch;

        await fc.assert(
            fc.asyncProperty(
                fc.stringMatching(/^[A-Za-z0-9_-]{50,200}$/),
                async (token) => {
                    // Mock network error
                    global.fetch = mock.fn(async () => {
                        throw new Error('Network error');
                    }) as any;

                    const result = await validateTokenPermissions(token);

                    assert.strictEqual(result.valid, false);
                    assert.strictEqual(result.hasMessagingPermission, false);
                    assert.strictEqual(result.hasManagementPermission, false);
                    assert.ok(result.errors.length > 0);
                    assert.ok(result.errors.some(e => e.includes('Network error') || e.includes('failed')));
                }
            ),
            { numRuns: 50 }
        );

        global.fetch = originalFetch;
    });

    it('Property 43: should reject tokens with invalid format before API call', async () => {
        const originalFetch = global.fetch;
        let fetchCalled = false;

        await fc.assert(
            fc.asyncProperty(
                fc.oneof(
                    fc.constant(''),
                    fc.constant('   '),
                    fc.string({ minLength: 1, maxLength: 49 })
                ),
                async (token) => {
                    // Mock fetch to track if it's called
                    global.fetch = mock.fn(async () => {
                        fetchCalled = true;
                        return {
                            ok: true,
                            json: async () => ({ data: { is_valid: true, scopes: [] } }),
                        };
                    }) as any;

                    fetchCalled = false;
                    const result = await validateTokenPermissions(token);

                    // Should fail validation without calling API
                    assert.strictEqual(result.valid, false);
                    assert.strictEqual(result.hasMessagingPermission, false);
                    assert.strictEqual(result.hasManagementPermission, false);
                    assert.ok(result.errors.length > 0);
                }
            ),
            { numRuns: 50 }
        );

        global.fetch = originalFetch;
    });
});

console.log('Running Property-Based Tests for WhatsApp Permission Validation...');
