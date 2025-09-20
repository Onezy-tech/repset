/**
 * WhatsApp tRPC Router Integration Tests
 * 
 * Tests for WhatsApp admin procedures and error handling
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 10.1, 10.2, 10.4
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WhatsAppError, WhatsAppErrorCode } from '../../../../services/whatsapp/types';
import { WhatsAppServiceFactory } from '../../../../services/whatsapp/whatsappServiceFactory';
import { whatsappRouter } from '../whatsapp';

// Mock the WhatsApp service factory
vi.mock('../../../../services/whatsapp/whatsappServiceFactory');

// Mock Prisma
const mockPrisma = {
    adminProfile: {
        findUnique: vi.fn(),
    },
    userRole: {
        findUnique: vi.fn(),
    },
    memberProfile: {
        findFirst: vi.fn(),
        findMany: vi.fn(),
    },
};

// Mock context
const createMockContext = (user?: any) => ({
    auth: {
        userId: user?.clerkId || null,
        sessionId: 'test-session',
    },
    prisma: mockPrisma,
    user: user || null,
    requestId: 'test-request-id',
});

// Test data
const mockAdminUser = {
    id: 'admin-user-id',
    clerkId: 'clerk-admin-id',
    platformRoles: 'USER',
};

const mockAdminProfile = {
    id: 'admin-profile-id',
    userId: 'admin-user-id',
    unofficialWhatsappClientId: 'test-client-id',
    unofficialWhatsappAPIKey: 'test-api-key',
};

const mockGymId = 'test-gym-id';
const mockMemberId = 'test-member-id';

const mockMember = {
    id: mockMemberId,
    name: 'Test Member',
    phone: '+919876543210',
};

const mockCredentials = {
    clientId: 'test-client-id',
    apiKey: 'test-api-key',
};

const mockConnectionStatus = {
    ready: true,
    hasCredentials: true,
    name: 'Test WhatsApp',
};

describe('WhatsApp tRPC Router', () => {
    let mockWhatsAppService: any;

    beforeEach(() => {
        // Reset all mocks
        vi.clearAllMocks();

        // Setup WhatsApp service mock
        mockWhatsAppService = {
            generateCredentials: vi.fn(),
            getStoredCredentials: vi.fn(),
            getConnectionStatus: vi.fn(),
            disconnect: vi.fn(),
            sendMessage: vi.fn(),
            sendBulkMessages: vi.fn(),
            isWhatsAppReady: vi.fn(),
            clearCredentials: vi.fn(),
            getHealthStatus: vi.fn(),
        };

        const mockFactory = {
            getInstance: vi.fn(() => ({
                createService: vi.fn(() => mockWhatsAppService),
            })),
        };
        (WhatsAppServiceFactory as any).mockImplementation(() => mockFactory);
        (WhatsAppServiceFactory.getInstance as any) = mockFactory.getInstance;

        // Setup default mock responses
        mockPrisma.adminProfile.findUnique.mockResolvedValue(mockAdminProfile);
        mockPrisma.userRole.findUnique.mockResolvedValue({ role: 'ADMIN' });
        mockPrisma.memberProfile.findFirst.mockResolvedValue(mockMember);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('setupCredentials', () => {
        it('should setup WhatsApp credentials successfully', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockWhatsAppService.generateCredentials.mockResolvedValue(mockCredentials);

            // Act
            const result = await whatsappRouter
                .createCaller(ctx)
                .setupCredentials({ gymId: mockGymId });

            // Assert
            expect(result.success).toBe(true);
            expect(result.data.clientId).toBe(mockCredentials.clientId);
            expect(result.data.hasCredentials).toBe(true);
            expect(mockWhatsAppService.generateCredentials).toHaveBeenCalledWith(mockAdminProfile.id);
        });

        it('should require admin role for gym', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockPrisma.userRole.findUnique.mockResolvedValue({ role: 'MEMBER' });

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).setupCredentials({ gymId: mockGymId })
            ).rejects.toThrow('Admin access required');
        });

        it('should require admin profile', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockPrisma.adminProfile.findUnique.mockResolvedValue(null);

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).setupCredentials({ gymId: mockGymId })
            ).rejects.toThrow('Admin profile not found');
        });

        it('should handle WhatsApp authentication errors', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockWhatsAppService.generateCredentials.mockRejectedValue(
                new WhatsAppError('Authentication failed', WhatsAppErrorCode.AUTHENTICATION_FAILED)
            );

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).setupCredentials({ gymId: mockGymId })
            ).rejects.toThrow('Authentication failed');
        });
    });

    describe('getCredentials', () => {
        it('should return credentials status', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockWhatsAppService.getStoredCredentials.mockResolvedValue(mockCredentials);

            // Act
            const result = await whatsappRouter
                .createCaller(ctx)
                .getCredentials({ gymId: mockGymId });

            // Assert
            expect(result.success).toBe(true);
            expect(result.data.hasCredentials).toBe(true);
            expect(result.data.clientId).toBe(mockCredentials.clientId);
        });

        it('should return no credentials when none exist', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockWhatsAppService.getStoredCredentials.mockResolvedValue(null);

            // Act
            const result = await whatsappRouter
                .createCaller(ctx)
                .getCredentials({ gymId: mockGymId });

            // Assert
            expect(result.success).toBe(true);
            expect(result.data.hasCredentials).toBe(false);
            expect(result.data.clientId).toBe(null);
        });
    });

    describe('getConnectionStatus', () => {
        it('should return connection status', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockWhatsAppService.getConnectionStatus.mockResolvedValue(mockConnectionStatus);

            // Act
            const result = await whatsappRouter
                .createCaller(ctx)
                .getConnectionStatus({ gymId: mockGymId });

            // Assert
            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockConnectionStatus);
        });

        it('should handle connection check errors', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockWhatsAppService.getConnectionStatus.mockRejectedValue(
                new WhatsAppError('Connection failed', WhatsAppErrorCode.CONNECTION_FAILED)
            );

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).getConnectionStatus({ gymId: mockGymId })
            ).rejects.toThrow('Connection failed');
        });
    });

    describe('disconnect', () => {
        it('should disconnect WhatsApp successfully', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockWhatsAppService.disconnect.mockResolvedValue(undefined);

            // Act
            const result = await whatsappRouter
                .createCaller(ctx)
                .disconnect({ gymId: mockGymId });

            // Assert
            expect(result.success).toBe(true);
            expect(result.message).toBe('WhatsApp disconnected successfully');
            expect(mockWhatsAppService.disconnect).toHaveBeenCalledWith(mockAdminProfile.id);
        });
    });

    describe('sendMessage', () => {
        it('should send message successfully', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            const messageResult = {
                success: true,
                message: 'Message sent',
                phone: '919876543210',
            };
            mockWhatsAppService.sendMessage.mockResolvedValue(messageResult);

            // Act
            const result = await whatsappRouter
                .createCaller(ctx)
                .sendMessage({
                    gymId: mockGymId,
                    memberId: mockMemberId,
                    message: 'Test message',
                });

            // Assert
            expect(result.success).toBe(true);
            expect(result.data.memberId).toBe(mockMember.id);
            expect(result.data.memberName).toBe(mockMember.name);
            expect(mockWhatsAppService.sendMessage).toHaveBeenCalledWith(
                mockAdminProfile.id,
                mockMember.phone,
                'Test message'
            );
        });

        it('should handle member not found', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockPrisma.memberProfile.findFirst.mockResolvedValue(null);

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).sendMessage({
                    gymId: mockGymId,
                    memberId: mockMemberId,
                    message: 'Test message',
                })
            ).rejects.toThrow('Member not found');
        });

        it('should handle member without phone', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockPrisma.memberProfile.findFirst.mockResolvedValue({
                ...mockMember,
                phone: null,
            });

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).sendMessage({
                    gymId: mockGymId,
                    memberId: mockMemberId,
                    message: 'Test message',
                })
            ).rejects.toThrow('does not have a phone number');
        });

        it('should validate message length', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            const longMessage = 'a'.repeat(1001);

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).sendMessage({
                    gymId: mockGymId,
                    memberId: mockMemberId,
                    message: longMessage,
                })
            ).rejects.toThrow('Message cannot exceed 1000 characters');
        });

        it('should handle WhatsApp not connected error', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockWhatsAppService.sendMessage.mockRejectedValue(
                new WhatsAppError('WhatsApp not connected', WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED)
            );

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).sendMessage({
                    gymId: mockGymId,
                    memberId: mockMemberId,
                    message: 'Test message',
                })
            ).rejects.toThrow('WhatsApp not connected');
        });
    });

    describe('sendBulkMessage', () => {
        const mockMembers = [
            { id: 'member1', name: 'Member 1', phone: '+919876543210' },
            { id: 'member2', name: 'Member 2', phone: '+919876543211' },
            { id: 'member3', name: 'Member 3', phone: null }, // No phone
        ];

        it('should send bulk messages successfully', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockPrisma.memberProfile.findMany.mockResolvedValue(mockMembers);

            const bulkResult = {
                totalSent: 2,
                totalFailed: 0,
                results: [
                    { success: true, message: 'Sent', phone: '919876543210' },
                    { success: true, message: 'Sent', phone: '919876543211' },
                ],
            };
            mockWhatsAppService.sendBulkMessages.mockResolvedValue(bulkResult);

            // Act
            const result = await whatsappRouter
                .createCaller(ctx)
                .sendBulkMessage({
                    gymId: mockGymId,
                    memberIds: ['member1', 'member2', 'member3'],
                    message: 'Bulk test message',
                });

            // Assert
            expect(result.success).toBe(true);
            expect(result.data.totalAttempted).toBe(3);
            expect(result.data.totalSent).toBe(2);
            expect(result.data.totalFailed).toBe(1); // Member without phone
            expect(result.data.results).toHaveLength(3);
        });

        it('should handle no members found', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockPrisma.memberProfile.findMany.mockResolvedValue([]);

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).sendBulkMessage({
                    gymId: mockGymId,
                    memberIds: ['nonexistent'],
                    message: 'Test message',
                })
            ).rejects.toThrow('No members found');
        });

        it('should handle all members without phone numbers', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockPrisma.memberProfile.findMany.mockResolvedValue([
                { id: 'member1', name: 'Member 1', phone: null },
                { id: 'member2', name: 'Member 2', phone: null },
            ]);

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).sendBulkMessage({
                    gymId: mockGymId,
                    memberIds: ['member1', 'member2'],
                    message: 'Test message',
                })
            ).rejects.toThrow('None of the selected members have phone numbers');
        });

        it('should validate bulk size limit', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            const tooManyMemberIds = Array.from({ length: 101 }, (_, i) => `member${i}`);

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).sendBulkMessage({
                    gymId: mockGymId,
                    memberIds: tooManyMemberIds,
                    message: 'Test message',
                })
            ).rejects.toThrow('Cannot send to more than 100 members at once');
        });
    });

    describe('isReady', () => {
        it('should check if WhatsApp is ready', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockWhatsAppService.isWhatsAppReady.mockResolvedValue(true);

            // Act
            const result = await whatsappRouter
                .createCaller(ctx)
                .isReady({ gymId: mockGymId });

            // Assert
            expect(result.success).toBe(true);
            expect(result.data.isReady).toBe(true);
        });
    });

    describe('clearCredentials', () => {
        it('should clear credentials successfully', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockWhatsAppService.clearCredentials.mockResolvedValue(undefined);

            // Act
            const result = await whatsappRouter
                .createCaller(ctx)
                .clearCredentials({ gymId: mockGymId });

            // Assert
            expect(result.success).toBe(true);
            expect(result.message).toBe('WhatsApp credentials cleared successfully');
        });
    });

    describe('getHealthStatus', () => {
        it('should return health status', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            const healthStatus = {
                service: 'healthy' as const,
                database: 'healthy' as const,
                api: 'healthy' as const,
                config: 'valid' as const,
                timestamp: new Date().toISOString(),
            };
            mockWhatsAppService.getHealthStatus.mockResolvedValue(healthStatus);

            // Act
            const result = await whatsappRouter
                .createCaller(ctx)
                .getHealthStatus({ gymId: mockGymId });

            // Assert
            expect(result.success).toBe(true);
            expect(result.data).toEqual(healthStatus);
        });
    });

    describe('Input Validation', () => {
        it('should validate required gymId', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).setupCredentials({ gymId: '' })
            ).rejects.toThrow('Gym ID is required');
        });

        it('should validate empty message', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).sendMessage({
                    gymId: mockGymId,
                    memberId: mockMemberId,
                    message: '',
                })
            ).rejects.toThrow('Message cannot be empty');
        });

        it('should validate empty member IDs array', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).sendBulkMessage({
                    gymId: mockGymId,
                    memberIds: [],
                    message: 'Test message',
                })
            ).rejects.toThrow('At least one member must be selected');
        });
    });

    describe('Authentication and Authorization', () => {
        it('should require authenticated user', async () => {
            // Arrange
            const ctx = createMockContext(); // No user

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).setupCredentials({ gymId: mockGymId })
            ).rejects.toThrow();
        });

        it('should require gym admin role', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockPrisma.userRole.findUnique.mockResolvedValue({ role: 'STAFF' });

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).setupCredentials({ gymId: mockGymId })
            ).rejects.toThrow('Admin access required');
        });

        it('should require gym membership', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockPrisma.userRole.findUnique.mockResolvedValue(null);

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).setupCredentials({ gymId: mockGymId })
            ).rejects.toThrow('Admin access required');
        });
    });

    describe('Error Handling', () => {
        it('should handle rate limit errors', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockWhatsAppService.sendMessage.mockRejectedValue(
                new WhatsAppError('Rate limit exceeded', WhatsAppErrorCode.RATE_LIMIT_EXCEEDED)
            );

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).sendMessage({
                    gymId: mockGymId,
                    memberId: mockMemberId,
                    message: 'Test message',
                })
            ).rejects.toThrow('Rate limit exceeded');
        });

        it('should handle invalid phone number errors', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockWhatsAppService.sendMessage.mockRejectedValue(
                new WhatsAppError('Invalid phone number', WhatsAppErrorCode.INVALID_PHONE_NUMBER)
            );

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).sendMessage({
                    gymId: mockGymId,
                    memberId: mockMemberId,
                    message: 'Test message',
                })
            ).rejects.toThrow('Invalid phone number');
        });

        it('should handle generic errors', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockWhatsAppService.generateCredentials.mockRejectedValue(
                new Error('Generic error')
            );

            // Act & Assert
            await expect(
                whatsappRouter.createCaller(ctx).setupCredentials({ gymId: mockGymId })
            ).rejects.toThrow('Generic error');
        });
    });
});