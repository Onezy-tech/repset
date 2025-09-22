/**
 * Gym Status Management Service
 * Handles automatic gym status updates based on subscription changes
 * Implements requirements 8.1, 8.2, 8.3, 8.4, 8.5, 8.6
 */

import {
    GymStatus,
    PrismaClient,
    SubscriptionStatus,
    TrialStatus,
} from "@prisma/client";
import { logger } from "../../../lib/logger";

export interface GymStatusUpdateInput {
    adminProfileId: string;
    newStatus: GymStatus;
    reason: string;
    subscriptionId?: string;
}

export interface GymStatusChangeLog {
    id: string;
    adminProfileId: string;
    gymId: string;
    oldStatus: GymStatus;
    newStatus: GymStatus;
    reason: string;
    subscriptionId?: string;
    timestamp: Date;
}

export interface StatusUpdateResult {
    success: boolean;
    updatedGyms: number;
    errors: string[];
    changes: GymStatusChangeLog[];
}

export interface ExpiredSubscriptionCheckResult {
    processedSubscriptions: number;
    expiredSubscriptions: number;
    updatedGyms: number;
    errors: string[];
}

export interface TrialStatusChangeInput {
    subscriptionId: string;
    newTrialStatus: TrialStatus;
    reason: string;
    adminProfileId?: string;
}

export interface MultiGymSyncResult {
    success: boolean;
    totalGyms: number;
    updatedGyms: number;
    skippedGyms: number;
    errors: string[];
    changes: GymStatusChangeLog[];
}

export class GymStatusManagementService {
    private prisma: PrismaClient;

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
    }

    /**
     * Update gym status for all gyms owned by an admin
     * Requirement 8.1, 8.2, 8.3, 8.4, 8.5
     */
    async updateGymStatusForAdmin(input: GymStatusUpdateInput): Promise<StatusUpdateResult> {
        const result: StatusUpdateResult = {
            success: true,
            updatedGyms: 0,
            errors: [],
            changes: [],
        };

        try {
            // Get all gyms owned by the admin
            const gyms = await this.prisma.gym.findMany({
                where: {
                    creatorId: input.adminProfileId,
                    deletedAt: null,
                },
                select: {
                    id: true,
                    status: true,
                    name: true,
                },
            });

            if (gyms.length === 0) {
                logger.info("No gyms found for admin", { adminProfileId: input.adminProfileId });
                return result;
            }

            // Update each gym and log the change
            for (const gym of gyms) {
                try {
                    const oldStatus = gym.status;

                    // Only update if status is actually changing
                    if (oldStatus !== input.newStatus) {
                        await this.prisma.gym.update({
                            where: { id: gym.id },
                            data: { status: input.newStatus },
                        });

                        // Log the status change
                        const changeLog = await this.logStatusChange({
                            adminProfileId: input.adminProfileId,
                            gymId: gym.id,
                            oldStatus,
                            newStatus: input.newStatus,
                            reason: input.reason,
                            subscriptionId: input.subscriptionId,
                        });

                        result.changes.push(changeLog);
                        result.updatedGyms++;

                        logger.info("Gym status updated", {
                            gymId: gym.id,
                            gymName: gym.name,
                            oldStatus,
                            newStatus: input.newStatus,
                            reason: input.reason,
                            adminProfileId: input.adminProfileId,
                        });
                    }
                } catch (error) {
                    const errorMessage = `Failed to update gym ${gym.id}: ${error instanceof Error ? error.message : "Unknown error"}`;
                    result.errors.push(errorMessage);
                    result.success = false;
                    logger.error("Failed to update gym status", error, {
                        gymId: gym.id,
                        adminProfileId: input.adminProfileId,
                    });
                }
            }

            logger.info("Gym status update completed", {
                adminProfileId: input.adminProfileId,
                newStatus: input.newStatus,
                updatedGyms: result.updatedGyms,
                totalGyms: gyms.length,
                errors: result.errors.length,
            });

        } catch (error) {
            const errorMessage = `Failed to update gym status for admin ${input.adminProfileId}: ${error instanceof Error ? error.message : "Unknown error"}`;
            result.errors.push(errorMessage);
            result.success = false;
            logger.error("Failed to update gym status for admin", error, {
                adminProfileId: input.adminProfileId,
            });
        }

        return result;
    }

    /**
     * Handle subscription status change and update gym status accordingly
     * Enhanced with trial-specific handling
     * Requirement 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 5.1, 5.2, 7.1
     */
    async handleSubscriptionStatusChange(
        subscriptionId: string,
        newSubscriptionStatus: SubscriptionStatus,
        newTrialStatus?: TrialStatus
    ): Promise<StatusUpdateResult> {
        try {
            const subscription = await this.prisma.platformSubscription.findUnique({
                where: { id: subscriptionId },
                include: {
                    plan: true,
                    adminProfile: true,
                },
            });

            if (!subscription) {
                throw new Error(`Subscription ${subscriptionId} not found`);
            }

            const effectiveTrialStatus = newTrialStatus || subscription.trialStatus;

            // If trial status is changing, use trial-specific handling
            if (newTrialStatus && newTrialStatus !== subscription.trialStatus) {
                logger.info("Processing trial status change within subscription change", {
                    subscriptionId,
                    oldTrialStatus: subscription.trialStatus,
                    newTrialStatus,
                    subscriptionStatus: newSubscriptionStatus,
                });

                return await this.handleTrialStatusChange({
                    subscriptionId,
                    newTrialStatus,
                    reason: `Subscription status change: ${subscription.status} -> ${newSubscriptionStatus}`,
                    adminProfileId: subscription.adminProfileId,
                });
            }

            // Determine the appropriate gym status based on subscription and trial status
            const { gymStatus, reason } = this.determineGymStatus(
                newSubscriptionStatus,
                effectiveTrialStatus
            );

            // Update gym status for the admin with enhanced logging
            const result = await this.updateGymStatusForAdmin({
                adminProfileId: subscription.adminProfileId,
                newStatus: gymStatus,
                reason: `Subscription change: ${reason}`,
                subscriptionId,
            });

            logger.info("Handled subscription status change", {
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                oldSubscriptionStatus: subscription.status,
                newSubscriptionStatus,
                trialStatus: effectiveTrialStatus,
                gymStatus,
                updatedGyms: result.updatedGyms,
                success: result.success,
            });

            return result;
        } catch (error) {
            logger.error("Failed to handle subscription status change", error, {
                subscriptionId,
                newSubscriptionStatus,
                newTrialStatus,
            });

            return {
                success: false,
                updatedGyms: 0,
                errors: [error instanceof Error ? error.message : "Unknown error"],
                changes: [],
            };
        }
    }

    /**
     * Check for expired subscriptions and update gym status
     * Requirement 8.4, 8.5, 8.6
     */
    async checkAndUpdateExpiredSubscriptions(): Promise<ExpiredSubscriptionCheckResult> {
        const result: ExpiredSubscriptionCheckResult = {
            processedSubscriptions: 0,
            expiredSubscriptions: 0,
            updatedGyms: 0,
            errors: [],
        };

        try {
            const now = new Date();

            // Find subscriptions that should be expired
            const expiredSubscriptions = await this.prisma.platformSubscription.findMany({
                where: {
                    OR: [
                        // Active subscriptions past their end date
                        {
                            status: SubscriptionStatus.ACTIVE,
                            currentPeriodEnd: {
                                lt: now,
                            },
                        },
                        // Cancelled subscriptions past their end date
                        {
                            status: SubscriptionStatus.CANCELLED,
                            currentPeriodEnd: {
                                lt: now,
                            },
                        },
                    ],
                },
                include: {
                    plan: true,
                    adminProfile: true,
                },
            });

            result.processedSubscriptions = expiredSubscriptions.length;

            for (const subscription of expiredSubscriptions) {
                try {
                    // Update subscription status to expired
                    await this.prisma.platformSubscription.update({
                        where: { id: subscription.id },
                        data: { status: SubscriptionStatus.EXPIRED },
                    });

                    // Update gym status to expired
                    const statusResult = await this.updateGymStatusForAdmin({
                        adminProfileId: subscription.adminProfileId,
                        newStatus: GymStatus.EXPIRED,
                        reason: "Subscription expired",
                        subscriptionId: subscription.id,
                    });

                    result.expiredSubscriptions++;
                    result.updatedGyms += statusResult.updatedGyms;

                    if (!statusResult.success) {
                        result.errors.push(...statusResult.errors);
                    }

                    logger.info("Expired subscription processed", {
                        subscriptionId: subscription.id,
                        adminProfileId: subscription.adminProfileId,
                        updatedGyms: statusResult.updatedGyms,
                    });

                } catch (error) {
                    const errorMessage = `Failed to process expired subscription ${subscription.id}: ${error instanceof Error ? error.message : "Unknown error"}`;
                    result.errors.push(errorMessage);
                    logger.error("Failed to process expired subscription", error, {
                        subscriptionId: subscription.id,
                    });
                }
            }

            logger.info("Expired subscription check completed", {
                processedSubscriptions: result.processedSubscriptions,
                expiredSubscriptions: result.expiredSubscriptions,
                updatedGyms: result.updatedGyms,
                errors: result.errors.length,
            });

        } catch (error) {
            const errorMessage = `Failed to check expired subscriptions: ${error instanceof Error ? error.message : "Unknown error"}`;
            result.errors.push(errorMessage);
            logger.error("Failed to check expired subscriptions", error);
        }

        return result;
    }

    /**
     * Get gym status history for an admin
     */
    async getGymStatusHistory(adminProfileId: string, limit: number = 50): Promise<GymStatusChangeLog[]> {
        try {
            // Note: This would require a separate audit table in a real implementation
            // For now, we'll return an empty array as the audit logging is conceptual
            logger.info("Gym status history requested", { adminProfileId, limit });
            return [];
        } catch (error) {
            logger.error("Failed to get gym status history", error, { adminProfileId });
            return [];
        }
    }

    /**
     * Determine appropriate gym status based on subscription and trial status
     */
    private determineGymStatus(
        subscriptionStatus: SubscriptionStatus,
        trialStatus: TrialStatus
    ): { gymStatus: GymStatus; reason: string } {
        // Trial is active - gym should be on trial
        if (trialStatus === TrialStatus.ACTIVE || trialStatus === TrialStatus.EXPIRING_SOON) {
            return {
                gymStatus: GymStatus.ON_TRIAL,
                reason: "Subscription in trial period",
            };
        }

        // Trial converted and subscription is active - gym should be active
        if (trialStatus === TrialStatus.CONVERTED && subscriptionStatus === SubscriptionStatus.ACTIVE) {
            return {
                gymStatus: GymStatus.ACTIVE,
                reason: "Trial converted to active subscription",
            };
        }

        // Subscription is active (without trial) - gym should be active
        if (subscriptionStatus === SubscriptionStatus.ACTIVE) {
            return {
                gymStatus: GymStatus.ACTIVE,
                reason: "Active subscription",
            };
        }

        // Trial expired without conversion - gym should be expired
        if (trialStatus === TrialStatus.EXPIRED) {
            return {
                gymStatus: GymStatus.EXPIRED,
                reason: "Trial period expired without conversion",
            };
        }

        // Subscription expired or cancelled - gym should be expired
        if (subscriptionStatus === SubscriptionStatus.EXPIRED || subscriptionStatus === SubscriptionStatus.CANCELLED) {
            return {
                gymStatus: GymStatus.EXPIRED,
                reason: "Subscription expired or cancelled",
            };
        }

        // Default case - subscription inactive
        return {
            gymStatus: GymStatus.PENDING_APPROVAL,
            reason: "Subscription inactive",
        };
    }

    /**
     * Determine gym status based primarily on trial status
     * Used for trial-specific status changes
     * Requirement 5.1, 5.2
     */
    private determineGymStatusFromTrialStatus(
        trialStatus: TrialStatus,
        subscriptionStatus: SubscriptionStatus = SubscriptionStatus.INACTIVE
    ): { gymStatus: GymStatus; reason: string } {
        switch (trialStatus) {
            case TrialStatus.ACTIVE:
                return {
                    gymStatus: GymStatus.ON_TRIAL,
                    reason: "Trial period is active",
                };

            case TrialStatus.EXPIRING_SOON:
                return {
                    gymStatus: GymStatus.ON_TRIAL,
                    reason: "Trial period expiring soon",
                };

            case TrialStatus.CONVERTED:
                // If trial converted, check subscription status
                if (subscriptionStatus === SubscriptionStatus.ACTIVE) {
                    return {
                        gymStatus: GymStatus.ACTIVE,
                        reason: "Trial successfully converted to active subscription",
                    };
                } else {
                    return {
                        gymStatus: GymStatus.PENDING_APPROVAL,
                        reason: "Trial converted but subscription not yet active",
                    };
                }

            case TrialStatus.EXPIRED:
                return {
                    gymStatus: GymStatus.EXPIRED,
                    reason: "Trial period expired without conversion",
                };

            default:
                return {
                    gymStatus: GymStatus.PENDING_APPROVAL,
                    reason: "Unknown trial status",
                };
        }
    }

    /**
     * Log status change for audit trail
     */
    private async logStatusChange(input: {
        adminProfileId: string;
        gymId: string;
        oldStatus: GymStatus;
        newStatus: GymStatus;
        reason: string;
        subscriptionId?: string;
    }): Promise<GymStatusChangeLog> {
        // In a real implementation, this would write to an audit table
        // For now, we'll create a log object and log it
        const changeLog: GymStatusChangeLog = {
            id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
            adminProfileId: input.adminProfileId,
            gymId: input.gymId,
            oldStatus: input.oldStatus,
            newStatus: input.newStatus,
            reason: input.reason,
            subscriptionId: input.subscriptionId,
            timestamp: new Date(),
        };

        logger.info("Gym status change logged", changeLog);

        return changeLog;
    }

    /**
     * Enhanced logging for trial-specific status changes
     * Requirement 7.1, 7.3
     */
    private async logTrialSpecificStatusChange(input: {
        adminProfileId: string;
        gymId: string;
        gymName: string;
        oldStatus: GymStatus;
        newStatus: GymStatus;
        reason: string;
        subscriptionId?: string;
        trialStatus?: TrialStatus;
        subscriptionStatus?: SubscriptionStatus;
    }): Promise<GymStatusChangeLog> {
        // Create enhanced log entry with trial-specific context
        const changeLog: GymStatusChangeLog = {
            id: `trial_log_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
            adminProfileId: input.adminProfileId,
            gymId: input.gymId,
            oldStatus: input.oldStatus,
            newStatus: input.newStatus,
            reason: input.reason,
            subscriptionId: input.subscriptionId,
            timestamp: new Date(),
        };

        // Enhanced logging with trial context
        logger.info("Trial-specific gym status change logged", {
            ...changeLog,
            gymName: input.gymName,
            trialStatus: input.trialStatus,
            subscriptionStatus: input.subscriptionStatus,
            changeType: "trial_status_change",
            metadata: {
                isTrialRelated: true,
                statusTransition: `${input.oldStatus} -> ${input.newStatus}`,
                trialContext: input.trialStatus,
                subscriptionContext: input.subscriptionStatus,
            },
        });

        return changeLog;
    }

    /**
     * Handle trial status change and update gym status accordingly
     * Requirement 5.1, 5.2, 7.1, 7.3
     */
    async handleTrialStatusChange(input: TrialStatusChangeInput): Promise<StatusUpdateResult> {
        try {
            logger.info("Handling trial status change", {
                subscriptionId: input.subscriptionId,
                newTrialStatus: input.newTrialStatus,
                reason: input.reason,
            });

            // Get subscription details if adminProfileId not provided
            let adminProfileId = input.adminProfileId;
            let subscriptionStatus: SubscriptionStatus = SubscriptionStatus.INACTIVE;

            if (!adminProfileId) {
                const subscription = await this.prisma.platformSubscription.findUnique({
                    where: { id: input.subscriptionId },
                    select: {
                        adminProfileId: true,
                        status: true,
                    },
                });

                if (!subscription) {
                    throw new Error(`Subscription ${input.subscriptionId} not found`);
                }

                adminProfileId = subscription.adminProfileId;
                subscriptionStatus = subscription.status;
            } else {
                // If adminProfileId is provided, get the subscription status
                const subscription = await this.prisma.platformSubscription.findUnique({
                    where: { id: input.subscriptionId },
                    select: {
                        status: true,
                    },
                });

                if (subscription) {
                    subscriptionStatus = subscription.status;
                }
            }

            // Determine the appropriate gym status based on trial status
            const { gymStatus, reason } = this.determineGymStatusFromTrialStatus(
                input.newTrialStatus,
                subscriptionStatus
            );

            // Update gym status for the admin with enhanced logging
            const result = await this.updateGymStatusForAdmin({
                adminProfileId,
                newStatus: gymStatus,
                reason: `Trial status change: ${input.reason} - ${reason}`,
                subscriptionId: input.subscriptionId,
            });

            // Enhanced logging for trial status changes
            logger.info("Trial status change processed", {
                subscriptionId: input.subscriptionId,
                adminProfileId,
                trialStatus: input.newTrialStatus,
                gymStatus,
                updatedGyms: result.updatedGyms,
                success: result.success,
                errors: result.errors,
            });

            return result;
        } catch (error) {
            logger.error("Failed to handle trial status change", error, {
                subscriptionId: input.subscriptionId,
                newTrialStatus: input.newTrialStatus,
            });

            return {
                success: false,
                updatedGyms: 0,
                errors: [error instanceof Error ? error.message : "Unknown error"],
                changes: [],
            };
        }
    }

    /**
     * Sync status for multi-gym scenarios
     * Requirement 5.3, 6.1, 6.2, 6.3, 6.4, 7.3
     */
    async syncMultiGymStatus(adminProfileId: string): Promise<MultiGymSyncResult> {
        const result: MultiGymSyncResult = {
            success: true,
            totalGyms: 0,
            updatedGyms: 0,
            skippedGyms: 0,
            errors: [],
            changes: [],
        };

        try {
            logger.info("Starting multi-gym status sync", { adminProfileId });

            // Get current subscription status
            const subscription = await this.prisma.platformSubscription.findUnique({
                where: { adminProfileId },
                include: { plan: true },
            });

            // Get all gyms owned by the admin
            const gyms = await this.prisma.gym.findMany({
                where: {
                    creatorId: adminProfileId,
                    deletedAt: null,
                },
                select: {
                    id: true,
                    status: true,
                    name: true,
                },
            });

            result.totalGyms = gyms.length;

            if (gyms.length === 0) {
                logger.info("No gyms found for multi-gym sync", { adminProfileId });
                return result;
            }

            // Determine target status based on subscription
            let targetStatus: GymStatus;
            let reason: string;

            if (!subscription) {
                targetStatus = GymStatus.PENDING_APPROVAL;
                reason = "No active subscription found";
            } else {
                const statusResult = this.determineGymStatus(
                    subscription.status,
                    subscription.trialStatus
                );
                targetStatus = statusResult.gymStatus;
                reason = `Multi-gym sync: ${statusResult.reason}`;
            }

            // Update each gym individually with detailed logging
            for (const gym of gyms) {
                try {
                    const oldStatus = gym.status;

                    // Only update if status is actually changing
                    if (oldStatus !== targetStatus) {
                        await this.prisma.gym.update({
                            where: { id: gym.id },
                            data: { status: targetStatus },
                        });

                        // Log the status change with enhanced trial-specific details
                        const changeLog = await this.logTrialSpecificStatusChange({
                            adminProfileId,
                            gymId: gym.id,
                            gymName: gym.name,
                            oldStatus,
                            newStatus: targetStatus,
                            reason,
                            subscriptionId: subscription?.id,
                            trialStatus: subscription?.trialStatus,
                            subscriptionStatus: subscription?.status,
                        });

                        result.changes.push(changeLog);
                        result.updatedGyms++;

                        logger.info("Multi-gym status updated", {
                            gymId: gym.id,
                            gymName: gym.name,
                            oldStatus,
                            newStatus: targetStatus,
                            reason,
                            adminProfileId,
                            trialStatus: subscription?.trialStatus,
                        });
                    } else {
                        result.skippedGyms++;
                        logger.info("Multi-gym status unchanged", {
                            gymId: gym.id,
                            gymName: gym.name,
                            currentStatus: oldStatus,
                            adminProfileId,
                        });
                    }
                } catch (error) {
                    const errorMessage = `Failed to update gym ${gym.id} during multi-gym sync: ${error instanceof Error ? error.message : "Unknown error"}`;
                    result.errors.push(errorMessage);
                    result.success = false;
                    logger.error("Failed to update gym during multi-gym sync", error, {
                        gymId: gym.id,
                        gymName: gym.name,
                        adminProfileId,
                    });
                }
            }

            logger.info("Multi-gym status sync completed", {
                adminProfileId,
                totalGyms: result.totalGyms,
                updatedGyms: result.updatedGyms,
                skippedGyms: result.skippedGyms,
                errors: result.errors.length,
                targetStatus,
                subscriptionStatus: subscription?.status,
                trialStatus: subscription?.trialStatus,
            });

        } catch (error) {
            const errorMessage = `Failed to sync multi-gym status for admin ${adminProfileId}: ${error instanceof Error ? error.message : "Unknown error"}`;
            result.errors.push(errorMessage);
            result.success = false;
            logger.error("Failed to sync multi-gym status", error, { adminProfileId });
        }

        return result;
    }

    /**
     * Sync gym status with current subscription state
     * Useful for fixing inconsistencies
     */
    async syncGymStatusWithSubscription(adminProfileId: string): Promise<StatusUpdateResult> {
        try {
            const subscription = await this.prisma.platformSubscription.findUnique({
                where: { adminProfileId },
                include: { plan: true },
            });

            if (!subscription) {
                // No subscription - set gyms to pending approval
                return await this.updateGymStatusForAdmin({
                    adminProfileId,
                    newStatus: GymStatus.PENDING_APPROVAL,
                    reason: "No active subscription found",
                });
            }

            // Determine correct status based on current subscription state
            const { gymStatus, reason } = this.determineGymStatus(
                subscription.status,
                subscription.trialStatus
            );

            return await this.updateGymStatusForAdmin({
                adminProfileId,
                newStatus: gymStatus,
                reason: `Sync: ${reason}`,
                subscriptionId: subscription.id,
            });

        } catch (error) {
            logger.error("Failed to sync gym status with subscription", error, { adminProfileId });
            return {
                success: false,
                updatedGyms: 0,
                errors: [error instanceof Error ? error.message : "Unknown error"],
                changes: [],
            };
        }
    }
}

/**
 * Factory function to create service instance
 */
export function createGymStatusManagementService(prisma: PrismaClient): GymStatusManagementService {
    return new GymStatusManagementService(prisma);
}



