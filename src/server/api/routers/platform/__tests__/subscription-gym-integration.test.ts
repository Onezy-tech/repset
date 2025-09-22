import { GymStatus, SubscriptionStatus, TrialStatus } from '@prisma/client';
import { TRPCError, createCallerFactory } from '@trpc/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockAdminContext, createMockPrisma } from '../../../../__tests__/helpers/mockContext';
import { subscriptionRouter } from '../subscription';

// Mock dependencies
vi.mock('../../../../services/platform/subscriptionService');
vi.mock('../../../../services/platform/subscriptionSyncService');
vi.mock('../../../../services/platform/index');
vi.mock('../../../../../lib/middleware/tRPCRateLimiter', () => ({
    getRateLimiterForProcedure: vi.fn(() => vi.fn(() => vi.fn())),
}));
vi.mock('../../../../../lib/security/auditLogger', () => ({
    createAuditLogger: vi.fn(() => ({
        logSubscriptionEvent: vi.fn(),
        logPaymentEvent: vi.fn(),
    })),
}));
vi.mock('../../../../services/permission/cachedPermissionService', () => ({
    getCachedPermissionService: vi.fn(() => ({
        validatePlatformRole: vi.fn().mockResolvedValue(true),
    })),
}));

const createCaller = createCallerFactory();

describe('Subscription Router - Gym Status Integration', () => {
    let mockPrisma: any;
    let mockCtx: any;
    let caller: any;

    beforeEach(() => {
        // Create mock Prisma client
        mockPrisma = createMockPrisma();

        // Create mock admin context with audit logger
        mockCtx = createMockAdminContext({
            prisma: mockPrisma,
            auditLogger: {
                logSubscriptionEvent: vi.fn(),
                logPaymentEvent: vi.fn(),
            },
        });

        caller = createCaller(subscriptionRouter)(mockCtx);
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    describe('create subscription with gym status sync', () => {
        it('should create subscription and sync gym statuses', async () => {
            // Mock admin profile
            const mockAdminProfile = {
                id: 'admin-profile-id',
                userId: 'test-user-id',
            };

            // Mock subscription creation result
            const mockSubscription = {
                id: 'subscription-id',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                trialEndDate: new Date(),
                plan: {
                    id: 'plan-id',
                    trialDuration: 14,
                },
            };

            // Mock sync result
            const mockSyncResult = {
                adminProfileId: 'admin-profile-id',
                gymsUpdated: 2,
                previousStatus: [GymStatus.PENDING_APPROVAL, GymStatus.PENDING_APPROVAL],
                newStatus: GymStatus.ON_TRIAL,
                subscriptionId: 'subscription-id',
                reason: 'Active trial subscription',
            };

            mockPrisma.adminProfile.findUnique.mockResolvedValue(null);
            mockPrisma.adminProfile.create.mockResolvedValue(mockAdminProfile);

            // Mock enhanced trial service
            const mockEnhancedTrialService = {
                createTrialSubscription: vi.fn().mockResolvedValue(mockSubscription),
            };

            // Mock subscription sync service
            const mockSyncService = {
                syncGymStatuses: vi.fn().mockResolvedValue(mockSyncResult),
            };

            // Mock service factories
            const { createEnhancedTrialManagementService } = await import('../../../../services/platform/index');
            const { createSubscriptionSyncService } = await import('../../../../services/platform/subscriptionSyncService');

            vi.mocked(createEnhancedTrialManagementService).mockReturnValue(mockEnhancedTrialService);
            vi.mocked(createSubscriptionSyncService).mockReturnValue(mockSyncService);

            const result = await caller.create({
                planId: 'plan-id',
            });

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockSubscription);
            expect(mockEnhancedTrialService.createTrialSubscription).toHaveBeenCalledWith({
                planId: 'plan-id',
                adminProfileId: 'admin-profile-id',
            });
            expect(mockSyncService.syncGymStatuses).toHaveBeenCalledWith('admin-profile-id');
            expect(mockCtx.auditLogger.logSubscriptionEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'GYM_STATUS_SYNC',
                    reason: 'Gym status synchronization after subscription creation',
                })
            );
        });

        it('should handle gym sync failure gracefully', async () => {
            const mockAdminProfile = {
                id: 'admin-profile-id',
                userId: 'test-user-id',
            };

            const mockSubscription = {
                id: 'subscription-id',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                trialEndDate: new Date(),
                plan: {
                    id: 'plan-id',
                    trialDuration: 14,
                },
            };

            mockPrisma.adminProfile.findUnique.mockResolvedValue(mockAdminProfile);

            const mockEnhancedTrialService = {
                createTrialSubscription: vi.fn().mockResolvedValue(mockSubscription),
            };

            const mockSyncService = {
                syncGymStatuses: vi.fn().mockRejectedValue(new Error('Sync failed')),
            };

            const { createEnhancedTrialManagementService } = await import('../../../../services/platform/index');
            const { createSubscriptionSyncService } = await import('../../../../services/platform/subscriptionSyncService');

            vi.mocked(createEnhancedTrialManagementService).mockReturnValue(mockEnhancedTrialService);
            vi.mocked(createSubscriptionSyncService).mockReturnValue(mockSyncService);

            const result = await caller.create({
                planId: 'plan-id',
            });

            // Should still succeed even if sync fails
            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockSubscription);
            expect(mockCtx.auditLogger.logSubscriptionEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'GYM_STATUS_SYNC',
                    reason: 'Gym status sync failed: Sync failed',
                })
            );
        });
    });

    describe('verifyPayment with gym status sync', () => {
        it('should verify payment and sync gym statuses after trial conversion', async () => {
            const mockAdminProfile = {
                id: 'admin-profile-id',
                userId: 'test-user-id',
            };

            const mockVerificationResult = {
                verified: true,
                subscription: {
                    id: 'subscription-id',
                    status: SubscriptionStatus.ACTIVE,
                    trialStatus: TrialStatus.CONVERTED,
                },
            };

            const mockSyncResult = {
                adminProfileId: 'admin-profile-id',
                gymsUpdated: 2,
                previousStatus: [GymStatus.ON_TRIAL, GymStatus.ON_TRIAL],
                newStatus: GymStatus.ACTIVE,
                subscriptionId: 'subscription-id',
                reason: 'Active paid subscription (trial converted)',
            };

            mockPrisma.adminProfile.findUnique.mockResolvedValue(mockAdminProfile);

            const mockEnhancedTrialService = {
                verifyTrialPayment: vi.fn().mockResolvedValue(mockVerificationResult),
            };

            const mockSyncService = {
                syncGymStatuses: vi.fn().mockResolvedValue(mockSyncResult),
            };

            const { createEnhancedTrialManagementService } = await import('../../../../services/platform/index');
            const { createSubscriptionSyncService } = await import('../../../../services/platform/subscriptionSyncService');

            vi.mocked(createEnhancedTrialManagementService).mockReturnValue(mockEnhancedTrialService);
            vi.mocked(createSubscriptionSyncService).mockReturnValue(mockSyncService);

            const result = await caller.verifyPayment({
                subscriptionId: 'subscription-id',
                razorpay_order_id: 'order-id',
                razorpay_payment_id: 'payment-id',
                razorpay_signature: 'signature',
            });

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockVerificationResult.subscription);
            expect(mockSyncService.syncGymStatuses).toHaveBeenCalledWith('admin-profile-id');
            expect(mockCtx.auditLogger.logSubscriptionEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'GYM_STATUS_SYNC',
                    reason: 'Gym status synchronization after trial conversion to active',
                    metadata: expect.objectContaining({
                        trialConverted: true,
                    }),
                })
            );
        });

        it('should handle payment verification failure', async () => {
            const mockVerificationResult = {
                verified: false,
                subscription: null,
            };

            const mockEnhancedTrialService = {
                verifyTrialPayment: vi.fn().mockResolvedValue(mockVerificationResult),
            };

            const { createEnhancedTrialManagementService } = await import('../../../../services/platform/index');
            vi.mocked(createEnhancedTrialManagementService).mockReturnValue(mockEnhancedTrialService);

            await expect(
                caller.verifyPayment({
                    subscriptionId: 'subscription-id',
                    razorpay_order_id: 'order-id',
                    razorpay_payment_id: 'payment-id',
                    razorpay_signature: 'signature',
                })
            ).rejects.toThrow(TRPCError);

            expect(mockCtx.auditLogger.logPaymentEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    result: 'FAILURE',
                    reason: 'Payment verification failed',
                })
            );
        });
    });

    describe('manual gym status synchronization', () => {
        it('should perform manual gym status sync', async () => {
            const mockAdminProfile = {
                id: 'admin-profile-id',
                userId: 'test-user-id',
            };

            const mockSyncResult = {
                adminProfileId: 'admin-profile-id',
                gymsUpdated: 3,
                previousStatus: [GymStatus.PENDING_APPROVAL, GymStatus.PENDING_APPROVAL, GymStatus.PENDING_APPROVAL],
                newStatus: GymStatus.ACTIVE,
                subscriptionId: 'subscription-id',
                reason: 'Active subscription',
            };

            mockPrisma.adminProfile.findUnique.mockResolvedValue(mockAdminProfile);

            const mockSyncService = {
                syncGymStatuses: vi.fn().mockResolvedValue(mockSyncResult),
            };

            const { createSubscriptionSyncService } = await import('../../../../services/platform/subscriptionSyncService');
            vi.mocked(createSubscriptionSyncService).mockReturnValue(mockSyncService);

            const result = await caller.syncGymStatuses();

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockSyncResult);
            expect(result.message).toBe('Gym status synchronization completed. 3 gyms updated.');
            expect(mockSyncService.syncGymStatuses).toHaveBeenCalledWith('admin-profile-id');
            expect(mockCtx.auditLogger.logSubscriptionEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'GYM_STATUS_SYNC',
                    reason: 'Manual gym status synchronization completed',
                })
            );
        });

        it('should handle admin profile not found', async () => {
            mockPrisma.adminProfile.findUnique.mockResolvedValue(null);

            await expect(caller.syncGymStatuses()).rejects.toThrow(TRPCError);
            expect(mockCtx.auditLogger.logSubscriptionEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    reason: expect.stringContaining('Manual gym status sync failed'),
                })
            );
        });
    });

    describe('error handling', () => {
        it('should handle subscription service failures gracefully', async () => {
            const mockAdminProfile = {
                id: 'admin-profile-id',
                userId: 'test-user-id',
            };

            mockPrisma.adminProfile.findUnique.mockResolvedValue(mockAdminProfile);

            const mockEnhancedTrialService = {
                createTrialSubscription: vi.fn().mockRejectedValue(new Error('Service unavailable')),
            };

            const { createEnhancedTrialManagementService } = await import('../../../../services/platform/index');
            vi.mocked(createEnhancedTrialManagementService).mockReturnValue(mockEnhancedTrialService);

            await expect(
                caller.create({
                    planId: 'plan-id',
                })
            ).rejects.toThrow('Service unavailable');

            expect(mockCtx.auditLogger.logSubscriptionEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    reason: 'Subscription creation failed: Service unavailable',
                })
            );
        });

        it('should handle unauthorized access', async () => {
            const unauthorizedCtx = createMockAdminContext({
                user: null,
                prisma: mockPrisma,
                auditLogger: {
                    logSubscriptionEvent: vi.fn(),
                    logPaymentEvent: vi.fn(),
                },
            });

            const unauthorizedCaller = createCaller(subscriptionRouter)(unauthorizedCtx);

            await expect(
                unauthorizedCaller.create({
                    planId: 'plan-id',
                })
            ).rejects.toThrow(TRPCError);
        });
    });
});