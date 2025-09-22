import { GymStatus, PrismaClient, SubscriptionStatus, TrialStatus } from '@prisma/client';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { TrialError } from '../../../../lib/errors/subscription-errors';
import { TrialManagementService } from '../trialManagementService';

// Mock Prisma
const mockPrisma = {
    platformSubscription: {
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
    },
    platformPlan: {
        findUnique: vi.fn(),
    },
    gym: {
        updateMany: vi.fn(),
    },
} as unknown as PrismaClient;

// Mock email service
const mockEmailService = {
    sendRawEmail: vi.fn(),
};

vi.mock('../../email/emailNotificationService', () => ({
    getEmailNotificationService: () => mockEmailService,
}));

// Mock gym status management service
const mockGymStatusService = {
    updateGymStatusForAdmin: vi.fn(),
};

vi.mock('../gymStatusManagementService', () => ({
    createGymStatusManagementService: () => mockGymStatusService,
}));

describe('TrialManagementService', () => {
    let service: TrialManagementService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new TrialManagementService(mockPrisma);

        // Reset gym status service mock
        mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue({
            success: true,
            updatedGyms: 1,
            errors: [],
            changes: []
        });
    });

    describe('createTrialSubscription', () => {
        const mockPlan = {
            id: 'plan-1',
            name: 'Basic Plan',
            trialDuration: 14,
            price: { toNumber: () => 99.99 },
            duration: 30,
        };

        const mockInput = {
            planId: 'plan-1',
            adminProfileId: 'admin-1',
        };

        it('should create a new trial subscription successfully', async () => {
            // Mock no existing subscription
            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(null);

            // Mock plan exists with trial
            (mockPrisma.platformPlan.findUnique as Mock).mockResolvedValue(mockPlan);

            // Mock subscription creation
            const mockCreatedSubscription = {
                id: 'sub-1',
                planId: 'plan-1',
                adminProfileId: 'admin-1',
                startDate: new Date(),
                trialEndDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
                status: SubscriptionStatus.INACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: mockPlan,
            };

            (mockPrisma.platformSubscription.create as Mock).mockResolvedValue(mockCreatedSubscription);

            const result = await service.createTrialSubscription(mockInput);

            expect(result.trialStatus).toBe(TrialStatus.ACTIVE);
            expect(result.status).toBe(SubscriptionStatus.INACTIVE);
            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledWith({
                adminProfileId: 'admin-1',
                newStatus: GymStatus.ON_TRIAL,
                reason: 'Trial subscription started',
                subscriptionId: 'sub-1',
            });
        });

        it('should throw error if admin already has active subscription', async () => {
            const existingSubscription = {
                id: 'existing-sub',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: mockPlan,
            };

            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(existingSubscription);

            await expect(service.createTrialSubscription(mockInput)).rejects.toThrow(TrialError);
        });

        it('should throw error if plan not found', async () => {
            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(null);
            (mockPrisma.platformPlan.findUnique as Mock).mockResolvedValue(null);

            await expect(service.createTrialSubscription(mockInput)).rejects.toThrow(TrialError);
        });

        it('should throw error if plan has no trial period', async () => {
            const planWithoutTrial = { ...mockPlan, trialDuration: 0 };

            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(null);
            (mockPrisma.platformPlan.findUnique as Mock).mockResolvedValue(planWithoutTrial);

            await expect(service.createTrialSubscription(mockInput)).rejects.toThrow(TrialError);
        });
    });

    describe('checkTrialExpiry', () => {
        it('should process expired trials correctly', async () => {
            const now = new Date();
            const expiredDate = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 1 day ago

            const mockExpiredTrial = {
                id: 'sub-1',
                trialEndDate: expiredDate,
                trialStatus: TrialStatus.ACTIVE,
                adminProfileId: 'admin-1',
                plan: { name: 'Basic Plan' },
                adminProfile: {
                    user: { name: 'John Doe', email: 'john@example.com' },
                    createdGyms: [
                        { id: 'gym-1', name: 'Test Gym', status: GymStatus.ON_TRIAL }
                    ]
                },
            };

            (mockPrisma.platformSubscription.findMany as Mock).mockResolvedValue([mockExpiredTrial]);
            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(mockExpiredTrial);
            (mockPrisma.platformSubscription.update as Mock).mockResolvedValue(mockExpiredTrial);

            // Mock gym status service
            const mockGymStatusService = {
                updateGymStatusForAdmin: vi.fn().mockResolvedValue({
                    success: true,
                    updatedGyms: 1,
                    errors: [],
                    changes: []
                })
            };

            vi.doMock('../gymStatusManagementService', () => ({
                createGymStatusManagementService: () => mockGymStatusService
            }));

            (mockEmailService.sendRawEmail as Mock).mockResolvedValue(true);

            const result = await service.checkTrialExpiry();

            expect(result.processedSubscriptions).toBe(1);
            expect(result.expiredTrials).toBe(1);
            expect(mockPrisma.platformSubscription.update).toHaveBeenCalledWith({
                where: { id: 'sub-1' },
                data: { trialStatus: TrialStatus.EXPIRED },
            });
        });

        it('should process expiring soon trials correctly', async () => {
            const now = new Date();
            const expiringSoonDate = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000); // 2 days from now

            const mockExpiringSoonTrial = {
                id: 'sub-1',
                trialEndDate: expiringSoonDate,
                trialStatus: TrialStatus.ACTIVE,
                adminProfileId: 'admin-1',
                plan: { name: 'Basic Plan' },
                adminProfile: {
                    user: { name: 'John Doe', email: 'john@example.com' },
                },
            };

            (mockPrisma.platformSubscription.findMany as Mock).mockResolvedValue([mockExpiringSoonTrial]);
            (mockPrisma.platformSubscription.update as Mock).mockResolvedValue(mockExpiringSoonTrial);
            (mockEmailService.sendRawEmail as Mock).mockResolvedValue(true);

            const result = await service.checkTrialExpiry();

            expect(result.processedSubscriptions).toBe(1);
            expect(result.expiringTrials).toBe(1);
            expect(result.notificationsSent).toBe(1);
            expect(mockPrisma.platformSubscription.update).toHaveBeenCalledWith({
                where: { id: 'sub-1' },
                data: { trialStatus: TrialStatus.EXPIRING_SOON },
            });
        });

        it('should handle errors gracefully', async () => {
            (mockPrisma.platformSubscription.findMany as Mock).mockRejectedValue(new Error('Database error'));

            const result = await service.checkTrialExpiry();

            expect(result.errors.length).toBeGreaterThan(0);
            expect(result.errors[0]).toContain('Database error');
        });
    });

    describe('activateTrialSubscription', () => {
        it('should activate trial subscription successfully', async () => {
            const mockSubscription = {
                id: 'sub-1',
                adminProfileId: 'admin-1',
                plan: { duration: 30 },
                trialStatus: TrialStatus.ACTIVE, // Add trial status
            };

            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(mockSubscription);
            (mockPrisma.platformSubscription.update as Mock).mockResolvedValue(mockSubscription);

            await service.activateTrialSubscription('sub-1', 'razorpay-sub-1');

            expect(mockPrisma.platformSubscription.update).toHaveBeenCalledWith({
                where: { id: 'sub-1' },
                data: expect.objectContaining({
                    status: SubscriptionStatus.ACTIVE,
                    trialStatus: TrialStatus.CONVERTED,
                    razorpaySubscriptionId: 'razorpay-sub-1',
                }),
            });
            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledWith({
                adminProfileId: 'admin-1',
                newStatus: GymStatus.ACTIVE,
                reason: 'Trial converted to active subscription',
                subscriptionId: 'sub-1',
            });
        });

        it('should throw error if subscription not found', async () => {
            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(null);

            await expect(service.activateTrialSubscription('sub-1')).rejects.toThrow(TrialError);
        });
    });

    describe('getTrialStatus', () => {
        it('should return trial status for active trial', async () => {
            const trialEndDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000); // 5 days from now
            const mockSubscription = {
                trialEndDate,
                trialStatus: TrialStatus.ACTIVE,
                plan: { name: 'Basic Plan' },
            };

            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(mockSubscription);

            const result = await service.getTrialStatus('admin-1');

            expect(result.hasActiveTrial).toBe(true);
            expect(result.daysRemaining).toBe(5);
            expect(result.trialStatus).toBe(TrialStatus.ACTIVE);
            expect(result.planName).toBe('Basic Plan');
        });

        it('should return no active trial if subscription not found', async () => {
            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(null);

            const result = await service.getTrialStatus('admin-1');

            expect(result.hasActiveTrial).toBe(false);
        });
    });

    describe('batchUpdateGymStatusesForTrialChanges', () => {
        it('should batch update gym statuses for multiple trial changes', async () => {
            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue({
                success: true,
                updatedGyms: 2,
                errors: [],
                changes: []
            });

            const updates = [
                {
                    subscriptionId: 'sub-1',
                    adminProfileId: 'admin-1',
                    newTrialStatus: TrialStatus.EXPIRED,
                    reason: 'Trial expired'
                },
                {
                    subscriptionId: 'sub-2',
                    adminProfileId: 'admin-2',
                    newTrialStatus: TrialStatus.CONVERTED,
                    reason: 'Trial converted'
                }
            ];

            const result = await service.batchUpdateGymStatusesForTrialChanges(updates);

            expect(result.totalProcessed).toBe(2);
            expect(result.successfulUpdates).toBe(2);
            expect(result.failedUpdates).toBe(0);
            expect(result.updatedGyms).toBe(4); // 2 gyms per admin
            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledTimes(2);
        });

        it('should handle errors in batch updates gracefully', async () => {
            mockGymStatusService.updateGymStatusForAdmin
                .mockResolvedValueOnce({
                    success: true,
                    updatedGyms: 1,
                    errors: [],
                    changes: []
                })
                .mockRejectedValueOnce(new Error('Update failed'));

            const updates = [
                {
                    subscriptionId: 'sub-1',
                    adminProfileId: 'admin-1',
                    newTrialStatus: TrialStatus.ACTIVE,
                    reason: 'Trial started'
                },
                {
                    subscriptionId: 'sub-2',
                    adminProfileId: 'admin-2',
                    newTrialStatus: TrialStatus.EXPIRED,
                    reason: 'Trial expired'
                }
            ];

            const result = await service.batchUpdateGymStatusesForTrialChanges(updates);

            expect(result.totalProcessed).toBe(2);
            expect(result.successfulUpdates).toBe(1);
            expect(result.failedUpdates).toBe(1);
            expect(result.errors.length).toBe(1);
            expect(result.errors[0]).toContain('Update failed');
        });
    });

    describe('handleTrialConversionToPaid', () => {
        it('should handle trial conversion to paid successfully', async () => {
            const mockSubscription = {
                id: 'sub-1',
                adminProfileId: 'admin-1',
                plan: { duration: 30 },
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE // Set to ACTIVE so it can be converted
            };

            (mockPrisma.platformSubscription.findUnique as Mock)
                .mockResolvedValueOnce(mockSubscription) // For activateTrialSubscription
                .mockResolvedValueOnce(mockSubscription); // For handleTrialConversionToPaid
            (mockPrisma.platformSubscription.update as Mock).mockResolvedValue({
                ...mockSubscription,
                trialStatus: TrialStatus.CONVERTED
            });

            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue({
                success: true,
                updatedGyms: 1,
                errors: [],
                changes: []
            });

            const result = await service.handleTrialConversionToPaid('sub-1', 'razorpay-sub-1');

            expect(result.success).toBe(true);
            expect(result.gymStatusUpdated).toBe(true);
            expect(result.updatedGyms).toBe(1);
            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledWith({
                adminProfileId: 'admin-1',
                newStatus: GymStatus.ACTIVE,
                reason: 'Trial successfully converted to paid subscription',
                subscriptionId: 'sub-1'
            });
        });

        it('should handle errors during trial conversion', async () => {
            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(null);

            const result = await service.handleTrialConversionToPaid('sub-1');

            expect(result.success).toBe(false);
            expect(result.gymStatusUpdated).toBe(false);
            expect(result.updatedGyms).toBe(0);
            expect(result.errors.length).toBeGreaterThan(0);
        });
    });

    describe('handleTrialExpirationWithGymImpact', () => {
        it('should handle trial expiration with gym impact notifications', async () => {
            const mockSubscription = {
                id: 'sub-1',
                adminProfileId: 'admin-1',
                trialEndDate: new Date(),
                trialStatus: TrialStatus.ACTIVE,
                plan: { name: 'Basic Plan' },
                adminProfile: {
                    user: { name: 'John Doe', email: 'john@example.com' },
                    createdGyms: [
                        { id: 'gym-1', name: 'Test Gym 1', status: GymStatus.ON_TRIAL },
                        { id: 'gym-2', name: 'Test Gym 2', status: GymStatus.ON_TRIAL }
                    ]
                }
            };

            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(mockSubscription);
            (mockPrisma.platformSubscription.update as Mock).mockResolvedValue(mockSubscription);

            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue({
                success: true,
                updatedGyms: 2,
                errors: [],
                changes: []
            });

            (mockEmailService.sendRawEmail as Mock).mockResolvedValue(true);

            const result = await service.handleTrialExpirationWithGymImpact('sub-1');

            expect(result.success).toBe(true);
            expect(result.gymStatusUpdated).toBe(true);
            expect(result.updatedGyms).toBe(2);
            expect(result.notificationSent).toBe(true);
            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledWith({
                adminProfileId: 'admin-1',
                newStatus: GymStatus.SUSPENDED,
                reason: 'Trial period expired - gyms suspended until payment',
                subscriptionId: 'sub-1'
            });
        });

        it('should handle notification failures gracefully', async () => {
            const mockSubscription = {
                id: 'sub-1',
                adminProfileId: 'admin-1',
                trialEndDate: new Date(),
                trialStatus: TrialStatus.ACTIVE,
                plan: { name: 'Basic Plan' },
                adminProfile: {
                    user: { name: 'John Doe', email: 'john@example.com' },
                    createdGyms: []
                }
            };

            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(mockSubscription);
            (mockPrisma.platformSubscription.update as Mock).mockResolvedValue(mockSubscription);

            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue({
                success: true,
                updatedGyms: 0,
                errors: [],
                changes: []
            });

            (mockEmailService.sendRawEmail as Mock).mockRejectedValue(new Error('Email failed'));

            const result = await service.handleTrialExpirationWithGymImpact('sub-1');

            expect(result.success).toBe(true);
            expect(result.gymStatusUpdated).toBe(true);
            expect(result.notificationSent).toBe(false); // Email failed but process succeeded
        });
    });

    describe('getTrialStatusWithGymInfo', () => {
        it('should return trial status with gym information', async () => {
            const trialEndDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000); // 5 days from now
            const mockSubscription = {
                trialEndDate,
                trialStatus: TrialStatus.ACTIVE,
                plan: { name: 'Basic Plan' },
                adminProfile: {
                    createdGyms: [
                        { id: 'gym-1', name: 'Test Gym 1', status: GymStatus.ON_TRIAL },
                        { id: 'gym-2', name: 'Test Gym 2', status: GymStatus.ON_TRIAL }
                    ]
                }
            };

            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(mockSubscription);

            const result = await service.getTrialStatusWithGymInfo('admin-1');

            expect(result.hasActiveTrial).toBe(true);
            expect(result.daysRemaining).toBe(5);
            expect(result.trialStatus).toBe(TrialStatus.ACTIVE);
            expect(result.planName).toBe('Basic Plan');
            expect(result.gymCount).toBe(2);
            expect(result.gymNames).toEqual(['Test Gym 1', 'Test Gym 2']);
            expect(result.affectedGyms).toHaveLength(2);
        });

        it('should return gym info even when no trial exists', async () => {
            const mockSubscription = {
                trialEndDate: null,
                trialStatus: TrialStatus.EXPIRED,
                plan: { name: 'Basic Plan' },
                adminProfile: {
                    createdGyms: [
                        { id: 'gym-1', name: 'Test Gym', status: GymStatus.ACTIVE }
                    ]
                }
            };

            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(mockSubscription);

            const result = await service.getTrialStatusWithGymInfo('admin-1');

            expect(result.hasActiveTrial).toBe(false);
            expect(result.gymCount).toBe(1);
            expect(result.gymNames).toEqual(['Test Gym']);
        });

        it('should handle no subscription found', async () => {
            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(null);

            const result = await service.getTrialStatusWithGymInfo('admin-1');

            expect(result.hasActiveTrial).toBe(false);
            expect(result.gymCount).toBe(0);
            expect(result.gymNames).toEqual([]);
            expect(result.affectedGyms).toEqual([]);
        });
    });
});