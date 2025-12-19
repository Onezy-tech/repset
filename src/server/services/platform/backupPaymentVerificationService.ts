/**
 * Backup Payment Verification Service
 * Implements backup verification process when webhooks fail
 * Requirements: 10.1 - Backup verification process if webhook fails
 */

import { logger } from "@/lib/logger";
import { prisma } from "../../../db";
import { razorpayService } from "../../../lib/services/razorpay";
import { DEFAULT_RETRY_OPTIONS, withRetry } from "../../../lib/utils/retry";

export interface BackupVerificationResult {
    success: boolean;
    paymentStatus: string;
    subscriptionStatus?: string;
    error?: string;
    verificationMethod: 'webhook' | 'backup_api' | 'manual';
}

export interface PaymentVerificationContext {
    paymentId: string;
    orderId?: string;
    subscriptionId?: string;
    expectedAmount: number;
    userId: string;
    platformSubscriptionId?: string;
}

/**
 * Backup Payment Verification Service Class
 * Provides fallback verification when webhooks fail or are delayed
 */
export class BackupPaymentVerificationService {
    private readonly VERIFICATION_TIMEOUT_MS = 30000; // 30 seconds
    private readonly MAX_VERIFICATION_ATTEMPTS = 3;

    /**
     * Verify payment status using Razorpay API as backup
     * Called when webhook processing fails or is delayed
     */
    async verifyPaymentStatus(context: PaymentVerificationContext): Promise<BackupVerificationResult> {
        try {
            logger.info("Starting backup payment verification", {
                paymentId: context.paymentId,
                orderId: context.orderId,
                subscriptionId: context.subscriptionId
            });

            // First, check if we already have the payment recorded from webhook
            const existingPayment = await this.checkExistingPayment(context.paymentId);
            if (existingPayment) {
                logger.info("Payment already verified via webhook", {
                    paymentId: context.paymentId,
                    status: existingPayment.status
                });

                return {
                    success: true,
                    paymentStatus: existingPayment.status,
                    verificationMethod: 'webhook'
                };
            }

            // Perform backup verification using Razorpay API
            const verificationResult = await this.performBackupVerification(context);

            // If verification succeeds, process the payment
            if (verificationResult.success && verificationResult.paymentStatus === 'captured') {
                await this.processVerifiedPayment(context, verificationResult);
            }

            return verificationResult;

        } catch (error) {
            logger.error("Backup payment verification failed", {
                error: error instanceof Error ? error.message : error,
                paymentId: context.paymentId
            });

            return {
                success: false,
                paymentStatus: 'unknown',
                error: error instanceof Error ? error.message : String(error),
                verificationMethod: 'backup_api'
            };
        }
    }

    /**
     * Verify subscription payment status for recurring payments
     */
    async verifySubscriptionPayment(
        subscriptionId: string,
        expectedPaymentId?: string
    ): Promise<BackupVerificationResult> {
        try {
            logger.info("Starting backup subscription payment verification", {
                subscriptionId,
                expectedPaymentId
            });

            // Get subscription details from Razorpay
            const subscriptionResult = await withRetry(
                () => razorpayService.getSubscription(subscriptionId),
                DEFAULT_RETRY_OPTIONS.razorpayApi,
                'get-subscription-for-verification'
            );

            if (!subscriptionResult.success || !subscriptionResult.subscription) {
                return {
                    success: false,
                    paymentStatus: 'unknown',
                    error: 'Subscription not found',
                    verificationMethod: 'backup_api'
                };
            }

            const subscription = subscriptionResult.subscription;

            // Check subscription status
            const subscriptionStatus = subscription.status;

            // If we have an expected payment ID, verify it specifically
            if (expectedPaymentId) {
                const paymentResult = await withRetry(
                    () => razorpayService.getPayment(expectedPaymentId),
                    DEFAULT_RETRY_OPTIONS.razorpayApi,
                    'get-payment-for-verification'
                );

                if (paymentResult.success && paymentResult.payment) {
                    return {
                        success: true,
                        paymentStatus: paymentResult.payment.status,
                        subscriptionStatus,
                        verificationMethod: 'backup_api'
                    };
                }
            }

            // Get recent payments for this subscription
            const paymentsResult = await withRetry(
                () => razorpayService.getSubscriptionPayments(subscriptionId, { count: 5 }),
                DEFAULT_RETRY_OPTIONS.razorpayApi,
                'get-subscription-payments'
            );

            if (paymentsResult.success && paymentsResult.payments && Array.isArray(paymentsResult.payments) && paymentsResult.payments.length > 0) {
                const latestPayment = paymentsResult.payments[0];

                return {
                    success: true,
                    paymentStatus: latestPayment.status,
                    subscriptionStatus,
                    verificationMethod: 'backup_api'
                };
            }

            return {
                success: true,
                paymentStatus: 'pending',
                subscriptionStatus,
                verificationMethod: 'backup_api'
            };

        } catch (error) {
            logger.error("Backup subscription payment verification failed", {
                error: error instanceof Error ? error.message : error,
                subscriptionId,
                expectedPaymentId
            });

            return {
                success: false,
                paymentStatus: 'unknown',
                error: error instanceof Error ? error.message : String(error),
                verificationMethod: 'backup_api'
            };
        }
    }

    /**
     * Schedule delayed verification for payments that might be processed later
     */
    async scheduleDelayedVerification(
        context: PaymentVerificationContext,
        delayMs: number = 60000 // 1 minute default
    ): Promise<void> {
        try {
            logger.info("Scheduling delayed payment verification", {
                paymentId: context.paymentId,
                delayMs
            });

            // In a production system, you might use a job queue like Bull or Agenda
            // For now, we'll use a simple setTimeout approach
            setTimeout(async () => {
                try {
                    const result = await this.verifyPaymentStatus(context);

                    if (!result.success) {
                        logger.warn("Delayed payment verification failed", {
                            paymentId: context.paymentId,
                            result
                        });

                        // Schedule another verification with longer delay
                        if (delayMs < 300000) { // Max 5 minutes
                            await this.scheduleDelayedVerification(context, delayMs * 2);
                        } else {
                            logger.error("Payment verification exhausted all attempts", {
                                paymentId: context.paymentId
                            });

                            // Alert administrators
                            await this.alertAdministrators(context, 'Payment verification failed after all attempts');
                        }
                    }
                } catch (error) {
                    logger.error("Delayed verification execution failed", {
                        error: error instanceof Error ? error.message : error,
                        paymentId: context.paymentId
                    });
                }
            }, delayMs);

        } catch (error) {
            logger.error("Failed to schedule delayed verification", {
                error: error instanceof Error ? error.message : error,
                paymentId: context.paymentId
            });
        }
    }

    /**
     * Check if payment already exists in database
     */
    private async checkExistingPayment(paymentId: string): Promise<any | null> {
        try {
            const payment = await prisma.payment.findFirst({
                where: {
                    OR: [
                        { providerPaymentId: paymentId },
                        { gatewayTransactionId: paymentId }
                    ]
                }
            });

            return payment;
        } catch (error) {
            logger.error("Failed to check existing payment", {
                error: error instanceof Error ? error.message : error,
                paymentId
            });
            return null;
        }
    }

    /**
     * Perform backup verification using Razorpay API
     */
    private async performBackupVerification(
        context: PaymentVerificationContext
    ): Promise<BackupVerificationResult> {
        try {
            // Get payment details from Razorpay
            const paymentResult = await withRetry(
                () => razorpayService.getPayment(context.paymentId),
                DEFAULT_RETRY_OPTIONS.paymentVerification,
                'backup-payment-verification'
            );

            if (!paymentResult.success || !paymentResult.payment) {
                return {
                    success: false,
                    paymentStatus: 'not_found',
                    error: 'Payment not found in Razorpay',
                    verificationMethod: 'backup_api'
                };
            }

            const payment = paymentResult.payment;

            // Verify payment details match expectations
            const verificationChecks = {
                amountMatch: payment.amount === context.expectedAmount * 100, // Razorpay uses paise
                orderMatch: !context.orderId || payment.order_id === context.orderId,
                subscriptionMatch: !context.subscriptionId || payment.subscription_id === context.subscriptionId
            };

            if (!verificationChecks.amountMatch) {
                logger.warn("Payment amount mismatch in backup verification", {
                    paymentId: context.paymentId,
                    expectedAmount: context.expectedAmount * 100,
                    actualAmount: payment.amount
                });

                return {
                    success: false,
                    paymentStatus: payment.status,
                    error: 'Payment amount mismatch',
                    verificationMethod: 'backup_api'
                };
            }

            if (!verificationChecks.orderMatch || !verificationChecks.subscriptionMatch) {
                logger.warn("Payment context mismatch in backup verification", {
                    paymentId: context.paymentId,
                    verificationChecks
                });

                return {
                    success: false,
                    paymentStatus: payment.status,
                    error: 'Payment context mismatch',
                    verificationMethod: 'backup_api'
                };
            }

            logger.info("Backup payment verification successful", {
                paymentId: context.paymentId,
                status: payment.status,
                amount: payment.amount,
                method: payment.method
            });

            return {
                success: true,
                paymentStatus: payment.status,
                verificationMethod: 'backup_api'
            };

        } catch (error) {
            logger.error("Backup verification API call failed", {
                error: error instanceof Error ? error.message : error,
                paymentId: context.paymentId
            });

            return {
                success: false,
                paymentStatus: 'unknown',
                error: error instanceof Error ? error.message : String(error),
                verificationMethod: 'backup_api'
            };
        }
    }

    /**
     * Process verified payment that was confirmed via backup verification
     */
    private async processVerifiedPayment(
        context: PaymentVerificationContext,
        verificationResult: BackupVerificationResult
    ): Promise<void> {
        try {
            logger.info("Processing payment verified via backup", {
                paymentId: context.paymentId,
                status: verificationResult.paymentStatus
            });

            // Get the payment details again for processing
            const paymentResult = await razorpayService.getPayment(context.paymentId);

            if (!paymentResult.success || !paymentResult.payment) {
                throw new Error('Failed to get payment details for processing');
            }

            const payment = paymentResult.payment;

            // Create payment record in database
            const paymentRecord = await prisma.payment.create({
                data: {
                    amount: payment.amount / 100, // Convert paise to rupees
                    currency: payment.currency || "INR",
                    planScope: "PLATFORM",
                    paymentType: payment.method?.toUpperCase() || "ONLINE",
                    status: payment.status === "captured" ? "CAPTURED" : "PENDING",
                    providerOrderId: payment.order_id || `order_${payment.id}`,
                    providerPaymentId: payment.id,
                    userId: context.userId,
                    platformSubscriptionId: context.platformSubscriptionId,
                    isManual: false,
                    gatewayProvider: "razorpay",
                    gatewayTransactionId: payment.id,
                    gatewayStatus: payment.status,
                    metadata: {
                        razorpayPaymentId: payment.id,
                        razorpayOrderId: payment.order_id,
                        razorpaySubscriptionId: payment.subscription_id,
                        verificationMethod: 'backup_api',
                        backupVerificationTimestamp: new Date().toISOString()
                    }
                }
            });

            logger.info("Payment record created from backup verification", {
                paymentId: context.paymentId,
                recordId: paymentRecord.id,
                amount: paymentRecord.amount
            });

            // If this is a subscription payment, activate the subscription
            if (context.platformSubscriptionId && payment.status === 'captured') {
                await this.activateSubscriptionFromBackupVerification(
                    context.platformSubscriptionId,
                    payment
                );
            }

        } catch (error) {
            logger.error("Failed to process verified payment", {
                error: error instanceof Error ? error.message : error,
                paymentId: context.paymentId
            });
            throw error;
        }
    }

    /**
     * Activate subscription when payment is verified via backup
     */
    private async activateSubscriptionFromBackupVerification(
        platformSubscriptionId: string,
        payment: any
    ): Promise<void> {
        try {
            // Update subscription status
            await prisma.platformSubscription.update({
                where: { id: platformSubscriptionId },
                data: {
                    status: "ACTIVE"
                }
            });

            // Log the activation
            logger.info("Subscription activated from backup verification", {
                platformSubscriptionId,
                paymentId: payment.id,
                subscriptionId: payment.subscription_id
            });

            // You might want to trigger other activation processes here
            // such as updating gym status, sending notifications, etc.

        } catch (error) {
            logger.error("Failed to activate subscription from backup verification", {
                error: error instanceof Error ? error.message : error,
                platformSubscriptionId,
                paymentId: payment.id
            });
            throw error;
        }
    }

    /**
     * Alert administrators about payment verification issues
     */
    private async alertAdministrators(
        context: PaymentVerificationContext,
        message: string
    ): Promise<void> {
        try {
            logger.error("ADMIN ALERT: Payment verification issue", {
                message,
                paymentId: context.paymentId,
                userId: context.userId,
                platformSubscriptionId: context.platformSubscriptionId,
                timestamp: new Date().toISOString()
            });

            // In production, you might want to:
            // 1. Send email alerts to administrators
            // 2. Create support tickets
            // 3. Send Slack notifications
            // 4. Update admin dashboard with alerts

        } catch (error) {
            logger.error("Failed to alert administrators", {
                error: error instanceof Error ? error.message : error,
                paymentId: context.paymentId
            });
        }
    }

    /**
     * Get verification status for a payment
     */
    async getVerificationStatus(paymentId: string): Promise<{
        isVerified: boolean;
        verificationMethod?: string;
        lastVerificationAttempt?: Date;
        verificationCount: number;
    }> {
        try {
            const payment = await prisma.payment.findFirst({
                where: {
                    OR: [
                        { providerPaymentId: paymentId },
                        { gatewayTransactionId: paymentId }
                    ]
                }
            });

            if (payment) {
                const metadata = payment.metadata as any;
                return {
                    isVerified: true,
                    verificationMethod: metadata?.verificationMethod || 'webhook',
                    lastVerificationAttempt: payment.updatedAt,
                    verificationCount: 1
                };
            }

            return {
                isVerified: false,
                verificationCount: 0
            };

        } catch (error) {
            logger.error("Failed to get verification status", {
                error: error instanceof Error ? error.message : error,
                paymentId
            });

            return {
                isVerified: false,
                verificationCount: 0
            };
        }
    }
}

// Export singleton instance
export const backupPaymentVerificationService = new BackupPaymentVerificationService();
