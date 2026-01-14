/**
 * Webhook Processor Service
 * Handles processing of Razorpay webhook events
 * Implements requirements 5.2 and 5.3 - Event processing for subscription status changes and payment events
 */

import { createInvoiceNotificationService } from ".";
import { prisma } from "../../../db";
import { logger } from "../../../lib/logger";
import { RazorpayWebhookEvent } from "../../../lib/services/razorpay";
import {
    ErrorClassifier,
    ErrorMonitor,
    ErrorSeverity,
    PaymentError
} from "../../../lib/utils/errorHandling";
import { DEFAULT_RETRY_OPTIONS, withRetry } from "../../../lib/utils/retry";
import { PlanScope } from "../../../types/types";
import { triggerPaymentReceivedNotification, triggerSubscriptionRenewalNotification } from "../whatsapp/eventHooks";
import { createGymStatusManagementService } from "./gymStatusManagementService";
import { createTrialManagementService } from "./trialManagementService";

/**
 * Webhook Processor Service Class
 * Processes different types of Razorpay webhook events with comprehensive error handling and retry logic
 */
export class WebhookProcessorService {
    private errorMonitor: ErrorMonitor;

    constructor() {
        this.errorMonitor = ErrorMonitor.getInstance();
    }

    /**
     * Execute webhook processing with retry logic and error handling
     */
    private async executeWebhookWithRetry<T>(
        operation: () => Promise<T>,
        eventType: string,
        context: any = {}
    ): Promise<T> {
        const fullContext = {
            ...context,
            operation: `webhook-${eventType}`,
            component: 'webhook-processor',
            timestamp: new Date(),
        };

        try {
            return await withRetry(
                operation,
                {
                    ...DEFAULT_RETRY_OPTIONS.webhookProcessing,
                    onRetry: (attempt, error) => {
                        const classification = ErrorClassifier.classifyWebhookError(error);
                        const paymentError = new PaymentError(
                            `Webhook retry attempt ${attempt} for ${eventType}: ${error.message}`,
                            classification.category,
                            ErrorSeverity.LOW,
                            true,
                            fullContext,
                            error
                        );
                        this.errorMonitor.recordError(paymentError);
                    },
                },
                `webhook-${eventType}`
            );
        } catch (error) {
            const classification = ErrorClassifier.classifyWebhookError(error);
            const paymentError = new PaymentError(
                `Webhook processing failed for ${eventType}: ${error instanceof Error ? error.message : String(error)}`,
                classification.category,
                classification.severity,
                classification.retryable,
                fullContext,
                error
            );

            this.errorMonitor.recordError(paymentError);
            throw paymentError;
        }
    }

    // ============================================================================
    // SUBSCRIPTION EVENT HANDLERS (Requirement 5.2)
    // ============================================================================

    /**
     * Handle subscription activated event
     * Triggered when a subscription becomes active after successful payment
     */
    async handleSubscriptionActivated(event: RazorpayWebhookEvent): Promise<any> {
        return this.executeWebhookWithRetry(async () => {
            const subscription = event.payload.subscription?.entity;
            if (!subscription) {
                throw new Error("Missing subscription data in webhook payload");
            }

            logger.info("Processing subscription activated event", {
                subscriptionId: subscription.id,
                planId: subscription.plan_id,
                status: subscription.status
            });

            // Find the platform subscription by Razorpay subscription ID
            const platformSubscription = await prisma.platformSubscription.findFirst({
                where: {
                    razorpaySubscriptionId: subscription.id
                },
                include: {
                    adminProfile: {
                        include: {
                            user: true
                        }
                    }
                }
            });

            if (!platformSubscription) {
                logger.warn("Platform subscription not found for Razorpay subscription", {
                    razorpaySubscriptionId: subscription.id
                });
                return { handled: false, reason: "Platform subscription not found" };
            }

            // Activate the subscription using the trial management service
            const trialService = createTrialManagementService(prisma);
            await trialService.activateTrialSubscription(
                platformSubscription.id,
                subscription.id
            );

            // Update gym status to ACTIVE using gym status management service
            const gymStatusService = createGymStatusManagementService(prisma);
            await gymStatusService.handleSubscriptionStatusChange(
                platformSubscription.id,
                "ACTIVE",
                "CONVERTED"
            );

            logger.info("Subscription activated successfully", {
                platformSubscriptionId: platformSubscription.id,
                razorpaySubscriptionId: subscription.id,
                adminId: platformSubscription.adminProfileId
            });

            return {
                handled: true,
                platformSubscriptionId: platformSubscription.id,
                status: "activated"
            };
        }, 'subscription.activated', {
            subscriptionId: event.payload.subscription?.entity?.id
        });
    }

    /**
     * Handle subscription charged event
     * Triggered when a subscription payment is successfully charged
     */
    async handleSubscriptionCharged(event: RazorpayWebhookEvent): Promise<any> {
        return this.executeWebhookWithRetry(async () => {
            const subscription = event.payload.subscription?.entity;
            const payment = event.payload.payment?.entity;

            if (!subscription) {
                throw new Error("Missing subscription data in webhook payload");
            }

            logger.info("Processing subscription charged event", {
                subscriptionId: subscription.id,
                paymentId: payment?.id,
                amount: payment?.amount
            });

            // Find the platform subscription
            const platformSubscription = await prisma.platformSubscription.findFirst({
                where: {
                    razorpaySubscriptionId: subscription.id
                },
                include: {
                    adminProfile: {
                        include: {
                            user: true
                        }
                    }
                }
            });

            if (!platformSubscription) {
                logger.warn("Platform subscription not found for charged event", {
                    razorpaySubscriptionId: subscription.id
                });
                return { handled: false, reason: "Platform subscription not found" };
            }

            // Update subscription with new billing period
            const currentPeriodEnd = subscription.current_end
                ? new Date(subscription.current_end * 1000)
                : null;
            const nextBillingAt = subscription.charge_at
                ? new Date(subscription.charge_at * 1000)
                : null;

            await prisma.platformSubscription.update({
                where: { id: platformSubscription.id },
                data: {
                    currentPeriodEnd,
                    nextBillingAt,
                    status: "ACTIVE" // Ensure status is active after successful charge
                }
            });

            // Update gym status to ensure it's ACTIVE after successful charge
            const gymStatusService = createGymStatusManagementService(prisma);
            await gymStatusService.handleSubscriptionStatusChange(
                platformSubscription.id,
                "ACTIVE"
            );

            // Record the payment if payment data is available
            if (payment && platformSubscription.adminProfile) {
                await this.recordPaymentFromWebhook(payment, platformSubscription);
            }

            logger.info("Subscription charged processed successfully", {
                platformSubscriptionId: platformSubscription.id,
                paymentId: payment?.id
            });

            // Trigger WhatsApp notification for subscription renewal (non-blocking)
            if (payment && platformSubscription.adminProfile?.user?.phone) {
                triggerSubscriptionRenewalNotification(prisma, {
                    gymId: platformSubscription.adminProfileId, // Using adminProfileId as gymId for platform subscriptions
                    subscriptionId: platformSubscription.id,
                    memberId: platformSubscription.adminProfileId,
                    recipientPhone: platformSubscription.adminProfile.user.phone,
                }).catch((error: any) => {
                    logger.error('Failed to trigger subscription renewal WhatsApp notification:', error);
                    // Don't fail the webhook processing if WhatsApp notification fails
                });
            }

            return {
                handled: true,
                platformSubscriptionId: platformSubscription.id,
                paymentId: payment?.id,
                status: "charged"
            };
        }, 'subscription.charged', {
            subscriptionId: event.payload.subscription?.entity?.id,
            paymentId: event.payload.payment?.entity?.id
        });
    }

    /**
     * Handle subscription cancelled event
     * Triggered when a subscription is cancelled
     */
    async handleSubscriptionCancelled(event: RazorpayWebhookEvent): Promise<any> {
        return this.executeWebhookWithRetry(async () => {
            const subscription = event.payload.subscription?.entity;
            if (!subscription) {
                throw new Error("Missing subscription data in webhook payload");
            }

            logger.info("Processing subscription cancelled event", {
                subscriptionId: subscription.id,
                status: subscription.status
            });

            // Find and update the platform subscription
            const platformSubscription = await prisma.platformSubscription.findFirst({
                where: {
                    razorpaySubscriptionId: subscription.id
                },
                include: {
                    adminProfile: {
                        include: {
                            managedGyms: true
                        }
                    }
                }
            });

            if (!platformSubscription) {
                logger.warn("Platform subscription not found for cancellation", {
                    razorpaySubscriptionId: subscription.id
                });
                return { handled: false, reason: "Platform subscription not found" };
            }

            // Update subscription status
            await prisma.platformSubscription.update({
                where: { id: platformSubscription.id },
                data: {
                    status: "CANCELLED"
                }
            });

            // Update gym status to expired using gym status management service
            const gymStatusService = createGymStatusManagementService(prisma);
            await gymStatusService.handleSubscriptionStatusChange(
                platformSubscription.id,
                "CANCELLED"
            );

            logger.info("Subscription cancelled processed successfully", {
                platformSubscriptionId: platformSubscription.id,
                gymsUpdated: platformSubscription.adminProfile?.managedGyms?.length || 0
            });

            return {
                handled: true,
                platformSubscriptionId: platformSubscription.id,
                status: "cancelled"
            };
        }, 'subscription.cancelled', {
            subscriptionId: event.payload.subscription?.entity?.id
        });
    }

    /**
     * Handle subscription completed event
     * Triggered when a subscription reaches its end
     */
    async handleSubscriptionCompleted(event: RazorpayWebhookEvent): Promise<any> {
        return this.handleSubscriptionStatusChange(event, "COMPLETED");
    }

    /**
     * Handle subscription updated event
     * Triggered when subscription details are updated
     */
    async handleSubscriptionUpdated(event: RazorpayWebhookEvent): Promise<any> {
        return this.executeWebhookWithRetry(async () => {
            const subscription = event.payload.subscription?.entity;
            if (!subscription) {
                throw new Error("Missing subscription data in webhook payload");
            }

            logger.info("Processing subscription updated event", {
                subscriptionId: subscription.id,
                status: subscription.status
            });

            // Find and update the platform subscription with latest data
            const platformSubscription = await prisma.platformSubscription.findFirst({
                where: {
                    razorpaySubscriptionId: subscription.id
                }
            });

            if (!platformSubscription) {
                return { handled: false, reason: "Platform subscription not found" };
            }

            // Update subscription with latest data from Razorpay
            const currentPeriodEnd = subscription.current_end
                ? new Date(subscription.current_end * 1000)
                : null;
            const nextBillingAt = subscription.charge_at
                ? new Date(subscription.charge_at * 1000)
                : null;

            await prisma.platformSubscription.update({
                where: { id: platformSubscription.id },
                data: {
                    currentPeriodEnd,
                    nextBillingAt
                }
            });

            return {
                handled: true,
                platformSubscriptionId: platformSubscription.id,
                status: "updated"
            };
        }, 'subscription.updated', {
            subscriptionId: event.payload.subscription?.entity?.id
        });
    }

    /**
     * Handle subscription paused event
     */
    async handleSubscriptionPaused(event: RazorpayWebhookEvent): Promise<any> {
        return this.handleSubscriptionStatusChange(event, "PAUSED");
    }

    /**
     * Handle subscription resumed event
     */
    async handleSubscriptionResumed(event: RazorpayWebhookEvent): Promise<any> {
        return this.handleSubscriptionStatusChange(event, "ACTIVE");
    }

    /**
     * Handle subscription pending event
     */
    async handleSubscriptionPending(event: RazorpayWebhookEvent): Promise<any> {
        return this.handleSubscriptionStatusChange(event, "PENDING");
    }

    /**
     * Handle subscription halted event
     */
    async handleSubscriptionHalted(event: RazorpayWebhookEvent): Promise<any> {
        return this.handleSubscriptionStatusChange(event, "SUSPENDED");
    }

    // ============================================================================
    // PAYMENT EVENT HANDLERS (Requirement 5.3)
    // ============================================================================

    /**
     * Handle payment authorized event
     * Triggered when a payment is authorized but not yet captured
     */
    async handlePaymentAuthorized(event: RazorpayWebhookEvent): Promise<any> {
        return this.executeWebhookWithRetry(async () => {
            const payment = event.payload.payment?.entity;
            if (!payment) {
                throw new Error("Missing payment data in webhook payload");
            }

            logger.info("Processing payment authorized event", {
                paymentId: payment.id,
                orderId: payment.order_id,
                amount: payment.amount,
                status: payment.status
            });

            // For subscription payments, we typically don't need to do much here
            // as the payment will be captured automatically by Razorpay

            return {
                handled: true,
                paymentId: payment.id,
                status: "authorized"
            };
        }, 'payment.authorized', {
            paymentId: event.payload.payment?.entity?.id
        });
    }

    /**
     * Handle payment captured event
     * Triggered when a payment is successfully captured
     */
    async handlePaymentCaptured(event: RazorpayWebhookEvent): Promise<any> {
        return this.executeWebhookWithRetry(async () => {
            const payment = event.payload.payment?.entity;
            if (!payment) {
                throw new Error("Missing payment data in webhook payload");
            }

            logger.info("Processing payment captured event", {
                paymentId: payment.id,
                orderId: payment.order_id,
                amount: payment.amount,
                method: payment.method
            });

            // Find related subscription if this is a subscription payment
            if (payment.subscription_id) {
                const platformSubscription = await prisma.platformSubscription.findFirst({
                    where: {
                        razorpaySubscriptionId: payment.subscription_id
                    },
                    include: {
                        adminProfile: {
                            include: {
                                user: true
                            }
                        }
                    }
                });

                if (platformSubscription) {
                    const paymentRecord = await this.recordPaymentFromWebhook(payment, platformSubscription);

                    // Trigger WhatsApp notification for payment received (non-blocking)
                    if (paymentRecord && platformSubscription.adminProfile?.user?.phone) {
                        triggerPaymentReceivedNotification(prisma, {
                            gymId: platformSubscription.adminProfileId, // Using adminProfileId as gymId for platform subscriptions
                            paymentId: paymentRecord.id,
                            recipientPhone: platformSubscription.adminProfile.user.phone,
                        }).catch((error: any) => {
                            logger.error('Failed to trigger payment received WhatsApp notification:', error);
                            // Don't fail the webhook processing if WhatsApp notification fails
                        });
                    }
                }
            }

            return {
                handled: true,
                paymentId: payment.id,
                status: "captured"
            };
        }, 'payment.captured', {
            paymentId: event.payload.payment?.entity?.id
        });
    }

    /**
     * Handle payment failed event
     * Triggered when a payment fails
     */
    async handlePaymentFailed(event: RazorpayWebhookEvent): Promise<any> {
        return this.executeWebhookWithRetry(async () => {
            const payment = event.payload.payment?.entity;
            if (!payment) {
                throw new Error("Missing payment data in webhook payload");
            }

            logger.warn("Processing payment failed event", {
                paymentId: payment.id,
                orderId: payment.order_id,
                amount: payment.amount,
                errorCode: payment.error_code,
                errorDescription: payment.error_description
            });

            // If this is a subscription payment failure, we might need to handle it
            if (payment.subscription_id) {
                const platformSubscription = await prisma.platformSubscription.findFirst({
                    where: {
                        razorpaySubscriptionId: payment.subscription_id
                    }
                });

                if (platformSubscription) {
                    // Log the failed payment attempt
                    logger.error("Subscription payment failed", {
                        platformSubscriptionId: platformSubscription.id,
                        paymentId: payment.id,
                        errorCode: payment.error_code,
                        errorDescription: payment.error_description
                    });

                    // You might want to implement retry logic or notifications here
                    // For now, we'll just log the failure
                }
            }

            return {
                handled: true,
                paymentId: payment.id,
                status: "failed",
                errorCode: payment.error_code,
                errorDescription: payment.error_description
            };
        }, 'payment.failed', {
            paymentId: event.payload.payment?.entity?.id
        });
    }

    /**
     * Handle order paid event
     * Triggered when an order is fully paid
     */
    async handleOrderPaid(event: RazorpayWebhookEvent): Promise<any> {
        return this.executeWebhookWithRetry(async () => {
            const order = event.payload.order?.entity;
            const payment = event.payload.payment?.entity;

            if (!order) {
                throw new Error("Missing order data in webhook payload");
            }

            logger.info("Processing order paid event", {
                orderId: order.id,
                paymentId: payment?.id,
                amount: order.amount,
                status: order.status
            });

            // Handle order completion logic here
            // This might involve activating services, sending confirmations, etc.

            return {
                handled: true,
                orderId: order.id,
                paymentId: payment?.id,
                status: "paid"
            };
        }, 'order.paid', {
            orderId: event.payload.order?.entity?.id,
            paymentId: event.payload.payment?.entity?.id
        });
    }

    // ============================================================================
    // HELPER METHODS
    // ============================================================================

    /**
     * Generic handler for subscription status changes
     */
    private async handleSubscriptionStatusChange(
        event: RazorpayWebhookEvent,
        newStatus: string
    ): Promise<any> {
        return this.executeWebhookWithRetry(async () => {
            const subscription = event.payload.subscription?.entity;
            if (!subscription) {
                throw new Error("Missing subscription data in webhook payload");
            }

            logger.info(`Processing subscription ${newStatus.toLowerCase()} event`, {
                subscriptionId: subscription.id,
                status: subscription.status
            });

            const platformSubscription = await prisma.platformSubscription.findFirst({
                where: {
                    razorpaySubscriptionId: subscription.id
                }
            });

            if (!platformSubscription) {
                return { handled: false, reason: "Platform subscription not found" };
            }

            await prisma.platformSubscription.update({
                where: { id: platformSubscription.id },
                data: {
                    status: newStatus as any
                }
            });

            return {
                handled: true,
                platformSubscriptionId: platformSubscription.id,
                status: newStatus.toLowerCase()
            };
        }, `subscription.${newStatus.toLowerCase()}`, {
            subscriptionId: event.payload.subscription?.entity?.id
        });
    }

    /**
     * Record payment from webhook data
     */
    private async recordPaymentFromWebhook(
        payment: any,
        platformSubscription: any
    ): Promise<any> {
        return this.executeWebhookWithRetry(async () => {
            // Check if payment already exists
            const existingPayment = await prisma.payment.findFirst({
                where: {
                    providerPaymentId: payment.id
                }
            });

            if (existingPayment) {
                logger.info("Payment already recorded", { paymentId: payment.id });
                return existingPayment;
            }

            // Create payment record
            const paymentRecord = await prisma.payment.create({
                data: {
                    amount: payment.amount / 100, // Convert paise to rupees
                    currency: payment.currency || "INR",
                    planScope: "PLATFORM",
                    paymentType: "UPI", // Default to UPI for online payments
                    status: payment.status === "captured" ? "CAPTURED" : "PENDING",
                    providerOrderId: payment.order_id || `order_${payment.id}`,
                    providerPaymentId: payment.id,
                    userId: platformSubscription.adminProfile.userId,
                    platformSubscriptionId: platformSubscription.id,
                    isManual: false, // This is an automated payment
                    gatewayProvider: "razorpay",
                    gatewayTransactionId: payment.id,
                    gatewayStatus: payment.status,
                    metadata: {
                        razorpayPaymentId: payment.id,
                        razorpayOrderId: payment.order_id,
                        razorpaySubscriptionId: payment.subscription_id,
                        platformSubscriptionId: platformSubscription.id
                    }
                }
            });

            logger.info("Payment recorded from webhook", {
                paymentId: payment.id,
                amount: payment.amount / 100,
                platformSubscriptionId: platformSubscription.id
            });

            // Generate invoice if payment is captured
            if (payment.status === "captured") {
                try {
                    const invoiceService = createInvoiceNotificationService(prisma);

                    // Get subscription details for billing period calculation
                    const subscription = await prisma.platformSubscription.findUnique({
                        where: { id: platformSubscription.id },
                        include: {
                            plan: true,
                            adminProfile: {
                                include: {
                                    user: true
                                }
                            }
                        }
                    });

                    if (subscription && subscription.adminProfile) {
                        // Calculate billing period based on subscription start date and plan duration
                        const billingPeriodStart = subscription.currentPeriodEnd
                            ? new Date(subscription.currentPeriodEnd.getTime() - (subscription.plan.duration * 24 * 60 * 60 * 1000))
                            : subscription.startDate;

                        const billingPeriodEnd = subscription.currentPeriodEnd || new Date(
                            subscription.startDate.getTime() + (subscription.plan.duration * 24 * 60 * 60 * 1000)
                        );

                        // Determine if this is a renewal (check if subscription was already active)
                        const isRenewal = subscription.status === "ACTIVE";

                        const invoiceResult = await invoiceService.processSuccessfulPayment({
                            paymentId: paymentRecord.id,
                            userId: platformSubscription.adminProfile.userId,
                            planScope: PlanScope.PLATFORM,
                            platformSubscriptionId: platformSubscription.id,
                            billingPeriodStart,
                            billingPeriodEnd,
                            isRenewal,
                            nextBillingDate: subscription.nextBillingAt || undefined,
                        });

                        logger.info("Invoice generated for webhook payment", {
                            paymentId: payment.id,
                            platformSubscriptionId: platformSubscription.id,
                            invoiceId: invoiceResult.invoice.id,
                            invoiceNumber: invoiceResult.invoice.invoiceNumber,
                            emailSent: invoiceResult.emailSent,
                            isRenewal,
                        });
                    } else {
                        logger.error("Subscription or admin profile not found for invoice generation", {
                            paymentId: payment.id,
                            platformSubscriptionId: platformSubscription.id,
                        });
                    }
                } catch (invoiceError) {
                    logger.error("Failed to generate invoice for webhook payment", {
                        error: invoiceError instanceof Error ? invoiceError.message : invoiceError,
                        stack: invoiceError instanceof Error ? invoiceError.stack : undefined,
                        paymentId: payment.id,
                        platformSubscriptionId: platformSubscription.id,
                    });
                    // Don't fail the webhook processing if invoice generation fails
                }
            }

            return paymentRecord;
        }, 'record-payment', {
            paymentId: payment.id,
            subscriptionId: platformSubscription.id
        });
    }
}

// Export singleton instance
export const webhookProcessorService = new WebhookProcessorService();
