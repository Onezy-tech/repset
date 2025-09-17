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
});