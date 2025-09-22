import { GymStatus, SubscriptionStatus, TrialStatus } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMinimalGym } from '../../gym/createGym';

// Mock all dependencies
const mockPrisma = {
    $transaction: vi.fn(),
    adminProfile: {
        findUnique: vi.fn(),
        create: vi.fn(),
        upsert: vi.fn()
    },
    platformSubscription: {
        findUnique: vi.fn()
    },
    gym: {
        create: vi.fn(),
        findUnique: vi.fn(),
        count: vi.fn()
    },
    userRole: {
        create: vi.fn()
    },
    user: {
        update: vi.fn()
    }
};

const mockCacheService = {
    isCacheAvailable: vi.fn(),
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn()
};

const mockEmailService = {
    sendGymRegistrationNotification: vi.fn()
};

// Mock all services
vi.mock('../cache/enhancedCacheService', () => ({
    getEnhancedCacheService: () => mockCacheService
}));

vi.mock('../../email/emailNotificationService', () => ({
    getEmailNotificationService: () => mockEmailService
}));

vi.mock('../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn()
    }
}));

describe('Error Handling Integration Tests', () => {
    const mockUser = { id: 'user-123' };
    const mockAdminProfile = { id: 'admin-123', userId: 'user-123' };
    const mockGymInput = {
        name: 'Test Gym',
        address: '123 Test St',
        phone: '+1234567890',
        email: 'test@gym.com',
        latitude: 40.7128,
        longitude: -74.0060,
        timezone: 'America/New_York'
    };

    beforeEach(() => {
        vi.clearAllMocks();

        // Default successful mocks
        mockPrisma.adminProfile.findUnique.mockResolvedValue(null);
        mockPrisma.adminProfile.create.mockResolvedValue(mockAdminProfile);
        mockPrisma.adminProfile.upsert.mockResolvedValue(mockAdminProfile);
        mockPrisma.userRole.create.mockResolvedValue({});
        mockPrisma.user.update.mockResolvedValue({});
        mockPrisma.gym.findUnique.mockResolvedValue(null); // For slug uniqueness check
        mockEmailService.sendGymRegistrationNotification.mockResolvedValue(undefined);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('Subscription Service Unavailable Scenarios', () => {
        it('should handle subscription service unavailability and default to pending approval', async () => {
            // Mock subscription service failure
            mockCacheService.isCacheAvailable.mockReturnValue(false);
            mockPrisma.platformSubscription.findUnique.mockRejectedValue(
                new Error('Subscription service unavailable')
            );

            const mockGym = {
                id: 'gym-123',
                name: 'Test Gym',
                slug: 'test-gym',
                status: GymStatus.PENDING_APPROVAL,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            mockPrisma.$transaction.mockImplementation(async (callback) => {
                return await callback(mockPrisma);
            });

            mockPrisma.gym.create.mockResolvedValue(mockGym);
            mockPrisma.gym.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(mockGym);

            const result = await createMinimalGym(
                { prisma: mockPrisma, user: mockUser },
                mockGymInput
            );

            expect(result.gym.status).toBe(GymStatus.PENDING_APPROVAL);
            expect(result.requiresPayment).toBe(true);
            expect(result.redirectTo).toBe('/gym/pending');
            expect(result.message).toContain('select a plan');
        });

        it('should handle database transaction failures with retry mechanism', async () => {
            let attemptCount = 0;

            mockPrisma.$transaction.mockImplementation(async (callback) => {
                attemptCount++;
                if (attemptCount < 3) {
                    throw new Error('Database connection timeout');
                }
                return await callback(mockPrisma);
            });

            const mockGym = {
                id: 'gym-123',
                name: 'Test Gym',
                slug: 'test-gym',
                status: GymStatus.PENDING_APPROVAL,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            mockPrisma.gym.create.mockResolvedValue(mockGym);
            mockPrisma.gym.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(mockGym);

            const result = await createMinimalGym(
                { prisma: mockPrisma, user: mockUser },
                mockGymInput
            );

            expect(attemptCount).toBe(3); // Should have retried
            expect(result.gym.status).toBe(GymStatus.PENDING_APPROVAL);
        });
    });

    describe('Plan Limits Undetermined Scenarios', () => {
        it('should handle plan limits determination failure and allow creation with manual review', async () => {
            // Mock subscription exists but plan limits cannot be determined
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockRejectedValue(new Error('Cache service error'));

            mockPrisma.platformSubscription.findUnique.mockResolvedValue({
                id: 'sub-123',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: {
                    id: 'plan-123',
                    name: 'Pro Plan',
                    gymLimit: 5
                }
            });

            // Mock gym count query failure
            mockPrisma.gym.count.mockRejectedValue(new Error('Cannot count gyms'));

            const mockGym = {
                id: 'gym-123',
                name: 'Test Gym',
                slug: 'test-gym',
                status: GymStatus.PENDING_APPROVAL,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            mockPrisma.$transaction.mockImplementation(async (callback) => {
                return await callback(mockPrisma);
            });

            mockPrisma.gym.create.mockResolvedValue(mockGym);
            mockPrisma.gym.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(mockGym);

            const result = await createMinimalGym(
                { prisma: mockPrisma, user: mockUser },
                mockGymInput
            );

            expect(result.gym.status).toBe(GymStatus.PENDING_APPROVAL);
            expect(result.requiresPayment).toBe(true);
            expect(result.subscriptionContext.reason).toContain('fallback');
        });
    });

    describe('Concurrent Creation Scenarios', () => {
        it('should handle concurrent gym creation attempts with distributed locking', async () => {
            // Mock successful subscription validation
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: {
                    hasSubscription: true,
                    subscription: {
                        id: 'sub-123',
                        status: SubscriptionStatus.ACTIVE,
                        trialStatus: TrialStatus.ACTIVE,
                        plan: {
                            id: 'plan-123',
                            name: 'Pro Plan',
                            gymLimit: 5
                        }
                    }
                }
            });

            mockPrisma.gym.count.mockResolvedValue(1);

            // Mock concurrent creation scenario
            let transactionAttempts = 0;
            mockPrisma.$transaction.mockImplementation(async (callback) => {
                transactionAttempts++;
                if (transactionAttempts === 1) {
                    // First attempt fails due to concurrent access
                    throw new Error('Concurrent modification detected');
                }
                return await callback(mockPrisma);
            });

            const mockGym = {
                id: 'gym-123',
                name: 'Test Gym',
                slug: 'test-gym',
                status: GymStatus.ON_TRIAL,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            mockPrisma.gym.create.mockResolvedValue(mockGym);
            mockPrisma.gym.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(mockGym);

            const result = await createMinimalGym(
                { prisma: mockPrisma, user: mockUser },
                mockGymInput
            );

            expect(transactionAttempts).toBe(2); // Should have retried
            expect(result.gym.status).toBe(GymStatus.ON_TRIAL);
        });
    });

    describe('Subscription Change During Registration', () => {
        it('should handle subscription changes during gym creation process', async () => {
            // Mock subscription that changes during the process
            let subscriptionCallCount = 0;
            mockPrisma.platformSubscription.findUnique.mockImplementation(() => {
                subscriptionCallCount++;
                if (subscriptionCallCount === 1) {
                    return Promise.resolve({
                        id: 'sub-123',
                        status: SubscriptionStatus.ACTIVE,
                        trialStatus: TrialStatus.ACTIVE,
                        plan: {
                            id: 'plan-123',
                            name: 'Pro Plan',
                            gymLimit: 5
                        }
                    });
                } else {
                    // Subscription changed to converted during process
                    return Promise.resolve({
                        id: 'sub-123',
                        status: SubscriptionStatus.ACTIVE,
                        trialStatus: TrialStatus.CONVERTED,
                        plan: {
                            id: 'plan-123',
                            name: 'Pro Plan',
                            gymLimit: 5
                        }
                    });
                }
            });

            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: {
                    hasSubscription: true,
                    subscription: {
                        id: 'sub-123',
                        status: SubscriptionStatus.ACTIVE,
                        trialStatus: TrialStatus.ACTIVE,
                        plan: {
                            id: 'plan-123',
                            name: 'Pro Plan',
                            gymLimit: 5
                        }
                    }
                }
            });

            mockPrisma.gym.count.mockResolvedValue(1);

            const mockGym = {
                id: 'gym-123',
                name: 'Test Gym',
                slug: 'test-gym',
                status: GymStatus.ON_TRIAL,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            mockPrisma.$transaction.mockImplementation(async (callback) => {
                return await callback(mockPrisma);
            });

            mockPrisma.gym.create.mockResolvedValue(mockGym);
            mockPrisma.gym.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(mockGym);

            const result = await createMinimalGym(
                { prisma: mockPrisma, user: mockUser },
                mockGymInput
            );

            expect(result.gym.status).toBe(GymStatus.ON_TRIAL);
            expect(subscriptionCallCount).toBeGreaterThan(1);
        });
    });

    describe('Cache Service Failures', () => {
        it('should handle Redis cache unavailability gracefully', async () => {
            // Mock cache service completely unavailable
            mockCacheService.isCacheAvailable.mockReturnValue(false);
            mockCacheService.get.mockRejectedValue(new Error('Redis unavailable'));

            // Mock direct database queries
            mockPrisma.platformSubscription.findUnique.mockResolvedValue({
                id: 'sub-123',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: {
                    id: 'plan-123',
                    name: 'Pro Plan',
                    gymLimit: 5
                }
            });

            mockPrisma.gym.count.mockResolvedValue(2);

            const mockGym = {
                id: 'gym-123',
                name: 'Test Gym',
                slug: 'test-gym',
                status: GymStatus.ON_TRIAL,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            mockPrisma.$transaction.mockImplementation(async (callback) => {
                return await callback(mockPrisma);
            });

            mockPrisma.gym.create.mockResolvedValue(mockGym);
            mockPrisma.gym.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(mockGym);

            const result = await createMinimalGym(
                { prisma: mockPrisma, user: mockUser },
                mockGymInput
            );

            expect(result.gym.status).toBe(GymStatus.ON_TRIAL);
            expect(result.requiresPayment).toBe(false);
        });
    });

    describe('Email Notification Failures', () => {
        it('should not fail gym creation if email notification fails', async () => {
            // Mock email service failure
            mockEmailService.sendGymRegistrationNotification.mockRejectedValue(
                new Error('Email service unavailable')
            );

            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: { hasSubscription: false }
            });

            const mockGym = {
                id: 'gym-123',
                name: 'Test Gym',
                slug: 'test-gym',
                status: GymStatus.PENDING_APPROVAL,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            mockPrisma.$transaction.mockImplementation(async (callback) => {
                return await callback(mockPrisma);
            });

            mockPrisma.gym.create.mockResolvedValue(mockGym);
            mockPrisma.gym.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(mockGym);

            const result = await createMinimalGym(
                { prisma: mockPrisma, user: mockUser },
                mockGymInput
            );

            expect(result.gym.id).toBe('gym-123');
            expect(result.gym.status).toBe(GymStatus.PENDING_APPROVAL);
            // Email failure should not affect gym creation success
        });
    });

    describe('Multiple Failure Scenarios', () => {
        it('should handle multiple service failures with cascading fallbacks', async () => {
            // Mock multiple service failures
            mockCacheService.isCacheAvailable.mockReturnValue(false);
            mockCacheService.get.mockRejectedValue(new Error('Cache unavailable'));
            mockPrisma.platformSubscription.findUnique.mockRejectedValue(
                new Error('Database connection failed')
            );
            mockEmailService.sendGymRegistrationNotification.mockRejectedValue(
                new Error('Email service down')
            );

            // Mock transaction that eventually succeeds
            let transactionAttempts = 0;
            mockPrisma.$transaction.mockImplementation(async (callback) => {
                transactionAttempts++;
                if (transactionAttempts < 2) {
                    throw new Error('Transaction timeout');
                }
                return await callback(mockPrisma);
            });

            const mockGym = {
                id: 'gym-123',
                name: 'Test Gym',
                slug: 'test-gym',
                status: GymStatus.PENDING_APPROVAL,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            mockPrisma.gym.create.mockResolvedValue(mockGym);
            mockPrisma.gym.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(mockGym);

            const result = await createMinimalGym(
                { prisma: mockPrisma, user: mockUser },
                mockGymInput
            );

            expect(result.gym.status).toBe(GymStatus.PENDING_APPROVAL);
            expect(result.requiresPayment).toBe(true);
            expect(result.redirectTo).toBe('/gym/pending');
            expect(transactionAttempts).toBe(2); // Should have retried transaction
        });

        it('should eventually fail gracefully when all fallbacks are exhausted', async () => {
            // Mock all services failing
            mockCacheService.isCacheAvailable.mockReturnValue(false);
            mockPrisma.platformSubscription.findUnique.mockRejectedValue(
                new Error('Database permanently unavailable')
            );

            // Mock transaction that always fails
            mockPrisma.$transaction.mockRejectedValue(
                new Error('Database transaction failed permanently')
            );

            await expect(
                createMinimalGym({ prisma: mockPrisma, user: mockUser }, mockGymInput)
            ).rejects.toThrow();
        });
    });

    describe('Recovery Scenarios', () => {
        it('should recover from transient failures and complete successfully', async () => {
            // Mock transient failures that recover
            let cacheAttempts = 0;
            mockCacheService.get.mockImplementation(() => {
                cacheAttempts++;
                if (cacheAttempts < 2) {
                    return Promise.reject(new Error('Temporary cache failure'));
                }
                return Promise.resolve({
                    success: true,
                    data: {
                        hasSubscription: true,
                        subscription: {
                            id: 'sub-123',
                            status: SubscriptionStatus.ACTIVE,
                            trialStatus: TrialStatus.ACTIVE,
                            plan: {
                                id: 'plan-123',
                                name: 'Pro Plan',
                                gymLimit: 5
                            }
                        }
                    }
                });
            });

            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockPrisma.gym.count.mockResolvedValue(1);

            const mockGym = {
                id: 'gym-123',
                name: 'Test Gym',
                slug: 'test-gym',
                status: GymStatus.ON_TRIAL,
                createdAt: new Date(),
                creatorId: 'admin-123'
            };

            mockPrisma.$transaction.mockImplementation(async (callback) => {
                return await callback(mockPrisma);
            });

            mockPrisma.gym.create.mockResolvedValue(mockGym);
            mockPrisma.gym.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(mockGym);

            const result = await createMinimalGym(
                { prisma: mockPrisma, user: mockUser },
                mockGymInput
            );

            expect(result.gym.status).toBe(GymStatus.ON_TRIAL);
            expect(cacheAttempts).toBe(2); // Should have retried cache operation
        });
    });
});