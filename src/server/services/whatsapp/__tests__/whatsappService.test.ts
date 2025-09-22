/**
 * WhatsApp Service Unit Tests
 * 
 * Tests for credential management and database operations
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 10.3, 10.4
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../../../../db';
import { WhatsAppConfigService } from '../configService';
import { WhatsAppError, WhatsAppErrorCode } from '../types';
import { WhatsAppApiClient } from '../whatsappApiClient';
import { WhatsAppService } from '../whatsappService';

// Mock dependencies
vi.mock('../../../../db', () => ({
    prisma: {
        adminProfile: {
            findUnique: vi.fn(),
            update: vi.fn(),
        },
        $queryRaw: vi.fn(),
    },
}));

vi.mock('../whatsappApiClient');
vi.mock('../configService');

describe('WhatsAppService', () => {
    let whatsappService: WhatsAppService;
    let mockApiClient: any;
    let mockConfigService: any;

    const mockAdminId = 'admin-123';
    const mockCredentials = {
        clientId: 'client-123',
        apiKey: 'api-key-123'
    };

    const mockAdminProfile = {
        id: mockAdminId,
        userId: 'user-123',
        unofficialWhatsappClientId: mockCredentials.clientId,
        unofficialWhatsappAPIKey: mockCredentials.apiKey,
        user: {
            id: 'user-123',
            name: 'Test Admin',
            email: 'admin@test.com'
        }
    };

    beforeEach(() => {
        vi.clearAllMocks();

        // Setup mocks
        mockApiClient = {
            authenticateAdmin: vi.fn(),
            createClient: vi.fn(),
            getStatus: vi.fn(),
            disconnect: vi.fn(),
            sendMessage: vi.fn(),
            sendBulkMessages: vi.fn(),
            healthCheck: vi.fn(),
        };

        mockConfigService = {
            getAdminCredentials: vi.fn().mockReturnValue({
                username: 'admin',
                password: 'password'
            }),
            getApiConfig: vi.fn().mockReturnValue({
                maxBulkSize: 100,
                timeout: 30000,
                rateLimitPerMinute: 60
            }),
            validateConfig: vi.fn().mockReturnValue(true),
        };

        // Mock constructors
        (WhatsAppApiClient as any).mockImplementation(() => mockApiClient);
        (WhatsAppConfigService.getInstance as any).mockReturnValue(mockConfigService);

        whatsappService = new WhatsAppService();
    });

    afterEach(() => {
        vi.resetAllMocks();
    });

    describe('generateCredentials', () => {
        it('should generate and save credentials for admin', async () => {
            // Arrange
            const mockToken = 'jwt-token-123';
            const mockClientName = `gym-admin-${mockAdminProfile.user.name}-${Date.now()}`;

            (prisma.adminProfile.findUnique as any).mockResolvedValue(mockAdminProfile);
            mockApiClient.authenticateAdmin.mockResolvedValue({ token: mockToken });
            mockApiClient.createClient.mockResolvedValue(mockCredentials);
            (prisma.adminProfile.update as any).mockResolvedValue({});

            // Act
            const result = await whatsappService.generateCredentials(mockAdminId);

            // Assert
            expect(result).toEqual(mockCredentials);
            expect(prisma.adminProfile.findUnique).toHaveBeenCalledWith({
                where: { id: mockAdminId },
                include: { user: true }
            });
            expect(mockApiClient.authenticateAdmin).toHaveBeenCalledWith('admin', 'password');
            expect(mockApiClient.createClient).toHaveBeenCalledWith(mockToken, expect.stringContaining('gym-admin-'));
            expect(prisma.adminProfile.update).toHaveBeenCalledWith({
                where: { id: mockAdminId },
                data: {
                    unofficialWhatsappClientId: mockCredentials.clientId,
                    unofficialWhatsappAPIKey: mockCredentials.apiKey
                }
            });
        });

        it('should throw error if admin profile not found', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue(null);

            // Act & Assert
            await expect(whatsappService.generateCredentials(mockAdminId))
                .rejects.toThrow(WhatsAppError);

            const error = await whatsappService.generateCredentials(mockAdminId).catch(e => e);
            expect(error.code).toBe(WhatsAppErrorCode.AUTHENTICATION_FAILED);
        });

        it('should handle authentication failures', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue(mockAdminProfile);
            mockApiClient.authenticateAdmin.mockRejectedValue(new Error('Invalid credentials'));

            // Act & Assert
            await expect(whatsappService.generateCredentials(mockAdminId))
                .rejects.toThrow('Invalid credentials');
        });

        it('should handle client creation failures', async () => {
            // Arrange
            const mockToken = 'jwt-token-123';
            (prisma.adminProfile.findUnique as any).mockResolvedValue(mockAdminProfile);
            mockApiClient.authenticateAdmin.mockResolvedValue({ token: mockToken });
            mockApiClient.createClient.mockRejectedValue(new Error('Client creation failed'));

            // Act & Assert
            await expect(whatsappService.generateCredentials(mockAdminId))
                .rejects.toThrow('Client creation failed');
        });
    });

    describe('getStoredCredentials', () => {
        it('should retrieve stored credentials for admin', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });

            // Act
            const result = await whatsappService.getStoredCredentials(mockAdminId);

            // Assert
            expect(result).toEqual(mockCredentials);
            expect(prisma.adminProfile.findUnique).toHaveBeenCalledWith({
                where: { id: mockAdminId },
                select: {
                    unofficialWhatsappClientId: true,
                    unofficialWhatsappAPIKey: true
                }
            });
        });

        it('should return null if no credentials stored', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: null,
                unofficialWhatsappAPIKey: null
            });

            // Act
            const result = await whatsappService.getStoredCredentials(mockAdminId);

            // Assert
            expect(result).toBeNull();
        });

        it('should return null if credentials are incomplete', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: null
            });

            // Act
            const result = await whatsappService.getStoredCredentials(mockAdminId);

            // Assert
            expect(result).toBeNull();
        });

        it('should throw error if admin profile not found', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue(null);

            // Act & Assert
            await expect(whatsappService.getStoredCredentials(mockAdminId))
                .rejects.toThrow(WhatsAppError);
        });
    });

    describe('saveCredentials', () => {
        it('should save credentials to database', async () => {
            // Arrange
            (prisma.adminProfile.update as any).mockResolvedValue({});

            // Act
            await whatsappService.saveCredentials(mockAdminId, mockCredentials);

            // Assert
            expect(prisma.adminProfile.update).toHaveBeenCalledWith({
                where: { id: mockAdminId },
                data: {
                    unofficialWhatsappClientId: mockCredentials.clientId,
                    unofficialWhatsappAPIKey: mockCredentials.apiKey
                }
            });
        });

        it('should throw error for invalid credentials', async () => {
            // Arrange
            const invalidCredentials = { clientId: '', apiKey: mockCredentials.apiKey };

            // Act & Assert
            await expect(whatsappService.saveCredentials(mockAdminId, invalidCredentials))
                .rejects.toThrow(WhatsAppError);
        });

        it('should handle database errors', async () => {
            // Arrange
            (prisma.adminProfile.update as any).mockRejectedValue(new Error('Database error'));

            // Act & Assert
            await expect(whatsappService.saveCredentials(mockAdminId, mockCredentials))
                .rejects.toThrow('Database error');
        });
    });

    describe('getConnectionStatus', () => {
        it('should return connection status with credentials', async () => {
            // Arrange
            const mockStatus = { ready: true, name: 'Test WhatsApp' };
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });
            mockApiClient.getStatus.mockResolvedValue(mockStatus);

            // Act
            const result = await whatsappService.getConnectionStatus(mockAdminId);

            // Assert
            expect(result).toEqual({
                ready: true,
                name: 'Test WhatsApp',
                hasCredentials: true
            });
            expect(mockApiClient.getStatus).toHaveBeenCalledWith(
                mockCredentials.apiKey,
                mockCredentials.clientId
            );
        });

        it('should return no credentials status when credentials not found', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: null,
                unofficialWhatsappAPIKey: null
            });

            // Act
            const result = await whatsappService.getConnectionStatus(mockAdminId);

            // Assert
            expect(result).toEqual({
                ready: false,
                hasCredentials: false
            });
            expect(mockApiClient.getStatus).not.toHaveBeenCalled();
        });

        it('should handle invalid API key errors', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });
            mockApiClient.getStatus.mockRejectedValue(new Error('Invalid API Key'));

            // Act
            const result = await whatsappService.getConnectionStatus(mockAdminId);

            // Assert
            expect(result).toEqual({
                ready: false,
                hasCredentials: false
            });
        });

        it('should re-throw non-credential errors', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });
            mockApiClient.getStatus.mockRejectedValue(new Error('Network error'));

            // Act & Assert
            await expect(whatsappService.getConnectionStatus(mockAdminId))
                .rejects.toThrow('Network error');
        });
    });

    describe('disconnect', () => {
        it('should disconnect WhatsApp client', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });
            mockApiClient.disconnect.mockResolvedValue(undefined);

            // Act
            await whatsappService.disconnect(mockAdminId);

            // Assert
            expect(mockApiClient.disconnect).toHaveBeenCalledWith(
                mockCredentials.apiKey,
                mockCredentials.clientId
            );
        });

        it('should throw error if no credentials found', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: null,
                unofficialWhatsappAPIKey: null
            });

            // Act & Assert
            await expect(whatsappService.disconnect(mockAdminId))
                .rejects.toThrow(WhatsAppError);

            const error = await whatsappService.disconnect(mockAdminId).catch(e => e);
            expect(error.code).toBe(WhatsAppErrorCode.CREDENTIALS_NOT_FOUND);
        });
    });

    describe('sendMessage', () => {
        const mockPhone = '+919876543210';
        const mockMessage = 'Test message';

        it('should send message successfully', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });
            mockApiClient.sendMessage.mockResolvedValue({
                success: true,
                message: 'Message sent successfully'
            });

            // Act
            const result = await whatsappService.sendMessage(mockAdminId, mockPhone, mockMessage);

            // Assert
            expect(result).toEqual({
                success: true,
                message: 'Message sent successfully',
                phone: '919876543210'
            });
            expect(mockApiClient.sendMessage).toHaveBeenCalledWith(
                mockCredentials.apiKey,
                mockCredentials.clientId,
                '919876543210',
                mockMessage
            );
        });

        it('should throw error for invalid phone number', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });

            // Act & Assert
            await expect(whatsappService.sendMessage(mockAdminId, 'invalid-phone', mockMessage))
                .rejects.toThrow(WhatsAppError);
        });

        it('should throw error for empty message', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });

            // Act & Assert
            await expect(whatsappService.sendMessage(mockAdminId, mockPhone, ''))
                .rejects.toThrow(WhatsAppError);
        });

        it('should throw error for message too long', async () => {
            // Arrange
            const longMessage = 'a'.repeat(1001);
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });

            // Act & Assert
            await expect(whatsappService.sendMessage(mockAdminId, mockPhone, longMessage))
                .rejects.toThrow(WhatsAppError);
        });

        it('should handle WhatsApp not connected error', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });
            mockApiClient.sendMessage.mockRejectedValue(new Error('WhatsApp not ready'));

            // Act & Assert
            const error = await whatsappService.sendMessage(mockAdminId, mockPhone, mockMessage).catch(e => e);
            expect(error.code).toBe(WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED);
        });

        it('should throw error if no credentials found', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: null,
                unofficialWhatsappAPIKey: null
            });

            // Act & Assert
            await expect(whatsappService.sendMessage(mockAdminId, mockPhone, mockMessage))
                .rejects.toThrow(WhatsAppError);
        });
    });

    describe('sendBulkMessages', () => {
        const mockMessages = [
            { phone: '+919876543210', message: 'Message 1' },
            { phone: '+919876543211', message: 'Message 2' },
            { phone: 'invalid-phone', message: 'Message 3' },
        ];

        it('should send bulk messages successfully', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });
            mockApiClient.sendBulkMessages.mockResolvedValue({
                success: true,
                message: 'Bulk messages sent successfully'
            });

            // Act
            const result = await whatsappService.sendBulkMessages(mockAdminId, mockMessages);

            // Assert
            expect(result.totalSent).toBe(2); // 2 valid messages
            expect(result.totalFailed).toBe(1); // 1 invalid phone
            expect(result.results).toHaveLength(3);
            expect(result.results[0].success).toBe(true);
            expect(result.results[1].success).toBe(true);
            expect(result.results[2].success).toBe(false);
            expect(result.results[2].error).toContain('Invalid phone number');
        });

        it('should handle bulk size limit exceeded', async () => {
            // Arrange
            const tooManyMessages = Array(101).fill({ phone: '+919876543210', message: 'Test' });
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });

            // Act & Assert
            await expect(whatsappService.sendBulkMessages(mockAdminId, tooManyMessages))
                .rejects.toThrow(WhatsAppError);
        });

        it('should handle all invalid messages', async () => {
            // Arrange
            const invalidMessages = [
                { phone: 'invalid1', message: 'Message 1' },
                { phone: 'invalid2', message: '' },
            ];
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });

            // Act
            const result = await whatsappService.sendBulkMessages(mockAdminId, invalidMessages);

            // Assert
            expect(result.totalSent).toBe(0);
            expect(result.totalFailed).toBe(2);
            expect(result.results).toHaveLength(2);
            expect(result.results[0].success).toBe(false);
            expect(result.results[1].success).toBe(false);
        });

        it('should throw error if no credentials found', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: null,
                unofficialWhatsappAPIKey: null
            });

            // Act & Assert
            await expect(whatsappService.sendBulkMessages(mockAdminId, mockMessages))
                .rejects.toThrow(WhatsAppError);
        });
    });

    describe('validateCredentials', () => {
        it('should return true for valid credentials', async () => {
            // Arrange
            mockApiClient.getStatus.mockResolvedValue({ ready: true });

            // Act
            const result = await whatsappService.validateCredentials(mockCredentials);

            // Assert
            expect(result).toBe(true);
            expect(mockApiClient.getStatus).toHaveBeenCalledWith(
                mockCredentials.apiKey,
                mockCredentials.clientId
            );
        });

        it('should return false for invalid credentials structure', async () => {
            // Arrange
            const invalidCredentials = { clientId: '', apiKey: mockCredentials.apiKey };

            // Act
            const result = await whatsappService.validateCredentials(invalidCredentials);

            // Assert
            expect(result).toBe(false);
            expect(mockApiClient.getStatus).not.toHaveBeenCalled();
        });

        it('should return false for invalid API key', async () => {
            // Arrange
            mockApiClient.getStatus.mockRejectedValue(new Error('Invalid API Key'));

            // Act
            const result = await whatsappService.validateCredentials(mockCredentials);

            // Assert
            expect(result).toBe(false);
        });

        it('should re-throw non-credential errors', async () => {
            // Arrange
            mockApiClient.getStatus.mockRejectedValue(new Error('Network error'));

            // Act & Assert
            await expect(whatsappService.validateCredentials(mockCredentials))
                .rejects.toThrow('Network error');
        });
    });

    describe('isWhatsAppReady', () => {
        it('should return true when WhatsApp is ready', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });
            mockApiClient.getStatus.mockResolvedValue({ ready: true });

            // Act
            const result = await whatsappService.isWhatsAppReady(mockAdminId);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false when no credentials', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: null,
                unofficialWhatsappAPIKey: null
            });

            // Act
            const result = await whatsappService.isWhatsAppReady(mockAdminId);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false when WhatsApp not ready', async () => {
            // Arrange
            (prisma.adminProfile.findUnique as any).mockResolvedValue({
                unofficialWhatsappClientId: mockCredentials.clientId,
                unofficialWhatsappAPIKey: mockCredentials.apiKey
            });
            mockApiClient.getStatus.mockResolvedValue({ ready: false });

            // Act
            const result = await whatsappService.isWhatsAppReady(mockAdminId);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('clearCredentials', () => {
        it('should clear stored credentials', async () => {
            // Arrange
            (prisma.adminProfile.update as any).mockResolvedValue({});

            // Act
            await whatsappService.clearCredentials(mockAdminId);

            // Assert
            expect(prisma.adminProfile.update).toHaveBeenCalledWith({
                where: { id: mockAdminId },
                data: {
                    unofficialWhatsappClientId: null,
                    unofficialWhatsappAPIKey: null
                }
            });
        });

        it('should handle database errors', async () => {
            // Arrange
            (prisma.adminProfile.update as any).mockRejectedValue(new Error('Database error'));

            // Act & Assert
            await expect(whatsappService.clearCredentials(mockAdminId))
                .rejects.toThrow('Database error');
        });
    });

    describe('getHealthStatus', () => {
        it('should return healthy status when all components are working', async () => {
            // Arrange
            (prisma.$queryRaw as any).mockResolvedValue([{ result: 1 }]);
            mockApiClient.healthCheck.mockResolvedValue({ status: 'healthy' });

            // Act
            const result = await whatsappService.getHealthStatus();

            // Assert
            expect(result.service).toBe('healthy');
            expect(result.database).toBe('healthy');
            expect(result.api).toBe('healthy');
            expect(result.config).toBe('valid');
            expect(result.timestamp).toBeDefined();
        });

        it('should return unhealthy status when database fails', async () => {
            // Arrange
            (prisma.$queryRaw as any).mockRejectedValue(new Error('Database error'));
            mockApiClient.healthCheck.mockResolvedValue({ status: 'healthy' });

            // Act
            const result = await whatsappService.getHealthStatus();

            // Assert
            expect(result.service).toBe('unhealthy');
            expect(result.database).toBe('unhealthy');
            expect(result.api).toBe('healthy');
            expect(result.config).toBe('valid');
        });

        it('should return unhealthy status when API fails', async () => {
            // Arrange
            (prisma.$queryRaw as any).mockResolvedValue([{ result: 1 }]);
            mockApiClient.healthCheck.mockResolvedValue({ status: 'unhealthy' });

            // Act
            const result = await whatsappService.getHealthStatus();

            // Assert
            expect(result.service).toBe('healthy');
            expect(result.database).toBe('healthy');
            expect(result.api).toBe('unhealthy');
            expect(result.config).toBe('valid');
        });

        it('should return invalid config when configuration is invalid', async () => {
            // Arrange
            mockConfigService.validateConfig.mockReturnValue(false);
            (prisma.$queryRaw as any).mockResolvedValue([{ result: 1 }]);
            mockApiClient.healthCheck.mockResolvedValue({ status: 'healthy' });

            // Act
            const result = await whatsappService.getHealthStatus();

            // Assert
            expect(result.service).toBe('unhealthy');
            expect(result.config).toBe('invalid');
        });
    });
});