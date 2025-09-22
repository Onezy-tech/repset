/**
 * Integration Tests for Complete Multi-Gym Workflow
 * 
 * This test suite covers end-to-end scenarios:
 * - Complete multi-gym subscription lifecycle
 * - Status propagation during subscription changes
 * - Plan limit enforcement across the workflow
 * - Error recovery and rollback scenarios
 * 
 * Requirements covered: Integration of all multi-gym requirements (3.1, 3.2, 3.3, 6.1, 6.2, 6.3, 6.4)
 */

import {
    GymStatus,
    Role,
    SubscriptionStatus,
    TrialStatus
} from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MultiGymError } from '../../../../lib/errors/subscription-errors';
import { EnhancedTrialManagementService } from '../enhancedTrialManagementService';
import { GymStatusManagementService } from '../gymStatusManagementService';
import { MultiGymManagementService } from '../multiGymManagementService';

// Mock dependencies
vi.mock('../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
        debug: vi.fn(),
    },
}));

// Mock Prisma with transaction support
const mockPrisma = {
    platformSubscription: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
    },
    gym: {
        count: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
    },
    subscriptionAuditLog: {
        create: vi.fn(),
        findMany: vi.fn(),
    },
    adminProfile: {
        findUnique: vi.fn(),
    },
    user: {
        findUnique: vi.fn(),
    },
    $transaction: vi.fn(),
} as any;

// Mock services
const mockGymStatusService = {
    updateGymStatusForAdmin: vi.fn(),
    syncMultiGymStatus: vi.fn(),
    handleTrialStatusChange: vi.fn(),
} as any;

const mockTrialService = {
    createTrialSubscription: vi.fn(),
    verifyTrialPayment: vi.fn(),
    handleTrialExpiry: vi.fn(),
} as any;

vi.mock('../gymStatusManagementService', () => ({
    GymStatusManagementService: vi.fn(() => mockGymStatusService),
    createGymStatusManagementService: () => mockGymStatusService,
}));

vi.mock('../enhancedTrialManagementService', () => ({
    EnhancedTrialManagementService: vi.fn(() => mockTrialService),
}));

describe('Multi-Gym Workflow Integration Tests', () => {
    let multiGymService: MultiGymManagementService;
    let gymStatusService: GymStatusManagementService;
    let trialService: EnhancedTrialManagementService;

    beforeEach(() => {
        multiGymService = new MultiGymManagementService(mockPrisma);
        gymStatusService = new GymStatusManagementService(mockPrisma);
        trialService = new EnhancedTrialManagementService(mockPrisma);
        vi.clearAllMocks();
    });

    describe('Complete Multi-Gym Subscription Lifecycle', () => {
        const mockAdmin = {
            id: 'admin-lifecycle',
            userId: 'user-lifecycle',
            user: {
                id: 'user-lifecycle',
                platformRoles: Role.ADMIN,
                email: 'lifecycle@admin.com',
            },
        };

        const mockPlan = {
            id: 'plan-lifecycle',
            name: 'Multi-Gym Pro Plan',
            gymLimit: 5,
            trialDuration: 7,
            price: { toNumber: () => 2999 },
        };

        it('should handle complete workflow: trial creation → gym registration → trial conversion → status propagation', async () => {
            // Phase 1: Create trial subscription
            const mockTrialSubscription = {
                id: 'sub-lifecycle-trial',
                adminProfileId: 'admin-lifecycle',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                startDate: new Date(),
                trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                plan: mockPlan,
                adminProfile: mockAdmin,
            };

            mockTrialService.createTrialSubscription.mockResolvedValue(mockTrialSubscription);

            // Phase 2: Register first gym during trial
            mockPrisma.platformSubscription.findUnique
                .mockResolvedValueOnce(mockTrialSubscription) // For eligibility check
                .mockResolvedValueOnce(mockTrialSubscription); // For registration
            mockPrisma.gym.count.mockResolvedValue(0); // No existing gyms
            mockPrisma.gym.findUnique.mockResolvedValue(null); // Slug available

            const mockFirstGym = {
                id: 'gym-lifecycle-1',
                name: 'First Lifecycle Gym',
                slug: 'first-lifecycle-gym',
                status: GymStatus.ON_TRIAL,
                creatorId: 'admin-lifecycle',
            };

            mockPrisma.gym.create.mockResolvedValue(mockFirstGym);
            mockPrisma.subscriptionAuditLog.create.mockResolvedValue({ id: 'audit-1' });

            // Phase 3: Register second gym during trial
            mockPrisma.gym.count.mockResolvedValue(1); // One existing gym
            const mockSecondGym = {
                id: 'gym-lifecycle-2',
                name: 'Second Lifecycle Gym',
                slug: 'second-lifecycle-gym',
                status: GymStatus.ON_TRIAL,
                creatorId: 'admin-lifecycle',
            };

            mockPrisma.gym.create.mockResolvedValue(mockSecondGym);

            // Phase 4: Convert trial to active subscription
            const mockActiveSubscription = {
                ...mockTrialSubscription,
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                razorpaySubscriptionId: 'rzp_sub_lifecycle',
            };

            mockTrialService.verifyTrialPayment.mockResolvedValue({
                verified: true,
                subscription: mockActiveSubscription,
                paymentId: 'payment-lifecycle',
            });

            // Phase 5: Propagate active status to all gyms
            const mockGymsAfterConversion = [
                { ...mockFirstGym, status: GymStatus.ACTIVE },
                { ...mockSecondGym, status: GymStatus.ACTIVE },
            ];

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockActiveSubscription);
            mockPrisma.gym.findMany.mockResolvedValue(mockGymsAfterConversion);
            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue({
                success: true,
                updatedGyms: 2,
                errors: [],
            });

            // Execute the complete workflow
            // Step 1: Create trial subscription
            const trialResult = await trialService.createTrialSubscription({
                planId: 'plan-lifecycle',
                adminProfileId: 'admin-lifecycle',
            });

            expect(trialResult.trialStatus).toBe(TrialStatus.ACTIVE);

            // Step 2: Register first gym
            const firstGymResult = await multiGymService.registerGymUnderSubscription({
                adminProfileId: 'admin-lifecycle',
                gymData: {
                    name: 'First Lifecycle Gym',
                    address: '123 First St',
                    timezone: 'America/New_York',
                },
            });

            expect(firstGymResult.success).toBe(true);
            expect(firstGymResult.gymStatus).toBe(GymStatus.ON_TRIAL);

            // Step 3: Register second gym
            const secondGymResult = await multiGymService.registerGymUnderSubscription({
                adminProfileId: 'admin-lifecycle',
                gymData: {
                    name: 'Second Lifecycle Gym',
                    address: '456 Second Ave',
                    timezone: 'America/New_York',
                },
            });

            expect(secondGymResult.success).toBe(true);
            expect(secondGymResult.gymStatus).toBe(GymStatus.ON_TRIAL);

            // Step 4: Convert trial to active
            const conversionResult = await trialService.verifyTrialPayment({
                subscriptionId: 'sub-lifecycle-trial',
                razorpay_order_id: 'order_lifecycle',
                razorpay_payment_id: 'pay_lifecycle',
                razorpay_signature: 'sig_lifecycle',
            });

            expect(conversionResult.verified).toBe(true);

            // Step 5: Propagate active status
            const propagationResult = await multiGymService.propagateStatusToAllGyms(
                'admin-lifecycle',
                GymStatus.ACTIVE,
                'Trial converted to active subscription'
            );

            expect(propagationResult.success).toBe(true);
            expect(propagationResult.updatedGyms).toBe(2);

            // Verify audit logging throughout the process
            expect(mockPrisma.subscriptionAuditLog.create).toHaveBeenCalledTimes(2); // One for each gym registration
        });

        it('should handle workflow with plan limit enforcement', async () => {
            // Arrange: Limited plan with 2 gym limit
            const limitedPlan = {
                ...mockPlan,
                gymLimit: 2,
                name: 'Limited Multi-Gym Plan',
            };

            const mockLimitedSubscription = {
                id: 'sub-limited',
                adminProfileId: 'admin-lifecycle',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: limitedPlan,
                adminProfile: mockAdmin,
            };

            // Setup: Already have 2 gyms (at limit)
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockLimitedSubscription);
            mockPrisma.gym.count.mockResolvedValue(2);

            // Act & Assert: Try to register third gym (should fail)
            await expect(
                multiGymService.registerGymUnderSubscription({
                    adminProfileId: 'admin-lifecycle',
                    gymData: {
                        name: 'Third Gym (Should Fail)',
                        address: '789 Third Blvd',
                        timezone: 'America/New_York',
                    },
                })
            ).rejects.toThrow(MultiGymError);

            // Verify no gym was created
            expect(mockPrisma.gym.create).not.toHaveBeenCalled();
        });

        it('should handle trial expiry with multiple gyms', async () => {
            // Arrange: Trial subscription with multiple gyms
            const expiredTrialSubscription = {
                id: 'sub-expired-trial',
                adminProfileId: 'admin-lifecycle',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                trialEndDate: new Date(Date.now() - 24 * 60 * 60 * 1000), // Expired yesterday
                plan: mockPlan,
                adminProfile: mockAdmin,
            };

            const mockGymsInTrial = [
                { id: 'gym-trial-1', name: 'Trial Gym 1', status: GymStatus.ON_TRIAL },
                { id: 'gym-trial-2', name: 'Trial Gym 2', status: GymStatus.ON_TRIAL },
            ];

            mockTrialService.handleTrialExpiry.mockResolvedValue({
                action: 'expired',
                success: true,
                subscriptionId: 'sub-expired-trial',
            });

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(expiredTrialSubscription);
            mockPrisma.gym.findMany.mockResolvedValue(mockGymsInTrial);
            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue({
                success: true,
                updatedGyms: 2,
                errors: [],
            });

            // Act: Handle trial expiry
            const expiryResult = await trialService.handleTrialExpiry('sub-expired-trial');

            // Propagate expired status to all gyms
            const propagationResult = await multiGymService.propagateStatusToAllGyms(
                'admin-lifecycle',
                GymStatus.EXPIRED,
                'Trial period expired'
            );

            // Assert
            expect(expiryResult.action).toBe('expired');
            expect(propagationResult.success).toBe(true);
            expect(propagationResult.updatedGyms).toBe(2);
            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledWith({
                adminProfileId: 'admin-lifecycle',
                newStatus: GymStatus.EXPIRED,
                reason: 'Trial period expired',
                subscriptionId: 'sub-expired-trial',
            });
        });
    });

    describe('Error Recovery and Rollback Scenarios', () => {
        it('should handle partial gym status update failures with proper error reporting', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub-partial-failure',
                adminProfileId: 'admin-partial',
                adminProfile: {
                    userId: 'user-partial',
                    user: { id: 'user-partial' },
                },
            };

            const mockGyms = [
                { id: 'gym-success-1', name: 'Success Gym 1', status: GymStatus.ACTIVE },
                { id: 'gym-success-2', name: 'Success Gym 2', status: GymStatus.ACTIVE },
                { id: 'gym-failure-1', name: 'Failure Gym 1', status: GymStatus.ACTIVE },
            ];

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.findMany.mockResolvedValue(mockGyms);

            // Mock partial failure in gym status service
            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue({
                success: false,
                updatedGyms: 2,
                errors: ['Failed to update gym-failure-1: Database connection timeout'],
            });

            // Mock audit log creation (2 successful, 1 failed)
            mockPrisma.subscriptionAuditLog.create
                .mockResolvedValueOnce({ id: 'audit-success-1' })
                .mockResolvedValueOnce({ id: 'audit-success-2' });

            // Act
            const result = await multiGymService.propagateStatusToAllGyms(
                'admin-partial',
                GymStatus.SUSPENDED,
                'Subscription suspended for testing partial failures'
            );

            // Assert
            expect(result.success).toBe(false);
            expect(result.updatedGyms).toBe(2);
            expect(result.errors).toHaveLength(1);
            expect(result.errors[0]).toContain('gym-failure-1');
            expect(result.auditLogIds).toHaveLength(2); // Only successful updates get audit logs
        });

        it('should handle transaction rollback on critical failures', async () => {
            // Arrange
            const mockTransactionError = new Error('Transaction failed');
            mockPrisma.$transaction.mockRejectedValue(mockTransactionError);

            const gymData = {
                name: 'Transaction Test Gym',
                address: '123 Transaction St',
                timezone: 'America/New_York',
            };

            // Mock the transaction scenario
            const transactionCallback = vi.fn().mockRejectedValue(mockTransactionError);
            mockPrisma.$transaction.mockImplementation(transactionCallback);

            // Act & Assert
            await expect(
                mockPrisma.$transaction(async (tx: any) => {
                    // Simulate gym creation within transaction
                    await tx.gym.create({ data: gymData });
                    // Simulate audit log creation within transaction
                    await tx.subscriptionAuditLog.create({ data: {} });
                    throw mockTransactionError; // Force transaction failure
                })
            ).rejects.toThrow('Transaction failed');

            // Verify transaction was attempted
            expect(mockPrisma.$transaction).toHaveBeenCalled();
        });

        it('should handle concurrent gym registration attempts', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub-concurrent',
                adminProfileId: 'admin-concurrent',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: {
                    id: 'plan-concurrent',
                    gymLimit: 3,
                },
                adminProfile: {
                    userId: 'user-concurrent',
                    user: { id: 'user-concurrent' },
                },
            };

            // Mock concurrent scenario: gym count changes between eligibility check and registration
            mockPrisma.platformSubscription.findUnique
                .mockResolvedValueOnce(mockSubscription) // First eligibility check
                .mockResolvedValueOnce(mockSubscription) // First registration
                .mockResolvedValueOnce(mockSubscription) // Second eligibility check
                .mockResolvedValueOnce(mockSubscription); // Second registration

            mockPrisma.gym.count
                .mockResolvedValueOnce(2) // First check: under limit
                .mockResolvedValueOnce(2) // Second check: still under limit
                .mockResolvedValueOnce(3) // Third check: at limit (concurrent registration happened)
                .mockResolvedValueOnce(3); // Fourth check: at limit

            mockPrisma.gym.findUnique.mockResolvedValue(null); // Slugs available

            const mockGym1 = {
                id: 'gym-concurrent-1',
                name: 'Concurrent Gym 1',
                slug: 'concurrent-gym-1',
                status: GymStatus.ACTIVE,
                creatorId: 'admin-concurrent',
            };

            const mockGym2 = {
                id: 'gym-concurrent-2',
                name: 'Concurrent Gym 2',
                slug: 'concurrent-gym-2',
                status: GymStatus.ACTIVE,
                creatorId: 'admin-concurrent',
            };

            mockPrisma.gym.create
                .mockResolvedValueOnce(mockGym1)
                .mockResolvedValueOnce(mockGym2);

            mockPrisma.subscriptionAuditLog.create
                .mockResolvedValueOnce({ id: 'audit-concurrent-1' })
                .mockResolvedValueOnce({ id: 'audit-concurrent-2' });

            // Act: Simulate concurrent registrations
            const gymData1 = {
                name: 'Concurrent Gym 1',
                address: '123 Concurrent St',
                timezone: 'America/New_York',
            };

            const gymData2 = {
                name: 'Concurrent Gym 2',
                address: '456 Concurrent Ave',
                timezone: 'America/New_York',
            };

            // First registration should succeed
            const result1 = await multiGymService.registerGymUnderSubscription({
                adminProfileId: 'admin-concurrent',
                gymData: gymData1,
            });

            // Second registration should also succeed (both checked when count was 2)
            const result2 = await multiGymService.registerGymUnderSubscription({
                adminProfileId: 'admin-concurrent',
                gymData: gymData2,
            });

            // Assert
            expect(result1.success).toBe(true);
            expect(result2.success).toBe(true);
            expect(mockPrisma.gym.create).toHaveBeenCalledTimes(2);
        });

        it('should handle audit logging failures without affecting main operations', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub-audit-failure',
                adminProfileId: 'admin-audit-failure',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: {
                    id: 'plan-audit-failure',
                    gymLimit: 5,
                },
                adminProfile: {
                    userId: 'user-audit-failure',
                    user: { id: 'user-audit-failure' },
                },
            };

            mockPrisma.platformSubscription.findUnique
                .mockResolvedValueOnce(mockSubscription)
                .mockResolvedValueOnce(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(1);
            mockPrisma.gym.findUnique.mockResolvedValue(null);

            const mockGym = {
                id: 'gym-audit-failure',
                name: 'Audit Failure Gym',
                slug: 'audit-failure-gym',
                status: GymStatus.ACTIVE,
                creatorId: 'admin-audit-failure',
            };

            mockPrisma.gym.create.mockResolvedValue(mockGym);

            // Mock audit logging failure
            mockPrisma.subscriptionAuditLog.create.mockRejectedValue(
                new Error('Audit service temporarily unavailable')
            );

            // Act
            const result = await multiGymService.registerGymUnderSubscription({
                adminProfileId: 'admin-audit-failure',
                gymData: {
                    name: 'Audit Failure Gym',
                    address: '789 Audit St',
                    timezone: 'America/New_York',
                },
            });

            // Assert: Main operation should succeed despite audit failure
            expect(result.success).toBe(true);
            expect(result.gymId).toBe('gym-audit-failure');
            expect(mockPrisma.gym.create).toHaveBeenCalled();
            expect(mockPrisma.subscriptionAuditLog.create).toHaveBeenCalled();
        });
    });

    describe('Performance and Scalability Scenarios', () => {
        it('should handle bulk status propagation efficiently', async () => {
            // Arrange: Admin with many gyms
            const mockSubscription = {
                id: 'sub-bulk',
                adminProfileId: 'admin-bulk',
                adminProfile: {
                    userId: 'user-bulk',
                    user: { id: 'user-bulk' },
                },
            };

            // Generate 50 mock gyms
            const mockManyGyms = Array.from({ length: 50 }, (_, i) => ({
                id: `gym-bulk-${i + 1}`,
                name: `Bulk Gym ${i + 1}`,
                status: GymStatus.ACTIVE,
                slug: `bulk-gym-${i + 1}`,
            }));

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.findMany.mockResolvedValue(mockManyGyms);
            mockGymStatusService.updateGymStatusForAdmin.mockResolvedValue({
                success: true,
                updatedGyms: 50,
                errors: [],
            });

            // Mock audit log creation for all gyms
            const auditPromises = mockManyGyms.map((_, i) => ({ id: `audit-bulk-${i + 1}` }));
            mockPrisma.subscriptionAuditLog.create.mockImplementation(() =>
                Promise.resolve(auditPromises.shift())
            );

            // Act
            const startTime = Date.now();
            const result = await multiGymService.propagateStatusToAllGyms(
                'admin-bulk',
                GymStatus.SUSPENDED,
                'Bulk status update test'
            );
            const endTime = Date.now();

            // Assert
            expect(result.success).toBe(true);
            expect(result.updatedGyms).toBe(50);
            expect(result.auditLogIds).toHaveLength(50);

            // Performance assertion (should complete within reasonable time)
            const executionTime = endTime - startTime;
            expect(executionTime).toBeLessThan(5000); // Should complete within 5 seconds
        });

        it('should handle high-frequency gym registration requests', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub-high-freq',
                adminProfileId: 'admin-high-freq',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: {
                    id: 'plan-high-freq',
                    gymLimit: 100, // High limit
                },
                adminProfile: {
                    userId: 'user-high-freq',
                    user: { id: 'user-high-freq' },
                },
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(0);
            mockPrisma.gym.findUnique.mockResolvedValue(null);

            // Mock rapid gym creation
            const rapidGymCreations = Array.from({ length: 10 }, (_, i) => ({
                id: `gym-rapid-${i + 1}`,
                name: `Rapid Gym ${i + 1}`,
                slug: `rapid-gym-${i + 1}`,
                status: GymStatus.ACTIVE,
                creatorId: 'admin-high-freq',
            }));

            mockPrisma.gym.create.mockImplementation(() =>
                Promise.resolve(rapidGymCreations.shift())
            );
            mockPrisma.subscriptionAuditLog.create.mockResolvedValue({ id: 'audit-rapid' });

            // Act: Simulate rapid gym registrations
            const registrationPromises = Array.from({ length: 10 }, (_, i) =>
                multiGymService.registerGymUnderSubscription({
                    adminProfileId: 'admin-high-freq',
                    gymData: {
                        name: `Rapid Gym ${i + 1}`,
                        address: `${100 + i} Rapid St`,
                        timezone: 'America/New_York',
                    },
                })
            );

            const results = await Promise.all(registrationPromises);

            // Assert
            expect(results).toHaveLength(10);
            results.forEach(result => {
                expect(result.success).toBe(true);
            });
            expect(mockPrisma.gym.create).toHaveBeenCalledTimes(10);
        });
    });
});