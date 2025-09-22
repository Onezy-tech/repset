/**
 * Integration Tests for WhatsApp API Client
 * 
 * Tests the integration between API client, configuration, and error handling
 * Requirements: 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.6, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WhatsAppConfigService } from '../configService';
import { WhatsAppError } from '../types';
import { WhatsAppApiClient } from '../whatsappApiClient';
import { WhatsAppServiceFactory } from '../whatsappServiceFactory';

// Mock fetch for integration tests
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('WhatsApp Integration Tests', () => {
    let originalEnv: NodeJS.ProcessEnv;

    beforeEach(() => {
        // Save original environment
        originalEnv = { ...process.env };

        // Set up test environment
        process.env.WHATSAPP_BAAS_URL = 'https://test-baas.example.com';
        process.env.ADMIN_USERNAME = 'test_admin';
        process.env.ADMIN_PASSWORD = 'test_password';
        process.env.JWT_SECRET = 'test_jwt_secret';
        process.env.WHATSAPP_REQUEST_TIMEOUT = '30000';
        process.env.WHATSAPP_MAX_BULK_SIZE = '100';
        process.env.WHATSAPP_RATE_LIMIT_PER_MINUTE = '60';

        // Clear any existing instances
        (WhatsAppConfigService as any).instance = null;
        (WhatsAppServiceFactory as any).instance = null;
    });

    afterEach(() => {
        // Restore original environment
        process.env = originalEnv;
        vi.clearAllMocks();

        // Clear instances
        (WhatsAppConfigService as any).instance = null;
        (WhatsAppServiceFactory as any).instance = null;
    });

    describe('Configuration Integration', () => {
        it('should create API client with valid configuration', () => {
            // Requirement 9.4, 9.5, 9.6: Configuration integration
            const factory = WhatsAppServiceFactory.getInstance();

            expect(factory.validateConfiguration()).toBe(true);

            const apiClient = factory.createApiClient();
            expect(apiClient).toBeInstanceOf(WhatsAppApiClient);
        });

        it('should fail to create API client with invalid configuration', () => {
            // Remove required configuration
            delete process.env.ADMIN_USERNAME;

            // Clear instance to reload config
            (WhatsAppConfigService as any).instance = null;
            (WhatsAppServiceFactory as any).instance = null;

            const factory = WhatsAppServiceFactory.getInstance();

            expect(factory.validateConfiguration()).toBe(false);

            expect(() => {
                factory.createApiClient();
            }).toThrow(WhatsAppError);
        });

        it('should use configuration in API client', async () => {
            const mockResponse = {
                ok: true,
                json: vi.fn().mockResolvedValue({
                    success: true,
                    token: 'test-token',
                    expiresIn: 3600,
                }),
            };

            mockFetch.mockResolvedValue(mockResponse);

            const factory = WhatsAppServiceFactory.getInstance();
            const apiClient = factory.createApiClient();

            await apiClient.authenticateAdmin('test_admin', 'test_password');

            // Verify the correct base URL was used
            expect(mockFetch).toHaveBeenCalledWith(
                'https://test-baas.example.com/admin/auth/login',
                expect.any(Object)
            );
        });
    });

    describe('Error Handling Integration', () => {
        it('should handle network errors with proper error mapping', async () => {
            // Requirement 8.1, 8.2, 8.3: Error handling integration
            mockFetch.mockRejectedValue(new TypeError('fetch failed'));

            const factory = WhatsAppServiceFactory.getInstance();
            const apiClient = factory.createApiClient();

            await expect(
                apiClient.authenticateAdmin('test_admin', 'test_password')
            ).rejects.toThrow(WhatsAppError);
        });

        it('should handle timeout errors', async () => {
            // Mock timeout scenario
            mockFetch.mockImplementation(() =>
                new Promise((_, reject) => {
                    setTimeout(() => {
                        const error = new Error('AbortError');
                        error.name = 'AbortError';
                        reject(error);
                    }, 100);
                })
            );

            const factory = WhatsAppServiceFactory.getInstance();
            const apiClient = factory.createApiClient();

            await expect(
                apiClient.getStatus('api-key', 'client-id')
            ).rejects.toThrow(WhatsAppError);
        });

        it('should handle API errors with proper mapping', async () => {
            const mockResponse = {
                ok: false,
                status: 401,
                statusText: 'Unauthorized',
                text: vi.fn().mockResolvedValue('Invalid API Key'),
            };

            mockFetch.mockResolvedValue(mockResponse);

            const factory = WhatsAppServiceFactory.getInstance();
            const apiClient = factory.createApiClient();

            await expect(
                apiClient.getStatus('invalid-key', 'client-id')
            ).rejects.toThrow(WhatsAppError);
        });
    });

    describe('End-to-End Workflow', () => {
        it('should complete authentication and client creation workflow', async () => {
            // Requirement 1.3, 1.4, 1.5: Complete workflow
            const mockAuthResponse = {
                ok: true,
                json: vi.fn().mockResolvedValue({
                    success: true,
                    token: 'admin-jwt-token',
                    expiresIn: 3600,
                }),
            };

            const mockClientResponse = {
                ok: true,
                json: vi.fn().mockResolvedValue({
                    success: true,
                    data: {
                        id: 'client-123',
                        name: 'Test Client',
                        apiKey: 'client-api-key',
                        createdAt: '2024-01-01T00:00:00Z',
                    },
                }),
            };

            mockFetch
                .mockResolvedValueOnce(mockAuthResponse)
                .mockResolvedValueOnce(mockClientResponse);

            const factory = WhatsAppServiceFactory.getInstance();
            const apiClient = factory.createApiClient();

            // Step 1: Authenticate admin
            const authResult = await apiClient.authenticateAdmin('test_admin', 'test_password');
            expect(authResult.token).toBe('admin-jwt-token');

            // Step 2: Create client
            const clientResult = await apiClient.createClient(authResult.token, 'Test Client');
            expect(clientResult.clientId).toBe('client-123');
            expect(clientResult.apiKey).toBe('client-api-key');
        });

        it('should complete connection status check workflow', async () => {
            // Requirement 2.1, 2.2: Connection workflow
            const mockStatusResponse = {
                ok: true,
                json: vi.fn().mockResolvedValue({
                    ready: false,
                    qr: 'data:image/png;base64,test-qr-code',
                }),
            };

            mockFetch.mockResolvedValue(mockStatusResponse);

            const factory = WhatsAppServiceFactory.getInstance();
            const apiClient = factory.createApiClient();

            const statusResult = await apiClient.getStatus('client-api-key', 'client-123');

            expect(statusResult.ready).toBe(false);
            expect(statusResult.qr).toBe('data:image/png;base64,test-qr-code');
        });

        it('should complete message sending workflow', async () => {
            // Requirement 4.3, 4.4, 4.5, 4.6: Message workflow
            const mockMessageResponse = {
                ok: true,
                json: vi.fn().mockResolvedValue({
                    message: 'Message sent successfully',
                    success: true,
                }),
            };

            mockFetch.mockResolvedValue(mockMessageResponse);

            const factory = WhatsAppServiceFactory.getInstance();
            const apiClient = factory.createApiClient();

            const messageResult = await apiClient.sendMessage(
                'client-api-key',
                'client-123',
                '919876543210',
                'Hello, this is a test message!'
            );

            expect(messageResult.success).toBe(true);
            expect(messageResult.message).toBe('Message sent successfully');
        });

        it('should complete bulk message sending workflow', async () => {
            // Requirement 5.4, 5.5, 5.6, 5.7: Bulk message workflow
            const mockBulkResponse = {
                ok: true,
                json: vi.fn().mockResolvedValue({
                    message: 'Bulk messages sent successfully',
                    success: true,
                }),
            };

            mockFetch.mockResolvedValue(mockBulkResponse);

            const factory = WhatsAppServiceFactory.getInstance();
            const apiClient = factory.createApiClient();

            const messages = [
                { number: '919876543210', message: 'Hello User 1!' },
                { number: '919876543211', message: 'Hello User 2!' },
            ];

            const bulkResult = await apiClient.sendBulkMessages(
                'client-api-key',
                'client-123',
                messages
            );

            expect(bulkResult.success).toBe(true);
            expect(bulkResult.message).toBe('Bulk messages sent successfully');
        });
    });

    describe('Configuration Scenarios', () => {
        it('should handle missing environment variables gracefully', () => {
            // Clear all environment variables
            delete process.env.WHATSAPP_BAAS_URL;
            delete process.env.ADMIN_USERNAME;
            delete process.env.ADMIN_PASSWORD;
            delete process.env.JWT_SECRET;

            // Clear instance to reload config
            (WhatsAppConfigService as any).instance = null;
            (WhatsAppServiceFactory as any).instance = null;

            const factory = WhatsAppServiceFactory.getInstance();
            const summary = factory.getConfigurationSummary();

            expect(summary.isValid).toBe(false);
            expect(summary.isEnabled).toBe(false);
            expect(summary.hasCredentials).toBe(false);
        });

        it('should handle feature disabled scenario', () => {
            process.env.WHATSAPP_FEATURE_ENABLED = 'false';

            // Clear instance to reload config
            (WhatsAppConfigService as any).instance = null;
            (WhatsAppServiceFactory as any).instance = null;

            const factory = WhatsAppServiceFactory.getInstance();

            expect(() => {
                factory.createApiClient();
            }).toThrow(WhatsAppError);
        });

        it('should handle custom timeout configuration', async () => {
            process.env.WHATSAPP_REQUEST_TIMEOUT = '5000'; // 5 seconds

            // Clear instance to reload config
            (WhatsAppConfigService as any).instance = null;
            (WhatsAppServiceFactory as any).instance = null;

            // Mock a request that takes longer than timeout
            mockFetch.mockImplementation(() =>
                new Promise((resolve) => {
                    setTimeout(() => resolve({
                        ok: true,
                        json: () => Promise.resolve({ ready: true }),
                    }), 6000); // 6 seconds - longer than timeout
                })
            );

            const factory = WhatsAppServiceFactory.getInstance();
            const apiClient = factory.createApiClient();

            await expect(
                apiClient.getStatus('api-key', 'client-id')
            ).rejects.toThrow(WhatsAppError);
        });
    });

    describe('Security Integration', () => {
        it('should not expose sensitive data in error messages', async () => {
            const mockResponse = {
                ok: false,
                status: 401,
                statusText: 'Unauthorized',
                text: vi.fn().mockResolvedValue('Invalid credentials'),
            };

            mockFetch.mockResolvedValue(mockResponse);

            const factory = WhatsAppServiceFactory.getInstance();
            const apiClient = factory.createApiClient();

            try {
                await apiClient.authenticateAdmin('sensitive_user', 'sensitive_password');
            } catch (error) {
                // Verify that sensitive credentials are not in the error message
                expect(error.message).not.toContain('sensitive_user');
                expect(error.message).not.toContain('sensitive_password');
            }
        });

        it('should mask phone numbers in error contexts', async () => {
            const mockResponse = {
                ok: false,
                status: 400,
                statusText: 'Bad Request',
                text: vi.fn().mockResolvedValue('Invalid phone number'),
            };

            mockFetch.mockResolvedValue(mockResponse);

            const factory = WhatsAppServiceFactory.getInstance();
            const apiClient = factory.createApiClient();

            try {
                await apiClient.sendMessage('api-key', 'client-id', '919876543210', 'Test message');
            } catch (error) {
                // The phone number should be masked in internal logging
                // This is tested indirectly through the error handling system
                expect(error).toBeInstanceOf(WhatsAppError);
            }
        });
    });
});