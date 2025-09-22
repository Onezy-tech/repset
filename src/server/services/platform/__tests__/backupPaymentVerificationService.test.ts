/**
 * Backup Payment Verification Service Tests
 * Tests the backup verification process when webhooks fail
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { backupPaymentVerificationService } from '../backupPaymentVerificationService';

// Mock dependencies
vi.mock('../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn()
    }
}));

vi.mock('../../../../db', () => ({
    prisma: {
        payment: {
            findFirst: vi.fn(),
            create: vi.fn()
        },
        platformSubscription: {
            findFirst: vi.fn(),
            update: vi.fn()
        }
    }
}));

vi.mock('../../../../lib/services/razorpay', () => ({
    razorpayService: {
        getPayment: vi.fn(),
        getSubscription: vi.fn(),
        getSubscriptionPayments: vi.fn()
    }
}));

describe('BackupPaymentVerificationService', () => {
    const mockPaymentContext = {
        paymentId: 'pay_test123',
        orderId: 'order_test123',
        subscriptionId: 'sub_test123',
        expectedAmount: 100,
        userId: 'user_test123',
        platformSubscriptionId: 'platform_sub_123'
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('verifyPaymentStatus', () => {
        it('should return webhook verification if payment already exists', async () => {
            const { prisma } = await import('../../../../db');

            // Mock existing payment
            (prisma.payment.findFirst as any).mockResolvedValue({
                id: 'payment_123',
                status: 'CAPTURED',
                providerPaymentId: 'pay_test123'
            });

            const result = await backupPaymentVerificationService.verifyPaymentStatus(mockPaymentContext);

            expect(result.success).toBe(true);
            expect(result.verificationMethod).toBe('webhook');
            expect(result.paymentStatus).toBe('CAPTURED');
        });

        it('should perform backup verification when payment not found locally', async () => {
            const { prisma } = await import('../../../../db');
            const { razorpayService } = await import('../../../../lib/services/razorpay');

            // Mock no existing payment
            (prisma.payment.findFirst as any).mockResolvedValue(null);

            // Mock successful Razorpay API call
            (razorpayService.getPayment as any).mockResolvedValue({
                success: true,
                payment: {
                    id: 'pay_test123',
                    amount: 10000, // 100 rupees in paise
                    status: 'captured',
                    order_id: 'order_test123',
                    subscription_id: 'sub_test123',
                    method: 'card'
                }
            });

            // Mock payment creation
            (prisma.payment.create as any).mockResolvedValue({
                id: 'payment_123',
                amount: 100,
                status: 'CAPTURED'
            });

            const result = await backupPaymentVerificationService.verifyPaymentStatus(mockPaymentContext);

            expect(result.success).toBe(true);
            expect(result.verificationMethod).toBe('backup_api');
            expect(result.paymentStatus).toBe('captured');
            expect(razorpayService.getPayment).toHaveBeenCalledWith('pay_test123');
        });

        it('should fail verification for amount mismatch', async () => {
            const { prisma } = await import('../../../../db');
            const { razorpayService } = await import('../../../../lib/services/razorpay');

            // Mock no existing payment
            (prisma.payment.findFirst as any).mockResolvedValue(null);

            // Mock Razorpay API call with wrong amount
            (razorpayService.getPayment as any).mockResolvedValue({
                success: true,
                payment: {
                    id: 'pay_test123',
                    amount: 20000, // 200 rupees in paise (expected 100)
                    status: 'captured',
                    order_id: 'order_test123',
                    subscription_id: 'sub_test123'
                }
            });

            const result = await backupPaymentVerificationService.verifyPaymentStatus(mockPaymentContext);

            expect(result.success).toBe(false);
            expect(result.error).toBe('Payment amount mismatch');
            expect(result.verificationMethod).toBe('backup_api');
        });

        it('should handle Razorpay API failures gracefully', async () => {
            const { prisma } = await import('../../../../db');
            const { razorpayService } = await import('../../../../lib/services/razorpay');

            // Mock no existing payment
            (prisma.payment.findFirst as any).mockResolvedValue(null);

            // Mock Razorpay API failure
            (razorpayService.getPayment as any).mockResolvedValue({
                success: false,
                payment: null
            });

            const result = await backupPaymentVerificationService.verifyPaymentStatus(mockPaymentContext);

            expect(result.success).toBe(false);
            expect(result.error).toBe('Payment not found in Razorpay');
            expect(result.verificationMethod).toBe('backup_api');
        });
    });

    describe('verifySubscriptionPayment', () => {
        it('should verify subscription payment successfully', async () => {
            const { razorpayService } = await import('../../../../lib/services/razorpay');

            // Mock successful subscription fetch
            (razorpayService.getSubscription as any).mockResolvedValue({
                success: true,
                subscription: {
                    id: 'sub_test123',
                    status: 'active',
                    plan_id: 'plan_test123'
                }
            });

            // Mock successful payments fetch
            (razorpayService.getSubscriptionPayments as any).mockResolvedValue({
                success: true,
                payments: [{
                    id: 'pay_test123',
                    status: 'captured',
                    amount: 10000
                }]
            });

            const result = await backupPaymentVerificationService.verifySubscriptionPayment('sub_test123');

            expect(result.success).toBe(true);
            expect(result.subscriptionStatus).toBe('active');
            expect(result.paymentStatus).toBe('captured');
            expect(result.verificationMethod).toBe('backup_api');
        });

        it('should handle subscription not found', async () => {
            const { razorpayService } = await import('../../../../lib/services/razorpay');

            // Mock subscription not found
            (razorpayService.getSubscription as any).mockResolvedValue({
                success: false,
                subscription: null
            });

            const result = await backupPaymentVerificationService.verifySubscriptionPayment('sub_test123');

            expect(result.success).toBe(false);
            expect(result.error).toBe('Subscription not found');
            expect(result.verificationMethod).toBe('backup_api');
        });
    });

    describe('getVerificationStatus', () => {
        it('should return verification status for existing payment', async () => {
            const { prisma } = await import('../../../../db');

            // Mock existing payment with metadata
            (prisma.payment.findFirst as any).mockResolvedValue({
                id: 'payment_123',
                providerPaymentId: 'pay_test123',
                updatedAt: new Date(),
                metadata: {
                    verificationMethod: 'backup_api'
                }
            });

            const status = await backupPaymentVerificationService.getVerificationStatus('pay_test123');

            expect(status.isVerified).toBe(true);
            expect(status.verificationMethod).toBe('backup_api');
            expect(status.verificationCount).toBe(1);
        });

        it('should return unverified status for non-existent payment', async () => {
            const { prisma } = await import('../../../../db');

            // Mock no payment found
            (prisma.payment.findFirst as any).mockResolvedValue(null);

            const status = await backupPaymentVerificationService.getVerificationStatus('pay_test123');

            expect(status.isVerified).toBe(false);
            expect(status.verificationCount).toBe(0);
        });
    });
});