/**
 * Tests for Automatic Trial Management Service
 * Verifies automatic trial period management including notifications and payments
 */

import { TrialStatus } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AutomaticTrialManagementService } from '../automaticTrialManagementService';

// Mock Prisma client
const mockPrisma = {
    platformSubscription: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
    },
    gym: {
        findMany: vi.fn(),
        update: vi.fn(),
    },
} as any;

// Mock gym status service
const mockGymStatusService = {
    handleTrialStatusChange: vi.fn(),
    syncMultiGymStatus: vi.fn(),
} as any;

// Mock logger
vi.mock('../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
    },
}));

describe('AutomaticTrialManagementService', () => {
    let service: AutomaticTrialManagementService;

    beforeEach(() => {
        service = new AutomaticTrialManagementService(mockPrisma, mockGymStatusService);
        vi.clearAllMocks();
    });

    describe('sendTrialExpiryNotification', () => {
        it('should send notification for active trial', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub1',
                adminProfileId: 'admin1',
                trialStatus: TrialStatus.ACTIVE,
                trialEndDate: new Date(),
                adminProfile: {
                    user: {
                        email: 'admin@example.com',
                        name: 'Admin User',
                    },
                },
                plan: {
                    name: 'Basic Plan',
                },
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.platformSubscription.update.mockResolvedValue({});
            mockGymStatusService.handleTrialStatusChange.mockResolvedValue({ success: true });

            const input = {
                subscriptionId: 'sub1',
                daysUntilExpiry: 3,
            };

            // Act
            const result = await service.sendTrialExpiryNotification(input);

            // Assert
            expect(result.success).toBe(true);
            expect(result.notificationSent).toBe(true);
            expect(mockPrisma.platformSubscription.update).toHaveBeenCalledWith({
                where: { id: 'sub1' },
                data: { trialStatus: TrialStatus.EXPIRING_SOON },
            });
            expect(mockGymStatusService.handleTrialStatusChange).toHaveBeenCalled();
        });

        it('should not send notification for non-active trial', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub1',
                trialStatus: TrialStatus.EXPIRED,
                adminProfile: {
                    user: {
                        email: 'admin@example.com',
                        name: 'Admin User',
                    },
                },
                plan: {
                    name: 'Basic Plan',
                },
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

            const input = {
                subscriptionId: 'sub1',
                daysUntilExpiry: 1,
            };

            // Act
            const result = await service.sendTrialExpiryNotification(input);

            // Assert
            expect(result.success).toBe(true);
            expect(result.notificationSent).toBe(false);
            expect(mockPrisma.platformSubscription.update).not.toHaveBeenCalled();
        });

        it('should handle subscription not found', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);

            const input = {
                subscriptionId: 'nonexistent',
                daysUntilExpiry: 1,
            };

            // Act
            const result = await service.sendTrialExpiryNotification(input);

            // Assert
            expect(result.success).toBe(false);
            expect(result.notificationSent).toBe(false);
            expect(result.error).toContain('not found');
        });
    });

    describe('attemptAutomaticPayment', () => {
        it('should succeed with payment method available', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub1',
                adminProfileId: 'admin1',
                adminProfile: {
                    user: {
                        email: 'admin@example.com',
                        name: 'Admin User',
                    },
                },
                plan: {
                    name: 'Basic Plan',
                },
                payments: [
                    {
                        id: 'pay1',
                        status: 'COMPLETED',
                        createdAt: new Date(),
                    },
                ],
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.platformSubscription.update.mockResolvedValue({});
            mockGymStatusService.handleTrialStatusChange.mockResolvedValue({ success: true });

            // Mock successful payment
            vi.spyOn(service as any, 'simulateAutomaticPayment').mockResolvedValue({
                success: true,
                razorpayOrderId: 'order_123',
                razorpayPaymentId: 'pay_123',
            });

            const input = {
                subscriptionId: 'sub1',
            };

            // Act
            const result = await service.attemptAutomaticPayment(input);

            // Assert
            expect(result.success).toBe(true);
            expect(result.paymentAttempted).toBe(true);
            expect(result.paymentSucceeded).toBe(true);
            expect(result.subscriptionActivated).toBe(true);
            expect(result.gymStatusUpdated).toBe(true);
            expect(result.razorpayOrderId).toBe('order_123');
        });

        it('should handle no payment method available', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub1',
                adminProfileId: 'admin1',
                adminProfile: {
                    user: {
                        email: 'admin@example.com',
                        name: 'Admin User',
                    },
                },
                plan: {
                    name: 'Basic Plan',
                },
                payments: [], // No payment methods
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.platformSubscription.update.mockResolvedValue({});
            mockGymStatusService.handleTrialStatusChange.mockResolvedValue({ success: true });

            const input = {
                subscriptionId: 'sub1',
            };

            // Act
            const result = await service.attemptAutomaticPayment(input);

            // Assert
            expect(result.success).toBe(true);
            expect(result.paymentAttempted).toBe(false);
            expect(result.paymentSucceeded).toBe(false);
            expect(result.subscriptionActivated).toBe(false);
            expect(result.gymStatusUpdated).toBe(true);
        });

        it('should handle payment failure', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub1',
                adminProfileId: 'admin1',
                adminProfile: {
                    user: {
                        email: 'admin@example.com',
                        name: 'Admin User',
                    },
                },
                plan: {
                    name: 'Basic Plan',
                },
                payments: [
                    {
                        id: 'pay1',
                        status: 'COMPLETED',
                        createdAt: new Date(),
                    },
                ],
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.platformSubscription.update.mockResolvedValue({});
            mockGymStatusService.handleTrialStatusChange.mockResolvedValue({ success: true });

            // Mock failed payment
            vi.spyOn(service as any, 'simulateAutomaticPayment').mockResolvedValue({
                success: false,
                error: 'Insufficient funds',
            });

            const input = {
                subscriptionId: 'sub1',
            };

            // Act
            const result = await service.attemptAutomaticPayment(input);

            // Assert
            expect(result.success).toBe(true);
            expect(result.paymentAttempted).toBe(true);
            expect(result.paymentSucceeded).toBe(false);
            expect(result.subscriptionActivated).toBe(false);
            expect(result.gymStatusUpdated).toBe(true);
            expect(result.error).toBe('Insufficient funds');
        });
    });

    describe('processTrialExpiryManagement', () => {
        it('should process all trial management tasks', async () => {
            // Arrange
            const mockExpiringSubscriptions = [
                {
                    id: 'sub1',
                    adminProfileId: 'admin1',
                    trialStatus: TrialStatus.ACTIVE,
                    trialEndDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
                    adminProfile: {
                        user: {
                            email: 'admin1@example.com',
                            name: 'Admin 1',
                        },
                    },
                },
                {
                    id: 'sub2',
                    adminProfileId: 'admin2',
                    trialStatus: TrialStatus.ACTIVE,
                    trialEndDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // 1 day from now
                    adminProfile: {
                        user: {
                            email: 'admin2@example.com',
                            name: 'Admin 2',
                        },
                    },
                },
            ];

            const mockExpiredSubscriptions = [
                {
                    id: 'sub3',
                    adminProfileId: 'admin3',
                    trialStatus: TrialStatus.ACTIVE,
                    trialEndDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
                    adminProfile: {
                        user: {
                            email: 'admin3@example.com',
                            name: 'Admin 3',
                        },
                    },
                    plan: {
                        name: 'Basic Plan',
                    },
                },
            ];

            // Mock different responses for different date ranges
            mockPrisma.platformSubscription.findMany
                .mockResolvedValueOnce(mockExpiringSubscriptions.slice(0, 1)) // 3-day warnings
                .mockResolvedValueOnce(mockExpiringSubscriptions.slice(1, 2)) // 1-day warnings
                .mockResolvedValueOnce(mockExpiredSubscriptions); // Expired trials

            mockPrisma.platformSubscription.findUnique.mockImplementation((args) => {
                const id = args.where.id;
                if (id === 'sub1') return Promise.resolve({ ...mockExpiringSubscriptions[0], plan: { name: 'Basic Plan' } });
                if (id === 'sub2') return Promise.resolve({ ...mockExpiringSubscriptions[1], plan: { name: 'Basic Plan' } });
                if (id === 'sub3') return Promise.resolve({
                    ...mockExpiredSubscriptions[0],
                    payments: [{ id: 'pay1', status: 'COMPLETED', createdAt: new Date() }] // Has payment method
                });
                return Promise.resolve(null);
            });

            // Mock successful payment for the expired trial
            vi.spyOn(service as any, 'simulateAutomaticPayment').mockResolvedValue({
                success: true,
                razorpayOrderId: 'order_123',
                razorpayPaymentId: 'pay_123',
            });

            mockPrisma.platformSubscription.update.mockResolvedValue({});
            mockGymStatusService.handleTrialStatusChange.mockResolvedValue({ success: true });

            // Act
            const result = await service.processTrialExpiryManagement();

            // Assert
            expect(result.success).toBe(true);
            expect(result.processedSubscriptions).toBe(3); // 1 + 1 + 1
            expect(result.notificationsSent).toBe(2); // 3-day and 1-day warnings
            expect(result.paymentsAttempted).toBe(1); // 1 expired trial
            expect(result.statusUpdates).toBe(1); // 1 status update for expired trial
        });

        it('should handle errors gracefully', async () => {
            // Arrange
            mockPrisma.platformSubscription.findMany.mockRejectedValue(new Error('Database error'));

            // Act
            const result = await service.processTrialExpiryManagement();

            // Assert
            expect(result.success).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
            expect(result.errors[0]).toContain('Database error');
        });
    });

    describe('private methods', () => {
        describe('simulateAutomaticPayment', () => {
            it('should simulate successful payment', async () => {
                // Arrange
                const mockSubscription = { id: 'sub1' };

                // Mock Math.random to return a value that results in success (> 0.2)
                vi.spyOn(Math, 'random').mockReturnValue(0.5);

                // Act
                // @ts-ignore - accessing private method for testing
                const result = await service.simulateAutomaticPayment(mockSubscription);

                // Assert
                expect(result.success).toBe(true);
                expect(result.razorpayOrderId).toBeDefined();
                expect(result.razorpayPaymentId).toBeDefined();
                expect(result.error).toBeUndefined();
            });

            it('should simulate failed payment', async () => {
                // Arrange
                const mockSubscription = { id: 'sub1' };

                // Mock Math.random to return a value that results in failure (<= 0.2)
                vi.spyOn(Math, 'random').mockReturnValue(0.1);

                // Act
                // @ts-ignore - accessing private method for testing
                const result = await service.simulateAutomaticPayment(mockSubscription);

                // Assert
                expect(result.success).toBe(false);
                expect(result.razorpayOrderId).toBeUndefined();
                expect(result.razorpayPaymentId).toBeUndefined();
                expect(result.error).toBeDefined();
            });
        });
    });
});