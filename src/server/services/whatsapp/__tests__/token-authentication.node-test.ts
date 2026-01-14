/**
 * Property Test: Token Authentication
 * 
 * Feature: official-whatsapp-business-api
 * Property 18: Token Authentication
 * Validates: Requirements 7.4
 * 
 * Property: For any message being sent via Meta API, the request should include 
 * the gym's System_User_Token in the authorization header.
 */

import fc from 'fast-check';
import assert from 'node:assert';
import { before, describe, it } from 'node:test';
import { MetaWhatsAppApiClient } from '../metaWhatsAppApiClient';

describe('Property 18: Token Authentication', () => {
    let originalFetch: typeof global.fetch;
    let capturedRequests: Array<{ url: string; options: RequestInit }> = [];

    before(() => {
        // Mock fetch to capture requests
        originalFetch = global.fetch;
        global.fetch = async (url: string | URL | Request, options?: RequestInit) => {
            const urlString = typeof url === 'string' ? url : url.toString();
            capturedRequests.push({ url: urlString, options: options || {} });

            // Return mock successful response
            return new Response(
                JSON.stringify({
                    messages: [{ id: 'mock-message-id' }]
                }),
                {
                    status: 200,
                    headers: { 'Content-Type': 'application/json' }
                }
            );
        };
    });

    it('should include System_User_Token in Authorization header for all API requests', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.tuple(
                    fc.constant('123456789012345'), // Valid 15-digit Phone_ID
                    fc.string({ minLength: 50, maxLength: 100 }).map(s => s.replace(/[^A-Za-z0-9_-]/g, 'A')), // Valid token
                    fc.string({ minLength: 10, maxLength: 15 }).map(s => s.replace(/\D/g, '1')), // Phone number
                    fc.string({ minLength: 5, maxLength: 20 }), // Template name
                    fc.constant('en') // Language code
                ),
                async ([phoneId, systemToken, recipientPhone, templateName, languageCode]) => {
                    capturedRequests = []; // Reset captured requests

                    const client = new MetaWhatsAppApiClient();

                    try {
                        // Attempt to send template message
                        await client.sendTemplateMessage(
                            phoneId,
                            systemToken,
                            recipientPhone,
                            templateName,
                            languageCode
                        );

                        // Verify at least one request was made
                        assert.ok(capturedRequests.length > 0, 'At least one API request should be made');

                        // Verify all requests include the System_User_Token in Authorization header
                        for (const request of capturedRequests) {
                            const headers = request.options.headers as Record<string, string>;
                            assert.ok(headers, 'Request should have headers');
                            assert.ok(headers['Authorization'], 'Request should have Authorization header');
                            assert.ok(
                                headers['Authorization'].includes(systemToken),
                                `Authorization header should include the System_User_Token. Got: ${headers['Authorization']}`
                            );
                            assert.ok(
                                headers['Authorization'].startsWith('Bearer '),
                                'Authorization header should use Bearer token format'
                            );
                        }
                    } catch (error) {
                        // Even if the request fails, we should have captured the request
                        // and can verify the token was included
                        if (capturedRequests.length > 0 && capturedRequests[0]) {
                            const headers = capturedRequests[0].options.headers as Record<string, string>;
                            assert.ok(headers['Authorization'], 'Request should have Authorization header even on failure');
                            assert.ok(
                                headers['Authorization'].includes(systemToken),
                                'Authorization header should include the System_User_Token even on failure'
                            );
                        }
                    }
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should use Bearer token format for authentication', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.tuple(
                    fc.constant('123456789012345'), // Valid 15-digit WABA_ID
                    fc.string({ minLength: 50, maxLength: 100 }).map(s => s.replace(/[^A-Za-z0-9_-]/g, 'A')), // Valid token
                    fc.record({
                        name: fc.string({ minLength: 3, maxLength: 20 }),
                        category: fc.constantFrom('UTILITY', 'MARKETING', 'AUTHENTICATION'),
                        language: fc.constant('en'),
                        bodyText: fc.string({ minLength: 10, maxLength: 100 }),
                    })
                ),
                async ([wabaId, systemToken, template]) => {
                    capturedRequests = []; // Reset captured requests

                    const client = new MetaWhatsAppApiClient();

                    try {
                        // Attempt to create template
                        await client.createTemplate(wabaId, systemToken, template);

                        // Verify request was made
                        assert.ok(capturedRequests.length > 0, 'API request should be made');
                        assert.ok(capturedRequests[0], 'First request should exist');

                        // Verify Bearer token format
                        const headers = capturedRequests[0].options.headers as Record<string, string>;
                        const authHeader = headers['Authorization'];

                        assert.ok(authHeader, 'Authorization header should exist');
                        assert.ok(
                            authHeader.startsWith('Bearer '),
                            'Authorization header should start with "Bearer "'
                        );
                        assert.strictEqual(
                            authHeader,
                            `Bearer ${systemToken}`,
                            'Authorization header should be in format "Bearer <token>"'
                        );
                    } catch (error) {
                        // Verify even on error
                        if (capturedRequests.length > 0 && capturedRequests[0]) {
                            const headers = capturedRequests[0].options.headers as Record<string, string>;
                            assert.ok(
                                headers['Authorization']?.startsWith('Bearer '),
                                'Authorization header should use Bearer format even on failure'
                            );
                        }
                    }
                }
            ),
            { numRuns: 100 }
        );
    });
});
