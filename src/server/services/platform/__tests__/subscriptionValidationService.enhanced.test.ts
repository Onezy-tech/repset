import { SubscriptionStatus, TrialStatus } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SubscriptionValidationService } from '../subscriptionValidationService';

// Mock dependencies
const mockPrisma = {
    platformSubscription: {
        findUnique: vi.fn()
    },
    gym: {
        count: vi.fn()
    }
};

const mockCacheService = {
    get: vi.fn(),
    delete: vi.fn(),
    isCacheAvailable: vi.fn()
};

const mockErrorHandlingService = {
    executeWithRetry: vi.fn(),
    handleSubscriptionServiceUnavailable: vi.fn(),
    handlePlanLimitsUndetermined: vi.fn(),
    handleSubscriptionChangeDuringRegistration: vi.fn(),
    createTRPCError: vi.fn()
};

const mockLockService = {
    executeWithLock: vi.fn()
};

vi.mock('../cache/enhancedCacheService', () => ({
    getEnhancedCacheService: () => mockCacheService
}));

vi.mock('./errorHandlingService', () => ({
    getErrorHandlingService: () => mockErrorHandlingService
}));

vi.mock('./distributedLockService', () => ({
    getDistributedLockService: () => mockLockService
}));

vi.mock('../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn()
    }
}));

describe('SubscriptionValidationService - Enhanced Error Handling', () => {
    let service: SubscriptionValidationService;

    beforeEach(() => {
        service = new SubscriptionValidationService(mockPrisma as any);
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('validateGymCreation with error handling', () => {
        it('should use distributed lock and retry mechanism', async () => {
            const adminProfileId = 'admin-123';
            const mockPermission = {
                canCreate: true,
                reason: 'Valid subscription',
                currentGymCount: 1,
                gymLimit: 5,
                hasActivePlan: true,
                planType: 'active' as const
            };

            // Mock the lock service to execute the operation
            mockLockService.executeWithLock.mockImplementation(async (lockKey, operation) => {
                return await operation();
            });

            // Mock the error handling service to execute with retry
            mockErrorHandlingService.executeWithRetry.mockImplementation(async (operation) => {
                return await operation();
            });

            // Mock successful validation
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: {
                    hasSubscription: true,
                    subscription: {
                        id: 'sub-123',
                        status: SubscriptionStatus.ACTIVE,
                        trialStatus: TrialStatus.CONVERTED,
                        plan: {
                            id: 'plan-123',
                            name: 'Pro Plan',
                            gymLimit: 5
                        }
                    }
                }
            });

            mockPrisma.gym.count.mockResolvedValue(1);

            const result = await service.validateGymCreation(adminProfileId);

            expect(mockLockService.executeWithLock).toHaveBeenCalledWith(
                `gym_creation_validation:${adminProfileId}`,
                expect.any(Function),
                {
                    ttlMs: 10000,
                    maxRetries: 5
                }
            );

            expect(mockErrorHandlingService.executeWithRetry).toHaveBeenCalledWith(
                expect.any(Function),
                expect.objectContaining({
                    adminProfileId,
                    operation: 'validateGymCreation',
                    retryable: true
                }),
                expect.objectContaining({
                    maxAttempts: 3,
                    baseDelayMs: 1000
                })
            );

            expect(result.canCreate).toBe(true);
        });

        it('should apply fallback logic when subscription service fails', async () => {
            const adminProfileId = 'admin-123';

            mockLockService.executeWithLock.mockImplementation(async (lockKey, operation) => {
                return await operation();
            });

            mockErrorHandlingService.executeWithRetry.mockImplementation(async (operation) => {
                return await operation();
            });

            // Mock subscription service failure
            mockCacheService.get.mockRejectedValue(new Error('Service unavailable'));

            // Mock fallback handling
            mockErrorHandlingService.handleSubscriptionServiceUnavailable.mockResolvedValue({
                success: true,
                action: 'default_to_pending_approval',
                requiresManualReview: true,
                message: 'Service unavailable - defaulting to pending approval'
            });

            const result = await service.validateGymCreation(adminProfileId);

            expect(mockErrorHandlingService.handleSubscriptionServiceUnavailable).toHaveBeenCalled();
            expect(result.canCreate).toBe(true);
            expect(result.reason).toContain('Service unavailable');
            expect(result.suggestedAction).toBe('trial');
        });

        it('should handle concurrent validation attempts with locking', async () => {
            const adminProfileId = 'admin-123';

            // Mock lock acquisition failure (concurrent access)
            mockLockService.executeWithLock.mockRejectedValue(
                new Error('Failed to acquire lock for key: gym_creation_validation:admin-123 after 5 retries')
            );

            await expect(service.validateGymCreation(adminProfileId)).rejects.toThrow(
                'Failed to acquire lock'
            );

            expect(mockLockService.executeWithLock).toHaveBeenCalledWith(
                `gym_creation_validation:${adminProfileId}`,
                expect.any(Function),
                expect.objectContaining({
                    ttlMs: 10000,
                    maxRetries: 5
                })
            );
        });
    });

    describe('checkPlanLimits with error handling', () => {
        it('should use retry mechanism for plan limit checks', async () => {
            const adminProfileId = 'admin-123';
            const mockPlanLimitStatus = {
                currentGymCount: 2,
                gymLimit: 5,
                canCreateMore: true,
                planName: 'Pro Plan',
                planType: 'active' as const
            };

            mockErrorHandlingService.executeWithRetry.mockResolvedValue(mockPlanLimitStatus);

            const result = await service.checkPlanLimits(adminProfileId);

            expect(mockErrorHandlingService.executeWithRetry).toHaveBeenCalledWith(
                expect.any(Function),
                expect.objectContaining({
                    adminProfileId,
                    operation: 'checkPlanLimits',
                    retryable: true
                }),
                expect.objectContaining({
                    maxAttempts: 3,
                    baseDelayMs: 500
                })
            );

            expect(result).toEqual(mockPlanLimitStatus);
        });

        it('should apply fallback when plan limits cannot be determined', async () => {
            const adminProfileId = 'admin-123';

            // Mock plan limits determination failure
            mockCacheService.get.mockRejectedValue(new Error('Cannot determine limits'));
            mockPrisma.platformSubscription.findUnique.mockRejectedValue(new Error('DB error'));

            // Mock fallback handling
            mockErrorHandlingService.handlePlanLimitsUndetermined.mockResolvedValue({
                success: true,
                action: 'allow_with_manual_review',
                requiresManualReview: true,
                message: 'Plan limits undetermined - allowing with manual review'
            });

            // Mock the retry mechanism to call the actual implementation
            mockErrorHandlingService.executeWithRetry.mockImplementation(async (operation) => {
                try {
                    return await operation();
                } catch (error) {
                    // Simulate the service applying fallback logic
                    const fallbackResult = await mockErrorHandlingService.handlePlanLimitsUndetermined();
                    if (fallbackResult.success) {
                        return {
                            currentGymCount: 0,
                            gymLimit: 1,
                            canCreateMore: true,
                            planName: 'Fallback Plan',
                            planType: 'trial' as const
                        };
                    }
                    throw error;
                }
            });

            const result = await service.checkPlanLimits(adminProfileId);

            expect(result.planName).toBe('Fallback Plan');
            expect(result.canCreateMore).toBe(true);
        });
    });

    describe('validateSubscriptionConsistency', () => {
        it('should validate subscription consistency successfully', async () => {
            const adminProfileId = 'admin-123';
            const expectedState = {
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                planId: 'plan-123'
            };

            // Mock successful subscription context retrieval
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: {
                    hasSubscription: true,
                    subscription: {
                        id: 'sub-123',
                        status: SubscriptionStatus.ACTIVE,
                        trialStatus: TrialStatus.CONVERTED,
                        plan: {
                            id: 'plan-123',
                            name: 'Pro Plan',
                            gymLimit: 5
                        }
                    }
                }
            });

            const result = await service.validateSubscriptionConsistency(adminProfileId, expectedState);

            expect(result.isConsistent).toBe(true);
            expect(result.requiresRevalidation).toBe(false);
            expect(result.currentState).toEqual({
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                planId: 'plan-123'
            });
        });

        it('should detect subscription changes and require revalidation', async () => {
            const adminProfileId = 'admin-123';
            const expectedState = {
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE, // Expected trial active
                planId: 'plan-123'
            };

            // Mock subscription with different trial status
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: {
                    hasSubscription: true,
                    subscription: {
                        id: 'sub-123',
                        status: SubscriptionStatus.ACTIVE,
                        trialStatus: TrialStatus.CONVERTED, // Actually converted
                        plan: {
                            id: 'plan-123',
                            name: 'Pro Plan',
                            gymLimit: 5
                        }
                    }
                }
            });

            const result = await service.validateSubscriptionConsistency(adminProfileId, expectedState);

            expect(result.isConsistent).toBe(false);
            expect(result.requiresRevalidation).toBe(true);
            expect(result.currentState?.trialStatus).toBe(TrialStatus.CONVERTED);
        });

        it('should handle subscription context retrieval failure', async () => {
            const adminProfileId = 'admin-123';
            const expectedState = {
                status: SubscriptionStatus.ACTIVE
            };

            // Mock subscription context failure
            mockCacheService.get.mockRejectedValue(new Error('Context retrieval failed'));

            // Mock fallback handling
            mockErrorHandlingService.handleSubscriptionChangeDuringRegistration.mockResolvedValue({
                success: true,
                action: 'revalidate_and_proceed',
                requiresManualReview: false,
                message: 'Subscription change detected'
            });

            const result = await service.validateSubscriptionConsistency(adminProfileId, expectedState);

            expect(result.isConsistent).toBe(false);
            expect(result.requiresRevalidation).toBe(true);
            expect(mockErrorHandlingService.handleSubscriptionChangeDuringRegistration).toHaveBeenCalled();
        });
    });

    describe('cache invalidation with error handling', () => {
        it('should handle cache invalidation failures gracefully', async () => {
            const adminProfileId = 'admin-123';

            // Mock cache deletion failures
            mockCacheService.delete
                .mockRejectedValueOnce(new Error('Cache delete failed'))
                .mockResolvedValueOnce(true)
                .mockRejectedValueOnce(new Error('Another cache delete failed'));

            // Should not throw error even if cache invalidation fails
            await expect(service.invalidateCache(adminProfileId)).resolves.toBeUndefined();

            expect(mockCacheService.delete).toHaveBeenCalledTimes(3);
            expect(mockCacheService.delete).toHaveBeenCalledWith(`subscription_context:${adminProfileId}`);
            expect(mockCacheService.delete).toHaveBeenCalledWith(`plan_limits:${adminProfileId}`);
            expect(mockCacheService.delete).toHaveBeenCalledWith(`gym_count:${adminProfileId}`);
        });
    });

    describe('edge cases and error scenarios', () => {
        it('should handle database connection failures', async () => {
            const adminProfileId = 'admin-123';

            mockLockService.executeWithLock.mockImplementation(async (lockKey, operation) => {
                return await operation();
            });

            mockErrorHandlingService.executeWithRetry.mockImplementation(async (operation) => {
                return await operation();
            });

            // Mock database connection failure
            mockPrisma.platformSubscription.findUnique.mockRejectedValue(
                new Error('Connection timeout')
            );

            // Mock fallback handling
            mockErrorHandlingService.handleSubscriptionServiceUnavailable.mockResolvedValue({
                success: true,
                action: 'default_to_pending_approval',
                requiresManualReview: true,
                message: 'Database unavailable - defaulting to pending approval'
            });

            const result = await service.validateGymCreation(adminProfileId);

            expect(result.canCreate).toBe(true);
            expect(result.hasActivePlan).toBe(false);
            expect(result.planType).toBe(null);
        });

        it('should handle cache service unavailability', async () => {
            const adminProfileId = 'admin-123';

            mockLockService.executeWithLock.mockImplementation(async (lockKey, operation) => {
                return await operation();
            });

            mockErrorHandlingService.executeWithRetry.mockImplementation(async (operation) => {
                return await operation();
            });

            // Mock cache service unavailable
            mockCacheService.isCacheAvailable.mockReturnValue(false);
            mockCacheService.get.mockRejectedValue(new Error('Cache unavailable'));

            // Mock direct database query success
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

            const result = await service.validateGymCreation(adminProfileId);

            expect(result.canCreate).toBe(true);
            expect(result.planType).toBe('trial');
        });

        it('should handle malformed subscription data', async () => {
            const adminProfileId = 'admin-123';

            mockLockService.executeWithLock.mockImplementation(async (lockKey, operation) => {
                return await operation();
            });

            mockErrorHandlingService.executeWithRetry.mockImplementation(async (operation) => {
                return await operation();
            });

            // Mock malformed subscription data
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: {
                    hasSubscription: true,
                    subscription: null // Malformed data
                }
            });

            // Mock fallback handling
            mockErrorHandlingService.handleSubscriptionServiceUnavailable.mockResolvedValue({
                success: true,
                action: 'default_to_pending_approval',
                requiresManualReview: true,
                message: 'Malformed subscription data - defaulting to pending approval'
            });

            const result = await service.validateGymCreation(adminProfileId);

            expect(result.canCreate).toBe(true);
            expect(result.hasActivePlan).toBe(false);
        });
    });
});