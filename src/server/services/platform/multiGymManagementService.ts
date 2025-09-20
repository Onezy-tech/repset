/**
 * Multi-Gym Management Service
 * Handles gym registration for users with existing subscriptions
 * Implements requirements 3.1, 3.2, 3.3, 3.4 for multi-gym subscription management
 */

import {
    AuditAction,
    GymStatus,
    PrismaClient,
    SubscriptionStatus,
    TrialStatus,
} from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { MultiGymError, MultiGymErrorCode } from "../../../lib/errors/subscription-errors";
import { logger } from "../../../lib/logger";
import {
    MultiGymOperationLogger,
    SubscriptionAuditLogger,
    createLoggingContext
} from "../../../lib/utils/subscription-logging";
import { createGymStatusManagementService } from "./gymStatusManagementService";

// Input interfaces
export interface GymRegistrationInput {
    adminProfileId: string;
    gymData: {
        name: string;
        address: string;
        phone?: string;
        email?: string;
        timezone: string;
        description?: string;
        latitude?: number;
        longitude?: number;
    };
}

// Result interfaces
export interface EligibilityResult {
    canRegister: boolean;
    hasActiveSubscription: boolean;
    currentGymCount: number;
    gymLimit: number;
    planName?: string;
    subscriptionStatus?: SubscriptionStatus;
    trialStatus?: TrialStatus;
    reason: string;
    inheritedStatus?: GymStatus;
}

export interface GymRegistrationResult {
    success: boolean;
    gymId?: string;
    gymStatus: GymStatus;
    inheritedFromSubscription: boolean;
    subscriptionId?: string;
    message: string;
}

export interface PropagationResult {
    success: boolean;
    updatedGyms: number;
    errors: string[];
    subscriptionId: string;
    newStatus: GymStatus;
    auditLogIds: string[];
}

export class MultiGymManagementService {
    private prisma: PrismaClient;

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
    }

    /**
     * Check if user can register additional gyms under existing subscription
     * Requirement 3.1: When user has an active subscription with multi-gym capability, 
     * new gym registration inherits the current subscription status
     */
    async checkGymRegistrationEligibility(adminProfileId: string): Promise<EligibilityResult> {
        const loggingContext = createLoggingContext({
            operation: 'check_gym_registration_eligibility',
            userId: adminProfileId,
            metadata: { adminProfileId }
        });

        logger.info("Checking gym registration eligibility", { adminProfileId });

        let subscription;
        let currentGymCount = 0;

        try {
            subscription = await this.prisma.platformSubscription.findUnique({
                where: { adminProfileId },
                include: { plan: true },
            });

            if (!subscription) {
                MultiGymOperationLogger.logGymLimitCheck({
                    ...loggingContext,
                    adminProfileId,
                    currentCount: 0,
                    limit: 0,
                    allowed: false,
                    planName: 'No subscription'
                });

                return {
                    canRegister: false,
                    hasActiveSubscription: false,
                    currentGymCount: 0,
                    gymLimit: 0,
                    reason: "No platform subscription found. Please subscribe to a plan first.",
                };
            }

            // Get current gym count
            currentGymCount = await this.prisma.gym.count({
                where: {
                    creatorId: adminProfileId,
                    deletedAt: null,
                },
            });

        } catch (error) {
            const multiGymError = new MultiGymError(
                "Failed to check gym registration eligibility",
                MultiGymErrorCode.GYM_REGISTRATION_FAILED,
                {
                    cause: error as Error,
                    userMessage: "Unable to check gym registration eligibility. Please try again.",
                    context: { adminProfileId },
                    requestId: loggingContext.requestId,
                    userId: adminProfileId
                }
            );

            MultiGymOperationLogger.logMultiGymError({
                ...loggingContext,
                adminProfileId,
                error: multiGymError,
                errorCode: MultiGymErrorCode.GYM_REGISTRATION_FAILED
            });

            throw multiGymError;
        }

        // Check if subscription is active or in trial (Requirement 3.1)
        const isActiveOrTrial =
            subscription.status === SubscriptionStatus.ACTIVE ||
            subscription.trialStatus === TrialStatus.ACTIVE;

        if (!isActiveOrTrial) {
            const error = new MultiGymError(
                "Subscription is not active for gym registration",
                MultiGymErrorCode.INVALID_SUBSCRIPTION_FOR_MULTI_GYM,
                {
                    subscriptionId: subscription.id,
                    userMessage: "Your subscription is not active. Please activate your subscription first.",
                    context: {
                        subscriptionStatus: subscription.status,
                        trialStatus: subscription.trialStatus,
                        planName: subscription.plan.name
                    },
                    requestId: loggingContext.requestId,
                    userId: adminProfileId
                }
            );

            MultiGymOperationLogger.logMultiGymError({
                ...loggingContext,
                adminProfileId,
                subscriptionId: subscription.id,
                error,
                errorCode: MultiGymErrorCode.INVALID_SUBSCRIPTION_FOR_MULTI_GYM
            });

            return {
                canRegister: false,
                hasActiveSubscription: false,
                currentGymCount,
                gymLimit: subscription.plan.gymLimit,
                planName: subscription.plan.name,
                subscriptionStatus: subscription.status,
                trialStatus: subscription.trialStatus,
                reason: error.getUserMessage(),
            };
        }

        const gymLimit = subscription.plan.gymLimit;

        // Check gym limit (Requirement 3.3)
        if (gymLimit !== -1 && currentGymCount >= gymLimit) {
            const error = new MultiGymError(
                `Gym limit exceeded: ${currentGymCount}/${gymLimit}`,
                MultiGymErrorCode.GYM_LIMIT_EXCEEDED,
                {
                    currentCount: currentGymCount,
                    limit: gymLimit,
                    subscriptionId: subscription.id,
                    userMessage: `You have reached the maximum number of gyms (${gymLimit}) for your current plan. Please upgrade to add more gyms.`,
                    context: {
                        planName: subscription.plan.name,
                        subscriptionStatus: subscription.status,
                        trialStatus: subscription.trialStatus
                    },
                    requestId: loggingContext.requestId,
                    userId: adminProfileId
                }
            );

            MultiGymOperationLogger.logGymLimitCheck({
                ...loggingContext,
                adminProfileId,
                subscriptionId: subscription.id,
                currentCount: currentGymCount,
                limit: gymLimit,
                allowed: false,
                planName: subscription.plan.name
            });

            MultiGymOperationLogger.logMultiGymError({
                ...loggingContext,
                adminProfileId,
                subscriptionId: subscription.id,
                error,
                errorCode: MultiGymErrorCode.GYM_LIMIT_EXCEEDED
            });

            return {
                canRegister: false,
                hasActiveSubscription: true,
                currentGymCount,
                gymLimit,
                planName: subscription.plan.name,
                subscriptionStatus: subscription.status,
                trialStatus: subscription.trialStatus,
                reason: error.getUserMessage(),
            };
        }

        // Determine inherited status (Requirement 3.1, 3.2)
        let inheritedStatus: GymStatus;
        if (subscription.trialStatus === TrialStatus.ACTIVE) {
            inheritedStatus = GymStatus.ON_TRIAL; // Trial gyms get "on_trial" status
        } else if (subscription.status === SubscriptionStatus.ACTIVE) {
            inheritedStatus = GymStatus.ACTIVE; // Active subscriptions get "active" status
        } else {
            inheritedStatus = GymStatus.PENDING_APPROVAL;
        }

        // Log successful eligibility check
        MultiGymOperationLogger.logGymLimitCheck({
            ...loggingContext,
            adminProfileId,
            subscriptionId: subscription.id,
            currentCount: currentGymCount,
            limit: gymLimit,
            allowed: true,
            planName: subscription.plan.name
        });

        return {
            canRegister: true,
            hasActiveSubscription: true,
            currentGymCount,
            gymLimit,
            planName: subscription.plan.name,
            subscriptionStatus: subscription.status,
            trialStatus: subscription.trialStatus,
            inheritedStatus,
            reason: `Eligible to register additional gym. Will inherit ${inheritedStatus} status.`,
        };
    }

    /**
     * Register gym under existing subscription without trial or payment
     * Requirement 3.2: When registering additional gyms under active multi-gym plan, 
     * gym status is set directly to "active"
     * Requirement 3.2: Add proper audit logging for multi-gym status changes
     */
    async registerGymUnderSubscription(input: GymRegistrationInput): Promise<GymRegistrationResult> {
        const loggingContext = createLoggingContext({
            operation: 'register_gym_under_subscription',
            userId: input.adminProfileId,
            metadata: {
                adminProfileId: input.adminProfileId,
                gymName: input.gymData.name
            }
        });

        logger.info("Registering gym under subscription", { adminProfileId: input.adminProfileId });

        // Check eligibility first
        let eligibility;
        try {
            eligibility = await this.checkGymRegistrationEligibility(input.adminProfileId);

            if (!eligibility.canRegister) {
                const error = new MultiGymError(
                    eligibility.reason,
                    eligibility.currentGymCount >= eligibility.gymLimit
                        ? MultiGymErrorCode.GYM_LIMIT_EXCEEDED
                        : MultiGymErrorCode.INVALID_SUBSCRIPTION_FOR_MULTI_GYM,
                    {
                        currentCount: eligibility.currentGymCount,
                        limit: eligibility.gymLimit,
                        userMessage: eligibility.reason,
                        context: {
                            planName: eligibility.planName,
                            subscriptionStatus: eligibility.subscriptionStatus,
                            trialStatus: eligibility.trialStatus
                        },
                        requestId: loggingContext.requestId,
                        userId: input.adminProfileId
                    }
                );

                MultiGymOperationLogger.logMultiGymError({
                    ...loggingContext,
                    adminProfileId: input.adminProfileId,
                    error,
                    errorCode: eligibility.currentGymCount >= eligibility.gymLimit
                        ? MultiGymErrorCode.GYM_LIMIT_EXCEEDED
                        : MultiGymErrorCode.INVALID_SUBSCRIPTION_FOR_MULTI_GYM
                });

                throw error;
            }
        } catch (error) {
            if (error instanceof MultiGymError) {
                throw error;
            }

            const multiGymError = new MultiGymError(
                "Failed to check gym registration eligibility",
                MultiGymErrorCode.GYM_REGISTRATION_FAILED,
                {
                    cause: error as Error,
                    userMessage: "Unable to verify gym registration eligibility. Please try again.",
                    context: { adminProfileId: input.adminProfileId },
                    requestId: loggingContext.requestId,
                    userId: input.adminProfileId
                }
            );

            MultiGymOperationLogger.logMultiGymError({
                ...loggingContext,
                adminProfileId: input.adminProfileId,
                error: multiGymError,
                errorCode: MultiGymErrorCode.GYM_REGISTRATION_FAILED
            });

            throw multiGymError;
        }

        let subscription;
        try {
            subscription = await this.prisma.platformSubscription.findUnique({
                where: { adminProfileId: input.adminProfileId },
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
                const error = new MultiGymError(
                    "Subscription not found",
                    MultiGymErrorCode.INVALID_SUBSCRIPTION_FOR_MULTI_GYM,
                    {
                        userMessage: "Subscription not found for gym registration.",
                        context: { adminProfileId: input.adminProfileId },
                        requestId: loggingContext.requestId,
                        userId: input.adminProfileId
                    }
                );

                MultiGymOperationLogger.logMultiGymError({
                    ...loggingContext,
                    adminProfileId: input.adminProfileId,
                    error,
                    errorCode: MultiGymErrorCode.INVALID_SUBSCRIPTION_FOR_MULTI_GYM
                });

                throw error;
            }
        } catch (error) {
            if (error instanceof MultiGymError) {
                throw error;
            }

            const multiGymError = new MultiGymError(
                "Failed to retrieve subscription for gym registration",
                MultiGymErrorCode.GYM_REGISTRATION_FAILED,
                {
                    cause: error as Error,
                    userMessage: "Unable to retrieve subscription details. Please try again.",
                    context: { adminProfileId: input.adminProfileId },
                    requestId: loggingContext.requestId,
                    userId: input.adminProfileId
                }
            );

            MultiGymOperationLogger.logMultiGymError({
                ...loggingContext,
                adminProfileId: input.adminProfileId,
                error: multiGymError,
                errorCode: MultiGymErrorCode.GYM_REGISTRATION_FAILED
            });

            throw multiGymError;
        }

        let gym;
        try {
            // Generate unique slug for the gym
            const baseSlug = input.gymData.name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '');

            let slug = baseSlug;
            let counter = 1;

            // Ensure slug is unique
            while (await this.prisma.gym.findUnique({ where: { slug } })) {
                slug = `${baseSlug}-${counter}`;
                counter++;
            }

            // Create gym with inherited status (Requirement 3.1, 3.2)
            gym = await this.prisma.gym.create({
                data: {
                    ...input.gymData,
                    slug,
                    status: eligibility.inheritedStatus!,
                    creatorId: input.adminProfileId,
                },
            });

            // Log successful gym registration
            MultiGymOperationLogger.logGymRegistration({
                ...loggingContext,
                adminProfileId: input.adminProfileId,
                subscriptionId: subscription.id,
                gymId: gym.id,
                gymName: gym.name,
                inheritedStatus: gym.status,
                planLimit: subscription.plan.gymLimit,
                currentCount: eligibility.currentGymCount + 1
            });

        } catch (error) {
            const multiGymError = new MultiGymError(
                "Failed to create gym under subscription",
                MultiGymErrorCode.GYM_REGISTRATION_FAILED,
                {
                    cause: error as Error,
                    subscriptionId: subscription.id,
                    userMessage: "Unable to create gym. Please try again.",
                    context: {
                        adminProfileId: input.adminProfileId,
                        gymName: input.gymData.name,
                        inheritedStatus: eligibility.inheritedStatus
                    },
                    requestId: loggingContext.requestId,
                    userId: input.adminProfileId
                }
            );

            MultiGymOperationLogger.logMultiGymError({
                ...loggingContext,
                adminProfileId: input.adminProfileId,
                subscriptionId: subscription.id,
                error: multiGymError,
                errorCode: MultiGymErrorCode.GYM_REGISTRATION_FAILED
            });

            throw multiGymError;
        }

        // Create audit log for gym registration under subscription (Requirement 3.2)
        try {
            await this.prisma.subscriptionAuditLog.create({
                data: {
                    subscriptionId: subscription.id,
                    action: AuditAction.CREATED,
                    oldValue: {},
                    newValue: {
                        gymId: gym.id,
                        gymName: gym.name,
                        gymSlug: gym.slug,
                        gymStatus: gym.status,
                        context: "gym_registration_under_subscription",
                        inheritedStatus: eligibility.inheritedStatus,
                        planName: subscription.plan.name,
                    },
                    reason: `Gym registered under ${subscription.plan.name} subscription with inherited ${gym.status} status`,
                    performedBy: subscription.adminProfile.userId,
                },
            });

            // Log audit trail creation
            SubscriptionAuditLogger.logSubscriptionLifecycle({
                subscriptionId: subscription.id,
                adminProfileId: input.adminProfileId,
                event: 'created',
                reason: `New gym registered under subscription: ${gym.name}`,
                requestId: loggingContext.requestId,
                userId: subscription.adminProfile.userId,
                metadata: {
                    gymId: gym.id,
                    gymName: gym.name,
                    inheritedStatus: gym.status,
                    operation: 'gym_registration_under_subscription'
                }
            });

            logger.info("Gym registration audit logged", {
                gymId: gym.id,
                subscriptionId: subscription.id,
                inheritedStatus: gym.status,
            });
        } catch (auditError) {
            // Log audit failure but don't fail the operation
            MultiGymOperationLogger.logMultiGymError({
                ...loggingContext,
                adminProfileId: input.adminProfileId,
                subscriptionId: subscription.id,
                gymIds: [gym.id],
                error: auditError as Error,
                errorCode: 'AUDIT_LOG_FAILED'
            });

            logger.error("Failed to create audit log for gym registration", {
                error: auditError,
                gymId: gym.id,
                subscriptionId: subscription.id,
            });
            // Don't fail the operation if audit logging fails
        }

        logger.info("Gym registered under subscription", {
            gymId: gym.id,
            adminProfileId: input.adminProfileId,
            status: gym.status,
            subscriptionId: subscription.id,
        });

        return {
            success: true,
            gymId: gym.id,
            gymStatus: gym.status,
            inheritedFromSubscription: true,
            subscriptionId: subscription.id,
            message: `Gym registered successfully with ${gym.status} status inherited from subscription.`,
        };
    }

    /**
     * Propagate subscription status to all gyms owned by admin
     * Requirement 3.4: If multi-gym subscription expires, all associated gyms are set to "expired" status
     * Requirement 3.2: Add proper audit logging for multi-gym status changes
     */
    async propagateStatusToAllGyms(
        adminProfileId: string,
        newStatus: GymStatus,
        reason?: string,
        performedBy?: string
    ): Promise<PropagationResult> {
        const loggingContext = createLoggingContext({
            operation: 'propagate_status_to_all_gyms',
            userId: adminProfileId,
            metadata: {
                adminProfileId,
                newStatus,
                reason
            }
        });

        logger.info("Propagating status to all gyms", { adminProfileId, newStatus });

        let subscription;
        let gymsBeforeUpdate: Array<{
            id: string;
            name: string;
            status: GymStatus;
            slug: string;
        }> = [];

        try {
            subscription = await this.prisma.platformSubscription.findUnique({
                where: { adminProfileId },
                include: {
                    adminProfile: {
                        include: {
                            user: true,
                        },
                    },
                },
            });

            if (!subscription) {
                const error = new MultiGymError(
                    "Subscription not found for status propagation",
                    MultiGymErrorCode.INVALID_SUBSCRIPTION_FOR_MULTI_GYM,
                    {
                        userMessage: "Subscription not found for gym status updates.",
                        context: { adminProfileId, newStatus },
                        requestId: loggingContext.requestId,
                        userId: adminProfileId
                    }
                );

                MultiGymOperationLogger.logMultiGymError({
                    ...loggingContext,
                    adminProfileId,
                    error,
                    errorCode: MultiGymErrorCode.INVALID_SUBSCRIPTION_FOR_MULTI_GYM
                });

                throw error;
            }

            // Get all gyms owned by the admin before status change for audit logging
            gymsBeforeUpdate = await this.prisma.gym.findMany({
                where: {
                    creatorId: adminProfileId,
                    deletedAt: null,
                },
                select: {
                    id: true,
                    name: true,
                    status: true,
                    slug: true,
                },
            });

        } catch (error) {
            if (error instanceof MultiGymError) {
                throw error;
            }

            const multiGymError = new MultiGymError(
                "Failed to retrieve subscription and gyms for status propagation",
                MultiGymErrorCode.STATUS_PROPAGATION_FAILED,
                {
                    cause: error as Error,
                    userMessage: "Unable to retrieve subscription details for status update. Please try again.",
                    context: { adminProfileId, newStatus },
                    requestId: loggingContext.requestId,
                    userId: adminProfileId
                }
            );

            MultiGymOperationLogger.logMultiGymError({
                ...loggingContext,
                adminProfileId,
                error: multiGymError,
                errorCode: MultiGymErrorCode.STATUS_PROPAGATION_FAILED
            });

            throw multiGymError;
        }

        // Perform status propagation
        let result;
        try {
            const gymStatusService = createGymStatusManagementService(this.prisma);

            result = await gymStatusService.updateGymStatusForAdmin({
                adminProfileId,
                newStatus,
                reason: reason || `Status propagated from subscription change`,
                subscriptionId: subscription.id,
            });

            if (!result.success) {
                const error = new MultiGymError(
                    "Status propagation failed for some gyms",
                    MultiGymErrorCode.STATUS_PROPAGATION_FAILED,
                    {
                        failedGyms: result.errors,
                        subscriptionId: subscription.id,
                        userMessage: "Some gyms could not be updated. Please contact support.",
                        context: {
                            adminProfileId,
                            newStatus,
                            updatedGyms: result.updatedGyms,
                            errors: result.errors
                        },
                        requestId: loggingContext.requestId,
                        userId: adminProfileId
                    }
                );

                MultiGymOperationLogger.logMultiGymError({
                    ...loggingContext,
                    adminProfileId,
                    subscriptionId: subscription.id,
                    error,
                    errorCode: MultiGymErrorCode.STATUS_PROPAGATION_FAILED,
                    affectedGyms: result.errors
                });

                // Don't throw here, continue with audit logging for successful updates
            }

        } catch (error) {
            const multiGymError = new MultiGymError(
                "Failed to execute status propagation",
                MultiGymErrorCode.STATUS_PROPAGATION_FAILED,
                {
                    cause: error as Error,
                    subscriptionId: subscription.id,
                    userMessage: "Unable to update gym statuses. Please try again.",
                    context: { adminProfileId, newStatus },
                    requestId: loggingContext.requestId,
                    userId: adminProfileId
                }
            );

            MultiGymOperationLogger.logMultiGymError({
                ...loggingContext,
                adminProfileId,
                subscriptionId: subscription.id,
                error: multiGymError,
                errorCode: MultiGymErrorCode.STATUS_PROPAGATION_FAILED
            });

            throw multiGymError;
        }

        // Create audit logs for multi-gym status propagation (Requirement 3.2)
        const auditLogIds: string[] = [];
        const auditReason = reason || `Multi-gym status propagation: ${newStatus}`;
        const performedByUserId = performedBy || subscription.adminProfile.userId;
        const statusChanges: Array<{
            gymId: string;
            fromStatus: GymStatus;
            toStatus: GymStatus;
        }> = [];

        try {
            // Create audit logs for each gym that was updated
            for (const gym of gymsBeforeUpdate) {
                if (gym.status !== newStatus) {
                    // Only log if status actually changed
                    statusChanges.push({
                        gymId: gym.id,
                        fromStatus: gym.status,
                        toStatus: newStatus
                    });

                    const auditLog = await this.prisma.subscriptionAuditLog.create({
                        data: {
                            subscriptionId: subscription.id,
                            action: AuditAction.STATUS_CHANGED,
                            oldValue: {
                                gymId: gym.id,
                                gymName: gym.name,
                                gymSlug: gym.slug,
                                oldStatus: gym.status,
                                context: "multi_gym_propagation",
                            },
                            newValue: {
                                gymId: gym.id,
                                gymName: gym.name,
                                gymSlug: gym.slug,
                                newStatus: newStatus,
                                context: "multi_gym_propagation",
                            },
                            reason: auditReason,
                            performedBy: performedByUserId,
                        },
                    });

                    auditLogIds.push(auditLog.id);

                    logger.info("Multi-gym status change audit logged", {
                        auditLogId: auditLog.id,
                        gymId: gym.id,
                        gymName: gym.name,
                        oldStatus: gym.status,
                        newStatus: newStatus,
                        subscriptionId: subscription.id,
                        performedBy: performedByUserId,
                    });
                }
            }

            // Log successful status propagation
            MultiGymOperationLogger.logStatusPropagation({
                ...loggingContext,
                adminProfileId,
                subscriptionId: subscription.id,
                totalGyms: gymsBeforeUpdate.length,
                successfulUpdates: result.updatedGyms,
                failedUpdates: result.errors.length,
                newStatus,
                statusChanges
            });

            // Create subscription audit log for the overall operation
            SubscriptionAuditLogger.logSubscriptionLifecycle({
                subscriptionId: subscription.id,
                adminProfileId,
                event: 'upgraded', // Using upgraded as closest match for status change
                reason: `Multi-gym status propagation completed: ${result.updatedGyms} gyms updated to ${newStatus}`,
                requestId: loggingContext.requestId,
                userId: performedByUserId,
                metadata: {
                    operation: 'multi_gym_status_propagation',
                    newStatus,
                    totalGyms: gymsBeforeUpdate.length,
                    successfulUpdates: result.updatedGyms,
                    failedUpdates: result.errors.length,
                    auditLogsCreated: auditLogIds.length
                }
            });

        } catch (auditError) {
            // Log audit failure but don't fail the operation
            MultiGymOperationLogger.logMultiGymError({
                ...loggingContext,
                adminProfileId,
                subscriptionId: subscription.id,
                gymIds: gymsBeforeUpdate.map(g => g.id),
                error: auditError as Error,
                errorCode: 'AUDIT_LOG_FAILED'
            });

            logger.error("Failed to create audit logs for multi-gym status propagation", {
                error: auditError,
                adminProfileId,
                subscriptionId: subscription.id,
                newStatus,
            });
            // Don't fail the operation if audit logging fails
        }

        logger.info("Status propagation completed with audit logging", {
            adminProfileId,
            subscriptionId: subscription.id,
            newStatus,
            updatedGyms: result.updatedGyms,
            success: result.success,
            auditLogsCreated: auditLogIds.length,
        });

        return {
            success: result.success,
            updatedGyms: result.updatedGyms,
            errors: result.errors,
            subscriptionId: subscription.id,
            newStatus,
            auditLogIds,
        };
    }

    /**
     * Handle subscription status change for multi-gym scenarios
     * Automatically propagates status changes to all gyms
     * Requirement 3.2: Add proper audit logging for multi-gym status changes
     */
    async handleSubscriptionStatusChange(
        subscriptionId: string,
        newSubscriptionStatus: SubscriptionStatus,
        newTrialStatus?: TrialStatus,
        performedBy?: string
    ): Promise<PropagationResult> {
        logger.info("Handling subscription status change for multi-gym", {
            subscriptionId,
            newSubscriptionStatus,
            newTrialStatus,
        });

        const subscription = await this.prisma.platformSubscription.findUnique({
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
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Subscription not found",
            });
        }

        // Determine appropriate gym status
        let gymStatus: GymStatus;
        let reason: string;

        if (newTrialStatus === TrialStatus.ACTIVE) {
            gymStatus = GymStatus.ON_TRIAL;
            reason = "Subscription in trial period";
        } else if (newSubscriptionStatus === SubscriptionStatus.ACTIVE) {
            gymStatus = GymStatus.ACTIVE;
            reason = "Subscription activated";
        } else if (newSubscriptionStatus === SubscriptionStatus.EXPIRED ||
            newSubscriptionStatus === SubscriptionStatus.CANCELLED) {
            gymStatus = GymStatus.EXPIRED;
            reason = "Subscription expired or cancelled";
        } else {
            gymStatus = GymStatus.PENDING_APPROVAL;
            reason = "Subscription inactive";
        }

        return await this.propagateStatusToAllGyms(
            subscription.adminProfileId,
            gymStatus,
            reason,
            performedBy || subscription.adminProfile.userId
        );
    }

    /**
     * Get multi-gym subscription summary
     */
    async getMultiGymSummary(adminProfileId: string): Promise<{
        hasSubscription: boolean;
        subscriptionStatus?: SubscriptionStatus;
        trialStatus?: TrialStatus;
        planName?: string;
        gymLimit: number;
        currentGymCount: number;
        gyms: Array<{
            id: string;
            name: string;
            status: GymStatus;
            slug: string;
        }>;
    }> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { adminProfileId },
            include: { plan: true },
        });

        const gyms = await this.prisma.gym.findMany({
            where: {
                creatorId: adminProfileId,
                deletedAt: null,
            },
            select: {
                id: true,
                name: true,
                status: true,
                slug: true,
            },
            orderBy: { createdAt: 'asc' },
        });

        if (!subscription) {
            return {
                hasSubscription: false,
                gymLimit: 0,
                currentGymCount: gyms.length,
                gyms,
            };
        }

        return {
            hasSubscription: true,
            subscriptionStatus: subscription.status,
            trialStatus: subscription.trialStatus,
            planName: subscription.plan.name,
            gymLimit: subscription.plan.gymLimit,
            currentGymCount: gyms.length,
            gyms,
        };
    }

    /**
     * Get audit logs for multi-gym operations
     * Requirement 3.2: Add proper audit logging for multi-gym status changes
     */
    async getMultiGymAuditLogs(
        adminProfileId: string,
        limit: number = 50,
        offset: number = 0
    ): Promise<Array<{
        id: string;
        action: AuditAction;
        oldValue: any;
        newValue: any;
        reason: string | null;
        performedBy: string;
        performedByUser: {
            name: string | null;
            email: string;
        };
        createdAt: Date;
    }>> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { adminProfileId },
        });

        if (!subscription) {
            return [];
        }

        const auditLogs = await this.prisma.subscriptionAuditLog.findMany({
            where: {
                subscriptionId: subscription.id,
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
            take: limit,
            skip: offset,
        });

        return auditLogs.map(log => ({
            id: log.id,
            action: log.action,
            oldValue: log.oldValue,
            newValue: log.newValue,
            reason: log.reason,
            performedBy: log.performedBy,
            performedByUser: log.performedByUser,
            createdAt: log.createdAt,
        }));
    }

    /**
     * Get subscription interface data for platform admin dashboard
     * Requirement 9.3: Display subscription status, trial information, and payment options
     */
    async getSubscriptionInterfaceData(adminProfileId: string): Promise<{
        subscription: any;
        gymCount: number;
        gymLimit: number;
        canAddMoreGyms: boolean;
        limitStatus: 'under_limit' | 'at_limit' | 'over_limit';
        isInTrial: boolean;
        trialDaysRemaining?: number;
    }> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { adminProfileId },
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
            throw new MultiGymError(
                'No subscription found for admin',
                MultiGymErrorCode.INVALID_SUBSCRIPTION_FOR_MULTI_GYM,
                {
                    userMessage: 'No subscription found for admin',
                    context: { adminProfileId }
                }
            );
        }

        const gymCount = await this.prisma.gym.count({
            where: { creatorId: adminProfileId },
        });

        const gymLimit = subscription.plan.gymLimit;
        const canAddMoreGyms = gymLimit === -1 || gymCount < gymLimit;

        let limitStatus: 'under_limit' | 'at_limit' | 'over_limit';
        if (gymLimit === -1) {
            limitStatus = 'under_limit';
        } else if (gymCount < gymLimit) {
            limitStatus = 'under_limit';
        } else if (gymCount === gymLimit) {
            limitStatus = 'at_limit';
        } else {
            limitStatus = 'over_limit';
        }

        const isInTrial = subscription.trialStatus === TrialStatus.ACTIVE;
        let trialDaysRemaining: number | undefined;

        if (isInTrial && subscription.trialEndDate) {
            const now = new Date();
            const trialEnd = new Date(subscription.trialEndDate);
            const diffTime = trialEnd.getTime() - now.getTime();
            trialDaysRemaining = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
        }

        return {
            subscription,
            gymCount,
            gymLimit,
            canAddMoreGyms,
            limitStatus,
            isInTrial,
            trialDaysRemaining,
        };
    }

    /**
     * Get multi-gym display data for admin interface
     * Requirement 9.4: Show how subscription affects all owned gyms
     */
    async getMultiGymDisplayData(adminProfileId: string): Promise<{
        subscription: any;
        gyms: any[];
        totalGyms: number;
        gymLimit: number;
        remainingSlots: number;
        gymsByStatus: Record<string, number>;
        canAddMoreGyms: boolean;
        isUnlimited: boolean;
        limitExceeded: boolean;
        errorMessage?: string;
    }> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { adminProfileId },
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
            throw new MultiGymError(
                'No subscription found for admin',
                MultiGymErrorCode.INVALID_SUBSCRIPTION_FOR_MULTI_GYM,
                {
                    userMessage: 'No subscription found for admin',
                    context: { adminProfileId }
                }
            );
        }

        const gyms = await this.prisma.gym.findMany({
            where: { creatorId: adminProfileId },
            select: {
                id: true,
                name: true,
                status: true,
                slug: true,
                address: true,
                createdAt: true,
            },
            orderBy: { createdAt: 'desc' },
        });

        const totalGyms = gyms.length;
        const gymLimit = subscription.plan.gymLimit;
        const isUnlimited = gymLimit === -1;
        const remainingSlots = isUnlimited ? Infinity : gymLimit - totalGyms;
        const canAddMoreGyms = isUnlimited || totalGyms < gymLimit;
        const limitExceeded = !isUnlimited && totalGyms > gymLimit;

        // Count gyms by status
        const gymsByStatus = gyms.reduce((acc, gym) => {
            const status = gym.status.toLowerCase();
            acc[status] = (acc[status] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        let errorMessage: string | undefined;
        if (limitExceeded) {
            errorMessage = `You have exceeded your gym limit. You have ${totalGyms} gyms but your plan allows only ${gymLimit}. Please upgrade your plan or contact support.`;
        }

        return {
            subscription,
            gyms,
            totalGyms,
            gymLimit,
            remainingSlots: isUnlimited ? -1 : remainingSlots,
            gymsByStatus,
            canAddMoreGyms,
            isUnlimited,
            limitExceeded,
            errorMessage,
        };
    }

    /**
     * Get gym management options for admin interface
     * Requirement 9.4: Add gym management options within subscription interface
     */
    async getGymManagementOptions(adminProfileId: string): Promise<{
        gyms: any[];
        canAddGym: boolean;
        canUpgradePlan: boolean;
        availableActions: string[];
        currentPlan: any;
        upgradeOptions?: any[];
    }> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { adminProfileId },
            include: {
                plan: true,
            },
        });

        if (!subscription) {
            throw new MultiGymError(
                'No subscription found for admin',
                MultiGymErrorCode.INVALID_SUBSCRIPTION_FOR_MULTI_GYM,
                {
                    userMessage: 'No subscription found for admin',
                    context: { adminProfileId }
                }
            );
        }

        const gyms = await this.prisma.gym.findMany({
            where: { creatorId: adminProfileId },
            select: {
                id: true,
                name: true,
                status: true,
                slug: true,
            },
            orderBy: { name: 'asc' },
        });

        const gymCount = gyms.length;
        const gymLimit = subscription.plan.gymLimit;
        const canAddGym = gymLimit === -1 || gymCount < gymLimit;
        const canUpgradePlan = true; // Always allow plan upgrades

        const availableActions: string[] = [];
        if (canAddGym) {
            availableActions.push('add_gym');
        }
        if (gyms.length > 0) {
            availableActions.push('manage_existing');
        }
        if (canUpgradePlan) {
            availableActions.push('upgrade_plan');
        }

        return {
            gyms,
            canAddGym,
            canUpgradePlan,
            availableActions,
            currentPlan: subscription.plan,
        };
    }
}

/**
 * Factory function to create service instance
 */
export function createMultiGymManagementService(prisma: PrismaClient): MultiGymManagementService {
    return new MultiGymManagementService(prisma);
}