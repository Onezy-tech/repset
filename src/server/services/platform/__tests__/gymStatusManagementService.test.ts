/**
 * Tests for Gym Status Management Service
 * Verifies automatic gym status updates based on subscription changes
 */

import { GymStatus, SubscriptionStatus, TrialStatus } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GymStatusManagementService } from '../gymStatusManagementService';

// Mock Prisma client
const mockPrisma = {
    gym: {
        findMany: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
    },
    platformSubscription: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
    },
    $queryRaw: vi.fn(),
} as any;

// Mock logger
vi.mock('../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
    },
}));

describe('GymStatusManagementService', () => {
    let service: GymStatusManagementService;

    beforeEach(() => {
        service = new GymStatusManagementService(mockPrisma);
        vi.clearAllMocks();
    });

    describe('updateGymStatusForAdmin', () => {
        it('should update gym status for all gyms owned by admin', async () => {
            // Arrange
            const mockGyms = [
                { id: 'gym1', status: GymStatus.PENDING_APPROVAL, name: 'Gym 1' },
                { id: 'gym2', status: GymStatus.PENDING_APPROVAL, name: 'Gym 2' },
            ];

            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);
            mockPrisma.gym.update.mockResolvedValue({});

            const input = {
                adminProfileId: 'admin1',
                newStatus: GymStatus.ON_TRIAL,
                reason: 'Trial started',
                subscriptionId: 'sub1',
            };

            // Act
            const result = await service.updateGymStatusForAdmin(input);

            // Assert
            expect(result.success).toBe(true);
            expect(result.updatedGyms).toBe(2);
            expect(result.errors).toHaveLength(0);
            expect(result.changes).toHaveLength(2);

            expect(mockPrisma.gym.findMany).toHaveBeenCalledWith({
                where: {
                    creatorId: 'admin1',
                    deletedAt: null,
                },
                select: {
                    id: true,
                    status: true,
                    name: true,
                },
            });

            expect(mockPrisma.gym.update).toHaveBeenCalledTimes(2);
        });

        it('should not update gyms that already have the target status', async () => {
            // Arrange
            const mockGyms = [
                { id: 'gym1', status: GymStatus.ON_TRIAL, name: 'Gym 1' },
                { id: 'gym2', status: GymStatus.PENDING_APPROVAL, name: 'Gym 2' },
            ];

            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);
            mockPrisma.gym.update.mockResolvedValue({});

            const input = {
                adminProfileId: 'admin1',
                newStatus: GymStatus.ON_TRIAL,
                reason: 'Trial started',
            };

            // Act
            const result = await service.updateGymStatusForAdmin(input);

            // Assert
            expect(result.success).toBe(true);
            expect(result.updatedGyms).toBe(1); // Only gym2 should be updated
            expect(mockPrisma.gym.update).toHaveBeenCalledTimes(1);
        });

        it('should handle case when admin has no gyms', async () => {
            // Arrange
            mockPrisma.gym.findMany.mockResolvedValue([]);

            const input = {
                adminProfileId: 'admin1',
                newStatus: GymStatus.ON_TRIAL,
                reason: 'Trial started',
            };

            // Act
            const result = await service.updateGymStatusForAdmin(input);

            // Assert
            expect(result.success).toBe(true);
            expect(result.updatedGyms).toBe(0);
            expect(result.errors).toHaveLength(0);
            expect(mockPrisma.gym.update).not.toHaveBeenCalled();
        });
    });

    describe('handleSubscriptionStatusChange', () => {
        it('should update gym status when subscription becomes active', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub1',
                adminProfileId: 'admin1',
                trialStatus: TrialStatus.CONVERTED,
                plan: { name: 'Basic Plan' },
                adminProfile: {},
            };

            const mockGyms = [
                { id: 'gym1', status: GymStatus.ON_TRIAL, name: 'Gym 1' },
            ];

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);
            mockPrisma.gym.update.mockResolvedValue({});

            // Act
            const result = await service.handleSubscriptionStatusChange(
                'sub1',
                SubscriptionStatus.ACTIVE,
                TrialStatus.CONVERTED
            );

            // Assert
            expect(result.success).toBe(true);
            expect(result.updatedGyms).toBe(1);
            expect(mockPrisma.gym.update).toHaveBeenCalledWith({
                where: { id: 'gym1' },
                data: { status: GymStatus.ACTIVE },
            });
        });

        it('should update gym status when trial expires', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub1',
                adminProfileId: 'admin1',
                trialStatus: TrialStatus.EXPIRED,
                plan: { name: 'Basic Plan' },
                adminProfile: {},
            };

            const mockGyms = [
                { id: 'gym1', status: GymStatus.ON_TRIAL, name: 'Gym 1' },
            ];

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);
            mockPrisma.gym.update.mockResolvedValue({});

            // Act
            const result = await service.handleSubscriptionStatusChange(
                'sub1',
                SubscriptionStatus.INACTIVE,
                TrialStatus.EXPIRED
            );

            // Assert
            expect(result.success).toBe(true);
            expect(result.updatedGyms).toBe(1);
            expect(mockPrisma.gym.update).toHaveBeenCalledWith({
                where: { id: 'gym1' },
                data: { status: GymStatus.EXPIRED },
            });
        });
    });

    describe('checkAndUpdateExpiredSubscriptions', () => {
        it('should find and update expired subscriptions', async () => {
            // Arrange
            const now = new Date();
            const pastDate = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 1 day ago

            const mockExpiredSubscriptions = [
                {
                    id: 'sub1',
                    adminProfileId: 'admin1',
                    currentPeriodEnd: pastDate,
                    status: SubscriptionStatus.ACTIVE,
                    plan: { name: 'Basic Plan' },
                    adminProfile: {},
                },
            ];

            const mockGyms = [
                { id: 'gym1', status: GymStatus.ACTIVE, name: 'Gym 1' },
            ];

            mockPrisma.platformSubscription.findMany.mockResolvedValue(mockExpiredSubscriptions);
            mockPrisma.platformSubscription.update.mockResolvedValue({});
            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);
            mockPrisma.gym.update.mockResolvedValue({});

            // Act
            const result = await service.checkAndUpdateExpiredSubscriptions();

            // Assert
            expect(result.processedSubscriptions).toBe(1);
            expect(result.expiredSubscriptions).toBe(1);
            expect(result.updatedGyms).toBe(1);

            expect(mockPrisma.platformSubscription.update).toHaveBeenCalledWith({
                where: { id: 'sub1' },
                data: { status: SubscriptionStatus.EXPIRED },
            });
        });
    });

    describe('handleTrialStatusChange', () => {
        it('should handle trial activation', async () => {
            // Arrange
            const mockSubscription = {
                adminProfileId: 'admin1',
                status: SubscriptionStatus.INACTIVE,
            };

            const mockGyms = [
                { id: 'gym1', status: GymStatus.PENDING_APPROVAL, name: 'Gym 1' },
            ];

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);
            mockPrisma.gym.update.mockResolvedValue({});

            const input = {
                subscriptionId: 'sub1',
                newTrialStatus: TrialStatus.ACTIVE,
                reason: 'Trial started',
            };

            // Act
            const result = await service.handleTrialStatusChange(input);

            // Assert
            expect(result.success).toBe(true);
            expect(result.updatedGyms).toBe(1);
            expect(mockPrisma.gym.update).toHaveBeenCalledWith({
                where: { id: 'gym1' },
                data: { status: GymStatus.ON_TRIAL },
            });
        });

        it('should handle trial conversion', async () => {
            // Arrange
            const mockSubscription = {
                adminProfileId: 'admin1',
                status: SubscriptionStatus.ACTIVE,
            };

            const mockGyms = [
                { id: 'gym1', status: GymStatus.ON_TRIAL, name: 'Gym 1' },
            ];

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);
            mockPrisma.gym.update.mockResolvedValue({});

            const input = {
                subscriptionId: 'sub1',
                newTrialStatus: TrialStatus.CONVERTED,
                reason: 'Trial converted to active',
                adminProfileId: 'admin1',
            };

            // Act
            const result = await service.handleTrialStatusChange(input);

            // Assert
            expect(result.success).toBe(true);
            expect(result.updatedGyms).toBe(1);
            expect(mockPrisma.gym.update).toHaveBeenCalledWith({
                where: { id: 'gym1' },
                data: { status: GymStatus.ACTIVE },
            });
        });

        it('should handle trial expiry', async () => {
            // Arrange
            const mockSubscription = {
                adminProfileId: 'admin1',
                status: SubscriptionStatus.INACTIVE,
            };

            const mockGyms = [
                { id: 'gym1', status: GymStatus.ON_TRIAL, name: 'Gym 1' },
            ];

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);
            mockPrisma.gym.update.mockResolvedValue({});

            const input = {
                subscriptionId: 'sub1',
                newTrialStatus: TrialStatus.EXPIRED,
                reason: 'Trial period expired',
            };

            // Act
            const result = await service.handleTrialStatusChange(input);

            // Assert
            expect(result.success).toBe(true);
            expect(result.updatedGyms).toBe(1);
            expect(mockPrisma.gym.update).toHaveBeenCalledWith({
                where: { id: 'gym1' },
                data: { status: GymStatus.EXPIRED },
            });
        });
    });

    describe('syncMultiGymStatus', () => {
        it('should sync status for multiple gyms with active subscription', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub1',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: { name: 'Multi-Gym Plan' },
            };

            const mockGyms = [
                { id: 'gym1', status: GymStatus.ON_TRIAL, name: 'Gym 1' },
                { id: 'gym2', status: GymStatus.PENDING_APPROVAL, name: 'Gym 2' },
                { id: 'gym3', status: GymStatus.ACTIVE, name: 'Gym 3' }, // Already correct
            ];

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);
            mockPrisma.gym.update.mockResolvedValue({});

            // Act
            const result = await service.syncMultiGymStatus('admin1');

            // Assert
            expect(result.success).toBe(true);
            expect(result.totalGyms).toBe(3);
            expect(result.updatedGyms).toBe(2); // gym1 and gym2 updated
            expect(result.skippedGyms).toBe(1); // gym3 already correct
            expect(mockPrisma.gym.update).toHaveBeenCalledTimes(2);
        });

        it('should sync status for gyms with trial subscription', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub1',
                status: SubscriptionStatus.INACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: { name: 'Multi-Gym Plan' },
            };

            const mockGyms = [
                { id: 'gym1', status: GymStatus.PENDING_APPROVAL, name: 'Gym 1' },
                { id: 'gym2', status: GymStatus.ACTIVE, name: 'Gym 2' },
            ];

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);
            mockPrisma.gym.update.mockResolvedValue({});

            // Act
            const result = await service.syncMultiGymStatus('admin1');

            // Assert
            expect(result.success).toBe(true);
            expect(result.totalGyms).toBe(2);
            expect(result.updatedGyms).toBe(2);
            expect(result.skippedGyms).toBe(0);

            // Both gyms should be updated to ON_TRIAL
            expect(mockPrisma.gym.update).toHaveBeenCalledWith({
                where: { id: 'gym1' },
                data: { status: GymStatus.ON_TRIAL },
            });
            expect(mockPrisma.gym.update).toHaveBeenCalledWith({
                where: { id: 'gym2' },
                data: { status: GymStatus.ON_TRIAL },
            });
        });

        it('should handle admin with no subscription', async () => {
            // Arrange
            const mockGyms = [
                { id: 'gym1', status: GymStatus.ACTIVE, name: 'Gym 1' },
            ];

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);
            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);
            mockPrisma.gym.update.mockResolvedValue({});

            // Act
            const result = await service.syncMultiGymStatus('admin1');

            // Assert
            expect(result.success).toBe(true);
            expect(result.totalGyms).toBe(1);
            expect(result.updatedGyms).toBe(1);
            expect(mockPrisma.gym.update).toHaveBeenCalledWith({
                where: { id: 'gym1' },
                data: { status: GymStatus.PENDING_APPROVAL },
            });
        });

        it('should handle admin with no gyms', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);
            mockPrisma.gym.findMany.mockResolvedValue([]);

            // Act
            const result = await service.syncMultiGymStatus('admin1');

            // Assert
            expect(result.success).toBe(true);
            expect(result.totalGyms).toBe(0);
            expect(result.updatedGyms).toBe(0);
            expect(result.skippedGyms).toBe(0);
            expect(mockPrisma.gym.update).not.toHaveBeenCalled();
        });
    });

    describe('determineGymStatus', () => {
        it('should return ON_TRIAL for active trial', () => {
            // @ts-ignore - accessing private method for testing
            const result = service.determineGymStatus(
                SubscriptionStatus.INACTIVE,
                TrialStatus.ACTIVE
            );

            expect(result.gymStatus).toBe(GymStatus.ON_TRIAL);
            expect(result.reason).toBe('Subscription in trial period');
        });

        it('should return ACTIVE for converted trial with active subscription', () => {
            // @ts-ignore - accessing private method for testing
            const result = service.determineGymStatus(
                SubscriptionStatus.ACTIVE,
                TrialStatus.CONVERTED
            );

            expect(result.gymStatus).toBe(GymStatus.ACTIVE);
            expect(result.reason).toBe('Trial converted to active subscription');
        });

        it('should return EXPIRED for expired trial', () => {
            // @ts-ignore - accessing private method for testing
            const result = service.determineGymStatus(
                SubscriptionStatus.INACTIVE,
                TrialStatus.EXPIRED
            );

            expect(result.gymStatus).toBe(GymStatus.EXPIRED);
            expect(result.reason).toBe('Trial period expired without conversion');
        });

        it('should return EXPIRED for expired subscription', () => {
            // @ts-ignore - accessing private method for testing
            const result = service.determineGymStatus(
                SubscriptionStatus.EXPIRED,
                TrialStatus.CONVERTED
            );

            expect(result.gymStatus).toBe(GymStatus.EXPIRED);
            expect(result.reason).toBe('Subscription expired or cancelled');
        });
    });

    describe('determineGymStatusFromTrialStatus', () => {
        it('should return ON_TRIAL for active trial status', () => {
            // @ts-ignore - accessing private method for testing
            const result = service.determineGymStatusFromTrialStatus(TrialStatus.ACTIVE);

            expect(result.gymStatus).toBe(GymStatus.ON_TRIAL);
            expect(result.reason).toBe('Trial period is active');
        });

        it('should return ON_TRIAL for expiring soon trial status', () => {
            // @ts-ignore - accessing private method for testing
            const result = service.determineGymStatusFromTrialStatus(TrialStatus.EXPIRING_SOON);

            expect(result.gymStatus).toBe(GymStatus.ON_TRIAL);
            expect(result.reason).toBe('Trial period expiring soon');
        });

        it('should return ACTIVE for converted trial with active subscription', () => {
            // @ts-ignore - accessing private method for testing
            const result = service.determineGymStatusFromTrialStatus(
                TrialStatus.CONVERTED,
                SubscriptionStatus.ACTIVE
            );

            expect(result.gymStatus).toBe(GymStatus.ACTIVE);
            expect(result.reason).toBe('Trial successfully converted to active subscription');
        });

        it('should return PENDING_APPROVAL for converted trial with inactive subscription', () => {
            // @ts-ignore - accessing private method for testing
            const result = service.determineGymStatusFromTrialStatus(
                TrialStatus.CONVERTED,
                SubscriptionStatus.INACTIVE
            );

            expect(result.gymStatus).toBe(GymStatus.PENDING_APPROVAL);
            expect(result.reason).toBe('Trial converted but subscription not yet active');
        });

        it('should return EXPIRED for expired trial status', () => {
            // @ts-ignore - accessing private method for testing
            const result = service.determineGymStatusFromTrialStatus(TrialStatus.EXPIRED);

            expect(result.gymStatus).toBe(GymStatus.EXPIRED);
            expect(result.reason).toBe('Trial period expired without conversion');
        });

        it('should return EXPIRED for cancelled trial status', () => {
            // @ts-ignore - accessing private method for testing
            const result = service.determineGymStatusFromTrialStatus(TrialStatus.CANCELLED);

            expect(result.gymStatus).toBe(GymStatus.EXPIRED);
            expect(result.reason).toBe('Trial period was cancelled');
        });
    });
});