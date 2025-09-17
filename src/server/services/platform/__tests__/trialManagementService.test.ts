import { GymStatus, PrismaClient, SubscriptionStatus, TrialStatus } from '@prisma/client';
import { TRPCError } from '@trpc/server';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';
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

describe('TrialManagementService', () => {
    let service: TrialManagementService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new TrialManagementService(mockPrisma);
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
            (mockPrisma.gym.updateMany as Mock).mockResolvedValue({ count: 1 });

            const result = await service.createTrialSubscription(mockInput);

            expect(result.trialStatus).toBe(TrialStatus.ACTIVE);
            expect(result.status).toBe(SubscriptionStatus.INACTIVE);
            expect(mockPrisma.gym.updateMany).toHaveBeenCalledWith({
                where: {
                    creatorId: 'admin-1',
                    deletedAt: null,
                },
                data: {
                    status: GymStatus.ON_TRIAL,
                },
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

            await expect(service.createTrialSubscription(mockInput)).rejects.toThrow(TRPCError);
        });

        it('should throw error if plan not found', async () => {
            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(null);
            (mockPrisma.platformPlan.findUnique as Mock).mockResolvedValue(null);

            await expect(service.createTrialSubscription(mockInput)).rejects.toThrow(TRPCError);
        });

        it('should throw error if plan has no trial period', async () => {
            const planWithoutTrial = { ...mockPlan, trialDuration: 0 };

            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(null);
            (mockPrisma.platformPlan.findUnique as Mock).mockResolvedValue(planWithoutTrial);

            await expect(service.createTrialSubscription(mockInput)).rejects.toThrow(TRPCError);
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
                },
            };

            (mockPrisma.platformSubscription.findMany as Mock).mockResolvedValue([mockExpiredTrial]);
            (mockPrisma.platformSubscription.update as Mock).mockResolvedValue(mockExpiredTrial);
            (mockPrisma.gym.updateMany as Mock).mockResolvedValue({ count: 1 });
            (mockEmailService.sendRawEmail as Mock).mockResolvedValue(true);

            const result = await service.checkTrialExpiry();

            expect(result.processedSubscriptions).toBe(1);
            expect(result.expiredTrials).toBe(1);
            expect(mockPrisma.platformSubscription.update).toHaveBeenCalledWith({
                where: { id: 'sub-1' },
                data: { trialStatus: TrialStatus.EXPIRED },
            });
            expect(mockPrisma.gym.updateMany).toHaveBeenCalledWith({
                where: {
                    creatorId: 'admin-1',
                    deletedAt: null,
                },
                data: {
                    status: GymStatus.EXPIRED,
                },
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
            };

            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(mockSubscription);
            (mockPrisma.platformSubscription.update as Mock).mockResolvedValue(mockSubscription);
            (mockPrisma.gym.updateMany as Mock).mockResolvedValue({ count: 1 });

            await service.activateTrialSubscription('sub-1', 'razorpay-sub-1');

            expect(mockPrisma.platformSubscription.update).toHaveBeenCalledWith({
                where: { id: 'sub-1' },
                data: expect.objectContaining({
                    status: SubscriptionStatus.ACTIVE,
                    trialStatus: TrialStatus.CONVERTED,
                    razorpaySubscriptionId: 'razorpay-sub-1',
                }),
            });
            expect(mockPrisma.gym.updateMany).toHaveBeenCalledWith({
                where: {
                    creatorId: 'admin-1',
                    deletedAt: null,
                },
                data: {
                    status: GymStatus.ACTIVE,
                },
            });
        });

        it('should throw error if subscription not found', async () => {
            (mockPrisma.platformSubscription.findUnique as Mock).mockResolvedValue(null);

            await expect(service.activateTrialSubscription('sub-1')).rejects.toThrow(TRPCError);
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
});