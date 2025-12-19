import { 
    GymStatus,
    PrismaClient,
    SubscriptionStatus,
    TrialStatus,
 } from "@/lib/prisma/generated/client";
import { TRIAL_RECOVERY_ACTIONS, TrialError, TrialErrorCode } from "../../../lib/errors/subscription-errors";
import { createLoggingContext } from "../../../lib/monitoring";
import { TrialOperationLogger } from "../../../lib/utils/subscription-logging";
import { getEmailNotificationService } from "../email/emailNotificationService";
import { createGymStatusManagementService } from "./gymStatusManagementService";

export interface CreateTrialSubscriptionInput {
    planId: string;
    adminProfileId: string;
}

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
    };
}

export interface TrialExpiryCheckResult {
    processedSubscriptions: number;
    expiredTrials: number;
    expiringTrials: number;
    notificationsSent: number;
    errors: string[];
}

export class TrialManagementService {
    private prisma: PrismaClient;
    private emailService;

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
        this.emailService = getEmailNotificationService();
    }

    /**
     * Create a new trial subscription for an admin
     */
    async createTrialSubscription(
        input: CreateTrialSubscriptionInput
    ): Promise<TrialSubscriptionResult> {
        const loggingContext = createLoggingContext('create_trial_subscription');

        try {
            // Check if admin already has an active subscription
            const existingSubscription = await this.prisma.platformSubscription.findUnique({
                where: { adminProfileId: input.adminProfileId },
                include: { plan: true },
            });

            if (
                existingSubscription &&
                (existingSubscription.status === SubscriptionStatus.ACTIVE ||
                    existingSubscription.trialStatus === TrialStatus.ACTIVE)
            ) {
                const error = new TrialError(
                    "Admin already has an active subscription or trial",
                    TrialErrorCode.TRIAL_ALREADY_EXISTS,
                    {
                        subscriptionId: existingSubscription.id,
                        trialStatus: existingSubscription.trialStatus,
                        recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_ALREADY_EXISTS,
                        userMessage: "You already have an active trial or subscription.",
                        context: {
                            existingSubscriptionId: existingSubscription.id,
                            existingStatus: existingSubscription.status,
                            existingTrialStatus: existingSubscription.trialStatus
                        },
                        requestId: loggingContext.requestId,
                        userId: input.adminProfileId
                    }
                );

                TrialOperationLogger.logTrialError({
                    operation: 'create_trial_subscription',
                    subscriptionId: existingSubscription.id,
                    adminProfileId: input.adminProfileId,
                    error,
                    errorCode: TrialErrorCode.TRIAL_ALREADY_EXISTS,
                    recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_ALREADY_EXISTS
                });

                throw error;
            }

            if (existingSubscription && existingSubscription.trialStatus === TrialStatus.EXPIRED) {
                const error = new TrialError(
                    "Cannot create new trial - previous trial has expired",
                    TrialErrorCode.TRIAL_DUPLICATE_CREATION,
                    {
                        subscriptionId: existingSubscription.id,
                        trialStatus: existingSubscription.trialStatus,
                        recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_DUPLICATE_CREATION,
                        userMessage: "Your trial has already expired. Please complete payment to activate your subscription.",
                        context: {
                            existingSubscriptionId: existingSubscription.id,
                            existingTrialStatus: existingSubscription.trialStatus
                        },
                        requestId: loggingContext.requestId,
                        userId: input.adminProfileId
                    }
                );

                TrialOperationLogger.logTrialError({
                    operation: 'create_trial_subscription',
                    subscriptionId: existingSubscription.id,
                    adminProfileId: input.adminProfileId,
                    error,
                    errorCode: TrialErrorCode.TRIAL_DUPLICATE_CREATION,
                    recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_DUPLICATE_CREATION
                });

                throw error;
            }
        } catch (error) {
            if (error instanceof TrialError) {
                throw error;
            }

            const trialError = new TrialError(
                "Failed to check existing subscription",
                TrialErrorCode.TRIAL_INVALID_STATE,
                {
                    cause: error as Error,
                    recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_INVALID_STATE,
                    userMessage: "Unable to verify subscription status. Please try again.",
                    requestId: loggingContext.requestId,
                    userId: input.adminProfileId
                }
            );

            TrialOperationLogger.logTrialError({
                operation: 'create_trial_subscription',
                subscriptionId: '',
                adminProfileId: input.adminProfileId,
                error: trialError,
                errorCode: TrialErrorCode.TRIAL_INVALID_STATE,
                recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_INVALID_STATE
            });

            throw trialError;
        }

        // Get the plan details
        let plan;
        try {
            plan = await this.prisma.platformPlan.findUnique({
                where: { id: input.planId },
            });

            if (!plan) {
                const error = new TrialError(
                    "Platform plan not found",
                    TrialErrorCode.TRIAL_INVALID_STATE,
                    {
                        userMessage: "The selected plan is not available.",
                        context: { planId: input.planId },
                        requestId: loggingContext.requestId,
                        userId: input.adminProfileId
                    }
                );

                TrialOperationLogger.logTrialError({
                    operation: 'create_trial_subscription',
                    subscriptionId: '',
                    adminProfileId: input.adminProfileId,
                    error,
                    errorCode: TrialErrorCode.TRIAL_INVALID_STATE
                });

                throw error;
            }

            if (plan.trialDuration <= 0) {
                const error = new TrialError(
                    "Selected plan does not offer a trial period",
                    TrialErrorCode.TRIAL_INVALID_STATE,
                    {
                        userMessage: "This plan does not include a trial period.",
                        context: {
                            planId: input.planId,
                            planName: plan.name,
                            trialDuration: plan.trialDuration
                        },
                        requestId: loggingContext.requestId,
                        userId: input.adminProfileId
                    }
                );

                TrialOperationLogger.logTrialError({
                    operation: 'create_trial_subscription',
                    subscriptionId: '',
                    adminProfileId: input.adminProfileId,
                    error,
                    errorCode: TrialErrorCode.TRIAL_INVALID_STATE
                });

                throw error;
            }
        } catch (error) {
            if (error instanceof TrialError) {
                throw error;
            }

            const trialError = new TrialError(
                "Failed to retrieve plan details",
                TrialErrorCode.TRIAL_INVALID_STATE,
                {
                    cause: error as Error,
                    userMessage: "Unable to retrieve plan information. Please try again.",
                    context: { planId: input.planId },
                    requestId: loggingContext.requestId,
                    userId: input.adminProfileId
                }
            );

            TrialOperationLogger.logTrialError({
                operation: 'create_trial_subscription',
                subscriptionId: '',
                adminProfileId: input.adminProfileId,
                error: trialError,
                errorCode: TrialErrorCode.TRIAL_INVALID_STATE
            });

            throw trialError;
        }

        const startDate = new Date();
        const trialEndDate = new Date(startDate);
        trialEndDate.setDate(trialEndDate.getDate() + plan.trialDuration);

        let subscription;
        try {
            // Create the subscription (we already checked that no active subscription exists)
            subscription = await this.prisma.platformSubscription.create({
                data: {
                    planId: input.planId,
                    adminProfileId: input.adminProfileId,
                    startDate,
                    trialEndDate,
                    status: SubscriptionStatus.INACTIVE,
                    trialStatus: TrialStatus.ACTIVE,
                },
                include: { plan: true },
            });

            // Log successful trial creation
            TrialOperationLogger.logTrialCreation({
                operation: 'create_trial_subscription',
                subscriptionId: subscription.id,
                adminProfileId: input.adminProfileId,
                planId: input.planId,
                planName: plan.name,
                trialEndDate,
                trialStatus: TrialStatus.ACTIVE,
                subscriptionStatus: SubscriptionStatus.INACTIVE
            });

        } catch (error) {
            const trialError = new TrialError(
                "Failed to create trial subscription",
                TrialErrorCode.TRIAL_CONVERSION_FAILED,
                {
                    cause: error as Error,
                    recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_CONVERSION_FAILED,
                    userMessage: "Unable to create trial subscription. Please try again.",
                    context: {
                        planId: input.planId,
                        planName: plan.name
                    },
                    requestId: loggingContext.requestId,
                    userId: input.adminProfileId
                }
            );

            TrialOperationLogger.logTrialError({
                operation: 'create_trial_subscription',
                subscriptionId: subscription?.id || '',
                adminProfileId: input.adminProfileId,
                error: trialError,
                errorCode: TrialErrorCode.TRIAL_CONVERSION_FAILED,
                recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_CONVERSION_FAILED
            });

            throw trialError;
        }

        try {
            // Update gym status to ON_TRIAL using gym status management service
            const gymStatusService = createGymStatusManagementService(this.prisma);
            await gymStatusService.updateGymStatusForAdmin({
                adminProfileId: input.adminProfileId,
                newStatus: GymStatus.ON_TRIAL,
                reason: "Trial subscription started",
                subscriptionId: subscription.id,
            });

        } catch (error) {
            // If gym status update fails, we should still return the subscription but log the error
            TrialOperationLogger.logTrialError({
                operation: 'create_trial_subscription',
                subscriptionId: subscription.id,
                adminProfileId: input.adminProfileId,
                error: error as Error,
                errorCode: 'GYM_STATUS_UPDATE_FAILED',
                recoveryAction: 'Gym status update failed but trial was created successfully'
            });

            // Don't throw here as the trial was created successfully
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to update gym status after trial creation:', error);
        }

        // Assert that trialEndDate is not null since we just created it
        if (!subscription.trialEndDate) {
            const error = new TrialError(
                "Trial end date should not be null for a newly created trial subscription",
                TrialErrorCode.TRIAL_INVALID_STATE,
                {
                    subscriptionId: subscription.id,
                    userMessage: "Trial subscription created but end date is invalid.",
                    context: { subscriptionId: subscription.id },
                    requestId: loggingContext.requestId,
                    userId: input.adminProfileId
                }
            );

            TrialOperationLogger.logTrialError({
                operation: 'create_trial_subscription',
                subscriptionId: subscription.id,
                adminProfileId: input.adminProfileId,
                error,
                errorCode: TrialErrorCode.TRIAL_INVALID_STATE
            });

            throw error;
        }

        return {
            ...subscription,
            trialEndDate: subscription.trialEndDate, // Explicitly assert non-null
            plan: {
                ...subscription.plan,
                price: subscription.plan.price.toNumber().toString(),
            },
        };
    }

    /**
     * Check for trial expiry and send notifications
     */
    async checkTrialExpiry(): Promise<TrialExpiryCheckResult> {
        const result: TrialExpiryCheckResult = {
            processedSubscriptions: 0,
            expiredTrials: 0,
            expiringTrials: 0,
            notificationsSent: 0,
            errors: [],
        };

        try {
            const now = new Date();
            const threeDaysFromNow = new Date(now);
            threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

            // Find all active trials
            const activeTrials = await this.prisma.platformSubscription.findMany({
                where: {
                    trialStatus: {
                        in: [TrialStatus.ACTIVE, TrialStatus.EXPIRING_SOON],
                    },
                    trialEndDate: {
                        not: null,
                    },
                },
                include: {
                    plan: true,
                    adminProfile: {
                        include: {
                            user: true,
                        },
                    },
                },
            });

            result.processedSubscriptions = activeTrials.length;

            for (const subscription of activeTrials) {
                try {
                    if (!subscription.trialEndDate) continue;

                    const trialEndDate = subscription.trialEndDate;
                    const isExpired = trialEndDate <= now;
                    const isExpiringSoon = trialEndDate <= threeDaysFromNow && trialEndDate > now;

                    if (isExpired) {
                        await this.handleTrialExpiry(subscription.id);
                        result.expiredTrials++;
                    } else if (isExpiringSoon && subscription.trialStatus === TrialStatus.ACTIVE) {
                        await this.handleTrialExpiringSoon(subscription.id);
                        result.expiringTrials++;
                        result.notificationsSent++;
                    }
                } catch (error) {
                    const errorMessage = `Failed to process trial for subscription ${subscription.id}: ${error instanceof Error ? error.message : "Unknown error"
                        }`;
                    result.errors.push(errorMessage);
                    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(errorMessage, error);
                }
            }
        } catch (error) {
            const errorMessage = `Failed to check trial expiry: ${error instanceof Error ? error.message : "Unknown error"
                }`;
            result.errors.push(errorMessage);
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(errorMessage, error);
        }

        return result;
    }

    /**
     * Handle trial expiry - attempt to charge and update status
     */
    private async handleTrialExpiry(subscriptionId: string): Promise<void> {
        const loggingContext = createLoggingContext('handle_trial_expiry');

        let subscription;
        try {
            subscription = await this.prisma.platformSubscription.findUnique({
                where: { id: subscriptionId },
                include: {
                    plan: true,
                    adminProfile: {
                        include: {
                            user: true,
                        },
                    },
                },
            });

            if (!subscription) {
                const error = new TrialError(
                    `Subscription ${subscriptionId} not found`,
                    TrialErrorCode.TRIAL_NOT_FOUND,
                    {
                        subscriptionId,
                        userMessage: "Trial subscription not found.",
                        requestId: loggingContext.requestId
                    }
                );

                TrialOperationLogger.logTrialError({
                    operation: 'handle_trial_expiry',
                    subscriptionId,
                    adminProfileId: '',
                    error,
                    errorCode: TrialErrorCode.TRIAL_NOT_FOUND
                });

                throw error;
            }

            // Validate trial state before expiry
            if (subscription.trialStatus === TrialStatus.EXPIRED) {
                TrialOperationLogger.logTrialError({
                    operation: 'handle_trial_expiry',
                    subscriptionId,
                    adminProfileId: subscription.adminProfileId,
                    error: new Error('Trial already expired'),
                    errorCode: 'TRIAL_ALREADY_EXPIRED'
                });
                return; // Already expired, no action needed
            }

            if (subscription.trialStatus !== TrialStatus.ACTIVE && subscription.trialStatus !== TrialStatus.EXPIRING_SOON) {
                const error = new TrialError(
                    `Invalid trial status for expiry: ${subscription.trialStatus}`,
                    TrialErrorCode.TRIAL_INVALID_TRANSITION,
                    {
                        subscriptionId,
                        trialStatus: subscription.trialStatus,
                        recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_INVALID_TRANSITION,
                        userMessage: "Trial is in an invalid state for expiry processing.",
                        context: { currentTrialStatus: subscription.trialStatus },
                        requestId: loggingContext.requestId,
                        userId: subscription.adminProfileId
                    }
                );

                TrialOperationLogger.logTrialError({
                    operation: 'handle_trial_expiry',
                    subscriptionId,
                    adminProfileId: subscription.adminProfileId,
                    error,
                    errorCode: TrialErrorCode.TRIAL_INVALID_TRANSITION,
                    recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_INVALID_TRANSITION
                });

                throw error;
            }

        } catch (error) {
            if (error instanceof TrialError) {
                throw error;
            }

            const trialError = new TrialError(
                "Failed to retrieve subscription for expiry processing",
                TrialErrorCode.TRIAL_INVALID_STATE,
                {
                    cause: error as Error,
                    subscriptionId,
                    userMessage: "Unable to process trial expiry. Please contact support.",
                    requestId: loggingContext.requestId
                }
            );

            TrialOperationLogger.logTrialError({
                operation: 'handle_trial_expiry',
                subscriptionId,
                adminProfileId: '',
                error: trialError,
                errorCode: TrialErrorCode.TRIAL_INVALID_STATE
            });

            throw trialError;
        }

        try {
            // Log trial expiry event
            TrialOperationLogger.logTrialExpiry({
                operation: 'handle_trial_expiry',
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                trialEndDate: subscription.trialEndDate || new Date(),
                hasPaymentMethod: false, // TODO: Check if payment method exists
                autoChargeAttempted: false, // TODO: Implement auto-charge logic
                autoChargeSuccess: false
            });

            // Update trial status to expired
            await this.prisma.platformSubscription.update({
                where: { id: subscriptionId },
                data: {
                    trialStatus: TrialStatus.EXPIRED,
                },
            });

            // Log status change
            TrialOperationLogger.logTrialStatusChange({
                operation: 'handle_trial_expiry',
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                fromStatus: subscription.trialStatus,
                toStatus: TrialStatus.EXPIRED,
                reason: "Trial period expired without payment"
            });

        } catch (error) {
            const trialError = new TrialError(
                "Failed to update trial status to expired",
                TrialErrorCode.TRIAL_INVALID_TRANSITION,
                {
                    cause: error as Error,
                    subscriptionId,
                    trialStatus: subscription.trialStatus,
                    recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_INVALID_TRANSITION,
                    userMessage: "Unable to update trial status. Please contact support.",
                    requestId: loggingContext.requestId,
                    userId: subscription.adminProfileId
                }
            );

            TrialOperationLogger.logTrialError({
                operation: 'handle_trial_expiry',
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                error: trialError,
                errorCode: TrialErrorCode.TRIAL_INVALID_TRANSITION,
                recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_INVALID_TRANSITION
            });

            throw trialError;
        }

        try {
            // Update gym status to SUSPENDED since trial ended without payment
            const gymStatusService = createGymStatusManagementService(this.prisma);
            await gymStatusService.updateGymStatusForAdmin({
                adminProfileId: subscription.adminProfileId,
                newStatus: GymStatus.SUSPENDED,
                reason: "Trial period expired without payment",
                subscriptionId: subscription.id,
            });

        } catch (error) {
            // Log gym status update failure but don't throw
            TrialOperationLogger.logTrialError({
                operation: 'handle_trial_expiry',
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                error: error as Error,
                errorCode: 'GYM_STATUS_UPDATE_FAILED'
            });

            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to update gym status after trial expiry:', error);
        }

        try {
            // Send trial expired notification
            await this.sendTrialExpiredNotification(subscription);
        } catch (error) {
            // Log notification failure but don't throw
            TrialOperationLogger.logTrialError({
                operation: 'handle_trial_expiry',
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                error: error as Error,
                errorCode: 'NOTIFICATION_FAILED'
            });

            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send trial expired notification:', error);
        }
    }

    /**
     * Handle trial expiring soon - send notification
     */
    private async handleTrialExpiringSoon(subscriptionId: string): Promise<void> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { id: subscriptionId },
            include: {
                plan: true,
                adminProfile: {
                    include: {
                        user: true,
                        createdGyms: {
                            where: { deletedAt: null },
                            select: { id: true, name: true, status: true }
                        }
                    },
                },
            },
        });

        if (!subscription) {
            throw new Error(`Subscription ${subscriptionId} not found`);
        }

        // Update trial status to expiring soon
        await this.prisma.platformSubscription.update({
            where: { id: subscriptionId },
            data: {
                trialStatus: TrialStatus.EXPIRING_SOON,
            },
        });

        // Send enhanced expiring soon notification with gym impact
        await this.sendTrialExpiringSoonWithGymImpactNotification(subscription);
    }

    /**
     * Activate subscription after successful payment during trial
     */
    async activateTrialSubscription(
        subscriptionId: string,
        razorpaySubscriptionId?: string
    ): Promise<void> {
        const loggingContext = createLoggingContext('activate_trial_subscription');

        let subscription;
        try {
            subscription = await this.prisma.platformSubscription.findUnique({
                where: { id: subscriptionId },
                include: { plan: true },
            });

            if (!subscription) {
                const error = new TrialError(
                    "Subscription not found",
                    TrialErrorCode.TRIAL_NOT_FOUND,
                    {
                        subscriptionId,
                        userMessage: "Trial subscription not found.",
                        requestId: loggingContext.requestId
                    }
                );

                TrialOperationLogger.logTrialError({
                    operation: 'activate_trial_subscription',
                    subscriptionId,
                    adminProfileId: '',
                    error,
                    errorCode: TrialErrorCode.TRIAL_NOT_FOUND
                });

                throw error;
            }

            // Validate trial can be converted
            if (subscription.trialStatus !== TrialStatus.ACTIVE && subscription.trialStatus !== TrialStatus.EXPIRING_SOON) {
                const error = new TrialError(
                    `Cannot activate subscription - invalid trial status: ${subscription.trialStatus}`,
                    TrialErrorCode.TRIAL_INVALID_TRANSITION,
                    {
                        subscriptionId,
                        trialStatus: subscription.trialStatus,
                        recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_INVALID_TRANSITION,
                        userMessage: "Trial cannot be converted in its current state.",
                        context: { currentTrialStatus: subscription.trialStatus },
                        requestId: loggingContext.requestId,
                        userId: subscription.adminProfileId
                    }
                );

                TrialOperationLogger.logTrialError({
                    operation: 'activate_trial_subscription',
                    subscriptionId,
                    adminProfileId: subscription.adminProfileId,
                    error,
                    errorCode: TrialErrorCode.TRIAL_INVALID_TRANSITION,
                    recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_INVALID_TRANSITION
                });

                throw error;
            }

        } catch (error) {
            if (error instanceof TrialError) {
                throw error;
            }

            const trialError = new TrialError(
                "Failed to retrieve subscription for activation",
                TrialErrorCode.TRIAL_INVALID_STATE,
                {
                    cause: error as Error,
                    subscriptionId,
                    userMessage: "Unable to activate trial subscription. Please try again.",
                    requestId: loggingContext.requestId
                }
            );

            TrialOperationLogger.logTrialError({
                operation: 'activate_trial_subscription',
                subscriptionId,
                adminProfileId: '',
                error: trialError,
                errorCode: TrialErrorCode.TRIAL_INVALID_STATE
            });

            throw trialError;
        }

        try {
            const now = new Date();
            const currentPeriodEnd = new Date(now);
            currentPeriodEnd.setDate(currentPeriodEnd.getDate() + subscription.plan.duration);

            // Update subscription to active
            await this.prisma.platformSubscription.update({
                where: { id: subscriptionId },
                data: {
                    status: SubscriptionStatus.ACTIVE,
                    trialStatus: TrialStatus.CONVERTED,
                    currentPeriodEnd,
                    nextBillingAt: currentPeriodEnd,
                    razorpaySubscriptionId,
                },
            });

            // Log successful trial conversion
            TrialOperationLogger.logTrialConversion({
                operation: 'activate_trial_subscription',
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                razorpaySubscriptionId,
                conversionType: 'early' // Assuming this is early conversion during trial
            });

            // Log status change
            TrialOperationLogger.logTrialStatusChange({
                operation: 'activate_trial_subscription',
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                fromStatus: subscription.trialStatus,
                toStatus: TrialStatus.CONVERTED,
                reason: "Trial converted to active subscription after payment"
            });

        } catch (error) {
            const trialError = new TrialError(
                "Failed to activate trial subscription",
                TrialErrorCode.TRIAL_CONVERSION_FAILED,
                {
                    cause: error as Error,
                    subscriptionId,
                    recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_CONVERSION_FAILED,
                    userMessage: "Unable to activate subscription after payment. Please contact support.",
                    context: { razorpaySubscriptionId },
                    requestId: loggingContext.requestId,
                    userId: subscription.adminProfileId
                }
            );

            TrialOperationLogger.logTrialError({
                operation: 'activate_trial_subscription',
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                error: trialError,
                errorCode: TrialErrorCode.TRIAL_CONVERSION_FAILED,
                recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_CONVERSION_FAILED
            });

            throw trialError;
        }

        try {
            // Update gym status to ACTIVE using gym status management service
            const gymStatusService = createGymStatusManagementService(this.prisma);
            await gymStatusService.updateGymStatusForAdmin({
                adminProfileId: subscription.adminProfileId,
                newStatus: GymStatus.ACTIVE,
                reason: "Trial converted to active subscription",
                subscriptionId: subscription.id,
            });

        } catch (error) {
            // Log gym status update failure but don't throw since subscription was activated
            TrialOperationLogger.logTrialError({
                operation: 'activate_trial_subscription',
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                error: error as Error,
                errorCode: 'GYM_STATUS_UPDATE_FAILED'
            });

            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to update gym status after trial activation:', error);
        }
    }

    /**
     * Batch update gym statuses for multiple admins based on trial status changes
     * Requirement 3.3, 3.5, 3.7
     */
    async batchUpdateGymStatusesForTrialChanges(
        subscriptionUpdates: Array<{
            subscriptionId: string;
            adminProfileId: string;
            newTrialStatus: TrialStatus;
            reason: string;
        }>
    ): Promise<{
        totalProcessed: number;
        successfulUpdates: number;
        failedUpdates: number;
        errors: string[];
        updatedGyms: number;
    }> {
        const result = {
            totalProcessed: 0,
            successfulUpdates: 0,
            failedUpdates: 0,
            errors: [] as string[],
            updatedGyms: 0,
        };

        const gymStatusService = createGymStatusManagementService(this.prisma);

        for (const update of subscriptionUpdates) {
            result.totalProcessed++;

            try {
                // Determine appropriate gym status based on trial status
                let gymStatus: GymStatus;
                let statusReason: string;

                switch (update.newTrialStatus) {
                    case TrialStatus.ACTIVE:
                    case TrialStatus.EXPIRING_SOON:
                        gymStatus = GymStatus.ON_TRIAL;
                        statusReason = `Trial ${update.newTrialStatus.toLowerCase()}: ${update.reason}`;
                        break;
                    case TrialStatus.CONVERTED:
                        gymStatus = GymStatus.ACTIVE;
                        statusReason = `Trial converted to active: ${update.reason}`;
                        break;
                    case TrialStatus.EXPIRED:
                        gymStatus = GymStatus.SUSPENDED;
                        statusReason = `Trial expired: ${update.reason}`;
                        break;
                    default:
                        gymStatus = GymStatus.PENDING;
                        statusReason = `Trial status unknown: ${update.reason}`;
                }

                const updateResult = await gymStatusService.updateGymStatusForAdmin({
                    adminProfileId: update.adminProfileId,
                    newStatus: gymStatus,
                    reason: statusReason,
                    subscriptionId: update.subscriptionId,
                });

                if (updateResult.success) {
                    result.successfulUpdates++;
                    result.updatedGyms += updateResult.updatedGyms;
                } else {
                    result.failedUpdates++;
                    result.errors.push(...updateResult.errors);
                }

                TrialOperationLogger.logTrialStatusChange({
                    operation: 'batch_update_gym_statuses',
                    subscriptionId: update.subscriptionId,
                    adminProfileId: update.adminProfileId,
                    fromStatus: TrialStatus.ACTIVE, // We don't have the old status in this context
                    toStatus: update.newTrialStatus,
                    reason: update.reason
                });

            } catch (error) {
                result.failedUpdates++;
                const errorMessage = `Failed to update gyms for subscription ${update.subscriptionId}: ${error instanceof Error ? error.message : 'Unknown error'}`;
                result.errors.push(errorMessage);

                TrialOperationLogger.logTrialError({
                    operation: 'batch_update_gym_statuses',
                    subscriptionId: update.subscriptionId,
                    adminProfileId: update.adminProfileId,
                    error: error as Error,
                    errorCode: 'BATCH_GYM_STATUS_UPDATE_FAILED'
                });
            }
        }

        return result;
    }

    /**
     * Handle trial conversion to paid subscription with gym status updates
     * Requirement 3.5, 3.7
     */
    async handleTrialConversionToPaid(
        subscriptionId: string,
        razorpaySubscriptionId?: string
    ): Promise<{
        success: boolean;
        gymStatusUpdated: boolean;
        updatedGyms: number;
        errors: string[];
    }> {
        const loggingContext = createLoggingContext('handle_trial_conversion_to_paid');

        try {
            // First activate the trial subscription (existing logic)
            await this.activateTrialSubscription(subscriptionId, razorpaySubscriptionId);

            // Get subscription details for gym status update
            const subscription = await this.prisma.platformSubscription.findUnique({
                where: { id: subscriptionId },
                include: { plan: true },
            });

            if (!subscription) {
                throw new TrialError(
                    "Subscription not found after activation",
                    TrialErrorCode.TRIAL_NOT_FOUND,
                    {
                        subscriptionId,
                        userMessage: "Trial subscription not found after activation.",
                        requestId: loggingContext.requestId
                    }
                );
            }

            // Update gym status to ACTIVE using gym status management service
            const gymStatusService = createGymStatusManagementService(this.prisma);
            const statusResult = await gymStatusService.updateGymStatusForAdmin({
                adminProfileId: subscription.adminProfileId,
                newStatus: GymStatus.ACTIVE,
                reason: "Trial successfully converted to paid subscription",
                subscriptionId: subscription.id,
            });

            TrialOperationLogger.logTrialConversion({
                operation: 'handle_trial_conversion_to_paid',
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                razorpaySubscriptionId,
                conversionType: 'early'
            });

            return {
                success: true,
                gymStatusUpdated: statusResult.success,
                updatedGyms: statusResult.updatedGyms,
                errors: statusResult.errors,
            };

        } catch (error) {
            const trialError = error instanceof TrialError ? error : new TrialError(
                "Failed to handle trial conversion to paid",
                TrialErrorCode.TRIAL_CONVERSION_FAILED,
                {
                    cause: error as Error,
                    subscriptionId,
                    recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_CONVERSION_FAILED,
                    userMessage: "Unable to complete trial conversion. Please contact support.",
                    requestId: loggingContext.requestId
                }
            );

            TrialOperationLogger.logTrialError({
                operation: 'handle_trial_conversion_to_paid',
                subscriptionId,
                adminProfileId: '',
                error: trialError,
                errorCode: TrialErrorCode.TRIAL_CONVERSION_FAILED,
                recoveryAction: TRIAL_RECOVERY_ACTIONS.TRIAL_CONVERSION_FAILED
            });

            return {
                success: false,
                gymStatusUpdated: false,
                updatedGyms: 0,
                errors: [trialError.message],
            };
        }
    }

    /**
     * Handle trial expiration with enhanced gym impact notifications
     * Requirement 3.1, 3.2, 3.3
     */
    async handleTrialExpirationWithGymImpact(subscriptionId: string): Promise<{
        success: boolean;
        gymStatusUpdated: boolean;
        updatedGyms: number;
        notificationSent: boolean;
        errors: string[];
    }> {
        const loggingContext = createLoggingContext('handle_trial_expiration_with_gym_impact');

        try {
            // Get subscription and gym details
            const subscription = await this.prisma.platformSubscription.findUnique({
                where: { id: subscriptionId },
                include: {
                    plan: true,
                    adminProfile: {
                        include: {
                            user: true,
                            createdGyms: {
                                where: { deletedAt: null },
                                select: { id: true, name: true, status: true }
                            }
                        },
                    },
                },
            });

            if (!subscription) {
                throw new TrialError(
                    `Subscription ${subscriptionId} not found`,
                    TrialErrorCode.TRIAL_NOT_FOUND,
                    {
                        subscriptionId,
                        userMessage: "Trial subscription not found.",
                        requestId: loggingContext.requestId
                    }
                );
            }

            // Handle the trial expiry (existing logic)
            await this.handleTrialExpiry(subscriptionId);

            // Update gym status to SUSPENDED
            const gymStatusService = createGymStatusManagementService(this.prisma);
            const statusResult = await gymStatusService.updateGymStatusForAdmin({
                adminProfileId: subscription.adminProfileId,
                newStatus: GymStatus.SUSPENDED,
                reason: "Trial period expired - gyms suspended until payment",
                subscriptionId: subscription.id,
            });

            // Send enhanced notification with gym impact details
            let notificationSent = false;
            try {
                await this.sendTrialExpiredWithGymImpactNotification(subscription);
                notificationSent = true;
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send trial expired with gym impact notification:', error);
            }

            TrialOperationLogger.logTrialExpiry({
                operation: 'handle_trial_expiration_with_gym_impact',
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                trialEndDate: subscription.trialEndDate || new Date(),
                hasPaymentMethod: false,
                autoChargeAttempted: false,
                autoChargeSuccess: false
            });

            return {
                success: true,
                gymStatusUpdated: statusResult.success,
                updatedGyms: statusResult.updatedGyms,
                notificationSent,
                errors: statusResult.errors,
            };

        } catch (error) {
            const trialError = error instanceof TrialError ? error : new TrialError(
                "Failed to handle trial expiration with gym impact",
                TrialErrorCode.TRIAL_INVALID_STATE,
                {
                    cause: error as Error,
                    subscriptionId,
                    userMessage: "Unable to process trial expiration. Please contact support.",
                    requestId: loggingContext.requestId
                }
            );

            TrialOperationLogger.logTrialError({
                operation: 'handle_trial_expiration_with_gym_impact',
                subscriptionId,
                adminProfileId: '',
                error: trialError,
                errorCode: TrialErrorCode.TRIAL_INVALID_STATE
            });

            return {
                success: false,
                gymStatusUpdated: false,
                updatedGyms: 0,
                notificationSent: false,
                errors: [trialError.message],
            };
        }
    }

    /**
     * Send trial expired notification with gym impact warnings
     * Requirement 3.1, 3.2
     */
    private async sendTrialExpiredWithGymImpactNotification(subscription: any): Promise<void> {
        if (!subscription.adminProfile?.user) return;

        const gymCount = subscription.adminProfile.createdGyms?.length || 0;
        const gymNames = subscription.adminProfile.createdGyms?.map((gym: any) => gym.name).join(', ') || 'your gyms';

        try {
            await this.emailService.sendRawEmail({
                to: subscription.adminProfile.user.email,
                subject: `Your ${subscription.plan.name} trial has expired - ${gymCount} gym${gymCount === 1 ? '' : 's'} suspended`,
                html: this.generateTrialExpiredWithGymImpactEmailHtml({
                    userName: subscription.adminProfile.user.name || 'User',
                    planName: subscription.plan.name,
                    gymCount,
                    gymNames,
                    upgradeUrl: `${process.env.NEXTAUTH_URL}/billing/upgrade`,
                }),
                text: `Hi ${subscription.adminProfile.user.name || 'User'},\n\nYour ${subscription.plan.name} trial has expired. ${gymCount} gym${gymCount === 1 ? ' has' : 's have'} been suspended: ${gymNames}.\n\nUpgrade now to reactivate your gym${gymCount === 1 ? '' : 's'}: ${process.env.NEXTAUTH_URL}/billing/upgrade`,
            });
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send trial expired with gym impact notification:', error);
            throw error;
        }
    }

    /**
     * Send trial expiring soon notification with gym impact warnings
     * Requirement 3.1, 3.2
     */
    private async sendTrialExpiringSoonWithGymImpactNotification(subscription: any): Promise<void> {
        if (!subscription.trialEndDate || !subscription.adminProfile?.user) return;

        const daysRemaining = Math.ceil(
            (subscription.trialEndDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
        );

        const gymCount = subscription.adminProfile.createdGyms?.length || 0;
        const gymNames = subscription.adminProfile.createdGyms?.map((gym: any) => gym.name).join(', ') || 'your gyms';

        try {
            await this.emailService.sendRawEmail({
                to: subscription.adminProfile.user.email,
                subject: `Your ${subscription.plan.name} trial expires in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} - ${gymCount} gym${gymCount === 1 ? '' : 's'} will be affected`,
                html: this.generateTrialExpiringSoonWithGymImpactEmailHtml({
                    userName: subscription.adminProfile.user.name || 'User',
                    planName: subscription.plan.name,
                    daysRemaining,
                    trialEndDate: subscription.trialEndDate.toLocaleDateString(),
                    gymCount,
                    gymNames,
                    upgradeUrl: `${process.env.NEXTAUTH_URL}/billing/upgrade`,
                }),
                text: `Hi ${subscription.adminProfile.user.name || 'User'},\n\nYour ${subscription.plan.name} trial expires in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} on ${subscription.trialEndDate.toLocaleDateString()}.\n\n${gymCount} gym${gymCount === 1 ? ' will be' : 's will be'} suspended if not upgraded: ${gymNames}.\n\nUpgrade now: ${process.env.NEXTAUTH_URL}/billing/upgrade`,
            });
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send trial expiring soon with gym impact notification:', error);
            throw error;
        }
    }

    /**
     * Send trial expiring soon notification
     */
    private async sendTrialExpiringSoonNotification(subscription: any): Promise<void> {
        if (!subscription.trialEndDate || !subscription.adminProfile?.user) return;

        const daysRemaining = Math.ceil(
            (subscription.trialEndDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
        );

        try {
            await this.emailService.sendRawEmail({
                to: subscription.adminProfile.user.email,
                subject: `Your ${subscription.plan.name} trial expires in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}`,
                html: this.generateTrialExpiringSoonEmailHtml({
                    userName: subscription.adminProfile.user.name || 'User',
                    planName: subscription.plan.name,
                    daysRemaining,
                    trialEndDate: subscription.trialEndDate.toLocaleDateString(),
                    upgradeUrl: `${process.env.NEXTAUTH_URL}/billing/upgrade`,
                }),
                text: `Hi ${subscription.adminProfile.user.name || 'User'},\n\nYour ${subscription.plan.name} trial expires in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} on ${subscription.trialEndDate.toLocaleDateString()}.\n\nUpgrade now to continue accessing premium features: ${process.env.NEXTAUTH_URL}/billing/upgrade`,
            });
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send trial expiring soon notification:', error);
            throw error;
        }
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
                    upgradeUrl: `${process.env.NEXTAUTH_URL}/billing/upgrade`,
                }),
                text: `Hi ${subscription.adminProfile.user.name || 'User'},\n\nYour ${subscription.plan.name} trial has expired. Your gym status has been updated to reflect this change.\n\nUpgrade now to reactivate your subscription: ${process.env.NEXTAUTH_URL}/billing/upgrade`,
            });
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send trial expired notification:', error);
            throw error;
        }
    }

    /**
     * Generate HTML for trial expiring soon email
     */
    private generateTrialExpiringSoonEmailHtml(data: {
        userName: string;
        planName: string;
        daysRemaining: number;
        trialEndDate: string;
        upgradeUrl: string;
    }): string {
        return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Trial Expiring Soon</h2>
        <p>Hi ${data.userName},</p>
        <p>Your <strong>${data.planName}</strong> trial expires in <strong>${data.daysRemaining} day${data.daysRemaining === 1 ? '' : 's'}</strong> on ${data.trialEndDate}.</p>
        <p>To continue accessing premium features and keep your gym active, please upgrade your subscription.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${data.upgradeUrl}" style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Upgrade Now</a>
        </div>
        <p>If you have any questions, please contact our support team.</p>
        <p>Best regards,<br>The Repset Team</p>
      </div>
    `;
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
     * Generate HTML for trial expired email with gym impact details
     */
    private generateTrialExpiredWithGymImpactEmailHtml(data: {
        userName: string;
        planName: string;
        gymCount: number;
        gymNames: string;
        upgradeUrl: string;
    }): string {
        return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc3545;">Trial Expired - Gyms Suspended</h2>
        <p>Hi ${data.userName},</p>
        <p>Your <strong>${data.planName}</strong> trial has expired.</p>
        
        <div style="background-color: #f8d7da; border: 1px solid #f5c6cb; border-radius: 5px; padding: 15px; margin: 20px 0;">
          <h3 style="color: #721c24; margin-top: 0;">Gym Impact:</h3>
          <p style="margin-bottom: 0;"><strong>${data.gymCount} gym${data.gymCount === 1 ? ' has' : 's have'} been suspended:</strong></p>
          <p style="font-style: italic; color: #721c24;">${data.gymNames}</p>
        </div>

        <p>Your gym${data.gymCount === 1 ? '' : 's'} will remain suspended until you upgrade your subscription. All gym data is safely preserved.</p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${data.upgradeUrl}" style="background-color: #dc3545; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">Reactivate Your Gym${data.gymCount === 1 ? '' : 's'} Now</a>
        </div>
        
        <p><strong>What happens next?</strong></p>
        <ul>
          <li>Your gym${data.gymCount === 1 ? '' : 's'} will be immediately reactivated upon payment</li>
          <li>All your data and settings are preserved</li>
          <li>Members can resume using your gym${data.gymCount === 1 ? '' : 's'} right away</li>
        </ul>
        
        <p>If you have any questions, please contact our support team.</p>
        <p>Best regards,<br>The Repset Team</p>
      </div>
    `;
    }

    /**
     * Generate HTML for trial expiring soon email with gym impact details
     */
    private generateTrialExpiringSoonWithGymImpactEmailHtml(data: {
        userName: string;
        planName: string;
        daysRemaining: number;
        trialEndDate: string;
        gymCount: number;
        gymNames: string;
        upgradeUrl: string;
    }): string {
        return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #856404;">Trial Expiring Soon</h2>
        <p>Hi ${data.userName},</p>
        <p>Your <strong>${data.planName}</strong> trial expires in <strong>${data.daysRemaining} day${data.daysRemaining === 1 ? '' : 's'}</strong> on ${data.trialEndDate}.</p>
        
        <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; padding: 15px; margin: 20px 0;">
          <h3 style="color: #856404; margin-top: 0;">Gym Impact Warning:</h3>
          <p style="margin-bottom: 0;"><strong>${data.gymCount} gym${data.gymCount === 1 ? ' will be' : 's will be'} suspended if not upgraded:</strong></p>
          <p style="font-style: italic; color: #856404;">${data.gymNames}</p>
        </div>

        <p>To keep your gym${data.gymCount === 1 ? '' : 's'} active and maintain uninterrupted service for your members, please upgrade before your trial expires.</p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${data.upgradeUrl}" style="background-color: #007bff; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">Upgrade Now to Keep Gym${data.gymCount === 1 ? '' : 's'} Active</a>
        </div>
        
        <p><strong>What happens if I don't upgrade?</strong></p>
        <ul>
          <li>Your gym${data.gymCount === 1 ? '' : 's'} will be suspended on ${data.trialEndDate}</li>
          <li>Members won't be able to access gym features</li>
          <li>All data is safely preserved for when you upgrade</li>
          <li>You can reactivate anytime by upgrading your plan</li>
        </ul>
        
        <p>If you have any questions, please contact our support team.</p>
        <p>Best regards,<br>The Repset Team</p>
      </div>
    `;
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

    /**
     * Get trial status with gym information for enhanced monitoring
     * Requirement 3.1, 3.2
     */
    async getTrialStatusWithGymInfo(adminProfileId: string): Promise<{
        hasActiveTrial: boolean;
        trialEndDate?: Date;
        daysRemaining?: number;
        trialStatus?: TrialStatus;
        planName?: string;
        gymCount: number;
        gymNames: string[];
        affectedGyms: Array<{ id: string; name: string; status: GymStatus }>;
    }> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { adminProfileId },
            include: {
                plan: true,
                adminProfile: {
                    include: {
                        createdGyms: {
                            where: { deletedAt: null },
                            select: { id: true, name: true, status: true }
                        }
                    }
                }
            },
        });

        const baseResult = {
            hasActiveTrial: false,
            gymCount: 0,
            gymNames: [] as string[],
            affectedGyms: [] as Array<{ id: string; name: string; status: GymStatus }>,
        };

        if (!subscription || !subscription.trialEndDate) {
            // Still get gym info even if no trial
            if (subscription?.adminProfile?.createdGyms) {
                baseResult.gymCount = subscription.adminProfile.createdGyms.length;
                baseResult.gymNames = subscription.adminProfile.createdGyms.map(gym => gym.name);
                baseResult.affectedGyms = subscription.adminProfile.createdGyms;
            }
            return baseResult;
        }

        const now = new Date();
        const daysRemaining = Math.ceil(
            (subscription.trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );

        const gyms = subscription.adminProfile?.createdGyms || [];

        return {
            hasActiveTrial: subscription.trialStatus === TrialStatus.ACTIVE || subscription.trialStatus === TrialStatus.EXPIRING_SOON,
            trialEndDate: subscription.trialEndDate,
            daysRemaining: Math.max(0, daysRemaining),
            trialStatus: subscription.trialStatus,
            planName: subscription.plan.name,
            gymCount: gyms.length,
            gymNames: gyms.map(gym => gym.name),
            affectedGyms: gyms,
        };
    }
}

// Factory function to create service instance
export function createTrialManagementService(prisma: PrismaClient): TrialManagementService {
    return new TrialManagementService(prisma);
}
