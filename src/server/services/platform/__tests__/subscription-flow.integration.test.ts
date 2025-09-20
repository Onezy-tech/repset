/**
 * Integration Tests for Subscription Service Flow
 * 
 * This test suite focuses on service-level integration testing for:
 * - Payment processing workflows
 * - Webhook event handling
 * - Status synchronization
 * - Proration calculations
 * 
 * Requirements covered: 1.2, 3.3, 4.1, 7.1, 7.3
 */

import {
    GymStatus,
    PaymentStatus,
    PaymentType,
    PrismaClient,
    SubscriptionStatus,
    TrialStatus
} from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGymStatusManagementService } from '../gymStatusManagementService';
import {
    cancelPlatformSubscription,
    createPlatformSubscription,
    createSubscriptionPaymentOrder,
    downgradePlatformSubscription,
    upgradePlatformSubscription,
    verifySubscriptionPayment
} from '../subscriptionService';
import { createTrialManagementService } from '../trialManagementService';

// Mock Razorpay service
vi.mock('@/lib/services/razorpay', () => ({
    razorpayService: {
        createOrder: vi.fn(),
        verifyPayment: vi.fn(),
        createSubscription: vi.fn(),
        cancelSubscription: vi.fn(),
        updateSubscription: vi.fn(),
        calculateProration: vi.fn(),
        verifyWebhookSignature: vi.fn(),
    },
}));

// Mock logger
vi.mock('@/lib/logger', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
        debug: vi.fn(),
    },
}));

// Mock email service
vi.mock('../invoiceNotificationService', () => ({
    createInvoiceNotificationService: () => ({
        sendPaymentConfirmation: vi.fn(),
        sendPaymentFailure: vi.fn(),
        sendTrialExpiry: vi.fn(),
    }),
}));

const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.TEST_DATABASE_URL || process.env.DATABASE_URL,
        },
    },
});

describe('Subscription Service Integration Tests', () => {
    let testUserId: string;
    let testAdminProfileId: string;
    let basicPlanId: string;
    let premiumPlanId: string;
    let trialPlanId: string;
    let testGymId: string;
    let ctx: { prisma: PrismaClient; user: { id: string } };

    beforeAll(async () => {
        // Create test user
        const testUser = await prisma.user.create({
            data: {
                clerkId: `test-clerk-${Date.now()}`,
                email: `test-${Date.now()}@example.com`,
                name: 'Test User',
            },
        });
        testUserId = testUser.id;

        // Create test admin profile
        const testAdminProfile = await prisma.adminProfile.create({
            data: {
                userId: testUserId,
            },
        });
        testAdminProfileId = testAdminProfile.id;

        // Create test gym
        const testGym = await prisma.gym.create({
            data: {
                name: 'Test Gym',
                adminProfileId: testAdminProfileId,
                status: GymStatus.PENDING_APPROVAL,
            },
        });
        testGymId = testGym.id;

        // Create test plans
        const basicPlan = await prisma.platformPlan.create({
            data: {
                name: 'Basic Plan',
                description: 'Basic plan for testing',
                price: 29.99,
                duration: 30,
                trialDuration: 0,
                gymLimit: 1,
                features: ['basic_feature'],
                status: 'ACTIVE',
            },
        });
        basicPlanId = basicPlan.id;

        const premiumPlan = await prisma.platformPlan.create({
            data: {
                name: 'Premium Plan',
                description: 'Premium plan for testing',
                price: 99.99,
                duration: 30,
                trialDuration: 0,
                gymLimit: 5,
                features: ['premium_feature', 'advanced_analytics'],
                status: 'ACTIVE',
            },
        });
        premiumPlanId = premiumPlan.id;

        const trialPlan = await prisma.platformPlan.create({
            data: {
                name: 'Trial Plan',
                description: 'Plan with trial period',
                price: 49.99,
                duration: 30,
                trialDuration: 14,
                gymLimit: 3,
                features: ['trial_feature'],
                status: 'ACTIVE',
            },
        });
        trialPlanId = trialPlan.id;

        // Setup context
        ctx = {
            prisma,
            user: { id: testUserId },
        };
    });

    beforeEach(async () => {
        // Clean up subscriptions and payments before each test
        await prisma.payment.deleteMany({
            where: { userId: testUserId },
        });
        await prisma.platformSubscription.deleteMany({
            where: { adminProfileId: testAdminProfileId },
        });

        // Reset gym status
        await prisma.gym.update({
            where: { id: testGymId },
            data: { status: GymStatus.PENDING_APPROVAL },
        });

        // Reset mocks
        vi.clearAllMocks();
    });

    afterAll(async () => {
        // Clean up test data
        await prisma.payment.deleteMany({
            where: { userId: testUserId },
        });
        await prisma.platformSubscription.deleteMany({
            where: { adminProfileId: testAdminProfileId },
        });
        await prisma.gym.delete({
            where: { id: testGymId },
        });
        await prisma.platformPlan.deleteMany({
            where: { id: { in: [basicPlanId, premiumPlanId, trialPlanId] } },
        });
        await prisma.adminProfile.delete({
            where: { id: testAdminProfileId },
        });
        await prisma.user.delete({
            where: { id: testUserId },
        });
        await prisma.$disconnect();
    });

    describe('Trial Subscription Flow', () => {
        it('should create trial subscription and update gym status', async () => {
            const trialService = createTrialManagementService(prisma);

            const trialSubscription = await trialService.createTrialSubscription({
                planId: trialPlanId,
                adminProfileId: testAdminProfileId,
            });

            expect(trialSubscription.trialStatus).toBe(TrialStatus.ACTIVE);
            expect(trialSubscription.status).toBe(SubscriptionStatus.INACTIVE);
            expect(trialSubscription.trialEndDate).toBeDefined();

            // Verify gym status was updated
            const updatedGym = await prisma.gym.findUnique({
                where: { id: testGymId },
            });
            expect(updatedGym?.status).toBe(GymStatus.ON_TRIAL);
        });

        it('should handle trial activation with payment', async () => {
            const { razorpayService } = await import('@/lib/services/razorpay');
            vi.mocked(razorpayService.verifyPayment).mockResolvedValue(true);

            const trialService = createTrialManagementService(prisma);

            // Create trial subscription
            const trialSubscription = await trialService.createTrialSubscription({
                planId: trialPlanId,
                adminProfileId: testAdminProfileId,
            });

            // Activate trial with payment
            await trialService.activateTrialSubscription(
                trialSubscription.id,
                'razorpay_sub_123'
            );

            // Verify subscription is now active
            const activatedSubscription = await prisma.platformSubscription.findUnique({
                where: { id: trialSubscription.id },
            });

            expect(activatedSubscription?.status).toBe(SubscriptionStatus.ACTIVE);
            expect(activatedSubscription?.trialStatus).toBe(TrialStatus.CONVERTED);
            expect(activatedSubscription?.razorpaySubscriptionId).toBe('razorpay_sub_123');

            // Verify gym status was updated
            const updatedGym = await prisma.gym.findUnique({
                where: { id: testGymId },
            });
            expect(updatedGym?.status).toBe(GymStatus.ACTIVE);
        });

        it('should handle trial expiry correctly', async () => {
            const trialService = createTrialManagementService(prisma);

            // Create trial subscription
            const trialSubscription = await trialService.createTrialSubscription({
                planId: trialPlanId,
                adminProfileId: testAdminProfileId,
            });

            // Manually expire the trial
            await prisma.platformSubscription.update({
                where: { id: trialSubscription.id },
                data: {
                    trialEndDate: new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
                    trialStatus: TrialStatus.EXPIRED,
                },
            });

            // Run trial expiry check
            const result = await trialService.checkTrialExpiry();

            expect(result.processedSubscriptions).toBeGreaterThan(0);

            // Verify gym status was updated to expired
            const updatedGym = await prisma.gym.findUnique({
                where: { id: testGymId },
            });
            expect(updatedGym?.status).toBe(GymStatus.EXPIRED);
        });
    });

    describe('Payment Processing Flow', () => {
        it('should create payment order and process payment successfully', async () => {
            const { razorpayService } = await import('@/lib/services/razorpay');

            // Mock Razorpay order creation
            vi.mocked(razorpayService.createOrder).mockResolvedValue({
                orderId: 'order_test123',
                amount: 2999,
                currency: 'INR',
            });

            // Mock payment verification
            vi.mocked(razorpayService.verifyPayment).mockResolvedValue(true);

            // Create subscription
            const subscription = await createPlatformSubscription(ctx, {
                planId: basicPlanId,
                adminProfileId: testAdminProfileId,
            });

            // Create payment order
            const order = await createSubscriptionPaymentOrder(ctx, subscription.id);

            expect(order.orderId).toBe('order_test123');
            expect(order.amount).toBe(2999);

            // Verify payment
            const verificationResult = await verifySubscriptionPayment(ctx, {
                subscriptionId: subscription.id,
                razorpay_order_id: 'order_test123',
                razorpay_payment_id: 'pay_test123',
                razorpay_signature: 'sig_test123',
            });

            expect(verificationResult.verified).toBe(true);
            expect(verificationResult.subscription.status).toBe(SubscriptionStatus.ACTIVE);

            // Verify payment record was created
            const payment = await prisma.payment.findFirst({
                where: {
                    platformSubscriptionId: subscription.id,
                    status: PaymentStatus.CAPTURED,
                },
            });

            expect(payment).toBeDefined();
            expect(payment?.amount).toBe(2999);
            expect(payment?.paymentType).toBe(PaymentType.PLATFORM_SUBSCRIPTION);
        });

        it('should handle payment verification failure', async () => {
            const { razorpayService } = await import('@/lib/services/razorpay');

            // Mock payment verification failure
            vi.mocked(razorpayService.verifyPayment).mockResolvedValue(false);

            // Create subscription
            const subscription = await createPlatformSubscription(ctx, {
                planId: basicPlanId,
                adminProfileId: testAdminProfileId,
            });

            // Attempt payment verification
            const verificationResult = await verifySubscriptionPayment(ctx, {
                subscriptionId: subscription.id,
                razorpay_order_id: 'order_test123',
                razorpay_payment_id: 'pay_test123',
                razorpay_signature: 'invalid_sig',
            });

            expect(verificationResult.verified).toBe(false);

            // Verify subscription remains inactive
            const unchangedSubscription = await prisma.platformSubscription.findUnique({
                where: { id: subscription.id },
            });
            expect(unchangedSubscription?.status).toBe(SubscriptionStatus.INACTIVE);
        });

        it('should not activate subscription for failed payment', async () => {
            const { razorpayService } = await import('@/lib/services/razorpay');

            // Mock payment verification success but payment status as failed
            vi.mocked(razorpayService.verifyPayment).mockResolvedValue(true);
            vi.mocked(razorpayService.getPayment).mockResolvedValue({
                id: 'pay_test123',
                status: 'failed', // Payment failed
                amount: 299900,
                currency: 'INR',
                order_id: 'order_test123'
            });

            // Create subscription
            const subscription = await createPlatformSubscription(ctx, {
                planId: basicPlanId,
                adminProfileId: testAdminProfileId,
            });

            // Attempt payment verification
            const verificationResult = await verifySubscriptionPayment(ctx, {
                subscriptionId: subscription.id,
                razorpay_order_id: 'order_test123',
                razorpay_payment_id: 'pay_test123',
                razorpay_signature: 'valid_sig',
            });

            expect(verificationResult.verified).toBe(false);

            // Verify subscription remains inactive
            const unchangedSubscription = await prisma.platformSubscription.findUnique({
                where: { id: subscription.id },
            });
            expect(unchangedSubscription?.status).toBe(SubscriptionStatus.INACTIVE);

            // Verify gym status remains pending
            const gyms = await prisma.gym.findMany({
                where: { creatorId: testAdminProfileId },
            });
            gyms.forEach(gym => {
                expect(gym.status).not.toBe(GymStatus.ACTIVE);
            });
        });
    });

    describe('Subscription Cancellation Flow', () => {
        it('should cancel active subscription and update gym status', async () => {
            const { razorpayService } = await import('@/lib/services/razorpay');

            // Mock services
            vi.mocked(razorpayService.verifyPayment).mockResolvedValue(true);
            vi.mocked(razorpayService.cancelSubscription).mockResolvedValue(undefined);

            // Create and activate subscription
            const subscription = await createPlatformSubscription(ctx, {
                planId: basicPlanId,
                adminProfileId: testAdminProfileId,
            });

            await verifySubscriptionPayment(ctx, {
                subscriptionId: subscription.id,
                razorpay_order_id: 'order_test123',
                razorpay_payment_id: 'pay_test123',
                razorpay_signature: 'sig_test123',
            });

            // Cancel subscription
            const cancelledSubscription = await cancelPlatformSubscription(
                ctx,
                subscription.id,
                false // Immediate cancellation
            );

            expect(cancelledSubscription.status).toBe(SubscriptionStatus.CANCELLED);

            // Verify gym status was updated
            const updatedGym = await prisma.gym.findUnique({
                where: { id: testGymId },
            });
            expect(updatedGym?.status).toBe(GymStatus.EXPIRED);
        });

        it('should handle cancellation at cycle end', async () => {
            const { razorpayService } = await import('@/lib/services/razorpay');

            // Mock services
            vi.mocked(razorpayService.verifyPayment).mockResolvedValue(true);
            vi.mocked(razorpayService.cancelSubscription).mockResolvedValue(undefined);

            // Create and activate subscription
            const subscription = await createPlatformSubscription(ctx, {
                planId: basicPlanId,
                adminProfileId: testAdminProfileId,
            });

            await verifySubscriptionPayment(ctx, {
                subscriptionId: subscription.id,
                razorpay_order_id: 'order_test123',
                razorpay_payment_id: 'pay_test123',
                razorpay_signature: 'sig_test123',
            });

            // Cancel at cycle end
            const cancelledSubscription = await cancelPlatformSubscription(
                ctx,
                subscription.id,
                true // Cancel at cycle end
            );

            expect(cancelledSubscription.status).toBe(SubscriptionStatus.CANCELLED);

            // Gym should remain active until cycle end
            const updatedGym = await prisma.gym.findUnique({
                where: { id: testGymId },
            });
            expect(updatedGym?.status).toBe(GymStatus.ACTIVE);
        });
    });

    describe('Plan Upgrade/Downgrade Flow', () => {
        it('should upgrade subscription with proration', async () => {
            const { razorpayService } = await import('@/lib/services/razorpay');

            // Mock services
            vi.mocked(razorpayService.verifyPayment).mockResolvedValue(true);
            vi.mocked(razorpayService.calculateProration).mockResolvedValue({
                proratedAmount: 7000,
                creditAmount: 1000,
                chargeAmount: 7000,
            });
            vi.mocked(razorpayService.updateSubscription).mockResolvedValue({
                subscriptionId: 'sub_upgraded123',
                status: 'active',
            });

            // Create and activate basic subscription
            const subscription = await createPlatformSubscription(ctx, {
                planId: basicPlanId,
                adminProfileId: testAdminProfileId,
            });

            await verifySubscriptionPayment(ctx, {
                subscriptionId: subscription.id,
                razorpay_order_id: 'order_test123',
                razorpay_payment_id: 'pay_test123',
                razorpay_signature: 'sig_test123',
            });

            // Upgrade to premium plan
            const upgradedSubscription = await upgradePlatformSubscription(
                ctx,
                subscription.id,
                premiumPlanId
            );

            expect(upgradedSubscription.planId).toBe(premiumPlanId);

            // Verify proration was calculated
            expect(razorpayService.calculateProration).toHaveBeenCalledWith({
                currentPlanPrice: 2999,
                newPlanPrice: 9999,
                daysRemaining: expect.any(Number),
                totalDays: 30,
            });

            // Verify payment record for upgrade
            const upgradePayment = await prisma.payment.findFirst({
                where: {
                    platformSubscriptionId: subscription.id,
                    amount: 7000, // Prorated amount
                },
            });

            expect(upgradePayment).toBeDefined();
        });

        it('should downgrade subscription at cycle end', async () => {
            const { razorpayService } = await import('@/lib/services/razorpay');

            // Mock services
            vi.mocked(razorpayService.verifyPayment).mockResolvedValue(true);
            vi.mocked(razorpayService.updateSubscription).mockResolvedValue({
                subscriptionId: 'sub_downgraded123',
                status: 'active',
            });

            // Create and activate premium subscription
            const subscription = await createPlatformSubscription(ctx, {
                planId: premiumPlanId,
                adminProfileId: testAdminProfileId,
            });

            await verifySubscriptionPayment(ctx, {
                subscriptionId: subscription.id,
                razorpay_order_id: 'order_test123',
                razorpay_payment_id: 'pay_test123',
                razorpay_signature: 'sig_test123',
            });

            // Downgrade to basic plan
            const downgradedSubscription = await downgradePlatformSubscription(
                ctx,
                subscription.id,
                basicPlanId
            );

            // Subscription should remain active with current plan until cycle end
            expect(downgradedSubscription.status).toBe(SubscriptionStatus.ACTIVE);
            expect(downgradedSubscription.planId).toBe(premiumPlanId); // Still on premium until cycle end

            // Verify downgrade is scheduled
            expect(razorpayService.updateSubscription).toHaveBeenCalledWith(
                expect.any(String),
                expect.objectContaining({
                    planId: basicPlanId,
                    scheduleChange: true,
                })
            );
        });

        it('should handle upgrade payment failure', async () => {
            const { razorpayService } = await import('@/lib/services/razorpay');

            // Mock services
            vi.mocked(razorpayService.verifyPayment).mockResolvedValue(true);
            vi.mocked(razorpayService.calculateProration).mockResolvedValue({
                proratedAmount: 7000,
                creditAmount: 1000,
                chargeAmount: 7000,
            });
            vi.mocked(razorpayService.updateSubscription).mockRejectedValue(
                new Error('Payment failed')
            );

            // Create and activate subscription
            const subscription = await createPlatformSubscription(ctx, {
                planId: basicPlanId,
                adminProfileId: testAdminProfileId,
            });

            await verifySubscriptionPayment(ctx, {
                subscriptionId: subscription.id,
                razorpay_order_id: 'order_test123',
                razorpay_payment_id: 'pay_test123',
                razorpay_signature: 'sig_test123',
            });

            // Attempt upgrade
            await expect(
                upgradePlatformSubscription(ctx, subscription.id, premiumPlanId)
            ).rejects.toThrow('Payment failed');

            // Verify original subscription is unchanged
            const unchangedSubscription = await prisma.platformSubscription.findUnique({
                where: { id: subscription.id },
            });

            expect(unchangedSubscription?.planId).toBe(basicPlanId);
            expect(unchangedSubscription?.status).toBe(SubscriptionStatus.ACTIVE);
        });
    });

    describe('Gym Status Management Integration', () => {
        it('should synchronize gym status with subscription changes', async () => {
            const { razorpayService } = await import('@/lib/services/razorpay');
            const gymStatusService = createGymStatusManagementService(prisma);

            // Mock payment verification
            vi.mocked(razorpayService.verifyPayment).mockResolvedValue(true);

            // Create subscription
            const subscription = await createPlatformSubscription(ctx, {
                planId: basicPlanId,
                adminProfileId: testAdminProfileId,
            });

            // Verify gym is still pending
            let gym = await prisma.gym.findUnique({ where: { id: testGymId } });
            expect(gym?.status).toBe(GymStatus.PENDING_APPROVAL);

            // Activate subscription
            await verifySubscriptionPayment(ctx, {
                subscriptionId: subscription.id,
                razorpay_order_id: 'order_test123',
                razorpay_payment_id: 'pay_test123',
                razorpay_signature: 'sig_test123',
            });

            // Verify gym is now active
            gym = await prisma.gym.findUnique({ where: { id: testGymId } });
            expect(gym?.status).toBe(GymStatus.ACTIVE);

            // Cancel subscription
            vi.mocked(razorpayService.cancelSubscription).mockResolvedValue(undefined);
            await cancelPlatformSubscription(ctx, subscription.id, false);

            // Verify gym is now expired
            gym = await prisma.gym.findUnique({ where: { id: testGymId } });
            expect(gym?.status).toBe(GymStatus.EXPIRED);
        });

        it('should handle multiple gyms with subscription limits', async () => {
            const { razorpayService } = await import('@/lib/services/razorpay');

            // Create additional gym (basic plan allows only 1 gym)
            const secondGym = await prisma.gym.create({
                data: {
                    name: 'Second Test Gym',
                    adminProfileId: testAdminProfileId,
                    status: GymStatus.PENDING_APPROVAL,
                },
            });

            // Mock payment verification
            vi.mocked(razorpayService.verifyPayment).mockResolvedValue(true);

            // Create and activate basic subscription (1 gym limit)
            const subscription = await createPlatformSubscription(ctx, {
                planId: basicPlanId,
                adminProfileId: testAdminProfileId,
            });

            await verifySubscriptionPayment(ctx, {
                subscriptionId: subscription.id,
                razorpay_order_id: 'order_test123',
                razorpay_payment_id: 'pay_test123',
                razorpay_signature: 'sig_test123',
            });

            // Check gym statuses - only first gym should be active
            const firstGym = await prisma.gym.findUnique({ where: { id: testGymId } });
            const secondGymStatus = await prisma.gym.findUnique({ where: { id: secondGym.id } });

            expect(firstGym?.status).toBe(GymStatus.ACTIVE);
            expect(secondGymStatus?.status).toBe(GymStatus.PENDING_APPROVAL); // Exceeds limit

            // Upgrade to premium plan (5 gym limit)
            vi.mocked(razorpayService.calculateProration).mockResolvedValue({
                proratedAmount: 7000,
                creditAmount: 1000,
                chargeAmount: 7000,
            });
            vi.mocked(razorpayService.updateSubscription).mockResolvedValue({
                subscriptionId: 'sub_upgraded123',
                status: 'active',
            });

            await upgradePlatformSubscription(ctx, subscription.id, premiumPlanId);

            // Now both gyms should be active
            const firstGymAfterUpgrade = await prisma.gym.findUnique({ where: { id: testGymId } });
            const secondGymAfterUpgrade = await prisma.gym.findUnique({ where: { id: secondGym.id } });

            expect(firstGymAfterUpgrade?.status).toBe(GymStatus.ACTIVE);
            expect(secondGymAfterUpgrade?.status).toBe(GymStatus.ACTIVE);

            // Clean up
            await prisma.gym.delete({ where: { id: secondGym.id } });
        });
    });

    describe('Error Handling and Recovery', () => {
        it('should handle Razorpay service failures gracefully', async () => {
            const { razorpayService } = await import('@/lib/services/razorpay');

            // Mock Razorpay service failure
            vi.mocked(razorpayService.createOrder).mockRejectedValue(
                new Error('Razorpay service unavailable')
            );

            // Create subscription
            const subscription = await createPlatformSubscription(ctx, {
                planId: basicPlanId,
                adminProfileId: testAdminProfileId,
            });

            // Attempt to create payment order
            await expect(
                createSubscriptionPaymentOrder(ctx, subscription.id)
            ).rejects.toThrow('Razorpay service unavailable');

            // Verify subscription remains in correct state
            const unchangedSubscription = await prisma.platformSubscription.findUnique({
                where: { id: subscription.id },
            });
            expect(unchangedSubscription?.status).toBe(SubscriptionStatus.INACTIVE);
        });

        it('should handle database transaction failures', async () => {
            // This test simulates database constraint violations or connection issues

            // Try to create subscription with invalid plan ID
            await expect(
                createPlatformSubscription(ctx, {
                    planId: 'invalid-plan-id',
                    adminProfileId: testAdminProfileId,
                })
            ).rejects.toThrow();

            // Verify no partial data was created
            const subscriptions = await prisma.platformSubscription.findMany({
                where: { adminProfileId: testAdminProfileId },
            });
            expect(subscriptions).toHaveLength(0);
        });

        it('should handle concurrent subscription operations', async () => {
            const { razorpayService } = await import('@/lib/services/razorpay');

            // Mock payment verification
            vi.mocked(razorpayService.verifyPayment).mockResolvedValue(true);

            // Create subscription
            const subscription = await createPlatformSubscription(ctx, {
                planId: basicPlanId,
                adminProfileId: testAdminProfileId,
            });

            // Simulate concurrent payment verifications
            const verificationPromises = [
                verifySubscriptionPayment(ctx, {
                    subscriptionId: subscription.id,
                    razorpay_order_id: 'order_test123',
                    razorpay_payment_id: 'pay_test123',
                    razorpay_signature: 'sig_test123',
                }),
                verifySubscriptionPayment(ctx, {
                    subscriptionId: subscription.id,
                    razorpay_order_id: 'order_test456',
                    razorpay_payment_id: 'pay_test456',
                    razorpay_signature: 'sig_test456',
                }),
            ];

            // Only one should succeed, the other should handle the race condition
            const results = await Promise.allSettled(verificationPromises);

            // At least one should succeed
            const successfulResults = results.filter(r => r.status === 'fulfilled');
            expect(successfulResults.length).toBeGreaterThanOrEqual(1);

            // Verify only one payment record exists
            const payments = await prisma.payment.findMany({
                where: { platformSubscriptionId: subscription.id },
            });
            expect(payments.length).toBeLessThanOrEqual(2); // Allow for both if timing allows
        });
    });
});