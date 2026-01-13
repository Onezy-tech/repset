/**
 * Unit Tests: Meta WhatsApp API Client
 * Requirements: 2.3, 3.4
 * 
 * Tests:
 * - Successful API calls with mocked responses
 * - Error handling for various Meta API errors
 * - Request payload formatting
 */

import assert from 'node:assert';
import { beforeEach, describe, it, mock } from 'node:test';
import { MetaWhatsAppApiClient, type TemplateInput } from '../metaWhatsAppApiClient';

// Store original fetch
const originalFetch = global.fetch;

describe('MetaWhatsAppApiClient', () => {
    let client: MetaWhatsAppApiClient;
    const mockPhoneId = '123456789012345';
    const mockWabaId = '987654321098765';
    const mockSystemToken = 'EAAG...test_token';

    beforeEach(() => {
        client = new MetaWhatsAppApiClient();
        // Reset fetch mock before each test
        global.fetch = originalFetch;
    });

    describe('sendTemplateMessage', () => {
        it('should send template message successfully', async () => {
            const mockResponse = {
                messages: [{ id: 'wamid.test123' }],
            };

            global.fetch = mock.fn(async () => ({
                ok: true,
                json: async () => mockResponse,
            })) as any;

            const result = await client.sendTemplateMessage(
                mockPhoneId,
                mockSystemToken,
                '+1234567890',
                'welcome_template',
                'en',
                { '1': 'John', '2': 'Gym Name' }
            );

            assert.strictEqual(result.success, true);
            assert.strictEqual(result.phone, '+1234567890');
        });

        it('should format template payload correctly with variables', async () => {
            let capturedPayload: any;

            global.fetch = mock.fn(async (_url: string, options: any) => {
                capturedPayload = JSON.parse(options.body);
                return {
                    ok: true,
                    json: async () => ({ messages: [{ id: 'test' }] }),
                };
            }) as any;

            await client.sendTemplateMessage(
                mockPhoneId,
                mockSystemToken,
                '+1234567890',
                'test_template',
                'en',
                { '1': 'Value1', '2': 'Value2' }
            );

            assert.strictEqual(capturedPayload.messaging_product, 'whatsapp');
            assert.strictEqual(capturedPayload.to, '+1234567890');
            assert.strictEqual(capturedPayload.type, 'template');
            assert.strictEqual(capturedPayload.template.name, 'test_template');
            assert.strictEqual(capturedPayload.template.language.code, 'en');
            assert.strictEqual(capturedPayload.template.components[0].type, 'body');
            assert.strictEqual(capturedPayload.template.components[0].parameters.length, 2);
            assert.strictEqual(capturedPayload.template.components[0].parameters[0].text, 'Value1');
            assert.strictEqual(capturedPayload.template.components[0].parameters[1].text, 'Value2');
        });

        it('should format template payload correctly without variables', async () => {
            let capturedPayload: any;

            global.fetch = mock.fn(async (_url: string, options: any) => {
                capturedPayload = JSON.parse(options.body);
                return {
                    ok: true,
                    json: async () => ({ messages: [{ id: 'test' }] }),
                };
            }) as any;

            await client.sendTemplateMessage(
                mockPhoneId,
                mockSystemToken,
                '+1234567890',
                'simple_template',
                'en'
            );

            assert.strictEqual(capturedPayload.messaging_product, 'whatsapp');
            assert.strictEqual(capturedPayload.template.components, undefined);
        });

        it('should handle Meta API error response', async () => {
            const mockError = {
                error: {
                    message: 'Invalid phone number format',
                    type: 'OAuthException',
                    code: 100,
                },
            };

            global.fetch = mock.fn(async () => ({
                ok: false,
                json: async () => mockError,
            })) as any;

            const result = await client.sendTemplateMessage(
                mockPhoneId,
                mockSystemToken,
                'invalid-phone',
                'test_template',
                'en'
            );

            assert.strictEqual(result.success, false);
            assert.strictEqual(result.error, 'Invalid phone number format');
            assert.strictEqual(result.phone, 'invalid-phone');
        });

        it('should handle network errors', async () => {
            global.fetch = mock.fn(async () => {
                throw new Error('Network error');
            }) as any;

            const result = await client.sendTemplateMessage(
                mockPhoneId,
                mockSystemToken,
                '+1234567890',
                'test_template',
                'en'
            );

            assert.strictEqual(result.success, false);
            assert.strictEqual(result.error, 'Network error');
        });
    });

    describe('createTemplate', () => {
        it('should create template successfully', async () => {
            const mockResponse = {
                id: 'template_123',
                status: 'PENDING',
            };

            global.fetch = mock.fn(async () => ({
                ok: true,
                json: async () => mockResponse,
            })) as any;

            const templateInput: TemplateInput = {
                name: 'welcome_message',
                category: 'UTILITY',
                language: 'en',
                bodyText: 'Welcome {{1}} to {{2}}!',
                variables: ['1', '2'],
            };

            const result = await client.createTemplate(
                mockWabaId,
                mockSystemToken,
                templateInput
            );

            assert.strictEqual(result.success, true);
            assert.strictEqual(result.templateId, 'template_123');
            assert.strictEqual(result.name, 'welcome_message');
            assert.strictEqual(result.status, 'PENDING');
        });

        it('should format template creation payload correctly', async () => {
            let capturedPayload: any;

            global.fetch = mock.fn(async (_url: string, options: any) => {
                capturedPayload = JSON.parse(options.body);
                return {
                    ok: true,
                    json: async () => ({ id: 'test', status: 'PENDING' }),
                };
            }) as any;

            const templateInput: TemplateInput = {
                name: 'payment_reminder',
                category: 'MARKETING',
                language: 'en',
                bodyText: 'Your payment of {{1}} is due on {{2}}',
            };

            await client.createTemplate(mockWabaId, mockSystemToken, templateInput);

            assert.strictEqual(capturedPayload.name, 'payment_reminder');
            assert.strictEqual(capturedPayload.category, 'MARKETING');
            assert.strictEqual(capturedPayload.language, 'en');
            assert.strictEqual(capturedPayload.components[0].type, 'BODY');
            assert.strictEqual(capturedPayload.components[0].text, 'Your payment of {{1}} is due on {{2}}');
        });

        it('should handle template creation error', async () => {
            const mockError = {
                error: {
                    message: 'Template name already exists',
                    type: 'OAuthException',
                    code: 100,
                },
            };

            global.fetch = mock.fn(async () => ({
                ok: false,
                json: async () => mockError,
            })) as any;

            const templateInput: TemplateInput = {
                name: 'duplicate_template',
                category: 'UTILITY',
                language: 'en',
                bodyText: 'Test message',
            };

            const result = await client.createTemplate(
                mockWabaId,
                mockSystemToken,
                templateInput
            );

            assert.strictEqual(result.success, false);
            assert.strictEqual(result.error, 'Template name already exists');
            assert.strictEqual(result.name, 'duplicate_template');
        });

        it('should handle network errors during template creation', async () => {
            global.fetch = mock.fn(async () => {
                throw new Error('Connection timeout');
            }) as any;

            const templateInput: TemplateInput = {
                name: 'test_template',
                category: 'UTILITY',
                language: 'en',
                bodyText: 'Test',
            };

            const result = await client.createTemplate(
                mockWabaId,
                mockSystemToken,
                templateInput
            );

            assert.strictEqual(result.success, false);
            assert.strictEqual(result.error, 'Connection timeout');
        });
    });

    describe('getTemplateStatus', () => {
        it('should get template status successfully', async () => {
            const mockResponse = {
                data: [
                    {
                        id: 'template_123',
                        name: 'welcome_message',
                        status: 'APPROVED',
                    },
                ],
            };

            global.fetch = mock.fn(async () => ({
                ok: true,
                json: async () => mockResponse,
            })) as any;

            const result = await client.getTemplateStatus(
                mockWabaId,
                mockSystemToken,
                'welcome_message'
            );

            assert.strictEqual(result.name, 'welcome_message');
            assert.strictEqual(result.status, 'APPROVED');
            assert.strictEqual(result.id, 'template_123');
        });

        it('should handle rejected template status', async () => {
            const mockResponse = {
                data: [
                    {
                        id: 'template_456',
                        name: 'rejected_template',
                        status: 'REJECTED',
                        rejected_reason: 'Template violates Meta policies',
                    },
                ],
            };

            global.fetch = mock.fn(async () => ({
                ok: true,
                json: async () => mockResponse,
            })) as any;

            const result = await client.getTemplateStatus(
                mockWabaId,
                mockSystemToken,
                'rejected_template'
            );

            assert.strictEqual(result.status, 'REJECTED');
            assert.strictEqual(result.rejectionReason, 'Template violates Meta policies');
        });

        it('should throw error when template not found', async () => {
            const mockResponse = {
                data: [],
            };

            global.fetch = mock.fn(async () => ({
                ok: true,
                json: async () => mockResponse,
            })) as any;

            await assert.rejects(
                async () => {
                    await client.getTemplateStatus(
                        mockWabaId,
                        mockSystemToken,
                        'nonexistent_template'
                    );
                },
                {
                    message: "Template 'nonexistent_template' not found",
                }
            );
        });

        it('should handle Meta API error', async () => {
            const mockError = {
                error: {
                    message: 'Invalid access token',
                    type: 'OAuthException',
                    code: 190,
                },
            };

            global.fetch = mock.fn(async () => ({
                ok: false,
                json: async () => mockError,
            })) as any;

            await assert.rejects(
                async () => {
                    await client.getTemplateStatus(
                        mockWabaId,
                        mockSystemToken,
                        'test_template'
                    );
                },
                {
                    message: 'Invalid access token',
                }
            );
        });
    });

    describe('deleteTemplate', () => {
        it('should delete template successfully', async () => {
            const mockResponse = {
                success: true,
            };

            global.fetch = mock.fn(async () => ({
                ok: true,
                json: async () => mockResponse,
            })) as any;

            const result = await client.deleteTemplate(
                mockWabaId,
                mockSystemToken,
                'old_template'
            );

            assert.strictEqual(result.success, true);
            assert.strictEqual(result.error, undefined);
        });

        it('should handle deletion error', async () => {
            const mockError = {
                error: {
                    message: 'Template not found',
                    type: 'OAuthException',
                    code: 100,
                },
            };

            global.fetch = mock.fn(async () => ({
                ok: false,
                json: async () => mockError,
            })) as any;

            const result = await client.deleteTemplate(
                mockWabaId,
                mockSystemToken,
                'nonexistent_template'
            );

            assert.strictEqual(result.success, false);
            assert.strictEqual(result.error, 'Template not found');
        });

        it('should handle network errors during deletion', async () => {
            global.fetch = mock.fn(async () => {
                throw new Error('Network failure');
            }) as any;

            const result = await client.deleteTemplate(
                mockWabaId,
                mockSystemToken,
                'test_template'
            );

            assert.strictEqual(result.success, false);
            assert.strictEqual(result.error, 'Network failure');
        });
    });

    describe('validateCredentialsFormat', () => {
        it('should validate correct credentials', () => {
            const result = client.validateCredentialsFormat(
                '123456789012345',
                '987654321098765',
                'EAAG...valid_token'
            );

            assert.strictEqual(result.valid, true);
            assert.strictEqual(result.errors.length, 0);
        });

        it('should reject invalid WABA_ID format', () => {
            const result = client.validateCredentialsFormat(
                '12345', // Too short
                '987654321098765',
                'EAAG...valid_token'
            );

            assert.strictEqual(result.valid, false);
            assert.ok(result.errors.some((e: string) => e.includes('WABA_ID')));
        });

        it('should reject invalid Phone_ID format', () => {
            const result = client.validateCredentialsFormat(
                '123456789012345',
                'abc123', // Not a number
                'EAAG...valid_token'
            );

            assert.strictEqual(result.valid, false);
            assert.ok(result.errors.some((e: string) => e.includes('Phone_ID')));
        });

        it('should reject empty System_User_Token', () => {
            const result = client.validateCredentialsFormat(
                '123456789012345',
                '987654321098765',
                ''
            );

            assert.strictEqual(result.valid, false);
            assert.ok(result.errors.some((e: string) => e.includes('System_User_Token')));
        });

        it('should return multiple errors for multiple invalid fields', () => {
            const result = client.validateCredentialsFormat(
                'invalid',
                'invalid',
                ''
            );

            assert.strictEqual(result.valid, false);
            assert.strictEqual(result.errors.length, 3);
        });
    });
});
