import { GymStatus, PrismaClient, SubscriptionStatus, TrialStatus } from '@prisma/client';
import { TRPCError } from '@trpc/server';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    SubscriptionSyncService,
    createSubscriptionSyncService,
    handleSubscriptionRenewal,
    handleTrialExpiration,
    syncGymStatuses
} from '../subscriptionSyncService';

// Mock the logger
vi.mock('../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn()
    }
}));

// Mock the cache service
vi.mock('../cache/enhancedCacheService', () => ({
    getEnhancedCacheService: () => ({
        delete: vi.fn().mockResolvedValue(true)
    })
}));

describe('SubscriptionSyncService', () => {
    let mockPrisma: Partial<PrismaClient>;
    let service: SubscriptionSyncService;

    const mockAdminProfileId = 'admin-123';
    const mockSubscriptionId = 'sub-123';

    beforeEach(() => {
        mockPrisma = {
            platformSubscription: {
                findUnique: vi.fn(),
                update: vi.fn(),
            } as any,
            gym: {
                findMany: vi.fn(),
                updateMany: vi.fn(),
                count: vi.fn(),
            } as any,
            $transaction: vi.fn(),
        };

        service = new SubscriptionSyncService(mockPrisma as PrismaClient);
    });

    describe('syncGymStatuses', () => {
        it('should sync gyms to PENDING_APPROVAL when no subscription exists', async () => {
            // Mock no subscription
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(null);

            // Mock gyms with various statuses
            const mockGyms = [
                { id: 'gym-1', name: 'Gym 1', status: GymStatus.ACTIVE },
                { id: 'gym-2', name: 'Gym 2', status: GymStatus.ON_TRIAL }
            ];
            (mockPrisma.gym!.findMany as Mock).mockResolvedValue(mockGyms);
            (mockPrisma.gym!.updateMany as Mock).mockResolvedValue({ count: 2 });

            const result = await service.syncGymStatuses(mockAdminProfileId);

            expect(result.adminProfileId).toBe(mockAdminProfileId);
            expect(result.gymsUpdated).toBe(2);
            expect(result.newStatus).toBe(GymStatus.PENDING_APPROVAL);
            expect(result.reason).toBe('No platform subscription found');
            expect(mockPrisma.gym!.updateMany).toHaveBeenCalledWith({
                where: {
                    id: { in: ['gym-1', 'gym-2'] },
                    creatorId: mockAdminProfileId,
                    deletedAt: null
                },
                data: {
                    status: GymStatus.PENDING_APPROVAL
                }
            });
        });

        it('should sync gyms to ON_TRIAL for active trial subscription', async () => {
            // Mock active trial subscription
            const mockSubscription = {
                id: mockSubscriptionId,
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: { id: 'plan-1', name: 'Basic Plan', gymLimit: 5 }
            };
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(mockSubscription);

            // Mock gyms that need updating
            const mockGyms = [
                { id: 'gym-1', name: 'Gym 1', status: GymStatus.PENDING_APPROVAL }
            ];
            (mockPrisma.gym!.findMany as Mock).mockResolvedValue(mockGyms);
            (mockPrisma.gym!.updateMany as Mock).mockResolvedValue({ count: 1 });

            const result = await service.syncGymStatuses(mockAdminProfileId);

            expect(result.newStatus).toBe(GymStatus.ON_TRIAL);
            expect(result.reason).toBe('Active trial subscription');
            expect(result.gymsUpdated).toBe(1);
        });

        it('should sync gyms to ACTIVE for converted trial subscription', async () => {
            // Mock converted trial subscription
            const mockSubscription = {
                id: mockSubscriptionId,
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: { id: 'plan-1', name: 'Premium Plan', gymLimit: 10 }
            };
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(mockSubscription);

            const mockGyms = [
                { id: 'gym-1', name: 'Gym 1', status: GymStatus.ON_TRIAL }
            ];
            (mockPrisma.gym!.findMany as Mock).mockResolvedValue(mockGyms);
            (mockPrisma.gym!.updateMany as Mock).mockResolvedValue({ count: 1 });

            const result = await service.syncGymStatuses(mockAdminProfileId);

            expect(result.newStatus).toBe(GymStatus.ACTIVE);
            expect(result.reason).toBe('Active paid subscription (trial converted)');
        });

        it('should sync gyms to EXPIRED for expired trial', async () => {
            const mockSubscription = {
                id: mockSubscriptionId,
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.EXPIRED,
                plan: { id: 'plan-1', name: 'Basic Plan', gymLimit: 5 }
            };
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(mockSubscription);

            const mockGyms = [
                { id: 'gym-1', name: 'Gym 1', status: GymStatus.ON_TRIAL }
            ];
            (mockPrisma.gym!.findMany as Mock).mockResolvedValue(mockGyms);
            (mockPrisma.gym!.updateMany as Mock).mockResolvedValue({ count: 1 });

            const result = await service.syncGymStatuses(mockAdminProfileId);

            expect(result.newStatus).toBe(GymStatus.EXPIRED);
            expect(result.reason).toBe('Trial expired without payment');
        });

        it('should not update gyms that already have correct status', async () => {
            const mockSubscription = {
                id: mockSubscriptionId,
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: { id: 'plan-1', name: 'Basic Plan', gymLimit: 5 }
            };
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(mockSubscription);

            // All gyms already have correct status
            const mockGyms = [
                { id: 'gym-1', name: 'Gym 1', status: GymStatus.ON_TRIAL },
                { id: 'gym-2', name: 'Gym 2', status: GymStatus.ON_TRIAL }
            ];
            (mockPrisma.gym!.findMany as Mock).mockResolvedValue(mockGyms);

            const result = await service.syncGymStatuses(mockAdminProfileId);

            expect(result.gymsUpdated).toBe(0);
            expect(result.reason).toBe('All gyms already have correct status: ON_TRIAL');
            expect(mockPrisma.gym!.updateMany).not.toHaveBeenCalled();
        });

        it('should handle no gyms found', async () => {
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(null);
            (mockPrisma.gym!.findMany as Mock).mockResolvedValue([]);

            const result = await service.syncGymStatuses(mockAdminProfileId);

            expect(result.gymsUpdated).toBe(0);
            expect(result.reason).toBe('No gyms found for synchronization');
        });

        it('should throw TRPCError on database error', async () => {
            (mockPrisma.platformSubscription!.findUnique as Mock).mockRejectedValue(
                new Error('Database connection failed')
            );

            await expect(service.syncGymStatuses(mockAdminProfileId))
                .rejects.toThrow(TRPCError);
        });
    });

    describe('handleTrialExpiration', () => {
        it('should expire trial and update gym statuses', async () => {
            const mockSubscription = {
                id: mockSubscriptionId,
                adminProfileId: mockAdminProfileId,
                trialStatus: TrialStatus.ACTIVE,
                plan: { name: 'Basic Plan' }
            };
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(mockSubscription);

            // Mock transaction
            (mockPrisma.$transaction as Mock).mockImplementation(async (callback) => {
                return await callback({
                    platformSubscription: {
                        update: vi.fn().mockResolvedValue(mockSubscription)
                    },
                    gym: {
                        updateMany: vi.fn().mockResolvedValue({ count: 2 })
                    }
                });
            });

            const result = await service.handleTrialExpiration(mockSubscriptionId);

            expect(result.subscriptionId).toBe(mockSubscriptionId);
            expect(result.adminProfileId).toBe(mockAdminProfileId);
            expect(result.gymsAffected).toBe(2);
            expect(result.previousTrialStatus).toBe(TrialStatus.ACTIVE);
            expect(result.newTrialStatus).toBe(TrialStatus.EXPIRED);
            expect(result.gymStatusUpdated).toBe(true);
        });

        it('should handle already expired trial', async () => {
            const mockSubscription = {
                id: mockSubscriptionId,
                adminProfileId: mockAdminProfileId,
                trialStatus: TrialStatus.EXPIRED,
                plan: { name: 'Basic Plan' }
            };
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(mockSubscription);

            const result = await service.handleTrialExpiration(mockSubscriptionId);

            expect(result.gymsAffected).toBe(0);
            expect(result.gymStatusUpdated).toBe(false);
            expect(mockPrisma.$transaction).not.toHaveBeenCalled();
        });

        it('should throw error for invalid trial status', async () => {
            const mockSubscription = {
                id: mockSubscriptionId,
                adminProfileId: mockAdminProfileId,
                trialStatus: TrialStatus.CONVERTED,
                plan: { name: 'Basic Plan' }
            };
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(mockSubscription);

            await expect(service.handleTrialExpiration(mockSubscriptionId))
                .rejects.toThrow(TRPCError);
        });

        it('should throw error when subscription not found', async () => {
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(null);

            await expect(service.handleTrialExpiration(mockSubscriptionId))
                .rejects.toThrow(TRPCError);
        });
    });

    describe('handleSubscriptionRenewal', () => {
        it('should reactivate expired gyms on subscription renewal', async () => {
            const mockSubscription = {
                id: mockSubscriptionId,
                adminProfileId: mockAdminProfileId,
                trialStatus: TrialStatus.CONVERTED,
                plan: { name: 'Premium Plan', gymLimit: 10 }
            };
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(mockSubscription);

            const mockExpiredGyms = [
                { id: 'gym-1', name: 'Gym 1', status: GymStatus.EXPIRED },
                { id: 'gym-2', name: 'Gym 2', status: GymStatus.SUSPENDED }
            ];
            (mockPrisma.gym!.findMany as Mock).mockResolvedValue(mockExpiredGyms);
            (mockPrisma.gym!.count as Mock).mockResolvedValue(1); // 1 currently active gym
            (mockPrisma.gym!.updateMany as Mock).mockResolvedValue({ count: 2 });

            const result = await service.handleSubscriptionRenewal(mockSubscriptionId);

            expect(result.subscriptionId).toBe(mockSubscriptionId);
            expect(result.gymsReactivated).toBe(2);
            expect(result.newStatus).toBe(GymStatus.ACTIVE);
            expect(result.previousStatus).toEqual([GymStatus.EXPIRED, GymStatus.SUSPENDED]);
        });

        it('should reactivate gyms to ON_TRIAL for active trial subscription', async () => {
            const mockSubscription = {
                id: mockSubscriptionId,
                adminProfileId: mockAdminProfileId,
                trialStatus: TrialStatus.ACTIVE,
                plan: { name: 'Basic Plan', gymLimit: 5 }
            };
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(mockSubscription);

            const mockExpiredGyms = [
                { id: 'gym-1', name: 'Gym 1', status: GymStatus.EXPIRED }
            ];
            (mockPrisma.gym!.findMany as Mock).mockResolvedValue(mockExpiredGyms);
            (mockPrisma.gym!.count as Mock).mockResolvedValue(0);
            (mockPrisma.gym!.updateMany as Mock).mockResolvedValue({ count: 1 });

            const result = await service.handleSubscriptionRenewal(mockSubscriptionId);

            expect(result.newStatus).toBe(GymStatus.ON_TRIAL);
        });

        it('should respect gym limits when reactivating', async () => {
            const mockSubscription = {
                id: mockSubscriptionId,
                adminProfileId: mockAdminProfileId,
                trialStatus: TrialStatus.CONVERTED,
                plan: { name: 'Basic Plan', gymLimit: 2 }
            };
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(mockSubscription);

            const mockExpiredGyms = [
                { id: 'gym-1', name: 'Gym 1', status: GymStatus.EXPIRED },
                { id: 'gym-2', name: 'Gym 2', status: GymStatus.EXPIRED },
                { id: 'gym-3', name: 'Gym 3', status: GymStatus.EXPIRED }
            ];
            (mockPrisma.gym!.findMany as Mock).mockResolvedValue(mockExpiredGyms);
            (mockPrisma.gym!.count as Mock).mockResolvedValue(2); // Already at limit
            (mockPrisma.gym!.updateMany as Mock).mockResolvedValue({ count: 0 });

            const result = await service.handleSubscriptionRenewal(mockSubscriptionId);

            expect(result.gymsReactivated).toBe(0);
        });

        it('should handle no gyms to reactivate', async () => {
            const mockSubscription = {
                id: mockSubscriptionId,
                adminProfileId: mockAdminProfileId,
                trialStatus: TrialStatus.CONVERTED,
                plan: { name: 'Premium Plan', gymLimit: 10 }
            };
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(mockSubscription);
            (mockPrisma.gym!.findMany as Mock).mockResolvedValue([]);

            const result = await service.handleSubscriptionRenewal(mockSubscriptionId);

            expect(result.gymsReactivated).toBe(0);
            expect(result.previousStatus).toEqual([]);
        });

        it('should throw error when subscription not found', async () => {
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(null);

            await expect(service.handleSubscriptionRenewal(mockSubscriptionId))
                .rejects.toThrow(TRPCError);
        });
    });

    describe('Factory functions', () => {
        it('should create service instance', () => {
            const service = createSubscriptionSyncService(mockPrisma as PrismaClient);
            expect(service).toBeInstanceOf(SubscriptionSyncService);
        });

        it('should call syncGymStatuses convenience function', async () => {
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(null);
            (mockPrisma.gym!.findMany as Mock).mockResolvedValue([]);

            const result = await syncGymStatuses(mockPrisma as PrismaClient, mockAdminProfileId);

            expect(result.adminProfileId).toBe(mockAdminProfileId);
        });

        it('should call handleTrialExpiration convenience function', async () => {
            const mockSubscription = {
                id: mockSubscriptionId,
                adminProfileId: mockAdminProfileId,
                trialStatus: TrialStatus.EXPIRED,
                plan: { name: 'Basic Plan' }
            };
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(mockSubscription);

            const result = await handleTrialExpiration(mockPrisma as PrismaClient, mockSubscriptionId);

            expect(result.subscriptionId).toBe(mockSubscriptionId);
        });

        it('should call handleSubscriptionRenewal convenience function', async () => {
            const mockSubscription = {
                id: mockSubscriptionId,
                adminProfileId: mockAdminProfileId,
                trialStatus: TrialStatus.CONVERTED,
                plan: { name: 'Premium Plan', gymLimit: 10 }
            };
            (mockPrisma.platformSubscription!.findUnique as Mock).mockResolvedValue(mockSubscription);
            (mockPrisma.gym!.findMany as Mock).mockResolvedValue([]);

            const result = await handleSubscriptionRenewal(mockPrisma as PrismaClient, mockSubscriptionId);

            expect(result.subscriptionId).toBe(mockSubscriptionId);
        });
    });
});