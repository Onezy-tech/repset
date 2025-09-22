/**
 * Unit tests for Enhanced Trial Management Service
 * Tests requirements 1.1, 1.2, 1.3, 1.4 implementation
 */

import { GymStatus, PaymentStatus, PlanScope, PrismaClient, SubscriptionStatus, TrialStatus } from '@prisma/client';
import { TRPCError } from '@trpc/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EnhancedTrialManagementService } from '../enhancedTrialManagementService';

// Mock dependencies
vi.mock('../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
    },
}));

vi.mock('../../../lib/services/razorpay', () => ({
    razorpayService: {
        rupeesToPaise: vi.fn((amount) => amount * 100),
        paiseToRupees: vi.fn((amount) => amount / 100),
        generateReceiptId: vi.fn((prefix) => `${prefix}_${Date.now()}`),
        createOrder: vi.fn(),
        verifyPayment: vi.fn(),
        getPayment: vi.fn(),
        createPlan: vi.fn(),
        createSubscription: vi.fn(),
    },
}));

vi.mock('../gymStatusManagementService', () => ({
    createGymStatusManagementService: vi.fn(() => ({
        updateGymStatusForAdmin: vi.fn(),
    })),
}));

vi.mock('../email/emailNotificationService', () => ({
    getEmailNotificationService: vi.fn(() => ({
        sendRawEmail: vi.fn(),
    })),
}));

describe('EnhancedTrialManagementService', () => {
    let service: EnhancedTrialManagementService;
    let mockPrisma: any;
    let mockRazorpay: any;
    let mockGymStatusService: any;
    let mockEmailService: any;

    beforeEach(() => {
        // Reset all mocks
        vi.clearAllMocks();

        // Create mock Prisma client
        mockPrisma = {
            platformSubscription: {
                findUnique: vi.fn(),
                create: vi.fn(),
                update: vi.fn(),
            },
            platformPlan: {
                findUnique: vi.fn(),
                update: vi.fn(),
            },
            payment: {
                create: vi.fn(),
            },
            gym: {
                count: vi.fn(),
            },
        };

        // Get mocked services
        const { razorpayService } = require('../../../lib/services/razorpay');
        const { createGymStatusManagementService } = require('../gymStatusManagementService');

        // Mock email service since it may not exist
        const mockEmailService = {
            sendTrialExpiryNotification: vi.fn().mockResolvedValue(true),
            sendTrialExpiryWarning: vi.fn().mockResolvedValue(true),
        };

        mockRazorpay = razorpayService;
        mockGymStatusService = createGymStatusManagementService(mockPrisma as PrismaClient);
        mockEmailService = mockEmailService;

        service = new EnhancedTrialManagementService(mockPrisma as PrismaClient);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('createTrialSubscription', () => {
        const mockPlan = {
            id: 'plan_1',
            name: 'Basic Plan',
            price: { toNumber: () => 999 },
            trialDuration: 7,
            gymLimit: 3,
        };

        const mockInput = {
            planId: 'plan_1',
            adminProfileId: 'admin_1',
        };

        it('should create trial subscription with ACTIVE status (Requirement 1.1)', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);
            mockPrisma.platformPlan.findUnique.mockResolvedValue(mockPlan);

            const mockSubscription = {
                id: 'sub_1',
                ...mockInput,
                startDate: new Date(),
                trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: mockPlan,
            };

            mockPrisma.platformSubscription.create.mockResolvedValue(mockSubscription);

            // Act
            const result = await service.createTrialSubscription(mockInput);

            // Assert
            expect(mockPrisma.platformSubscription.create).toHaveBeenCalledWith({
                data: {
                    planId: mockInput.planId,
                    adminProfileId: mockInput.adminProfileId,
                    startDate: expect.any(Date),
                    trialEndDate: expect.any(Date),
                    status: SubscriptionStatus.ACTIVE, // Requirement 1.1
                    trialStatus: TrialStatus.ACTIVE,
                },
                include: { plan: true },
            });

            expect(result.status).toBe(SubscriptionStatus.ACTIVE);
            expect(result.trialStatus).toBe(TrialStatus.ACTIVE);
        });

        it('should set gym status to ON_TRIAL (Requirement 1.2)', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);
            mockPrisma.platformPlan.findUnique.mockResolvedValue(mockPlan);

            const mockSubscription = {
                id: 'sub_1',
                ...mockInput,
                startDate: new Date(),
                trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: mockPlan,
            };

            mockPrisma.platformSubscription.create.mockResolvedValue(mockSubscription);

            // Act
            await service.createTrialSubscription(mockInput);

            // Assert
            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledWith({
                adminProfileId: mockInput.adminProfileId,
                newStatus: GymStatus.ON_TRIAL, // Requirement 1.2
                reason: 'Trial subscription started',
                subscriptionId: 'sub_1',
            });
        });

        it('should set trialEndDate based on plan trialDuration (Requirement 1.2)', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);
            mockPrisma.platformPlan.findUnique.mockResolvedValue(mockPlan);

            const mockSubscription = {
                id: 'sub_1',
                ...mockInput,
                startDate: new Date(),
                trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: mockPlan,
            };

            mockPrisma.platformSubscription.create.mockResolvedValue(mockSubscription);

            // Act
            const result = await service.createTrialSubscription(mockInput);

            // Assert
            const expectedTrialEnd = new Date();
            expectedTrialEnd.setDate(expectedTrialEnd.getDate() + mockPlan.trialDuration);

            expect(result.trialEndDate).toBeInstanceOf(Date);
            // Allow for small time differences in test execution
            expect(Math.abs(result.trialEndDate.getTime() - expectedTrialEnd.getTime())).toBeLessThan(5000);
        });

        it('should return existing subscription if admin already has active subscription (Requirement 1.4)', async () => {
            // Arrange
            const existingSubscription = {
                id: 'existing_sub',
                planId: 'plan_1',
                adminProfileId: 'admin_1',
                startDate: new Date(),
                trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                plan: mockPlan,
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(existingSubscription);

            // Act
            const result = await service.createTrialSubscription(mockInput);

            // Assert - Should return existing subscription for inheritance (Requirement 1.4)
            expect(result.id).toBe('existing_sub');
            expect(result.status).toBe(SubscriptionStatus.ACTIVE);
            expect(result.trialStatus).toBe(TrialStatus.CONVERTED);
            expect(mockPrisma.platformSubscription.create).not.toHaveBeenCalled();
        });

        it('should throw error if plan not found', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);
            mockPrisma.platformPlan.findUnique.mockResolvedValue(null);

            // Act & Assert
            await expect(service.createTrialSubscription(mockInput)).rejects.toThrow(TRPCError);
        });

        it('should throw error if plan has no trial duration', async () => {
            // Arrange
            const planWithoutTrial = { ...mockPlan, trialDuration: 0 };
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);
            mockPrisma.platformPlan.findUnique.mockResolvedValue(planWithoutTrial);

            // Act & Assert
            await expect(service.createTrialSubscription(mockInput)).rejects.toThrow(TRPCError);
        });
    });

    describe('createTrialPaymentOrder', () => {
        const mockSubscription = {
            id: 'sub_1',
            planId: 'plan_1',
            adminProfileId: 'admin_1',
            trialStatus: TrialStatus.ACTIVE,
            plan: {
                id: 'plan_1',
                price: { toNumber: () => 999 },
            },
        };

        it('should create payment order for active trial (Requirement 1.3)', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockRazorpay.createOrder.mockResolvedValue({
                id: 'order_123',
                amount: 99900,
                currency: 'INR',
            });

            // Act
            const result = await service.createTrialPaymentOrder('sub_1');

            // Assert
            expect(mockRazorpay.createOrder).toHaveBeenCalledWith({
                amount: 99900,
                currency: 'INR',
                receipt: expect.stringContaining('trial_'),
                notes: {
                    subscription_id: 'sub_1',
                    plan_id: 'plan_1',
                    admin_profile_id: 'admin_1',
                    conversion_type: 'early_trial_conversion',
                },
            });

            expect(result).toEqual({
                orderId: 'order_123',
                amount: 99900,
                currency: 'INR',
                subscriptionId: 'sub_1',
            });
        });

        it('should throw error if trial is not active', async () => {
            // Arrange
            const inactiveTrialSubscription = {
                ...mockSubscription,
                trialStatus: TrialStatus.EXPIRED,
            };
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(inactiveTrialSubscription);

            // Act & Assert
            await expect(service.createTrialPaymentOrder('sub_1')).rejects.toThrow(TRPCError);
        });

        it('should throw error if subscription not found', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);

            // Act & Assert
            await expect(service.createTrialPaymentOrder('sub_1')).rejects.toThrow(TRPCError);
        });
    });

    describe('verifyTrialPayment', () => {
        const mockInput = {
            subscriptionId: 'sub_1',
            razorpay_order_id: 'order_123',
            razorpay_payment_id: 'pay_123',
            razorpay_signature: 'sig_123',
        };

        const mockSubscription = {
            id: 'sub_1',
            planId: 'plan_1',
            adminProfileId: 'admin_1',
            trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            adminProfile: {
                userId: 'user_1',
                user: { id: 'user_1', email: 'test@example.com' },
            },
            plan: {
                id: 'plan_1',
                name: 'Basic Plan',
                price: { toNumber: () => 999 },
                razorpayPlanId: 'rz_plan_1',
            },
        };

        it('should verify payment and convert trial to active (Requirement 2.2)', async () => {
            // Arrange
            mockRazorpay.verifyPayment.mockResolvedValue(true);
            mockRazorpay.getPayment.mockResolvedValue({ amount: 99900 });
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.payment.create.mockResolvedValue({ id: 'payment_1' });

            const updatedSubscription = {
                ...mockSubscription,
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                razorpaySubscriptionId: 'rz_sub_1',
            };
            mockPrisma.platformSubscription.update.mockResolvedValue(updatedSubscription);

            mockRazorpay.createSubscription.mockResolvedValue({ id: 'rz_sub_1' });

            // Act
            const result = await service.verifyTrialPayment(mockInput);

            // Assert
            expect(mockRazorpay.verifyPayment).toHaveBeenCalledWith({
                razorpay_order_id: mockInput.razorpay_order_id,
                razorpay_payment_id: mockInput.razorpay_payment_id,
                razorpay_signature: mockInput.razorpay_signature,
            });

            expect(mockPrisma.payment.create).toHaveBeenCalledWith({
                data: {
                    userId: 'user_1',
                    platformSubscriptionId: 'sub_1',
                    planScope: PlanScope.PLATFORM,
                    amount: 999,
                    currency: 'INR',
                    providerOrderId: mockInput.razorpay_order_id,
                    providerPaymentId: mockInput.razorpay_payment_id,
                    providerSignature: mockInput.razorpay_signature,
                    status: PaymentStatus.CAPTURED,
                },
            });

            expect(mockPrisma.platformSubscription.update).toHaveBeenCalledWith({
                where: { id: 'sub_1' },
                data: {
                    status: SubscriptionStatus.ACTIVE, // Requirement 2.2
                    trialStatus: TrialStatus.CONVERTED,
                    razorpaySubscriptionId: 'rz_sub_1',
                },
                include: { plan: true },
            });

            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledWith({
                adminProfileId: 'admin_1',
                newStatus: GymStatus.ACTIVE,
                reason: 'Trial converted to active subscription via early payment',
                subscriptionId: 'sub_1',
            });

            expect(result.verified).toBe(true);
            expect(result.subscription?.status).toBe(SubscriptionStatus.ACTIVE);
        });

        it('should create Razorpay subscription with start date after trial ends (Requirement 2.2)', async () => {
            // Arrange
            mockRazorpay.verifyPayment.mockResolvedValue(true);
            mockRazorpay.getPayment.mockResolvedValue({ amount: 99900 });
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.payment.create.mockResolvedValue({ id: 'payment_1' });

            const updatedSubscription = {
                ...mockSubscription,
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
            };
            mockPrisma.platformSubscription.update.mockResolvedValue(updatedSubscription);

            mockRazorpay.createSubscription.mockResolvedValue({ id: 'rz_sub_1' });

            // Act
            await service.verifyTrialPayment(mockInput);

            // Assert
            expect(mockRazorpay.createSubscription).toHaveBeenCalledWith({
                plan_id: 'rz_plan_1',
                customer_notify: true,
                total_count: 12,
                start_at: Math.floor(mockSubscription.trialEndDate.getTime() / 1000), // Start after trial
                notes: {
                    platform_subscription_id: 'sub_1',
                    admin_profile_id: 'admin_1',
                    conversion_type: 'early_trial_conversion',
                },
            });
        });

        it('should return false for invalid payment signature', async () => {
            // Arrange
            mockRazorpay.verifyPayment.mockResolvedValue(false);

            // Act
            const result = await service.verifyTrialPayment(mockInput);

            // Assert
            expect(result.verified).toBe(false);
        });

        it('should return false for failed payment status', async () => {
            // Arrange
            mockRazorpay.verifyPayment.mockResolvedValue(true);
            mockRazorpay.getPayment.mockResolvedValue({
                id: 'pay_test123',
                status: 'failed', // Payment failed
                amount: 99900,
                currency: 'INR'
            });
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

            // Act
            const result = await service.verifyTrialPayment(mockInput);

            // Assert
            expect(result.verified).toBe(false);
            expect(mockPrisma.payment.create).not.toHaveBeenCalled();
            expect(mockPrisma.platformSubscription.update).not.toHaveBeenCalled();
        });
    });

    describe('handleTrialExpiry', () => {
        const mockSubscription = {
            id: 'sub_1',
            adminProfileId: 'admin_1',
            plan: { name: 'Basic Plan' },
            adminProfile: {
                user: { email: 'test@example.com', name: 'Test User' },
            },
        };

        it('should set subscription and gym status to expired (Requirement 2.3)', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.platformSubscription.update.mockResolvedValue(mockSubscription);

            // Act
            const result = await service.handleTrialExpiry('sub_1');

            // Assert
            expect(mockPrisma.platformSubscription.update).toHaveBeenCalledWith({
                where: { id: 'sub_1' },
                data: {
                    trialStatus: TrialStatus.EXPIRED,
                    status: SubscriptionStatus.EXPIRED, // Requirement 2.3
                },
            });

            expect(mockGymStatusService.updateGymStatusForAdmin).toHaveBeenCalledWith({
                adminProfileId: 'admin_1',
                newStatus: GymStatus.EXPIRED, // Requirement 2.3
                reason: 'Trial period expired without payment',
                subscriptionId: 'sub_1',
            });

            expect(result.success).toBe(true);
            expect(result.action).toBe('expired');
        });

        it('should send trial expired notification', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.platformSubscription.update.mockResolvedValue(mockSubscription);

            // Act
            await service.handleTrialExpiry('sub_1');

            // Assert
            expect(mockEmailService.sendRawEmail).toHaveBeenCalledWith({
                to: 'test@example.com',
                subject: 'Your Basic Plan trial has expired',
                html: expect.stringContaining('Test User'),
                text: expect.stringContaining('Test User'),
            });
        });
    });

    describe('checkMultiGymEligibility', () => {
        it('should return eligibility for user with active subscription (Requirement 1.4)', async () => {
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
            const result = await service.checkMultiGymEligibility('admin_1');

            // Assert
            expect(result.canRegisterGym).toBe(true);
            expect(result.hasActiveSubscription).toBe(true);
            expect(result.currentGymCount).toBe(2);
            expect(result.gymLimit).toBe(5);
            expect(result.planName).toBe('Multi-Gym Plan');
            expect(result.subscriptionStatus).toBe(SubscriptionStatus.ACTIVE);
        });

        it('should return eligibility for user with active trial (Requirement 1.4)', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.ACTIVE,
                plan: {
                    name: 'Multi-Gym Plan',
                    gymLimit: 3,
                },
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
            mockPrisma.gym.count.mockResolvedValue(1);

            // Act
            const result = await service.checkMultiGymEligibility('admin_1');

            // Assert
            expect(result.canRegisterGym).toBe(true);
            expect(result.hasActiveSubscription).toBe(true);
            expect(result.trialStatus).toBe(TrialStatus.ACTIVE);
        });

        it('should return ineligible for user without subscription', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);

            // Act
            const result = await service.checkMultiGymEligibility('admin_1');

            // Assert
            expect(result.canRegisterGym).toBe(false);
            expect(result.hasActiveSubscription).toBe(false);
            expect(result.reason).toBe('No active subscription found');
        });

        it('should return ineligible for inactive subscription', async () => {
            // Arrange
            const mockSubscription = {
                id: 'sub_1',
                status: SubscriptionStatus.EXPIRED,
                trialStatus: TrialStatus.EXPIRED,
                plan: {
                    name: 'Basic Plan',
                    gymLimit: 1,
                },
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

            // Act
            const result = await service.checkMultiGymEligibility('admin_1');

            // Assert
            expect(result.canRegisterGym).toBe(false);
            expect(result.hasActiveSubscription).toBe(false);
            expect(result.reason).toBe('Subscription is not active or in trial period');
        });
    });

    describe('getTrialStatus', () => {
        it('should return trial status for active trial', async () => {
            // Arrange
            const trialEndDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000); // 5 days from now
            const mockSubscription = {
                id: 'sub_1',
                trialEndDate,
                trialStatus: TrialStatus.ACTIVE,
                plan: { name: 'Basic Plan' },
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

            // Act
            const result = await service.getTrialStatus('admin_1');

            // Assert
            expect(result.hasActiveTrial).toBe(true);
            expect(result.trialEndDate).toEqual(trialEndDate);
            expect(result.daysRemaining).toBe(5);
            expect(result.trialStatus).toBe(TrialStatus.ACTIVE);
            expect(result.planName).toBe('Basic Plan');
        });

        it('should return no active trial for user without subscription', async () => {
            // Arrange
            mockPrisma.platformSubscription.findUnique.mockResolvedValue(null);

            // Act
            const result = await service.getTrialStatus('admin_1');

            // Assert
            expect(result.hasActiveTrial).toBe(false);
        });
    });
});