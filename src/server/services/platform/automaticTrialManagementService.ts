/**
 * Automatic Trial Management Service
 * Handles automatic trial period management including notifications and payments
 * Implements requirements 4.1, 4.2, 4.3, 4.4
 */

import { 
    PaymentStatus,
    PrismaClient,
    SubscriptionStatus,
    TrialStatus
 } from "@/lib/prisma/generated/client";
import { logger } from "../../../lib/logger";
import { GymStatusManagementService } from "./gymStatusManagementService";

export interface TrialExpiryNotificationInput {
    subscriptionId: string;
    daysUntilExpiry: number;
    adminProfileId?: string;
}

export interface AutomaticPaymentAttemptInput {
    subscriptionId: string;
    adminProfileId?: string;
}

export interface TrialExpiryProcessingResult {
    success: boolean;
    processedSubscriptions: number;
    notificationsSent: number;
    paymentsAttempted: number;
    paymentsSucceeded: number;
    statusUpdates: number;
    errors: string[];
}

export interface NotificationResult {
    success: boolean;
    notificationSent: boolean;
    error?: string;
}

export interface AutomaticPaymentResult {
    success: boolean;
    paymentAttempted: boolean;
    paymentSucceeded: boolean;
    subscriptionActivated: boolean;
    gymStatusUpdated: boolean;
    error?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
}

export class AutomaticTrialManagementService {
    private prisma: PrismaClient;
    private gymStatusService: GymStatusManagementService;

    constructor(prisma: PrismaClient, gymStatusService: GymStatusManagementService) {
        this.prisma = prisma;
        this.gymStatusService = gymStatusService;
    }

    /**
     * Process trial expiry notifications and automatic payments
     * Main method for batch processing of trial management
     * Requirement 4.1, 4.2, 4.3, 4.4
     */
    async processTrialExpiryManagement(): Promise<TrialExpiryProcessingResult> {
        const result: TrialExpiryProcessingResult = {
            success: true,
            processedSubscriptions: 0,
            notificationsSent: 0,
            paymentsAttempted: 0,
            paymentsSucceeded: 0,
            statusUpdates: 0,
            errors: [],
        };

        try {
            logger.info("Starting trial expiry management processing");

            // Process 3-day warnings
            const threeDayResult = await this.processTrialExpiryWarnings(3);
            result.processedSubscriptions += threeDayResult.processedSubscriptions;
            result.notificationsSent += threeDayResult.notificationsSent;
            result.errors.push(...threeDayResult.errors);

            // Process 1-day warnings
            const oneDayResult = await this.processTrialExpiryWarnings(1);
            result.processedSubscriptions += oneDayResult.processedSubscriptions;
            result.notificationsSent += oneDayResult.notificationsSent;
            result.errors.push(...oneDayResult.errors);

            // Process expired trials
            const expiredResult = await this.processExpiredTrials();
            result.processedSubscriptions += expiredResult.processedSubscriptions;
            result.paymentsAttempted += expiredResult.paymentsAttempted;
            result.paymentsSucceeded += expiredResult.paymentsSucceeded;
            result.statusUpdates += expiredResult.statusUpdates;
            result.errors.push(...expiredResult.errors);

            if (result.errors.length > 0) {
                result.success = false;
            }

            logger.info("Trial expiry management processing completed", {
                processedSubscriptions: result.processedSubscriptions,
                notificationsSent: result.notificationsSent,
                paymentsAttempted: result.paymentsAttempted,
                paymentsSucceeded: result.paymentsSucceeded,
                statusUpdates: result.statusUpdates,
                errors: result.errors.length,
            });

        } catch (error) {
            const errorMessage = `Failed to process trial expiry management: ${error instanceof Error ? error.message : "Unknown error"}`;
            result.errors.push(errorMessage);
            result.success = false;
            logger.error("Failed to process trial expiry management", error);
        }

        return result;
    }

    /**
     * Send trial expiry notification
     * Requirement 4.1
     */
    async sendTrialExpiryNotification(input: TrialExpiryNotificationInput): Promise<NotificationResult> {
        try {
            logger.info("Sending trial expiry notification", {
                subscriptionId: input.subscriptionId,
                daysUntilExpiry: input.daysUntilExpiry,
            });

            // Get subscription details
            const subscription = await this.prisma.platformSubscription.findUnique({
                where: { id: input.subscriptionId },
                include: {
                    adminProfile: {
                        include: {
                            user: true,
                        },
                    },
                    plan: true,
                },
            });

            if (!subscription) {
                throw new Error(`Subscription ${input.subscriptionId} not found`);
            }

            // Check if notification should be sent
            if (subscription.trialStatus !== TrialStatus.ACTIVE && subscription.trialStatus !== TrialStatus.EXPIRING_SOON) {
                logger.info("Skipping notification for non-active trial", {
                    subscriptionId: input.subscriptionId,
                    trialStatus: subscription.trialStatus,
                });
                return {
                    success: true,
                    notificationSent: false,
                };
            }

            // Update trial status to EXPIRING_SOON if within warning period
            if (input.daysUntilExpiry <= 3 && subscription.trialStatus === TrialStatus.ACTIVE) {
                await this.prisma.platformSubscription.update({
                    where: { id: input.subscriptionId },
                    data: { trialStatus: TrialStatus.EXPIRING_SOON },
                });

                // Update gym status accordingly
                await this.gymStatusService.handleTrialStatusChange({
                    subscriptionId: input.subscriptionId,
                    newTrialStatus: TrialStatus.EXPIRING_SOON,
                    reason: `Trial expiring in ${input.daysUntilExpiry} days`,
                    adminProfileId: subscription.adminProfileId,
                });
            }

            // In a real implementation, this would send an email/SMS notification
            // For now, we'll log the notification details
            const notificationData = {
                recipientEmail: subscription.adminProfile.user.email,
                recipientName: subscription.adminProfile.user.name,
                subscriptionId: input.subscriptionId,
                planName: subscription.plan.name,
                daysUntilExpiry: input.daysUntilExpiry,
                trialEndDate: subscription.trialEndDate,
                notificationType: input.daysUntilExpiry === 1 ? "final_warning" : "warning",
            };

            logger.info("Trial expiry notification sent", notificationData);

            return {
                success: true,
                notificationSent: true,
            };

        } catch (error) {
            logger.error("Failed to send trial expiry notification", error, {
                subscriptionId: input.subscriptionId,
                daysUntilExpiry: input.daysUntilExpiry,
            });

            return {
                success: false,
                notificationSent: false,
                error: error instanceof Error ? error.message : "Unknown error",
            };
        }
    }

    /**
     * Attempt automatic payment when trial expires
     * Requirement 4.2, 4.3
     */
    async attemptAutomaticPayment(input: AutomaticPaymentAttemptInput): Promise<AutomaticPaymentResult> {
        try {
            logger.info("Attempting automatic payment for expired trial", {
                subscriptionId: input.subscriptionId,
            });

            // Get subscription details
            const subscription = await this.prisma.platformSubscription.findUnique({
                where: { id: input.subscriptionId },
                include: {
                    adminProfile: {
                        include: {
                            user: true,
                        },
                    },
                    plan: true,
                    payments: {
                        where: {
                            status: PaymentStatus.CAPTURED,
                        },
                        orderBy: {
                            createdAt: "desc",
                        },
                        take: 1,
                    },
                },
            });

            if (!subscription) {
                throw new Error(`Subscription ${input.subscriptionId} not found`);
            }

            // Check if there's a previous successful payment method
            const hasPaymentMethod = (subscription as any).payments?.length > 0;

            if (!hasPaymentMethod) {
                logger.info("No payment method available for automatic payment", {
                    subscriptionId: input.subscriptionId,
                });

                // Update status to expired and prompt for payment method
                await this.handleTrialExpiryWithoutPayment(input.subscriptionId);

                return {
                    success: true,
                    paymentAttempted: false,
                    paymentSucceeded: false,
                    subscriptionActivated: false,
                    gymStatusUpdated: true,
                };
            }

            // In a real implementation, this would integrate with Razorpay
            // For now, we'll simulate the payment attempt
            const paymentResult = await this.simulateAutomaticPayment(subscription);

            if (paymentResult.success) {
                // Payment succeeded - activate subscription
                await this.activateSubscriptionAfterPayment(input.subscriptionId);

                logger.info("Automatic payment succeeded, subscription activated", {
                    subscriptionId: input.subscriptionId,
                    razorpayOrderId: paymentResult.razorpayOrderId,
                });

                return {
                    success: true,
                    paymentAttempted: true,
                    paymentSucceeded: true,
                    subscriptionActivated: true,
                    gymStatusUpdated: true,
                    razorpayOrderId: paymentResult.razorpayOrderId,
                    razorpayPaymentId: paymentResult.razorpayPaymentId,
                };
            } else {
                // Payment failed - handle failure
                await this.handleFailedAutomaticPayment(input.subscriptionId, paymentResult.error);

                logger.warn("Automatic payment failed", {
                    subscriptionId: input.subscriptionId,
                    error: paymentResult.error,
                });

                return {
                    success: true,
                    paymentAttempted: true,
                    paymentSucceeded: false,
                    subscriptionActivated: false,
                    gymStatusUpdated: true,
                    error: paymentResult.error,
                };
            }

        } catch (error) {
            logger.error("Failed to attempt automatic payment", error, {
                subscriptionId: input.subscriptionId,
            });

            return {
                success: false,
                paymentAttempted: false,
                paymentSucceeded: false,
                subscriptionActivated: false,
                gymStatusUpdated: false,
                error: error instanceof Error ? error.message : "Unknown error",
            };
        }
    }

    /**
     * Process trial expiry warnings for subscriptions expiring in N days
     * Requirement 4.1
     */
    private async processTrialExpiryWarnings(daysUntilExpiry: number): Promise<{
        processedSubscriptions: number;
        notificationsSent: number;
        errors: string[];
    }> {
        const result: {
            processedSubscriptions: number;
            notificationsSent: number;
            errors: string[];
        } = {
            processedSubscriptions: 0,
            notificationsSent: 0,
            errors: [],
        };

        try {
            const targetDate = new Date();
            targetDate.setDate(targetDate.getDate() + daysUntilExpiry);
            targetDate.setHours(23, 59, 59, 999); // End of day

            const startOfTargetDate = new Date(targetDate);
            startOfTargetDate.setHours(0, 0, 0, 0); // Start of day

            // Find subscriptions expiring on the target date
            const expiringSubscriptions = await this.prisma.platformSubscription.findMany({
                where: {
                    trialStatus: {
                        in: [TrialStatus.ACTIVE, TrialStatus.EXPIRING_SOON],
                    },
                    trialEndDate: {
                        gte: startOfTargetDate,
                        lte: targetDate,
                    },
                },
                include: {
                    adminProfile: {
                        include: {
                            user: true,
                        },
                    },
                },
            });

            result.processedSubscriptions = expiringSubscriptions.length;

            for (const subscription of expiringSubscriptions) {
                try {
                    const notificationResult = await this.sendTrialExpiryNotification({
                        subscriptionId: subscription.id,
                        daysUntilExpiry,
                        adminProfileId: subscription.adminProfileId,
                    });

                    if (notificationResult.notificationSent) {
                        result.notificationsSent++;
                    }

                    if (!notificationResult.success && notificationResult.error) {
                        result.errors.push(notificationResult.error);
                    }
                } catch (error) {
                    const errorMessage = `Failed to process notification for subscription ${subscription.id}: ${error instanceof Error ? error.message : "Unknown error"}`;
                    result.errors.push(errorMessage);
                }
            }

            logger.info(`Processed ${daysUntilExpiry}-day trial expiry warnings`, {
                processedSubscriptions: result.processedSubscriptions,
                notificationsSent: result.notificationsSent,
                errors: result.errors.length,
            });

        } catch (error) {
            const errorMessage = `Failed to process ${daysUntilExpiry}-day trial expiry warnings: ${error instanceof Error ? error.message : "Unknown error"}`;
            result.errors.push(errorMessage);
            logger.error(`Failed to process ${daysUntilExpiry}-day trial expiry warnings`, error);
        }

        return result;
    }

    /**
     * Process expired trials and attempt automatic payments
     * Requirement 4.2, 4.3, 4.4
     */
    private async processExpiredTrials(): Promise<{
        processedSubscriptions: number;
        paymentsAttempted: number;
        paymentsSucceeded: number;
        statusUpdates: number;
        errors: string[];
    }> {
        const result: {
            processedSubscriptions: number;
            paymentsAttempted: number;
            paymentsSucceeded: number;
            statusUpdates: number;
            errors: string[];
        } = {
            processedSubscriptions: 0,
            paymentsAttempted: 0,
            paymentsSucceeded: 0,
            statusUpdates: 0,
            errors: [],
        };

        try {
            const now = new Date();

            // Find subscriptions with expired trials
            const expiredTrials = await this.prisma.platformSubscription.findMany({
                where: {
                    trialStatus: {
                        in: [TrialStatus.ACTIVE, TrialStatus.EXPIRING_SOON],
                    },
                    trialEndDate: {
                        lt: now,
                    },
                },
                include: {
                    adminProfile: {
                        include: {
                            user: true,
                        },
                    },
                    plan: true,
                },
            });

            result.processedSubscriptions = expiredTrials.length;

            for (const subscription of expiredTrials) {
                try {
                    const paymentResult = await this.attemptAutomaticPayment({
                        subscriptionId: subscription.id,
                        adminProfileId: subscription.adminProfileId,
                    });

                    if (paymentResult.paymentAttempted) {
                        result.paymentsAttempted++;
                    }

                    if (paymentResult.paymentSucceeded) {
                        result.paymentsSucceeded++;
                    }

                    if (paymentResult.gymStatusUpdated) {
                        result.statusUpdates++;
                    }

                    if (!paymentResult.success && paymentResult.error) {
                        result.errors.push(paymentResult.error);
                    }
                } catch (error) {
                    const errorMessage = `Failed to process expired trial for subscription ${subscription.id}: ${error instanceof Error ? error.message : "Unknown error"}`;
                    result.errors.push(errorMessage);
                }
            }

            logger.info("Processed expired trials", {
                processedSubscriptions: result.processedSubscriptions,
                paymentsAttempted: result.paymentsAttempted,
                paymentsSucceeded: result.paymentsSucceeded,
                statusUpdates: result.statusUpdates,
                errors: result.errors.length,
            });

        } catch (error) {
            const errorMessage = `Failed to process expired trials: ${error instanceof Error ? error.message : "Unknown error"}`;
            result.errors.push(errorMessage);
            logger.error("Failed to process expired trials", error);
        }

        return result;
    }

    /**
     * Handle trial expiry when no payment method is available
     * Requirement 4.2
     */
    private async handleTrialExpiryWithoutPayment(subscriptionId: string): Promise<void> {
        // Update subscription status to expired
        await this.prisma.platformSubscription.update({
            where: { id: subscriptionId },
            data: {
                status: SubscriptionStatus.EXPIRED,
                trialStatus: TrialStatus.EXPIRED,
            },
        });

        // Update gym status to expired
        await this.gymStatusService.handleTrialStatusChange({
            subscriptionId,
            newTrialStatus: TrialStatus.EXPIRED,
            reason: "Trial expired without payment method",
        });

        logger.info("Trial expired without payment method", { subscriptionId });
    }

    /**
     * Activate subscription after successful payment
     * Requirement 4.3
     */
    private async activateSubscriptionAfterPayment(subscriptionId: string): Promise<void> {
        const now = new Date();
        const nextPeriodEnd = new Date(now);
        nextPeriodEnd.setMonth(nextPeriodEnd.getMonth() + 1); // Assuming monthly billing

        // Update subscription to active
        await this.prisma.platformSubscription.update({
            where: { id: subscriptionId },
            data: {
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                currentPeriodEnd: nextPeriodEnd,
            },
        });

        // Update gym status to active
        await this.gymStatusService.handleTrialStatusChange({
            subscriptionId,
            newTrialStatus: TrialStatus.CONVERTED,
            reason: "Trial converted to active subscription via automatic payment",
        });

        logger.info("Subscription activated after automatic payment", {
            subscriptionId,
            currentPeriodEnd: nextPeriodEnd,
        });
    }

    /**
     * Handle failed automatic payment
     * Requirement 4.4
     */
    private async handleFailedAutomaticPayment(subscriptionId: string, error?: string): Promise<void> {
        // Update subscription status to expired
        await this.prisma.platformSubscription.update({
            where: { id: subscriptionId },
            data: {
                status: SubscriptionStatus.EXPIRED,
                trialStatus: TrialStatus.EXPIRED,
            },
        });

        // Update gym status to expired
        await this.gymStatusService.handleTrialStatusChange({
            subscriptionId,
            newTrialStatus: TrialStatus.EXPIRED,
            reason: `Trial expired - automatic payment failed: ${error || "Unknown error"}`,
        });

        logger.warn("Handled failed automatic payment", {
            subscriptionId,
            error,
        });
    }

    /**
     * Simulate automatic payment (placeholder for real Razorpay integration)
     * In production, this would integrate with Razorpay's recurring payment API
     */
    private async simulateAutomaticPayment(subscription: any): Promise<{
        success: boolean;
        razorpayOrderId?: string;
        razorpayPaymentId?: string;
        error?: string;
    }> {
        // Simulate payment processing delay
        await new Promise(resolve => setTimeout(resolve, 100));

        // Simulate 80% success rate for automatic payments
        const success = Math.random() > 0.2;

        if (success) {
            return {
                success: true,
                razorpayOrderId: `order_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
                razorpayPaymentId: `pay_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
            };
        } else {
            return {
                success: false,
                error: "Insufficient funds or payment method expired",
            };
        }
    }
}

/**
 * Factory function to create service instance
 */
export function createAutomaticTrialManagementService(
    prisma: PrismaClient,
    gymStatusService: GymStatusManagementService
): AutomaticTrialManagementService {
    return new AutomaticTrialManagementService(prisma, gymStatusService);
}

// Types are already exported individually above

