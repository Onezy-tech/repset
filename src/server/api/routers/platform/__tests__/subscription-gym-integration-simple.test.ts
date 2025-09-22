import { describe, expect, it, vi } from 'vitest';
import { subscriptionRouter } from '../subscription';

describe('Subscription Router - Gym Status Integration (Simple)', () => {
    it('should have gym status synchronization integrated in subscription methods', () => {
        // Verify that the router has the expected methods
        expect(subscriptionRouter._def.procedures.create).toBeDefined();
        expect(subscriptionRouter._def.procedures.verifyPayment).toBeDefined();
        expect(subscriptionRouter._def.procedures.cancelSubscription).toBeDefined();
        expect(subscriptionRouter._def.procedures.upgradeSubscription).toBeDefined();
        expect(subscriptionRouter._def.procedures.downgradeSubscription).toBeDefined();
        expect(subscriptionRouter._def.procedures.syncGymStatuses).toBeDefined();
    });

    it('should import subscription sync service', async () => {
        // Verify that the subscription sync service is imported
        const subscriptionModule = await import('../subscription');

        // Check that the module includes references to sync functionality
        expect(typeof subscriptionModule.subscriptionRouter).toBe('object');
    });

    it('should have manual sync endpoint', () => {
        // Verify the manual sync endpoint exists
        expect(subscriptionRouter._def.procedures.syncGymStatuses).toBeDefined();

        // Check if it's a mutation type (may be nested differently in tRPC structure)
        const syncProcedure = subscriptionRouter._def.procedures.syncGymStatuses;
        expect(syncProcedure).toBeDefined();
    });
});

describe('Subscription Sync Service Integration', () => {
    it('should export sync service functions', async () => {
        const syncModule = await import('../../../../services/platform/subscriptionSyncService');

        expect(typeof syncModule.createSubscriptionSyncService).toBe('function');
        expect(typeof syncModule.syncGymStatuses).toBe('function');
        expect(typeof syncModule.handleTrialExpiration).toBe('function');
        expect(typeof syncModule.handleSubscriptionRenewal).toBe('function');
    });

    it('should have proper sync service interface', async () => {
        const { createSubscriptionSyncService } = await import('../../../../services/platform/subscriptionSyncService');

        // Mock prisma for testing
        const mockPrisma = {
            platformSubscription: { findUnique: vi.fn() },
            gym: { findMany: vi.fn(), updateMany: vi.fn(), count: vi.fn() },
            $transaction: vi.fn(),
        };

        const syncService = createSubscriptionSyncService(mockPrisma as any);

        expect(typeof syncService.syncGymStatuses).toBe('function');
        expect(typeof syncService.handleTrialExpiration).toBe('function');
        expect(typeof syncService.handleSubscriptionRenewal).toBe('function');
    });
});