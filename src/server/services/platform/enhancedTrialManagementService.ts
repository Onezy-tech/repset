/**
 * Enhanced Trial Management Service
 * Implements requirements 1.1, 1.2, 1.3, 1.4 for proper trial-first logic
 * Handles trial subscription creation without immediate payment processing
 * Provides multi-gym eligibility checking functionality
 */

import { 
    GymStatus,
    PaymentStatus,
    PlanScope,
    PrismaClient,
    SubscriptionStatus,
    TrialStatus
 } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { PaymentProcessingError, PaymentProcessingErrorCode } from "../../../lib/errors/subscription-errors";
import { logger } from "../../../lib/logger";
import { razorpayService } from "../../../lib/services/razorpay";
import { paymentCircuitBreaker, retryPaymentOperation } from "../../../lib/utils/payment-retry";
import {
    PaymentOperationLogger,
    createLoggingContext
} from "../../../lib/utils/subscription-logging";
import { getEmailNotificationService } from "../email/emailNotificationService";
import { createGymStatusManagementService } from "./gymStatusManagementService";

// Input interfaces
export interface CreateTrialSubscriptionInput {
    planId: string;
    adminProfileId: string;
    billingCycle?: "monthly" | "yearly";
}

export interface PaymentOrderInput {
    subscriptionId: string;
    billingCycle?: "monthly" | "yearly";
}

export interface TrialPaymentVerificationInput {
    subscriptionId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
}

export interface ImmediatePaymentVerificationInput {
    planId: string;
    billingCycle: "monthly" | "yearly";
    userId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
}

// Result interfaces
export interface TrialSubscriptionResult {
    id: string;
    planId: string;
    adminProfileId: string;
    startDate: Date;
    trialEndDate: Date;
    status: SubscriptionStatus;
    trialStatus: TrialStatus;
    plan: {
        id: string;
        name: string;
        trialDuration: number;
        price: string;
        gymLimit: number;
    };
}

export interface PaymentOrderResult {
    orderId: string;
    amount: number;
    currency: string;
    subscriptionId: string;
}

export interface VerificationResult {
    verified: boolean;
    subscription?: TrialSubscriptionResult;
    paymentId?: string;
}

export interface MultiGymEligibilityResult {
    canRegisterGym: boolean;
    hasActiveSubscription: boolean;
    currentGymCount: number;
    gymLimit: number;
    planName?: string;
    subscriptionStatus?: SubscriptionStatus;
    trialStatus?: TrialStatus;
    reason: string;
}

export interface ExpiryResult {
    success: boolean;
    action: 'expired' | 'auto_charged' | 'grace_period';
    message: string;
    paymentAttempted?: boolean;
    paymentSuccessful?: boolean;
}

export interface TrialExpiryWarningResult {
    threeDayWarnings: number;
    oneDayWarnings: number;
    errors: string[];
}

export class EnhancedTrialManagementService {
    private prisma: PrismaClient;
    private emailService;

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
        this.emailService = getEmailNotificationService();
    }

    /**
     * Create trial subscription without immediate payment processing
     * Requirement 1.1: Start trial period immediately with ACTIVE subscription status and ACTIVE trial status
     * Requirement 1.2: Set trialEndDate based on plan's trialDuration and gym status to "on_trial"
     * Requirement 1.4: If user already has an active subscription with multi-gym capability, 
     * new gyms inherit current subscription status without new trials
     */
    async createTrialSubscription(
        input: CreateTrialSubscriptionInput
    ): Promise<TrialSubscriptionResult> {
        logger.info("Creating trial subscription", { input });

        // Check if admin already has an active subscription
        const existingSubscription = await this.prisma.platformSubscription.findUnique({
            where: { adminProfileId: input.adminProfileId },
            include: { plan: true },
        });

        // Requirement 1.4: If user already has active subscription with multi-gym capability,
        // return existing subscription details for inheritance logic
        if (
            existingSubscription &&
            (existingSubscription.status === SubscriptionStatus.ACTIVE ||
                existingSubscription.trialStatus === TrialStatus.ACTIVE)
        ) {
            logger.info("User already has active subscription, returning existing subscription for inheritance", {
                subscriptionId: existingSubscription.id,
                adminProfileId: input.adminProfileId,
                status: existingSubscription.status,
                trialStatus: existingSubscription.trialStatus,
            });

            return {
                ...existingSubscription,
                trialEndDate: existingSubscription.trialEndDate!,
                plan: {
                    ...existingSubscription.plan,
                    price: existingSubscription.plan.price.toNumber().toString(),
                },
            };
        }

        // Get the plan details
        const plan = await this.prisma.platformPlan.findUnique({
            where: { id: input.planId },
        });

        if (!plan) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Platform plan not found",
            });
        }

        if (plan.trialDuration <= 0) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Selected plan does not offer a trial period",
            });
        }

        const startDate = new Date();
        const trialEndDate = new Date(startDate);
        trialEndDate.setDate(trialEndDate.getDate() + plan.trialDuration);

        // Create or update the subscription with ACTIVE status (Requirement 1.1)
        const subscription = existingSubscription
            ? await this.prisma.platformSubscription.update({
                where: { id: existingSubscription.id },
                data: {
                    planId: input.planId,
                    startDate,
                    trialEndDate,
                    status: SubscriptionStatus.ACTIVE, // ACTIVE status during trial (Requirement 1.1)
                    trialStatus: TrialStatus.ACTIVE,
                },
                include: { plan: true },
            })
            : await this.prisma.platformSubscription.create({
                data: {
                    planId: input.planId,
                    adminProfileId: input.adminProfileId,
                    startDate,
                    trialEndDate,
                    status: SubscriptionStatus.ACTIVE, // ACTIVE status during trial (Requirement 1.1)
                    trialStatus: TrialStatus.ACTIVE,
                },
                include: { plan: true },
            });

        // Update gym status to ON_TRIAL (Requirement 1.2)
        const gymStatusService = createGymStatusManagementService(this.prisma);
        await gymStatusService.updateGymStatusForAdmin({
            adminProfileId: input.adminProfileId,
            newStatus: GymStatus.ON_TRIAL,
            reason: "Trial subscription started",
            subscriptionId: subscription.id,
        });

        logger.info("Trial subscription created successfully", {
            subscriptionId: subscription.id,
            adminProfileId: input.adminProfileId,
            trialEndDate,
        });

        return {
            ...subscription,
            trialEndDate: subscription.trialEndDate!,
            plan: {
                ...subscription.plan,
                price: subscription.plan.price.toNumber().toString(),
            },
        };
    }

    /**
     * Create payment order for a plan without creating subscription (for immediate payments)
     */
    async createPaymentOrderForPlan(planId: string, billingCycle: "monthly" | "yearly" = "monthly", userId: string): Promise<PaymentOrderResult> {
        const loggingContext = createLoggingContext({
            operation: 'create_payment_order_for_plan',
            metadata: { planId, billingCycle, userId }
        });

        logger.info("Creating payment order for plan without subscription", { planId, billingCycle });

        // Get plan details
        const plan = await this.prisma.platformPlan.findUnique({
            where: { id: planId },
        });

        if (!plan) {
            throw new PaymentProcessingError(
                "Plan not found",
                PaymentProcessingErrorCode.PAYMENT_ORDER_NOT_FOUND,
                {
                    userMessage: "Selected plan not found.",
                    context: { planId },
                    requestId: loggingContext.requestId
                }
            );
        }

        // Calculate amount based on billing cycle with immediate payment discounts
        let amount: number;
        const basePrice = plan.price.toNumber();

        if (billingCycle === "yearly") {
            // Apply 10% yearly discount + 10% immediate payment discount
            amount = razorpayService.rupeesToPaise(basePrice * 12 * 0.81);
        } else {
            // Apply 10% immediate payment discount for monthly
            amount = razorpayService.rupeesToPaise(basePrice * 0.9);
        }

        const orderData = {
            amount,
            currency: "INR",
            receipt: razorpayService.generateReceiptId("immediate"),
            notes: {
                plan_id: planId,
                user_id: userId,
                billing_cycle: billingCycle,
                payment_type: "immediate_payment",
            },
        };

        try {
            const order = await paymentCircuitBreaker.execute(async () => {
                return await razorpayService.createOrder(orderData);
            });

            logger.info("Payment order created for immediate payment", {
                planId,
                orderId: order.id,
                amount,
                billingCycle
            });

            return {
                orderId: order.id,
                amount,
                currency: "INR",
                subscriptionId: "", // No subscription created yet
            };

        } catch (error) {
            logger.error("Failed to create payment order for plan", { error, planId, billingCycle });
            throw new PaymentProcessingError(
                "Failed to create payment order",
                PaymentProcessingErrorCode.RAZORPAY_ORDER_CREATION_FAILED,
                {
                    cause: error as Error,
                    userMessage: "Failed to create payment order. Please try again.",
                    context: { planId, billingCycle },
                    requestId: loggingContext.requestId
                }
            );
        }
    }

    /**
     * Create payment order during trial for early conversion
     * Requirement 1.3: Allow payment processing to enable early conversion from trial to active
     */
    async createTrialPaymentOrder(subscriptionId: string, billingCycle: "monthly" | "yearly" = "monthly"): Promise<PaymentOrderResult> {
        const loggingContext = createLoggingContext({
            operation: 'create_trial_payment_order',
            metadata: { subscriptionId }
        });

        logger.info("Creating trial payment order", { subscriptionId });

        let subscription: {
            id: string;
            planId: string;
            adminProfileId: string;
            startDate: Date;
            trialEndDate: Date | null;
            status: SubscriptionStatus;
            trialStatus: TrialStatus;
            razorpaySubscriptionId: string | null;
            plan: {
                id: string;
                name: string;
                description: string | null;
                price: any; // Prisma Decimal type
                duration: number;
                trialDuration: number;
                gymLimit: number;
                razorpayPlanId: string | null;
            };
        } | null;

        try {
            subscription = await this.prisma.platformSubscription.findUnique({
                where: { id: subscriptionId },
                include: { plan: true },
            });

            if (!subscription) {
                const error = new PaymentProcessingError(
                    "Subscription not found",
                    PaymentProcessingErrorCode.PAYMENT_ORDER_NOT_FOUND,
                    {
                        userMessage: "Subscription not found for payment order creation.",
                        context: { subscriptionId },
                        requestId: loggingContext.requestId
                    }
                );

                PaymentOperationLogger.logPaymentError({
                    ...loggingContext,
                    subscriptionId,
                    error,
                    errorCode: PaymentProcessingErrorCode.PAYMENT_ORDER_NOT_FOUND
                });

                throw error;
            }

            // At this point, subscription is guaranteed to be non-null

            if (subscription.trialStatus !== TrialStatus.ACTIVE) {
                const error = new PaymentProcessingError(
                    `Trial is not active for early conversion. Current status: ${subscription.trialStatus}`,
                    PaymentProcessingErrorCode.PAYMENT_VERIFICATION_FAILED,
                    {
                        userMessage: "Trial is not in a valid state for payment processing.",
                        context: {
                            subscriptionId,
                            trialStatus: subscription.trialStatus,
                            subscriptionStatus: subscription.status
                        },
                        requestId: loggingContext.requestId,
                        userId: subscription.adminProfileId
                    }
                );

                PaymentOperationLogger.logPaymentError({
                    ...loggingContext,
                    subscriptionId,
                    error,
                    errorCode: PaymentProcessingErrorCode.PAYMENT_VERIFICATION_FAILED
                });

                throw error;
            }

        } catch (error) {
            if (error instanceof PaymentProcessingError) {
                throw error;
            }

            const paymentError = new PaymentProcessingError(
                "Failed to retrieve subscription for payment order",
                PaymentProcessingErrorCode.RAZORPAY_ORDER_CREATION_FAILED,
                {
                    cause: error as Error,
                    userMessage: "Unable to process payment order. Please try again.",
                    context: { subscriptionId },
                    requestId: loggingContext.requestId
                }
            );

            PaymentOperationLogger.logPaymentError({
                ...loggingContext,
                subscriptionId,
                error: paymentError,
                errorCode: PaymentProcessingErrorCode.RAZORPAY_ORDER_CREATION_FAILED
            });

            throw paymentError;
        }

        // Create payment order with retry logic and circuit breaker
        const createOrderOperation = async () => {
            // At this point, subscription is guaranteed to be non-null due to earlier checks
            if (!subscription) {
                throw new Error("Subscription is null - this should not happen");
            }

            // Calculate amount based on billing cycle with immediate payment discounts
            let amount: number;
            const basePrice = subscription.plan.price.toNumber();

            if (billingCycle === "yearly") {
                // Apply 10% yearly discount + 10% immediate payment discount
                // Total: basePrice * 12 * 0.9 (yearly) * 0.9 (immediate) = basePrice * 12 * 0.81
                amount = razorpayService.rupeesToPaise(basePrice * 12 * 0.81);
            } else {
                // Apply 10% immediate payment discount for monthly
                amount = razorpayService.rupeesToPaise(basePrice * 0.9);
            }

            const orderData = {
                amount,
                currency: "INR",
                receipt: razorpayService.generateReceiptId("trial"),
                notes: {
                    subscription_id: subscriptionId,
                    plan_id: subscription.planId,
                    admin_profile_id: subscription.adminProfileId,
                    conversion_type: "early_trial_conversion",
                    billing_cycle: billingCycle,
                },
            };

            try {
                const order = await paymentCircuitBreaker.execute(async () => {
                    return await razorpayService.createOrder(orderData);
                });

                // Log successful order creation
                PaymentOperationLogger.logPaymentOrderCreation({
                    ...loggingContext,
                    subscriptionId,
                    orderId: order.id,
                    amount,
                    currency: "INR",
                    planId: subscription.planId
                });

                return {
                    orderId: order.id,
                    amount,
                    currency: "INR",
                    subscriptionId,
                };

            } catch (error) {
                const razorpayError = error as any;

                // Determine specific error type
                let errorCode = PaymentProcessingErrorCode.RAZORPAY_ORDER_CREATION_FAILED;
                let userMessage = "Failed to create payment order. Please try again.";

                if (razorpayError?.error?.code === 'BAD_REQUEST_ERROR') {
                    errorCode = PaymentProcessingErrorCode.PAYMENT_VERIFICATION_FAILED;
                    userMessage = "Invalid payment request. Please check your details.";
                } else if (razorpayError?.code === 'ENOTFOUND' || razorpayError?.code === 'ECONNRESET') {
                    errorCode = PaymentProcessingErrorCode.RAZORPAY_SERVICE_UNAVAILABLE;
                    userMessage = "Payment service is temporarily unavailable. Please try again later.";
                } else if (razorpayError?.code === 'ETIMEDOUT') {
                    errorCode = PaymentProcessingErrorCode.PAYMENT_TIMEOUT;
                    userMessage = "Payment request timed out. Please try again.";
                }

                const paymentError = new PaymentProcessingError(
                    `Failed to create Razorpay order: ${razorpayError.message || 'Unknown error'}`,
                    errorCode,
                    {
                        cause: error as Error,
                        razorpayError: razorpayError,
                        userMessage,
                        context: {
                            subscriptionId,
                            amount,
                            orderData: { ...orderData, notes: '[REDACTED]' }
                        },
                        requestId: loggingContext.requestId,
                        userId: subscription.adminProfileId
                    }
                );

                PaymentOperationLogger.logPaymentError({
                    ...loggingContext,
                    subscriptionId,
                    error: paymentError,
                    errorCode,
                    razorpayData: razorpayError
                });

                throw paymentError;
            }
        };

        // Execute with retry logic
        const retryResult = await retryPaymentOperation(createOrderOperation, {
            context: {
                subscriptionId,
                requestId: loggingContext.requestId,
                userId: subscription!.adminProfileId // Non-null assertion since we checked above
            }
        });

        if (retryResult.success && retryResult.result) {
            logger.info("Trial payment order created successfully", {
                subscriptionId,
                orderId: retryResult.result.orderId,
                amount: retryResult.result.amount,
                retryCount: retryResult.retryCount
            });

            return retryResult.result;
        }

        // If we get here, all retries failed
        const finalError = new PaymentProcessingError(
            "Failed to create payment order after all retry attempts",
            PaymentProcessingErrorCode.RAZORPAY_ORDER_CREATION_FAILED,
            {
                cause: retryResult.error,
                userMessage: "Unable to create payment order. Please try again later or contact support.",
                context: {
                    subscriptionId,
                    retryCount: retryResult.retryCount,
                    totalAttempts: retryResult.totalAttempts
                },
                requestId: loggingContext.requestId,
                userId: subscription!.adminProfileId // Non-null assertion since we checked above
            }
        );

        PaymentOperationLogger.logPaymentError({
            ...loggingContext,
            subscriptionId,
            error: finalError,
            errorCode: PaymentProcessingErrorCode.RAZORPAY_ORDER_CREATION_FAILED,
            retryCount: retryResult.retryCount
        });

        throw finalError;
    }

    /**
     * Verify immediate payment and create subscription after successful payment
     */
    async verifyImmediatePayment(input: ImmediatePaymentVerificationInput): Promise<VerificationResult> {
        const loggingContext = createLoggingContext({
            operation: 'verify_immediate_payment',
            metadata: {
                planId: input.planId,
                billingCycle: input.billingCycle,
                orderId: input.razorpay_order_id,
                paymentId: input.razorpay_payment_id
            }
        });

        logger.info("Starting immediate payment verification", {
            planId: input.planId,
            billingCycle: input.billingCycle,
            userId: input.userId,
            orderId: input.razorpay_order_id,
            paymentId: input.razorpay_payment_id
        });

        // Verify payment signature
        let isValid: boolean;
        try {
            isValid = await paymentCircuitBreaker.execute(async () => {
                return await razorpayService.verifyPayment({
                    razorpay_order_id: input.razorpay_order_id,
                    razorpay_payment_id: input.razorpay_payment_id,
                    razorpay_signature: input.razorpay_signature,
                });
            });

            logger.info("Payment signature verification result", {
                isValid,
                paymentId: input.razorpay_payment_id
            });
        } catch (verifyError) {
            logger.error("Payment signature verification failed", {
                error: verifyError,
                paymentId: input.razorpay_payment_id
            });
            return { verified: false };
        }

        if (!isValid) {
            logger.warn("Payment signature is invalid", { paymentId: input.razorpay_payment_id });
            return { verified: false };
        }

        try {
            // Get admin profile
            logger.info("Looking up admin profile", { userId: input.userId });
            const adminProfile = await this.prisma.adminProfile.findUnique({
                where: { userId: input.userId },
            });

            if (!adminProfile) {
                logger.error("Admin profile not found", { userId: input.userId });
                throw new Error(`Admin profile not found for user: ${input.userId}`);
            }

            logger.info("Admin profile found", {
                adminProfileId: adminProfile.id,
                userId: input.userId
            });

            // Create subscription after successful payment
            logger.info("Creating subscription after successful payment", {
                planId: input.planId,
                adminProfileId: adminProfile.id,
                billingCycle: input.billingCycle
            });

            const subscription = await this.createTrialSubscription({
                planId: input.planId,
                adminProfileId: adminProfile.id,
                billingCycle: input.billingCycle,
            });

            logger.info("Subscription created successfully", {
                subscriptionId: subscription.id,
                planId: input.planId,
                status: subscription.status,
                trialStatus: subscription.trialStatus
            });

            // Get payment details
            logger.info("Retrieving payment details from Razorpay", { paymentId: input.razorpay_payment_id });
            const paymentResult = await razorpayService.getPayment(input.razorpay_payment_id);

            if (!paymentResult.success || !paymentResult.payment) {
                logger.error("Failed to get payment details from Razorpay", {
                    paymentId: input.razorpay_payment_id,
                    success: paymentResult.success,
                    hasPayment: !!paymentResult.payment
                });
                throw new Error("Failed to get payment details from Razorpay");
            }

            logger.info("Payment details retrieved", {
                paymentId: input.razorpay_payment_id,
                amount: paymentResult.payment.amount,
                status: paymentResult.payment.status,
                currency: paymentResult.payment.currency
            });

            // Create payment record
            logger.info("Creating payment record in database", {
                userId: input.userId,
                subscriptionId: subscription.id,
                amount: razorpayService.paiseToRupees(paymentResult.payment.amount)
            });

            const paymentRecord = await this.prisma.payment.create({
                data: {
                    userId: input.userId,
                    platformSubscriptionId: subscription.id,
                    planScope: PlanScope.PLATFORM,
                    amount: razorpayService.paiseToRupees(paymentResult.payment.amount),
                    currency: "INR",
                    providerOrderId: input.razorpay_order_id,
                    providerPaymentId: input.razorpay_payment_id,
                    providerSignature: input.razorpay_signature,
                    status: PaymentStatus.CAPTURED,
                },
            });

            logger.info("Payment record created", { paymentRecordId: paymentRecord.id });

            // Update subscription to active (immediate payment gets full access)
            logger.info("Updating subscription to active status", { subscriptionId: subscription.id });
            const updatedSubscription = await this.prisma.platformSubscription.update({
                where: { id: subscription.id },
                data: {
                    status: SubscriptionStatus.ACTIVE,
                    trialStatus: TrialStatus.CONVERTED, // Mark as converted since payment was immediate
                },
                include: { plan: true },
            });

            logger.info("Subscription updated to active", {
                subscriptionId: updatedSubscription.id,
                status: updatedSubscription.status,
                trialStatus: updatedSubscription.trialStatus
            });

            // Create Razorpay subscription for recurring billing
            let razorpaySubscriptionId: string | undefined;
            try {
                logger.info("Creating Razorpay subscription for recurring billing", {
                    subscriptionId: subscription.id,
                    billingCycle: input.billingCycle
                });

                // Get full plan details from database
                const fullPlan = await this.prisma.platformPlan.findUnique({
                    where: { id: input.planId },
                });

                if (!fullPlan) {
                    throw new Error(`Plan ${input.planId} not found`);
                }

                // Ensure plan exists in Razorpay
                let razorpayPlanId = fullPlan.razorpayPlanId;

                if (!razorpayPlanId) {
                    logger.info("Creating Razorpay plan", { planId: fullPlan.id });
                    const razorpayPlan = await razorpayService.createPlan({
                        id: fullPlan.id,
                        name: fullPlan.name,
                        description: fullPlan.description || undefined,
                        price: fullPlan.price.toNumber(),
                        duration: fullPlan.duration,
                        trialDuration: fullPlan.trialDuration,
                        gymLimit: fullPlan.gymLimit,
                    });

                    razorpayPlanId = razorpayPlan.id;

                    await this.prisma.platformPlan.update({
                        where: { id: fullPlan.id },
                        data: { razorpayPlanId },
                    });

                    logger.info("Razorpay plan created and updated", {
                        planId: fullPlan.id,
                        razorpayPlanId
                    });
                }

                // Calculate when Razorpay subscription should start (after total duration: plan + trial bonus)
                const now = new Date();
                const subscriptionStartDate = new Date(now);

                // Add plan duration
                if (input.billingCycle === "yearly") {
                    subscriptionStartDate.setFullYear(subscriptionStartDate.getFullYear() + 1);
                } else {
                    subscriptionStartDate.setMonth(subscriptionStartDate.getMonth() + 1);
                }

                // Add trial duration as bonus
                subscriptionStartDate.setDate(subscriptionStartDate.getDate() + fullPlan.trialDuration);

                // Create Razorpay subscription starting after total duration (plan + trial bonus)
                const razorpaySubscription = await razorpayService.createSubscription({
                    plan_id: razorpayPlanId,
                    customer_notify: true,
                    total_count: 12,
                    start_at: Math.floor(subscriptionStartDate.getTime() / 1000), // Start after total duration
                    notes: {
                        platform_subscription_id: subscription.id,
                        admin_profile_id: adminProfile.id,
                        conversion_type: "immediate_payment",
                        billing_cycle: input.billingCycle,
                        total_duration_days: String(input.billingCycle === "yearly" ? 365 + fullPlan.trialDuration : 30 + fullPlan.trialDuration),
                    },
                });

                razorpaySubscriptionId = razorpaySubscription.id;

                // Update local subscription with Razorpay subscription ID
                await this.prisma.platformSubscription.update({
                    where: { id: subscription.id },
                    data: { razorpaySubscriptionId },
                });

                logger.info("Razorpay subscription created successfully", {
                    subscriptionId: subscription.id,
                    razorpaySubscriptionId: razorpaySubscription.id,
                    billingCycle: input.billingCycle,
                    nextDueDate: subscriptionStartDate.toISOString(),
                    totalDurationDays: input.billingCycle === "yearly" ? 365 + fullPlan.trialDuration : 30 + fullPlan.trialDuration
                });

            } catch (razorpayError) {
                logger.warn("Failed to create Razorpay subscription, continuing with local activation", {
                    error: razorpayError,
                    subscriptionId: subscription.id
                });
                // Don't fail the entire process if Razorpay subscription creation fails
            }

            // Update gym status to ACTIVE
            logger.info("Updating gym status to ACTIVE", { adminProfileId: adminProfile.id });
            const gymStatusService = createGymStatusManagementService(this.prisma);
            await gymStatusService.updateGymStatusForAdmin({
                adminProfileId: adminProfile.id,
                newStatus: GymStatus.ACTIVE,
                reason: "Immediate payment completed - full access granted",
                subscriptionId: subscription.id,
            });

            logger.info("Immediate payment verification completed successfully", {
                subscriptionId: subscription.id,
                paymentId: input.razorpay_payment_id,
                paymentRecordId: paymentRecord.id,
                billingCycle: input.billingCycle,
                adminProfileId: adminProfile.id,
                razorpaySubscriptionId: razorpaySubscriptionId || 'not_created'
            });

            return {
                verified: true,
                subscription: {
                    ...updatedSubscription,
                    trialEndDate: updatedSubscription.trialEndDate!,
                    plan: {
                        ...updatedSubscription.plan,
                        price: updatedSubscription.plan.price.toNumber().toString(),
                    },
                },
                paymentId: paymentRecord.id,
            };
        } catch (error) {
            logger.error("Failed to verify immediate payment - detailed error", {
                error: error instanceof Error ? {
                    message: error.message,
                    stack: error.stack,
                    name: error.name
                } : error,
                input: {
                    planId: input.planId,
                    billingCycle: input.billingCycle,
                    userId: input.userId,
                    orderId: input.razorpay_order_id,
                    paymentId: input.razorpay_payment_id
                },
                operation: 'verify_immediate_payment'
            });

            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: `Failed to verify immediate payment: ${error instanceof Error ? error.message : "Unknown error"}`,
            });
        }
    }

    /**
     * Verify trial payment and handle early conversion
     * Requirement 2.2: Create Razorpay subscription with start date after trial ends and update local status to active
     */
    async verifyTrialPayment(input: TrialPaymentVerificationInput): Promise<VerificationResult> {
        const loggingContext = createLoggingContext({
            operation: 'verify_trial_payment',
            metadata: {
                subscriptionId: input.subscriptionId,
                orderId: input.razorpay_order_id,
                paymentId: input.razorpay_payment_id
            }
        });

        logger.info("Verifying trial payment", { subscriptionId: input.subscriptionId });

        // Verify payment signature with error handling
        let isValid: boolean;
        try {
            isValid = await paymentCircuitBreaker.execute(async () => {
                return await razorpayService.verifyPayment({
                    razorpay_order_id: input.razorpay_order_id,
                    razorpay_payment_id: input.razorpay_payment_id,
                    razorpay_signature: input.razorpay_signature,
                });
            });

            // Log verification attempt
            PaymentOperationLogger.logPaymentVerification({
                ...loggingContext,
                subscriptionId: input.subscriptionId,
                orderId: input.razorpay_order_id,
                paymentId: input.razorpay_payment_id,
                success: isValid,
                signature: input.razorpay_signature
            });

            if (!isValid) {
                const error = new PaymentProcessingError(
                    "Invalid payment signature",
                    PaymentProcessingErrorCode.PAYMENT_SIGNATURE_INVALID,
                    {
                        userMessage: "Payment verification failed. Please contact support if amount was deducted.",
                        context: {
                            subscriptionId: input.subscriptionId,
                            orderId: input.razorpay_order_id,
                            paymentId: input.razorpay_payment_id
                        },
                        requestId: loggingContext.requestId
                    }
                );

                PaymentOperationLogger.logPaymentError({
                    ...loggingContext,
                    subscriptionId: input.subscriptionId,
                    orderId: input.razorpay_order_id,
                    paymentId: input.razorpay_payment_id,
                    error,
                    errorCode: PaymentProcessingErrorCode.PAYMENT_SIGNATURE_INVALID
                });

                return { verified: false };
            }

        } catch (error) {
            const paymentError = new PaymentProcessingError(
                "Failed to verify payment signature",
                PaymentProcessingErrorCode.PAYMENT_VERIFICATION_FAILED,
                {
                    cause: error as Error,
                    userMessage: "Unable to verify payment. Please try again or contact support.",
                    context: {
                        subscriptionId: input.subscriptionId,
                        orderId: input.razorpay_order_id,
                        paymentId: input.razorpay_payment_id
                    },
                    requestId: loggingContext.requestId
                }
            );

            PaymentOperationLogger.logPaymentError({
                ...loggingContext,
                subscriptionId: input.subscriptionId,
                orderId: input.razorpay_order_id,
                paymentId: input.razorpay_payment_id,
                error: paymentError,
                errorCode: PaymentProcessingErrorCode.PAYMENT_VERIFICATION_FAILED
            });

            throw paymentError;
        }

        try {
            const subscription = await this.prisma.platformSubscription.findUnique({
                where: { id: input.subscriptionId },
                include: {
                    adminProfile: {
                        include: { user: true },
                    },
                    plan: true,
                },
            });

            if (!subscription) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Subscription not found",
                });
            }

            // Get payment details from Razorpay
            const paymentResult = await razorpayService.getPayment(input.razorpay_payment_id);

            if (!paymentResult.success || !paymentResult.payment) {
                logger.warn("Failed to retrieve payment details from Razorpay", {
                    paymentId: input.razorpay_payment_id,
                    subscriptionId: input.subscriptionId
                });
                return { verified: false };
            }

            const payment = paymentResult.payment;

            // Check if payment was actually successful (captured)
            if (payment.status !== 'captured') {
                logger.warn("Payment not captured, cannot convert trial to active", {
                    paymentId: input.razorpay_payment_id,
                    paymentStatus: payment.status,
                    subscriptionId: input.subscriptionId
                });
                return { verified: false };
            }

            // Create payment record
            const paymentRecord = await this.prisma.payment.create({
                data: {
                    userId: subscription.adminProfile.userId,
                    platformSubscriptionId: input.subscriptionId,
                    planScope: PlanScope.PLATFORM,
                    amount: razorpayService.paiseToRupees(payment.amount),
                    currency: "INR",
                    providerOrderId: input.razorpay_order_id,
                    providerPaymentId: input.razorpay_payment_id,
                    providerSignature: input.razorpay_signature,
                    status: PaymentStatus.CAPTURED,
                },
            });

            // Create Razorpay subscription with start date after trial ends (Requirement 2.2)
            let razorpaySubscriptionId: string | undefined;

            if (subscription.trialEndDate) {
                try {
                    // Ensure plan exists in Razorpay
                    let razorpayPlanId = subscription.plan.razorpayPlanId;

                    if (!razorpayPlanId) {
                        const razorpayPlan = await razorpayService.createPlan({
                            id: subscription.plan.id,
                            name: subscription.plan.name,
                            description: subscription.plan.description || undefined,
                            price: subscription.plan.price.toNumber(),
                            duration: subscription.plan.duration,
                            trialDuration: subscription.plan.trialDuration,
                            gymLimit: subscription.plan.gymLimit,
                        });

                        razorpayPlanId = razorpayPlan.id;

                        await this.prisma.platformPlan.update({
                            where: { id: subscription.plan.id },
                            data: { razorpayPlanId },
                        });
                    }

                    // Calculate when Razorpay subscription should start (after total duration: plan + trial bonus)
                    const now = new Date();
                    const subscriptionStartDate = new Date(now);

                    // Get billing cycle from payment notes
                    const billingCycle = payment.notes?.billing_cycle || "monthly";

                    // Add plan duration
                    if (billingCycle === "yearly") {
                        subscriptionStartDate.setFullYear(subscriptionStartDate.getFullYear() + 1);
                    } else {
                        subscriptionStartDate.setMonth(subscriptionStartDate.getMonth() + 1);
                    }

                    // Add trial duration as bonus
                    subscriptionStartDate.setDate(subscriptionStartDate.getDate() + subscription.plan.trialDuration);

                    // Create Razorpay subscription starting after total duration (plan + trial bonus)
                    const razorpaySubscription = await razorpayService.createSubscription({
                        plan_id: razorpayPlanId,
                        customer_notify: true,
                        total_count: 12,
                        start_at: Math.floor(subscriptionStartDate.getTime() / 1000), // Start after total duration
                        notes: {
                            platform_subscription_id: input.subscriptionId,
                            admin_profile_id: subscription.adminProfileId,
                            conversion_type: "early_trial_conversion",
                            billing_cycle: billingCycle,
                            total_duration_days: String(billingCycle === "yearly" ? 365 + subscription.plan.trialDuration : 30 + subscription.plan.trialDuration),
                        },
                    });

                    razorpaySubscriptionId = razorpaySubscription.id;

                    // Log successful Razorpay subscription creation with correct timing
                    logger.info("Razorpay subscription created with correct duration", {
                        subscriptionId: input.subscriptionId,
                        razorpaySubscriptionId: razorpaySubscription.id,
                        billingCycle,
                        nextDueDate: subscriptionStartDate.toISOString(),
                        totalDurationDays: billingCycle === "yearly" ? 365 + subscription.plan.trialDuration : 30 + subscription.plan.trialDuration
                    });
                } catch (error) {
                    logger.warn("Failed to create Razorpay subscription, continuing with local activation", { error });
                }
            }

            // Calculate subscription end date: plan duration + trial duration as bonus
            const now = new Date();
            const subscriptionEndDate = new Date(now);

            // Get billing cycle from payment notes or default to monthly
            const billingCycle = payment.notes?.billing_cycle || "monthly";

            // Add plan duration
            if (billingCycle === "yearly") {
                subscriptionEndDate.setFullYear(subscriptionEndDate.getFullYear() + 1);
            } else {
                subscriptionEndDate.setMonth(subscriptionEndDate.getMonth() + 1);
            }

            // Add trial duration as bonus (everyone gets this)
            subscriptionEndDate.setDate(subscriptionEndDate.getDate() + subscription.plan.trialDuration);

            // Log the calculated duration for audit purposes
            logger.info("Calculated subscription duration with trial bonus", {
                subscriptionId: input.subscriptionId,
                billingCycle,
                planDuration: billingCycle === "yearly" ? "12 months" : "1 month",
                trialBonus: `${subscription.plan.trialDuration} days`,
                totalDurationDays: billingCycle === "yearly" ? 365 + subscription.plan.trialDuration : 30 + subscription.plan.trialDuration,
                calculatedEndDate: subscriptionEndDate.toISOString(),
                razorpayNextDue: subscriptionEndDate.toISOString()
            });

            // Update subscription to active while maintaining trial period (Requirement 2.2)
            const updatedSubscription = await this.prisma.platformSubscription.update({
                where: { id: input.subscriptionId },
                data: {
                    status: SubscriptionStatus.ACTIVE, // Local status active
                    trialStatus: TrialStatus.CONVERTED,
                    razorpaySubscriptionId,
                    // Note: Store subscription end date in notes or separate field if needed
                    // For now, we'll calculate duration dynamically based on billing cycle
                },
                include: { plan: true },
            });

            // Update gym status to ACTIVE
            const gymStatusService = createGymStatusManagementService(this.prisma);
            await gymStatusService.updateGymStatusForAdmin({
                adminProfileId: subscription.adminProfileId,
                newStatus: GymStatus.ACTIVE,
                reason: "Trial converted to active subscription via early payment",
                subscriptionId: subscription.id,
            });

            logger.info("Trial payment verified and converted", {
                subscriptionId: input.subscriptionId,
                paymentId: input.razorpay_payment_id,
                razorpaySubscriptionId,
            });

            return {
                verified: true,
                subscription: {
                    ...updatedSubscription,
                    trialEndDate: updatedSubscription.trialEndDate!,
                    plan: {
                        ...updatedSubscription.plan,
                        price: updatedSubscription.plan.price.toNumber().toString(),
                    },
                },
                paymentId: paymentRecord.id,
            };
        } catch (error) {
            logger.error("Failed to verify trial payment", { error, input });
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: `Failed to verify payment: ${error instanceof Error ? error.message : "Unknown error"}`,
            });
        }
    }

    /**
     * Handle trial expiry with payment attempt and grace period
     * Requirement 2.3: Set gym status to "expired" and subscription status to "trial_expired" when trial ends
     * Requirement 2.5: Add grace period handling for payment completion after trial expiry
     */
    async handleTrialExpiry(subscriptionId: string, gracePeriodDays: number = 3): Promise<ExpiryResult> {
        logger.info("Handling trial expiry", { subscriptionId, gracePeriodDays });

        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { id: subscriptionId },
            include: {
                plan: true,
                adminProfile: {
                    include: { user: true },
                },
            },
        });

        if (!subscription) {
            throw new Error(`Subscription ${subscriptionId} not found`);
        }

        const now = new Date();
        const trialEndDate = subscription.trialEndDate;

        if (!trialEndDate) {
            throw new Error(`Subscription ${subscriptionId} has no trial end date`);
        }

        // Check if we're still in grace period
        const gracePeriodEnd = new Date(trialEndDate);
        gracePeriodEnd.setDate(gracePeriodEnd.getDate() + gracePeriodDays);

        if (now <= gracePeriodEnd) {
            // Still in grace period - set to trial expired but allow payment
            await this.prisma.platformSubscription.update({
                where: { id: subscriptionId },
                data: {
                    trialStatus: TrialStatus.EXPIRED,
                    status: SubscriptionStatus.ACTIVE, // Keep active during grace period
                },
            });

            // Update gym status to EXPIRED but keep some access during grace period
            const gymStatusService = createGymStatusManagementService(this.prisma);
            await gymStatusService.updateGymStatusForAdmin({
                adminProfileId: subscription.adminProfileId,
                newStatus: GymStatus.EXPIRED,
                reason: `Trial period expired, grace period until ${gracePeriodEnd.toDateString()}`,
                subscriptionId: subscription.id,
            });

            logger.info("Trial expired but in grace period", {
                subscriptionId,
                gracePeriodEnd,
                adminProfileId: subscription.adminProfileId,
            });

            return {
                success: true,
                action: 'grace_period',
                message: `Trial expired but grace period active until ${gracePeriodEnd.toDateString()}`,
            };
        }

        // Grace period has ended - fully expire subscription
        await this.prisma.platformSubscription.update({
            where: { id: subscriptionId },
            data: {
                trialStatus: TrialStatus.EXPIRED,
                status: SubscriptionStatus.EXPIRED, // Set to expired when grace period ends
            },
        });

        // Update gym status to EXPIRED (Requirement 2.3)
        const gymStatusService = createGymStatusManagementService(this.prisma);
        await gymStatusService.updateGymStatusForAdmin({
            adminProfileId: subscription.adminProfileId,
            newStatus: GymStatus.EXPIRED,
            reason: "Trial period and grace period expired without payment",
            subscriptionId: subscription.id,
        });

        // Send trial expired notification
        await this.sendTrialExpiredNotification(subscription);

        logger.info("Trial and grace period expired", {
            subscriptionId,
            adminProfileId: subscription.adminProfileId,
        });

        return {
            success: true,
            action: 'expired',
            message: 'Trial period and grace period expired without payment',
        };
    }

    /**
     * Check multi-gym eligibility for existing subscription holders
     * Requirement 1.4: If user already has an active subscription with multi-gym capability, 
     * new gyms inherit current subscription status without new trials
     */
    async checkMultiGymEligibility(adminProfileId: string): Promise<MultiGymEligibilityResult> {
        logger.info("Checking multi-gym eligibility", { adminProfileId });

        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { adminProfileId },
            include: { plan: true },
        });

        if (!subscription) {
            return {
                canRegisterGym: false,
                hasActiveSubscription: false,
                currentGymCount: 0,
                gymLimit: 0,
                reason: "No active subscription found",
            };
        }

        // Check if subscription is active or in trial
        const isActiveOrTrial =
            subscription.status === SubscriptionStatus.ACTIVE ||
            subscription.trialStatus === TrialStatus.ACTIVE;

        if (!isActiveOrTrial) {
            return {
                canRegisterGym: false,
                hasActiveSubscription: false,
                currentGymCount: 0,
                gymLimit: subscription.plan.gymLimit,
                planName: subscription.plan.name,
                subscriptionStatus: subscription.status,
                trialStatus: subscription.trialStatus,
                reason: "Subscription is not active or in trial period",
            };
        }

        // Get current gym count
        const currentGymCount = await this.prisma.gym.count({
            where: {
                creatorId: adminProfileId,
                deletedAt: null,
            },
        });

        const gymLimit = subscription.plan.gymLimit;
        const canRegisterGym = gymLimit === -1 || currentGymCount < gymLimit;

        return {
            canRegisterGym,
            hasActiveSubscription: true,
            currentGymCount,
            gymLimit,
            planName: subscription.plan.name,
            subscriptionStatus: subscription.status,
            trialStatus: subscription.trialStatus,
            reason: canRegisterGym
                ? "Eligible for additional gym registration"
                : `Gym limit reached (${currentGymCount}/${gymLimit})`,
        };
    }

    /**
     * Send trial expired notification
     */
    private async sendTrialExpiredNotification(subscription: any): Promise<void> {
        if (!subscription.adminProfile?.user) return;

        try {
            await this.emailService.sendRawEmail({
                to: subscription.adminProfile.user.email,
                subject: `Your ${subscription.plan.name} trial has expired`,
                html: this.generateTrialExpiredEmailHtml({
                    userName: subscription.adminProfile.user.name || 'User',
                    planName: subscription.plan.name,
                    upgradeUrl: `${process.env.NEXTAUTH_URL}/subscription`,
                }),
                text: `Hi ${subscription.adminProfile.user.name || 'User'},\n\nYour ${subscription.plan.name} trial has expired. Your gym status has been updated to reflect this change.\n\nUpgrade now to reactivate your subscription: ${process.env.NEXTAUTH_URL}/subscription`,
            });
        } catch (error) {
            logger.error('Failed to send trial expired notification:', error);
        }
    }

    /**
     * Generate HTML for trial expired email
     */
    private generateTrialExpiredEmailHtml(data: {
        userName: string;
        planName: string;
        upgradeUrl: string;
    }): string {
        return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Trial Expired</h2>
        <p>Hi ${data.userName},</p>
        <p>Your <strong>${data.planName}</strong> trial has expired. Your gym status has been updated to reflect this change.</p>
        <p>To reactivate your subscription and restore full access to premium features, please upgrade now.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${data.upgradeUrl}" style="background-color: #dc3545; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Upgrade Now</a>
        </div>
        <p>If you have any questions, please contact our support team.</p>
        <p>Best regards,<br>The Repset Team</p>
      </div>
    `;
    }

    /**
     * Send trial expiry warnings
     * Requirement 4.1: Notify users 3 days and 1 day before expiry
     */
    async sendTrialExpiryWarnings(): Promise<{
        threeDayWarnings: number;
        oneDayWarnings: number;
        errors: string[];
    }> {
        logger.info("Sending trial expiry warnings");

        const now = new Date();
        const threeDaysFromNow = new Date(now);
        threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

        const oneDayFromNow = new Date(now);
        oneDayFromNow.setDate(oneDayFromNow.getDate() + 1);

        let threeDayWarnings = 0;
        let oneDayWarnings = 0;
        const errors: string[] = [];

        try {
            // Find subscriptions expiring in 3 days
            const threeDayExpiring = await this.prisma.platformSubscription.findMany({
                where: {
                    trialStatus: TrialStatus.ACTIVE,
                    trialEndDate: {
                        gte: new Date(threeDaysFromNow.getFullYear(), threeDaysFromNow.getMonth(), threeDaysFromNow.getDate()),
                        lt: new Date(threeDaysFromNow.getFullYear(), threeDaysFromNow.getMonth(), threeDaysFromNow.getDate() + 1),
                    },
                },
                include: {
                    plan: true,
                    adminProfile: {
                        include: { user: true },
                    },
                },
            });

            // Send 3-day warnings
            for (const subscription of threeDayExpiring) {
                try {
                    await this.sendTrialExpiryWarning(subscription, 3);
                    threeDayWarnings++;
                } catch (error) {
                    errors.push(`Failed to send 3-day warning for ${subscription.id}: ${error}`);
                }
            }

            // Find subscriptions expiring in 1 day
            const oneDayExpiring = await this.prisma.platformSubscription.findMany({
                where: {
                    trialStatus: TrialStatus.ACTIVE,
                    trialEndDate: {
                        gte: new Date(oneDayFromNow.getFullYear(), oneDayFromNow.getMonth(), oneDayFromNow.getDate()),
                        lt: new Date(oneDayFromNow.getFullYear(), oneDayFromNow.getMonth(), oneDayFromNow.getDate() + 1),
                    },
                },
                include: {
                    plan: true,
                    adminProfile: {
                        include: { user: true },
                    },
                },
            });

            // Send 1-day warnings and update status to EXPIRING_SOON
            for (const subscription of oneDayExpiring) {
                try {
                    await this.sendTrialExpiryWarning(subscription, 1);

                    // Update trial status to EXPIRING_SOON
                    await this.prisma.platformSubscription.update({
                        where: { id: subscription.id },
                        data: { trialStatus: TrialStatus.EXPIRING_SOON },
                    });

                    oneDayWarnings++;
                } catch (error) {
                    errors.push(`Failed to send 1-day warning for ${subscription.id}: ${error}`);
                }
            }

            logger.info("Trial expiry warnings sent", {
                threeDayWarnings,
                oneDayWarnings,
                errors: errors.length,
            });

            return { threeDayWarnings, oneDayWarnings, errors };
        } catch (error) {
            logger.error("Failed to send trial expiry warnings", { error });
            throw error;
        }
    }

    /**
     * Send individual trial expiry warning
     */
    private async sendTrialExpiryWarning(subscription: any, daysRemaining: number): Promise<void> {
        if (!subscription.adminProfile?.user) return;

        const subject = daysRemaining === 1
            ? `Your ${subscription.plan.name} trial expires tomorrow`
            : `Your ${subscription.plan.name} trial expires in ${daysRemaining} days`;

        try {
            await this.emailService.sendRawEmail({
                to: subscription.adminProfile.user.email,
                subject,
                html: this.generateTrialExpiryWarningHtml({
                    userName: subscription.adminProfile.user.name || 'User',
                    planName: subscription.plan.name,
                    daysRemaining,
                    trialEndDate: subscription.trialEndDate,
                    upgradeUrl: `${process.env.NEXTAUTH_URL}/subscription`,
                }),
                text: `Hi ${subscription.adminProfile.user.name || 'User'},\n\nYour ${subscription.plan.name} trial expires in ${daysRemaining} day${daysRemaining > 1 ? 's' : ''}.\n\nUpgrade now to continue using premium features: ${process.env.NEXTAUTH_URL}/subscription`,
            });
        } catch (error) {
            logger.error('Failed to send trial expiry warning:', error);
            throw error;
        }
    }

    /**
     * Generate HTML for trial expiry warning email
     */
    private generateTrialExpiryWarningHtml(data: {
        userName: string;
        planName: string;
        daysRemaining: number;
        trialEndDate: Date;
        upgradeUrl: string;
    }): string {
        const urgencyColor = data.daysRemaining === 1 ? '#dc3545' : '#fd7e14';
        const urgencyText = data.daysRemaining === 1 ? 'expires tomorrow' : `expires in ${data.daysRemaining} days`;

        return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: ${urgencyColor};">Trial Expiry Warning</h2>
        <p>Hi ${data.userName},</p>
        <p>Your <strong>${data.planName}</strong> trial ${urgencyText} on ${data.trialEndDate.toDateString()}.</p>
        <p>To continue enjoying premium features without interruption, please upgrade your subscription now.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${data.upgradeUrl}" style="background-color: ${urgencyColor}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Upgrade Now</a>
        </div>
        <p>After your trial expires, you'll have a 3-day grace period to complete your upgrade.</p>
        <p>If you have any questions, please contact our support team.</p>
        <p>Best regards,<br>The Repset Team</p>
      </div>
    `;
    }

    /**
     * Handle automatic payment attempt when trial expires
     * Requirement 4.3: When trial expires with payment method, automatically attempt to charge
     */
    async handleTrialExpiryWithAutoPayment(subscriptionId: string): Promise<ExpiryResult> {
        logger.info("Handling trial expiry with auto payment attempt", { subscriptionId });

        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { id: subscriptionId },
            include: {
                plan: true,
                adminProfile: {
                    include: { user: true },
                },
            },
        });

        if (!subscription) {
            throw new Error(`Subscription ${subscriptionId} not found`);
        }

        // Check if there's a saved payment method (this would need to be implemented based on your payment method storage)
        // For now, we'll simulate the check
        const hasPaymentMethod = await this.checkForSavedPaymentMethod(subscription.adminProfileId);

        if (!hasPaymentMethod) {
            // No payment method - handle normal expiry
            return await this.handleTrialExpiry(subscriptionId);
        }

        try {
            // Attempt automatic payment
            const paymentResult = await this.attemptAutomaticPayment(subscription);

            if (paymentResult.success) {
                // Payment successful - activate subscription
                await this.prisma.platformSubscription.update({
                    where: { id: subscriptionId },
                    data: {
                        status: SubscriptionStatus.ACTIVE,
                        trialStatus: TrialStatus.CONVERTED,
                        razorpaySubscriptionId: paymentResult.razorpaySubscriptionId,
                    },
                });

                // Update gym status to ACTIVE
                const gymStatusService = createGymStatusManagementService(this.prisma);
                await gymStatusService.updateGymStatusForAdmin({
                    adminProfileId: subscription.adminProfileId,
                    newStatus: GymStatus.ACTIVE,
                    reason: "Trial converted to active subscription via automatic payment",
                    subscriptionId: subscription.id,
                });

                logger.info("Automatic payment successful", {
                    subscriptionId,
                    paymentId: paymentResult.paymentId,
                });

                return {
                    success: true,
                    action: 'auto_charged',
                    message: 'Trial converted to active subscription via automatic payment',
                    paymentAttempted: true,
                    paymentSuccessful: true,
                };
            } else {
                // Payment failed - handle normal expiry with grace period
                logger.warn("Automatic payment failed", {
                    subscriptionId,
                    error: paymentResult.error,
                });

                return await this.handleTrialExpiry(subscriptionId);
            }
        } catch (error) {
            logger.error("Error during automatic payment attempt", { error, subscriptionId });

            // On error, handle normal expiry
            return await this.handleTrialExpiry(subscriptionId);
        }
    }

    /**
     * Check if user has a saved payment method
     * This is a placeholder - implement based on your payment method storage
     */
    private async checkForSavedPaymentMethod(adminProfileId: string): Promise<boolean> {
        // TODO: Implement actual payment method checking
        // This could check for saved cards, bank accounts, etc.
        // For now, return false to indicate no saved payment method
        return false;
    }

    /**
     * Attempt automatic payment for trial conversion
     * This is a placeholder - implement based on your automatic payment logic
     */
    private async attemptAutomaticPayment(subscription: any): Promise<{
        success: boolean;
        paymentId?: string;
        razorpaySubscriptionId?: string;
        error?: string;
    }> {
        // TODO: Implement actual automatic payment logic
        // This would involve:
        // 1. Creating a payment with saved payment method
        // 2. Processing the payment
        // 3. Creating Razorpay subscription
        // 4. Recording payment in database

        // For now, return failure to indicate no automatic payment capability
        return {
            success: false,
            error: "Automatic payment not implemented yet",
        };
    }

    /**
     * Get trial status for an admin
     */
    async getTrialStatus(adminProfileId: string): Promise<{
        hasActiveTrial: boolean;
        trialEndDate?: Date;
        daysRemaining?: number;
        trialStatus?: TrialStatus;
        planName?: string;
    }> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { adminProfileId },
            include: { plan: true },
        });

        if (!subscription || !subscription.trialEndDate) {
            return { hasActiveTrial: false };
        }

        const now = new Date();
        const daysRemaining = Math.ceil(
            (subscription.trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );

        return {
            hasActiveTrial: subscription.trialStatus === TrialStatus.ACTIVE || subscription.trialStatus === TrialStatus.EXPIRING_SOON,
            trialEndDate: subscription.trialEndDate,
            daysRemaining: Math.max(0, daysRemaining),
            trialStatus: subscription.trialStatus,
            planName: subscription.plan.name,
        };
    }
}

/**
 * Factory function to create service instance
 */
export function createEnhancedTrialManagementService(prisma: PrismaClient): EnhancedTrialManagementService {
    return new EnhancedTrialManagementService(prisma);
}
