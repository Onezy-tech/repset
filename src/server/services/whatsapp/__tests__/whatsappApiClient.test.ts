/**
 * Unit Tests for WhatsAppApiClient
 * 
 * Tests API client methods, error handling, and response validation
 * Requirements: 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.6, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WhatsAppError } from '../types';
import { WhatsAppApiClient } from '../whatsappApiClient';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock WhatsAppConfigService
vi.mock('../configService', () => ({
    WhatsAppConfigService: {
        getInstance: vi.fn(() => ({
            getApiConfig: vi.fn(() => ({
                baseUrl: 'https://test-baas.example.com',
                timeout: 30000,
                maxBulkSize: 100,
                rateLimitPerMinute: 60,
            })),
        })),
    },
}));

describe('WhatsAppApiClient', () => {
    let apiClient: WhatsAppApiClient;
    let mockResponse: any;

    beforeEach(() => {
        apiClient = new WhatsAppApiClient();
        mockResponse = {
            ok: true,
            status: 200,
            statusText: 'OK',
            json: vi.fn(),
            text: vi.fn(),
        };
        mockFetch.mockResolvedValue(mockResponse);
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    describe('authenticateAdmin', () => {
        it('should authenticate admin successfully', async () => {
            // Requirement 1.3, 9.1, 9.2: Admin authentication
            const mockAuthResponse = {
                success: true,
                token: 'test-jwt-token',
                expiresIn: 3600,
                message: 'Authentication successful',
            };

            mockResponse.json.mockResolvedValue(mockAuthResponse);

            const result = await apiClient.authenticateAdmin('test_admin', 'test_password');

            expect(mockFetch).toHaveBeenCalledWith(
                'https://test-baas.example.com/admin/auth/login',
                expect.objectContaining({
                    method: 'POST',
                    headers: expect.objectContaining({
                        'Content-Type': 'application/json',
                    }),
                    body: JSON.stringify({
                        username: 'test_admin',
                        password: 'test_password',
                    }),
                })
            );

            expect(result).toEqual({
                token: 'test-jwt-token',
                expiresIn: 3600,
            });
        });

        it('should handle authentication failure', async () => {
            const mockAuthResponse = {
                success: false,
                message: 'Invalid credentials',
            };

            mockResponse.json.mockResolvedValue(mockAuthResponse);

            await expect(
                apiClient.authenticateAdmin('invalid_user', 'invalid_password')
            ).rejects.toThrow('Authentication failed: Invalid credentials');
        });

        it('should handle network errors', async () => {
            mockFetch.mockRejectedValue(new TypeError('fetch failed'));

            await expect(
                apiClient.authenticateAdmin('test_admin', 'test_password')
            ).rejects.toThrow(WhatsAppError);
        });
    });

    describe('createClient', () => {
        it('should create client successfully', async () => {
            // Requirement 1.4, 1.5: Client creation
            const mockClientResponse = {
                success: true,
                data: {
                    id: 'client-123',
                    name: 'Test Client',
                    apiKey: 'api-key-456',
                    createdAt: '2024-01-01T00:00:00Z',
                },
                message: 'Client created successfully',
            };

            mockResponse.json.mockResolvedValue(mockClientResponse);

            const result = await apiClient.createClient('test-token', 'Test Client');

            expect(mockFetch).toHaveBeenCalledWith(
                'https://test-baas.example.com/admin/clients',
                expect.objectContaining({
                    method: 'POST',
                    headers: expect.objectContaining({
                        'Authorization': 'Bearer test-token',
                        'Content-Type': 'application/json',
                    }),
                    body: JSON.stringify({
                        name: 'Test Client',
                    }),
                })
            );

            expect(result).toEqual({
                clientId: 'client-123',
                apiKey: 'api-key-456',
            });
        });

        it('should handle client creation failure', async () => {
            const mockClientResponse = {
                success: false,
                message: 'Client creation failed',
            };

            mockResponse.json.mockResolvedValue(mockClientResponse);

            await expect(
                apiClient.createClient('test-token', 'Test Client')
            ).rejects.toThrow('Client creation failed: Client creation failed');
        });
    });

    describe('getStatus', () => {
        it('should get connection status successfully', async () => {
            // Requirement 2.1, 2.2: Connection status
            const mockStatusResponse = {
                ready: true,
                name: 'Test WhatsApp',
            };

            mockResponse.json.mockResolvedValue(mockStatusResponse);

            const result = await apiClient.getStatus('api-key-456', 'client-123');

            expect(mockFetch).toHaveBeenCalledWith(
                'https://test-baas.example.com/client/client-123/status',
                expect.objectContaining({
                    method: 'GET',
                    headers: expect.objectContaining({
                        'Authorization': 'Bearer api-key-456',
                    }),
                })
            );

            expect(result).toEqual({
                ready: true,
                name: 'Test WhatsApp',
            });
        });

        it('should get QR code when not connected', async () => {
            const mockStatusResponse = {
                ready: false,
                qr: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...',
            };

            mockResponse.json.mockResolvedValue(mockStatusResponse);

            const result = await apiClient.getStatus('api-key-456', 'client-123');

            expect(result).toEqual({
                ready: false,
                qr: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...',
            });
        });
    });

    describe('disconnect', () => {
        it('should disconnect client successfully', async () => {
            // Requirement 2.6: Disconnect functionality
            const mockDisconnectResponse = {
                success: true,
                message: 'Client disconnected successfully',
            };

            mockResponse.json.mockResolvedValue(mockDisconnectResponse);

            await apiClient.disconnect('api-key-456', 'client-123');

            expect(mockFetch).toHaveBeenCalledWith(
                'https://test-baas.example.com/client/client-123/disconnect',
                expect.objectContaining({
                    method: 'POST',
                    headers: expect.objectContaining({
                        'Authorization': 'Bearer api-key-456',
                    }),
                })
            );
        });
    });

    describe('sendMessage', () => {
        it('should send message successfully', async () => {
            // Requirement 4.3, 4.4, 4.5, 4.6: Message sending
            const mockMessageResponse = {
                message: 'Message sent successfully',
                success: true,
            };

            mockResponse.json.mockResolvedValue(mockMessageResponse);

            const result = await apiClient.sendMessage(
                'api-key-456',
                'client-123',
                '919876543210',
                'Hello, this is a test message!'
            );

            expect(mockFetch).toHaveBeenCalledWith(
                'https://test-baas.example.com/client/client-123/send',
                expect.objectContaining({
                    method: 'POST',
                    headers: expect.objectContaining({
                        'Authorization': 'Bearer api-key-456',
                        'Content-Type': 'application/json',
                    }),
                    body: JSON.stringify({
                        number: '919876543210',
                        message: 'Hello, this is a test message!',
                    }),
                })
            );

            expect(result).toEqual({
                message: 'Message sent successfully',
                success: true,
            });
        });

        it('should handle message send failure', async () => {
            const mockMessageResponse = {
                message: 'Message send failed',
                success: false,
            };

            mockResponse.json.mockResolvedValue(mockMessageResponse);

            const result = await apiClient.sendMessage(
                'api-key-456',
                'client-123',
                '919876543210',
                'Hello, this is a test message!'
            );

            expect(result).toEqual({
                message: 'Message send failed',
                success: false,
            });
        });
    });

    describe('sendBulkMessages', () => {
        it('should send bulk messages successfully', async () => {
            // Requirement 5.4, 5.5, 5.6, 5.7: Bulk messaging
            const mockBulkResponse = {
                message: 'Bulk messages sent successfully',
                success: true,
            };

            mockResponse.json.mockResolvedValue(mockBulkResponse);

            const messages = [
                { number: '919876543210', message: 'Hello User 1!' },
                { number: '919876543211', message: 'Hello User 2!' },
            ];

            const result = await apiClient.sendBulkMessages('api-key-456', 'client-123', messages);

            expect(mockFetch).toHaveBeenCalledWith(
                'https://test-baas.example.com/client/client-123/send-bulk',
                expect.objectContaining({
                    method: 'POST',
                    headers: expect.objectContaining({
                        'Authorization': 'Bearer api-key-456',
                        'Content-Type': 'application/json',
                    }),
                    body: JSON.stringify({
                        messages: [
                            { number: '919876543210', message: 'Hello User 1!' },
                            { number: '919876543211', message: 'Hello User 2!' },
                        ],
                    }),
                })
            );

            expect(result).toEqual({
                message: 'Bulk messages sent successfully',
                success: true,
            });
        });
    });

    describe('error handling', () => {
        it('should handle HTTP errors', async () => {
            // Requirement 8.1, 8.2: Error handling
            mockResponse.ok = false;
            mockResponse.status = 401;
            mockResponse.statusText = 'Unauthorized';
            mockResponse.text.mockResolvedValue('Invalid API key');

            await expect(
                apiClient.getStatus('invalid-key', 'client-123')
            ).rejects.toThrow(WhatsAppError);
        });

        it('should handle timeout errors', async () => {
            // Requirement 8.3: Timeout handling
            mockFetch.mockImplementation(() =>
                new Promise((_, reject) => {
                    setTimeout(() => reject(new DOMException('AbortError', 'AbortError')), 100);
                })
            );

            await expect(
                apiClient.getStatus('api-key-456', 'client-123')
            ).rejects.toThrow(WhatsAppError);
        });

        it('should handle JSON parsing errors', async () => {
            mockResponse.json.mockRejectedValue(new Error('Invalid JSON'));

            await expect(
                apiClient.getStatus('api-key-456', 'client-123')
            ).rejects.toThrow(WhatsAppError);
        });

        it('should validate response structure', async () => {
            // Requirement 8.1, 8.6: Response validation
            mockResponse.json.mockResolvedValue(null);

            await expect(
                apiClient.getStatus('api-key-456', 'client-123')
            ).rejects.toThrow('Empty response from WhatsApp BaaS');
        });

        it('should handle explicit error responses', async () => {
            mockResponse.json.mockResolvedValue({
                error: 'Client not found',
            });

            await expect(
                apiClient.getStatus('api-key-456', 'invalid-client')
            ).rejects.toThrow('Client not found');
        });
    });

    describe('security and logging', () => {
        it('should mask phone numbers in logs', async () => {
            // Requirement 8.7: Security logging
            const mockMessageResponse = {
                message: 'Message sent successfully',
                success: true,
            };

            mockResponse.json.mockResolvedValue(mockMessageResponse);

            // The phone number masking is tested indirectly through the error handling context
            // In a real scenario, we would check the logs, but for unit tests we verify the method exists
            const client = new WhatsAppApiClient();
            const maskedNumber = (client as any).maskPhoneNumber('919876543210');

            expect(maskedNumber).toBe('91******10');
        });

        it('should handle short phone numbers in masking', async () => {
            const client = new WhatsAppApiClient();
            const maskedShort = (client as any).maskPhoneNumber('123');

            expect(maskedShort).toBe('****');
        });
    });

    describe('additional client methods', () => {
        it('should get client info successfully', async () => {
            // Requirement 7.3, 7.4: Client information
            const mockClientInfo = {
                id: 'client-123',
                name: 'Test Client',
                createdAt: '2024-01-01T00:00:00Z',
                status: 'active',
            };

            mockResponse.json.mockResolvedValue(mockClientInfo);

            const result = await apiClient.getClientInfo('api-key-456', 'client-123');

            expect(mockFetch).toHaveBeenCalledWith(
                'https://test-baas.example.com/client/client-123',
                expect.objectContaining({
                    method: 'GET',
                    headers: expect.objectContaining({
                        'Authorization': 'Bearer api-key-456',
                    }),
                })
            );

            expect(result).toEqual(mockClientInfo);
        });

        it('should delete client successfully', async () => {
            // Requirement 7.5: Client deletion
            const mockDeleteResponse = {
                success: true,
                message: 'Client deleted successfully',
            };

            mockResponse.json.mockResolvedValue(mockDeleteResponse);

            await apiClient.deleteClient('admin-token', 'client-123');

            expect(mockFetch).toHaveBeenCalledWith(
                'https://test-baas.example.com/admin/clients/client-123',
                expect.objectContaining({
                    method: 'DELETE',
                    headers: expect.objectContaining({
                        'Authorization': 'Bearer admin-token',
                    }),
                })
            );
        });

        it('should list clients successfully', async () => {
            // Requirement 7.6: List clients
            const mockClientsResponse = {
                success: true,
                clients: [
                    {
                        id: 'client-123',
                        name: 'Test Client 1',
                        createdAt: '2024-01-01T00:00:00Z',
                        status: 'active',
                    },
                    {
                        id: 'client-456',
                        name: 'Test Client 2',
                        createdAt: '2024-01-02T00:00:00Z',
                        status: 'inactive',
                    },
                ],
            };

            mockResponse.json.mockResolvedValue(mockClientsResponse);

            const result = await apiClient.listClients('admin-token');

            expect(mockFetch).toHaveBeenCalledWith(
                'https://test-baas.example.com/admin/clients',
                expect.objectContaining({
                    method: 'GET',
                    headers: expect.objectContaining({
                        'Authorization': 'Bearer admin-token',
                    }),
                })
            );

            expect(result).toEqual(mockClientsResponse.clients);
        });

        it('should perform health check', async () => {
            const mockHealthResponse = {
                status: 'healthy',
                timestamp: '2024-01-01T00:00:00Z',
            };

            mockResponse.json.mockResolvedValue(mockHealthResponse);

            const result = await apiClient.healthCheck();

            expect(result).toEqual({
                status: 'healthy',
                timestamp: expect.any(String),
                baseUrl: 'https://test-baas.example.com',
            });
        });

        it('should handle health check failure', async () => {
            mockFetch.mockRejectedValue(new Error('Network error'));

            const result = await apiClient.healthCheck();

            expect(result).toEqual({
                status: 'unhealthy',
                timestamp: expect.any(String),
                baseUrl: 'https://test-baas.example.com',
            });
        });
    });

    describe('request configuration', () => {
        it('should set correct headers for all requests', async () => {
            const mockStatusData = {
                success: true,
                ready: true,
            };

            mockResponse.json.mockResolvedValue(mockStatusData);

            await apiClient.getStatus('api-key-456', 'client-123');

            expect(mockFetch).toHaveBeenCalledWith(
                expect.any(String),
                expect.objectContaining({
                    headers: expect.objectContaining({
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'Authorization': 'Bearer api-key-456',
                    }),
                })
            );
        });

        it('should handle request timeout', async () => {
            // Mock a long-running request
            mockFetch.mockImplementation(() =>
                new Promise((resolve) => {
                    setTimeout(() => resolve(mockResponse), 35000); // Longer than timeout
                })
            );

            await expect(
                apiClient.getStatus('api-key-456', 'client-123')
            ).rejects.toThrow(WhatsAppError);
        });
    });
});