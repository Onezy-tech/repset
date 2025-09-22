import { GymStatus, PrismaClient, SubscriptionStatus, TrialStatus } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    SubscriptionValidationService,
    checkPlanLimits,
    createSubscriptionValidationService,
    validateGymCreation
} from '../subscriptionValidationService';

// Mock the logger
vi.mock('../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn()
    }
}));

// Mock the cache service
const mockCacheService = {
    get: vi.fn(),
    delete: vi.fn()
};

vi.mock('../../cache/enhancedCacheService', () => ({
    getEnhancedCacheService: () => mockCacheService
}));

// Create a mock Prisma client
const createMockPrisma = () => ({
    platformSubscription: {
        findUnique: vi.fn()
    },
    gym: {
        count: vi.fn()
    }
});

describe('SubscriptionValidationService', () => {
    let mockPrisma: any;
    let service: SubscriptionValidationService;
    const adminProfileId = 'admin-123';

    beforeEach(() => {
        mockPrisma = createMockPrisma();
        service = new SubscriptionValidationService(mockPrisma as PrismaClient);

        // Reset all mocks
        vi.clearAllMocks();

        // Default cache behavior - cache miss, use fallback
        mockCacheService.get.mockImplementation(async (key: string, fallbackFn: () => Promise<any>) => ({
            success: true,
            data: await fallbackFn(),
            fromCache: false,
            fromFallback: true
        }));
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    describe('validateGymCreation', () => {
        it('should allow gym creation with pending approval when no subscription exists', async () => {
            // Setup: No subscription found
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);
            mockPrisma.gym.count.mockResolvedValue(2);

            const result = await service.validateGymCreation(adminProfileId);

            expect(result).toEqual({
                canCreate: true,
                reason: 'No platform subscription - gym will be pending approval',
                suggestedAction: 'trial',
                currentGymCount: 2,
                gymLimit: 0,
                hasActivePlan: false,
                planType: null
            });
        });

        it('should allow gym creation for active subscription with trial status', async () => {
            // Setup: Active subscription with trial
            const mockSubscription = {
                id: 'sub-123',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: {
                    id: 'plan-123',
                    name: 'Basic Plan',
                    gymLimit: 5
                }
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(2);

            const result = await service.validateGymCreation(adminProfileId);

            expect(result).toEqual({
                canCreate: true,
                reason: 'Valid trial subscription with available gym slots',
                currentGymCount: 2,
                gymLimit: 5,
                hasActivePlan: true,
                planType: 'trial',
                planName: 'Basic Plan'
            });
        });

        it('should allow gym creation for active paid subscription', async () => {
            // Setup: Active paid subscription
            const mockSubscription = {
                id: 'sub-123',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: {
                    id: 'plan-123',
                    name: 'Premium Plan',
                    gymLimit: 10
                }
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(3);

            const result = await service.validateGymCreation(adminProfileId);

            expect(result).toEqual({
                canCreate: true,
                reason: 'Valid active subscription with available gym slots',
                currentGymCount: 3,
                gymLimit: 10,
                hasActivePlan: true,
                planType: 'active',
                planName: 'Premium Plan'
            });
        });

        it('should reject gym creation when plan limit is exceeded', async () => {
            // Setup: Active subscription but limit exceeded
            const mockSubscription = {
                id: 'sub-123',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: {
                    id: 'plan-123',
                    name: 'Basic Plan',
                    gymLimit: 3
                }
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(3); // At limit

            const result = await service.validateGymCreation(adminProfileId);

            expect(result).toEqual({
                canCreate: false,
                reason: 'Plan limit reached (3/3)',
                suggestedAction: 'upgrade',
                currentGymCount: 3,
                gymLimit: 3,
                hasActivePlan: true,
                planType: 'active',
                planName: 'Basic Plan'
            });
        });

        it('should allow unlimited gyms when gymLimit is -1', async () => {
            // Setup: Unlimited plan
            const mockSubscription = {
                id: 'sub-123',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: {
                    id: 'plan-123',
                    name: 'Enterprise Plan',
                    gymLimit: -1
                }
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(100);

            const result = await service.validateGymCreation(adminProfileId);

            expect(result).toEqual({
                canCreate: true,
                reason: 'Valid active subscription with available gym slots',
                currentGymCount: 100,
                gymLimit: -1,
                hasActivePlan: true,
                planType: 'active',
                planName: 'Enterprise Plan'
            });
        });

        it('should reject gym creation for expired trial', async () => {
            // Setup: Expired trial
            const mockSubscription = {
                id: 'sub-123',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.EXPIRED,
                plan: {
                    id: 'plan-123',
                    name: 'Basic Plan',
                    gymLimit: 5
                }
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(1);

            const result = await service.validateGymCreation(adminProfileId);

            expect(result).toEqual({
                canCreate: false,
                reason: 'Subscription status (ACTIVE) does not allow gym creation',
                suggestedAction: 'payment',
                currentGymCount: 1,
                gymLimit: 5,
                hasActivePlan: false,
                planType: null,
                planName: 'Basic Plan'
            });
        });

        it('should reject gym creation for inactive subscription', async () => {
            // Setup: Inactive subscription
            const mockSubscription = {
                id: 'sub-123',
                status: SubscriptionStatus.INACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: {
                    id: 'plan-123',
                    name: 'Basic Plan',
                    gymLimit: 5
                }
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(1);

            const result = await service.validateGymCreation(adminProfileId);

            expect(result).toEqual({
                canCreate: false,
                reason: 'Subscription status (INACTIVE) does not allow gym creation',
                suggestedAction: 'payment',
                currentGymCount: 1,
                gymLimit: 5,
                hasActivePlan: false,
                planType: null,
                planName: 'Basic Plan'
            });
        });

        it('should handle database errors gracefully', async () => {
            // Setup: Database error
            mockPrisma.platformSubscription.findUnique.mockRejectedValue(new Error('Database error'));
            mockPrisma.gym.count.mockResolvedValue(1);

            const result = await service.validateGymCreation(adminProfileId);

            expect(result).toEqual({
                canCreate: true,
                reason: 'Validation service error - defaulting to pending approval',
                suggestedAction: 'trial',
                currentGymCount: 1,
                gymLimit: 0,
                hasActivePlan: false,
                planType: null
            });
        });

        it('should use cached data when available', async () => {
            // Setup: Cache hit
            const cachedSubscriptionContext = {
                hasSubscription: true,
                subscription: {
                    id: 'sub-123',
                    status: SubscriptionStatus.ACTIVE,
                    trialStatus: TrialStatus.ACTIVE,
                    plan: {
                        id: 'plan-123',
                        name: 'Basic Plan',
                        gymLimit: 5
                    }
                }
            };

            const cachedGymCount = 2;

            mockCacheService.get
                .mockResolvedValueOnce({
                    success: true,
                    data: cachedSubscriptionContext,
                    fromCache: true,
                    fromFallback: false
                })
                .mockResolvedValueOnce({
                    success: true,
                    data: cachedGymCount,
                    fromCache: true,
                    fromFallback: false
                })
                .mockResolvedValueOnce({
                    success: true,
                    data: {
                        currentGymCount: 2,
                        gymLimit: 5,
                        canCreateMore: true,
                        planName: 'Basic Plan',
                        planType: 'trial'
                    },
                    fromCache: true,
                    fromFallback: false
                });

            const result = await service.validateGymCreation(adminProfileId);

            expect(result.canCreate).toBe(true);
            expect(result.planType).toBe('trial');

            // Verify database was not called due to cache hit
            expect(mockPrisma.platformSubscription.findUnique).not.toHaveBeenCalled();
        });
    });

    describe('checkPlanLimits', () => {
        it('should return correct plan limits for active subscription', async () => {
            // Setup
            const mockSubscription = {
                id: 'sub-123',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: {
                    name: 'Premium Plan',
                    gymLimit: 10
                }
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(5);

            const result = await service.checkPlanLimits(adminProfileId);

            expect(result).toEqual({
                currentGymCount: 5,
                gymLimit: 10,
                canCreateMore: true,
                planName: 'Premium Plan',
                planType: 'active'
            });
        });

        it('should throw error when no subscription found', async () => {
            // Setup: No subscription
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);

            await expect(service.checkPlanLimits(adminProfileId)).rejects.toThrow('Failed to check plan limits');
        });

        it('should handle unlimited plans correctly', async () => {
            // Setup: Unlimited plan
            const mockSubscription = {
                id: 'sub-123',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: {
                    name: 'Enterprise Plan',
                    gymLimit: -1
                }
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(50);

            const result = await service.checkPlanLimits(adminProfileId);

            expect(result).toEqual({
                currentGymCount: 50,
                gymLimit: -1,
                canCreateMore: true,
                planName: 'Enterprise Plan',
                planType: 'active'
            });
        });
    });

    describe('getCurrentGymCount', () => {
        it('should count only active gym statuses', async () => {
            // Setup
            mockPrisma.gym.count.mockResolvedValue(3);

            // Access private method through service instance
            const gymCount = await (service as any).getCurrentGymCount(adminProfileId);

            expect(gymCount).toBe(3);
            expect(mockPrisma.gym.count).toHaveBeenCalledWith({
                where: {
                    creatorId: adminProfileId,
                    deletedAt: null,
                    status: {
                        in: [GymStatus.PENDING_APPROVAL, GymStatus.ON_TRIAL, GymStatus.ACTIVE]
                    }
                }
            });
        });
    });

    describe('determinePlanType', () => {
        it('should return trial for active subscription with active trial', () => {
            const planType = (service as any).determinePlanType(SubscriptionStatus.ACTIVE, TrialStatus.ACTIVE);
            expect(planType).toBe('trial');
        });

        it('should return trial for active subscription with expiring trial', () => {
            const planType = (service as any).determinePlanType(SubscriptionStatus.ACTIVE, TrialStatus.EXPIRING_SOON);
            expect(planType).toBe('trial');
        });

        it('should return active for active subscription with converted trial', () => {
            const planType = (service as any).determinePlanType(SubscriptionStatus.ACTIVE, TrialStatus.CONVERTED);
            expect(planType).toBe('active');
        });

        it('should return null for inactive subscription', () => {
            const planType = (service as any).determinePlanType(SubscriptionStatus.INACTIVE, TrialStatus.ACTIVE);
            expect(planType).toBe(null);
        });
    });

    describe('isSubscriptionValidForGymCreation', () => {
        it('should return true for active subscription with active trial', () => {
            const isValid = (service as any).isSubscriptionValidForGymCreation(SubscriptionStatus.ACTIVE, TrialStatus.ACTIVE);
            expect(isValid).toBe(true);
        });

        it('should return true for active subscription with converted trial', () => {
            const isValid = (service as any).isSubscriptionValidForGymCreation(SubscriptionStatus.ACTIVE, TrialStatus.CONVERTED);
            expect(isValid).toBe(true);
        });

        it('should return false for active subscription with expired trial', () => {
            const isValid = (service as any).isSubscriptionValidForGymCreation(SubscriptionStatus.ACTIVE, TrialStatus.EXPIRED);
            expect(isValid).toBe(false);
        });

        it('should return false for inactive subscription', () => {
            const isValid = (service as any).isSubscriptionValidForGymCreation(SubscriptionStatus.INACTIVE, TrialStatus.ACTIVE);
            expect(isValid).toBe(false);
        });
    });

    describe('invalidateCache', () => {
        it('should invalidate all related cache keys', async () => {
            await service.invalidateCache(adminProfileId);

            expect(mockCacheService.delete).toHaveBeenCalledTimes(3);
            expect(mockCacheService.delete).toHaveBeenCalledWith(`subscription_context:${adminProfileId}`);
            expect(mockCacheService.delete).toHaveBeenCalledWith(`plan_limits:${adminProfileId}`);
            expect(mockCacheService.delete).toHaveBeenCalledWith(`gym_count:${adminProfileId}`);
        });

        it('should handle cache deletion errors gracefully', async () => {
            mockCacheService.delete.mockRejectedValue(new Error('Cache error'));

            // Should not throw
            await expect(service.invalidateCache(adminProfileId)).resolves.toBeUndefined();
        });
    });
});

describe('Factory functions', () => {
    let mockPrisma: any;
    const adminProfileId = 'admin-123';

    beforeEach(() => {
        mockPrisma = createMockPrisma();
        vi.clearAllMocks();

        mockCacheService.get.mockImplementation(async (key: string, fallbackFn: () => Promise<any>) => ({
            success: true,
            data: await fallbackFn(),
            fromCache: false,
            fromFallback: true
        }));
    });

    describe('createSubscriptionValidationService', () => {
        it('should create a new service instance', () => {
            const service = createSubscriptionValidationService(mockPrisma as PrismaClient);
            expect(service).toBeInstanceOf(SubscriptionValidationService);
        });
    });

    describe('validateGymCreation', () => {
        it('should validate gym creation using convenience function', async () => {
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);
            mockPrisma.gym.count.mockResolvedValue(1);

            const result = await validateGymCreation(mockPrisma as PrismaClient, adminProfileId);

            expect(result.canCreate).toBe(true);
            expect(result.hasActivePlan).toBe(false);
        });
    });

    describe('checkPlanLimits', () => {
        it('should check plan limits using convenience function', async () => {
            const mockSubscription = {
                id: 'sub-123',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: {
                    name: 'Basic Plan',
                    gymLimit: 5
                }
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(2);

            const result = await checkPlanLimits(mockPrisma as PrismaClient, adminProfileId);

            expect(result.canCreateMore).toBe(true);
            expect(result.currentGymCount).toBe(2);
            expect(result.gymLimit).toBe(5);
        });
    });
});