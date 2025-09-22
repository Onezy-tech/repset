/**
 * Unit tests for Multi-Gym Management Service
 * Tests requirements 3.1, 3.2, 3.3, 3.4 implementation
 */

import { GymStatus, PrismaClient, SubscriptionStatus, TrialStatus } from '@prisma/client';
import { TRPCError } from '@trpc/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MultiGymManagementService } from '../multiGymManagementService';

// Mock dependencies
vi.mock('../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
    },
}));

vi.mock('../gymStatusManagementService', () => ({
    createGymStatusManagementService: vi.fn(() => ({
        updateGymStatusForAdmin: vi.fn(),
    })),
}));

describe('MultiGymManagementService', () => {
    let service: MultiGymManagementService;
    let mockPrisma: any;
    let mockGymStatusService: any;

    beforeEach(() => {
        // Reset all mocks
        vi.clearAllMocks();

        // Create mock Prisma client
        mockPrisma = {
            platformSubscription: {
                findUnique: vi.fn(),
            },
            gym: {
                count: vi.fn(),
                create: vi.fn(),
                findUnique: vi.fn(),
                findMany: vi.fn(),
            },
        };

        // Get mocked services
        const { createGymStatusManagementService } = require('../gymStatusManagementService');
        mockGymStatusService = createGymStatusManagementService(mockPrisma as PrismaClient);

        service = new MultiGymManagementService(mockPrisma as PrismaClient);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('checkGymRegistrationEligibility', () => {
        it('should return eligible for user with active subscription (Requirement 3.1)', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: {
                    name: 'Multi-Gym Plan',
                    gymLimit: 5,
                },
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(2);

            // Act
            const result = await service.checkGymRegistrationEligibility('admin_1');

            // Assert
            expect(result.canRegister).toBe(true);
            expect(result.hasActiveSubscription).toBe(true);
            expect(result.currentGymCount).toBe(2);
            expect(result.gymLimit).toBe(5);
            expect(result.inheritedStatus).toBe(GymStatus.ACTIVE); // Active subscription gets active status
            expect(result.reason).toContain('Eligible for additional gym registration');
        });

        it('should return trial status inheritance for active trial (Requirement 3.1)', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: {
                    name: 'Trial Plan',
                    gymLimit: 3,
                },
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(1);

            // Act
            const result = await service.checkGymRegistrationEligibility('admin_1');

            // Assert
            expect(result.canRegister).toBe(true);
            expect(result.inheritedStatus).toBe(GymStatus.ON_TRIAL); // Trial gyms get "on_trial" status
            expect(result.trialStatus).toBe(TrialStatus.ACTIVE);
        });

        it('should return ineligible when gym limit reached (Requirement 3.3)', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: {
                    name: 'Basic Plan',
                    gymLimit: 2,
                },
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(2); // At limit

            // Act
            const result = await service.checkGymRegistrationEligibility('admin_1');

            // Assert
            expect(result.canRegister).toBe(false);
            expect(result.reason).toContain('Gym limit reached (2/2)');
            expect(result.reason).toContain('Please upgrade to a higher plan');
        });

        it('should return eligible for unlimited gym plan', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: {
                    name: 'Unlimited Plan',
                    gymLimit: -1, // Unlimited
                },
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(10);

            // Act
            const result = await service.checkGymRegistrationEligibility('admin_1');

            // Assert
            expect(result.canRegister).toBe(true);
            expect(result.gymLimit).toBe(-1);
        });

        it('should return ineligible for user without subscription', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);

            // Act
            const result = await service.checkGymRegistrationEligibility('admin_1');

            // Assert
            expect(result.canRegister).toBe(false);
            expect(result.hasActiveSubscription).toBe(false);
            expect(result.reason).toBe('No platform subscription found. Please subscribe to a plan first.');
        });

        it('should return ineligible for inactive subscription', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                status: SubscriptionStatus.EXPIRED,
                trialStatus: TrialStatus.EXPIRED,
                plan: {
                    name: 'Expired Plan',
                    gymLimit: 3,
                },
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

            // Act
            const result = await service.checkGymRegistrationEligibility('admin_1');

            // Assert
            expect(result.canRegister).toBe(false);
            expect(result.reason).toBe('Subscription is not active. Please activate your subscription first.');
        });
    });

    describe('registerGymUnderSubscription', () => {
        const mockGymData = {
            name: 'Test Gym',
            address: '123 Test St',
            phone: '555-0123',
            email: 'test@gym.com',
            timezone: 'America/New_York',
            description: 'A test gym',
        };

        const mockInput = {
            adminProfileId: 'admin_1',
            gymData: mockGymData,
        };

        it('should register gym with inherited active status (Requirement 3.2)', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: { gymLimit: 5 },
            };

            // Mock eligibility check
            mockPrisma.platformSubscription.findUnique
                .mockResolvedValueOnce(mockSubscription) // First call for eligibility
                .mockResolvedValueOnce(mockSubscription); // Second call for registration

            mockPrisma.gym.count.mockResolvedValue(1);
            mockPrisma.gym.findUnique.mockResolvedValue(null); // Slug is unique

            const mockCreatedGym = {
                id: 'gym_1',
                ...mockGymData,
                slug: 'test-gym',
                status: GymStatus.ACTIVE,
            };

            mockPrisma.gym.create.mockResolvedValue(mockCreatedGym);

            // Act
            const result = await service.registerGymUnderSubscription(mockInput);

            // Assert
            expect(mockPrisma.gym.create).toHaveBeenCalledWith({
                data: {
                    ...mockGymData,
                    slug: 'test-gym',
                    status: GymStatus.ACTIVE, // Requirement 3.2: Active subscription gets active status
                    creatorId: 'admin_1',
                },
            });

            expect(result.success).toBe(true);
            expect(result.gymId).toBe('gym_1');
            expect(result.gymStatus).toBe(GymStatus.ACTIVE);
            expect(result.inheritedFromSubscription).toBe(true);
        });

        it('should register gym with inherited trial status', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: { gymLimit: 3 },
            };

            mockPrisma.platformSubscription.findUnique
                .mockResolvedValueOnce(mockSubscription)
                .mockResolvedValueOnce(mockSubscription);

            mockPrisma.gym.count.mockResolvedValue(1);
            mockPrisma.gym.findUnique.mockResolvedValue(null);

            const mockCreatedGym = {
                id: 'gym_1',
                ...mockGymData,
                slug: 'test-gym',
                status: GymStatus.ON_TRIAL,
            };

            mockPrisma.gym.create.mockResolvedValue(mockCreatedGym);

            // Act
            const result = await service.registerGymUnderSubscription(mockInput);

            // Assert
            expect(mockPrisma.gym.create).toHaveBeenCalledWith({
                data: {
                    ...mockGymData,
                    slug: 'test-gym',
                    status: GymStatus.ON_TRIAL, // Trial subscription gets trial status
                    creatorId: 'admin_1',
                },
            });

            expect(result.gymStatus).toBe(GymStatus.ON_TRIAL);
        });

        it('should generate unique slug when name conflicts exist', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: { gymLimit: 5 },
            };

            mockPrisma.platformSubscription.findUnique
                .mockResolvedValueOnce(mockSubscription)
                .mockResolvedValueOnce(mockSubscription);

            mockPrisma.gym.count.mockResolvedValue(1);

            // Mock slug conflicts
            mockPrisma.gym.findUnique
                .mockResolvedValueOnce({ id: 'existing_gym' }) // 'test-gym' exists
                .mockResolvedValueOnce(null); // 'test-gym-1' is unique

            const mockCreatedGym = {
                id: 'gym_1',
                ...mockGymData,
                slug: 'test-gym-1',
                status: GymStatus.ACTIVE,
            };

            mockPrisma.gym.create.mockResolvedValue(mockCreatedGym);

            // Act
            const result = await service.registerGymUnderSubscription(mockInput);

            // Assert
            expect(mockPrisma.gym.create).toHaveBeenCalledWith({
                data: {
                    ...mockGymData,
                    slug: 'test-gym-1', // Unique slug generated
                    status: GymStatus.ACTIVE,
                    creatorId: 'admin_1',
                },
            });
        });

        it('should throw error when gym limit exceeded', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: { gymLimit: 2 },
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(2); // At limit

            // Act & Assert
            await expect(service.registerGymUnderSubscription(mockInput)).rejects.toThrow(TRPCError);
        });

        it('should throw error when no subscription found', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);

            // Act & Assert
            await expect(service.registerGymUnderSubscription(mockInput)).rejects.toThrow(TRPCError);
        });
    });

    describe('propagateStatusToAllGyms', () => {
        it('should propagate status to all gyms with audit logging (Requirement 3.4, 3.2)', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                adminProfile: {
                    userId: 'user_1',
                    user: {
                        id: 'user_1',
                        email: 'admin@test.com',
                    },
                },
            };
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

            const mockGymsBeforeUpdate = [
                { id: 'gym_1', name: 'Gym One', status: GymStatus.ACTIVE, slug: 'gym-one' },
                { id: 'gym_2', name: 'Gym Two', status: GymStatus.ACTIVE, slug: 'gym-two' },
            ];
            mockPrisma.gym.findMany.mockResolvedValue(mockGymsBeforeUpdate);

            const mockResult = {
                success: true,
                updatedGyms: 2,
                errors: [],
                changes: [],
            };

            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue(mockResult);

            const mockAuditLog = { id: 'audit_1' };
            mockPrisma.subscriptionAuditLog = {
                create: vi.fn().mockResolvedValue(mockAuditLog),
            };

            // Act
            const result = await service.propagateStatusToAllGyms('admin_1', GymStatus.EXPIRED, 'Subscription expired');

            // Assert
            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledWith({
                adminProfileId: 'admin_1',
                newStatus: GymStatus.EXPIRED,
                reason: 'Subscription expired',
                subscriptionId: 'sub_1',
            });

            expect(result.success).toBe(true);
            expect(result.updatedGyms).toBe(2);
            expect(result.subscriptionId).toBe('sub_1');
            expect(result.newStatus).toBe(GymStatus.EXPIRED);
            expect(result.auditLogIds).toHaveLength(2);
            expect(mockPrisma.subscriptionAuditLog.create).toHaveBeenCalledTimes(2);
        });

        it('should use default reason when none provided', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                adminProfile: {
                    userId: 'user_1',
                    user: {
                        id: 'user_1',
                        email: 'admin@test.com',
                    },
                },
            };
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

            const mockGymsBeforeUpdate = [
                { id: 'gym_1', name: 'Gym One', status: GymStatus.PENDING_APPROVAL, slug: 'gym-one' },
            ];
            mockPrisma.gym.findMany.mockResolvedValue(mockGymsBeforeUpdate);

            const mockResult = {
                success: true,
                updatedGyms: 1,
                errors: [],
                changes: [],
            };

            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue(mockResult);

            const mockAuditLog = { id: 'audit_1' };
            mockPrisma.subscriptionAuditLog = {
                create: vi.fn().mockResolvedValue(mockAuditLog),
            };

            // Act
            await service.propagateStatusToAllGyms('admin_1', GymStatus.ACTIVE);

            // Assert
            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledWith({
                adminProfileId: 'admin_1',
                newStatus: GymStatus.ACTIVE,
                reason: 'Status propagated from subscription change',
                subscriptionId: 'sub_1',
            });
        });

        it('should throw error when subscription not found', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);

            // Act & Assert
            await expect(service.propagateStatusToAllGyms('admin_1', GymStatus.ACTIVE)).rejects.toThrow(TRPCError);
        });

        it('should handle audit logging failures gracefully', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                adminProfile: {
                    userId: 'user_1',
                    user: {
                        id: 'user_1',
                        email: 'admin@test.com',
                    },
                },
            };
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

            const mockGymsBeforeUpdate = [
                { id: 'gym_1', name: 'Gym One', status: GymStatus.ACTIVE, slug: 'gym-one' },
            ];
            mockPrisma.gym.findMany.mockResolvedValue(mockGymsBeforeUpdate);

            const mockResult = {
                success: true,
                updatedGyms: 1,
                errors: [],
                changes: [],
            };

            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue(mockResult);

            // Mock audit log creation to fail
            mockPrisma.subscriptionAuditLog = {
                create: vi.fn().mockRejectedValue(new Error('Audit log creation failed')),
            };

            // Act
            const result = await service.propagateStatusToAllGyms('admin_1', GymStatus.EXPIRED, 'Test failure');

            // Assert - operation should still succeed even if audit logging fails
            expect(result.success).toBe(true);
            expect(result.updatedGyms).toBe(1);
            expect(result.auditLogIds).toHaveLength(0); // No audit logs created due to failure
        });
    });

    describe('handleSubscriptionStatusChange', () => {
        const mockSubscription = {
            id: 'sub_1',
            adminProfileId: 'admin_1',
            plan: { name: 'Test Plan' },
        };

        it('should set gyms to ON_TRIAL for active trial status', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

            const mockResult = {
                success: true,
                updatedGyms: 2,
                errors: [],
                subscriptionId: 'sub_1',
                newStatus: GymStatus.ON_TRIAL,
            };

            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue(mockResult);

            // Act
            const result = await service.handleSubscriptionStatusChange(
                'sub_1',
                SubscriptionStatus.ACTIVE,
                TrialStatus.ACTIVE
            );

            // Assert
            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledWith({
                adminProfileId: 'admin_1',
                newStatus: GymStatus.ON_TRIAL,
                reason: 'Subscription in trial period',
                subscriptionId: 'sub_1',
            });

            expect(result.newStatus).toBe(GymStatus.ON_TRIAL);
        });

        it('should set gyms to ACTIVE for active subscription', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

            const mockResult = {
                success: true,
                updatedGyms: 2,
                errors: [],
                subscriptionId: 'sub_1',
                newStatus: GymStatus.ACTIVE,
            };

            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue(mockResult);

            // Act
            const result = await service.handleSubscriptionStatusChange(
                'sub_1',
                SubscriptionStatus.ACTIVE
            );

            // Assert
            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledWith({
                adminProfileId: 'admin_1',
                newStatus: GymStatus.ACTIVE,
                reason: 'Subscription activated',
                subscriptionId: 'sub_1',
            });

            expect(result.newStatus).toBe(GymStatus.ACTIVE);
        });

        it('should set gyms to EXPIRED for expired subscription (Requirement 3.4)', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

            const mockResult = {
                success: true,
                updatedGyms: 3,
                errors: [],
                subscriptionId: 'sub_1',
                newStatus: GymStatus.EXPIRED,
            };

            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue(mockResult);

            // Act
            const result = await service.handleSubscriptionStatusChange(
                'sub_1',
                SubscriptionStatus.EXPIRED
            );

            // Assert
            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledWith({
                adminProfileId: 'admin_1',
                newStatus: GymStatus.EXPIRED, // Requirement 3.4
                reason: 'Subscription expired or cancelled',
                subscriptionId: 'sub_1',
            });

            expect(result.newStatus).toBe(GymStatus.EXPIRED);
        });

        it('should set gyms to EXPIRED for cancelled subscription', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

            const mockResult = {
                success: true,
                updatedGyms: 1,
                errors: [],
                subscriptionId: 'sub_1',
                newStatus: GymStatus.EXPIRED,
            };

            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue(mockResult);

            // Act
            const result = await service.handleSubscriptionStatusChange(
                'sub_1',
                SubscriptionStatus.CANCELLED
            );

            // Assert
            expect(result.newStatus).toBe(GymStatus.EXPIRED);
        });

        it('should throw error when subscription not found', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);

            // Act & Assert
            await expect(service.handleSubscriptionStatusChange(
                'sub_1',
                SubscriptionStatus.ACTIVE
            )).rejects.toThrow(TRPCError);
        });
    });

    describe('getMultiGymSummary', () => {
        it('should return complete summary for user with subscription', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: {
                    name: 'Multi-Gym Plan',
                    gymLimit: 5,
                },
            };

            const mockGyms = [
                { id: 'gym_1', name: 'Gym One', status: GymStatus.ACTIVE, slug: 'gym-one' },
                { id: 'gym_2', name: 'Gym Two', status: GymStatus.ACTIVE, slug: 'gym-two' },
            ];

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);

            // Act
            const result = await service.getMultiGymSummary('admin_1');

            // Assert
            expect(result.hasSubscription).toBe(true);
            expect(result.subscriptionStatus).toBe(SubscriptionStatus.ACTIVE);
            expect(result.trialStatus).toBe(TrialStatus.CONVERTED);
            expect(result.planName).toBe('Multi-Gym Plan');
            expect(result.gymLimit).toBe(5);
            expect(result.currentGymCount).toBe(2);
            expect(result.gyms).toEqual(mockGyms);
        });

        it('should return summary without subscription', async () => {
            // Arrange
            const mockGyms = [
                { id: 'gym_1', name: 'Gym One', status: GymStatus.PENDING_APPROVAL, slug: 'gym-one' },
            ];

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);
            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);

            // Act
            const result = await service.getMultiGymSummary('admin_1');

            // Assert
            expect(result.hasSubscription).toBe(false);
            expect(result.gymLimit).toBe(0);
            expect(result.currentGymCount).toBe(1);
            expect(result.gyms).toEqual(mockGyms);
        });
    });

    describe('getMultiGymAuditLogs', () => {
        it('should return audit logs for multi-gym operations (Requirement 3.2)', async () => {
            // Arrange
            const mockSubscription = { id: 'sub_1' };
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

            const mockAuditLogs = [
                {
                    id: 'audit_1',
                    action: 'STATUS_CHANGED',
                    oldValue: { gymId: 'gym_1', oldStatus: 'ACTIVE', context: 'multi_gym_propagation' },
                    newValue: { gymId: 'gym_1', newStatus: 'EXPIRED', context: 'multi_gym_propagation' },
                    reason: 'Subscription expired',
                    performedBy: 'user_1',
                    performedByUser: { name: 'Admin User', email: 'admin@test.com' },
                    createdAt: new Date(),
                },
            ];

            mockPrisma.subscriptionAuditLog = {
                findMany: vi.fn().mockResolvedValue(mockAuditLogs),
            };

            // Act
            const result = await service.getMultiGymAuditLogs('admin_1', 10, 0);

            // Assert
            expect(mockPrisma.subscriptionAuditLog.findMany).toHaveBeenCalledWith({
                where: {
                    subscriptionId: 'sub_1',
                    OR: [
                        {
                            oldValue: {
                                path: ["context"],
                                equals: "multi_gym_propagation",
                            },
                        },
                        {
                            newValue: {
                                path: ["context"],
                                equals: "multi_gym_propagation",
                            },
                        },
                        {
                            newValue: {
                                path: ["context"],
                                equals: "gym_registration_under_subscription",
                            },
                        },
                    ],
                },
                include: {
                    performedByUser: {
                        select: {
                            name: true,
                            email: true,
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
                take: 10,
                skip: 0,
            });

            expect(result).toHaveLength(1);
            expect(result[0].id).toBe('audit_1');
            expect(result[0].action).toBe('STATUS_CHANGED');
        });

        it('should return empty array when no subscription found', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);

            // Act
            const result = await service.getMultiGymAuditLogs('admin_1');

            // Assert
            expect(result).toEqual([]);
        });
    });
});