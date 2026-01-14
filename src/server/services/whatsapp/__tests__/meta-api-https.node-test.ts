/**
 * Property-Based Test: HTTPS Communication
 * Feature: official-whatsapp-business-api, Property 42: HTTPS Communication
 * Validates: Requirements 17.2
 * 
 * Property: For any API call to Meta's WhatsApp API, the request should use HTTPS protocol.
 */

import fc from 'fast-check';
import assert from 'node:assert';
import { describe, it } from 'node:test';
import { MetaWhatsAppApiClient } from '../metaWhatsAppApiClient';

describe('Property 42: HTTPS Communication', () => {
    it('should enforce HTTPS for all Meta API requests', async () => {
        await fc.assert(
            fc.asyncProperty(
                // Generate various URL patterns (some HTTP, some HTTPS)
                fc.oneof(
                    fc.constant('http://'),
                    fc.constant('https://'),
                    fc.constant('ftp://'),
                    fc.constant('')
                ),
                fc.string({ minLength: 5, maxLength: 50 }),
                fc.string({ minLength: 10, maxLength: 100 }),
                async (protocol, domain, path) => {
                    const client = new MetaWhatsAppApiClient();

                    // Access the private makeRequest method via reflection for testing
                    const makeRequest = (client as any).makeRequest.bind(client);

                    const testUrl = `${protocol}${domain}${path}`;

                    try {
                        await makeRequest(testUrl, {
                            method: 'GET',
                            headers: {},
                        });

                        // If the URL doesn't start with https://, the request should have thrown
                        if (!testUrl.startsWith('https://')) {
                            assert.fail('Expected HTTPS enforcement error for non-HTTPS URL');
                        }
                    } catch (error) {
                        // If URL doesn't start with https://, we expect an HTTPS enforcement error
                        if (!testUrl.startsWith('https://')) {
                            assert.ok(
                                error instanceof Error &&
                                error.message.includes('HTTPS is required'),
                                'Should throw HTTPS enforcement error for non-HTTPS URLs'
                            );
                        }
                        // For HTTPS URLs, other errors (like network errors) are acceptable
                        // since we're testing the HTTPS enforcement, not actual API calls
                    }
                }
            ),
            { numRuns: 20 }
        );
    });

    it('should allow HTTPS URLs to proceed to network layer', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 5, maxLength: 50 }),
                fc.string({ minLength: 10, maxLength: 100 }),
                async (domain, path) => {
                    const client = new MetaWhatsAppApiClient();
                    const makeRequest = (client as any).makeRequest.bind(client);

                    const testUrl = `https://${domain}${path}`;

                    try {
                        await makeRequest(testUrl, {
                            method: 'GET',
                            headers: {},
                        });
                        // If it succeeds, that's fine (unlikely with random domains)
                    } catch (error) {
                        // Should NOT be an HTTPS enforcement error
                        assert.ok(
                            !(error instanceof Error && error.message.includes('HTTPS is required')),
                            'Should not throw HTTPS enforcement error for HTTPS URLs'
                        );
                        // Other errors (network, timeout, etc.) are expected and acceptable
                    }
                }
            ),
            { numRuns: 20 }
        );
    });

    it('should reject HTTP URLs immediately without network call', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 5, maxLength: 50 }),
                async (domain) => {
                    const client = new MetaWhatsAppApiClient();
                    const makeRequest = (client as any).makeRequest.bind(client);

                    const httpUrl = `http://${domain}/api/test`;

                    try {
                        await makeRequest(httpUrl, {
                            method: 'GET',
                            headers: {},
                        });
                        assert.fail('Should have thrown HTTPS enforcement error');
                    } catch (error) {
                        assert.ok(
                            error instanceof Error &&
                            error.message.includes('HTTPS is required'),
                            'Should throw HTTPS enforcement error for HTTP URLs'
                        );
                    }
                }
            ),
            { numRuns: 20 }
        );
    });

    it('should validate HTTPS enforcement before any network activity', async () => {
        const client = new MetaWhatsAppApiClient();
        const makeRequest = (client as any).makeRequest.bind(client);

        // Test with various non-HTTPS protocols
        const nonHttpsProtocols = ['http://', 'ftp://', 'ws://', 'file://', ''];

        for (const protocol of nonHttpsProtocols) {
            const url = `${protocol}example.com/api/test`;

            try {
                await makeRequest(url, {
                    method: 'GET',
                    headers: {},
                });
                assert.fail(`Should have thrown HTTPS enforcement error for ${protocol}`);
            } catch (error) {
                assert.ok(
                    error instanceof Error &&
                    error.message.includes('HTTPS is required'),
                    `Should throw HTTPS enforcement error for ${protocol}`
                );
            }
        }
    });
});
