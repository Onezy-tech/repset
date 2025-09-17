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
     * Requirement 8.1, 8.2, 8.3, 8.4, 8.5, 8.6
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

            // Determine the appropriate gym status based on subscription and trial status
            const { gymStatus, reason } = this.determineGymStatus(
                newSubscriptionStatus,
                newTrialStatus || subscription.trialStatus
            );

            // Update gym status for the admin
            const result = await this.updateGymStatusForAdmin({
                adminProfileId: subscription.adminProfileId,
                newStatus: gymStatus,
                reason,
                subscriptionId,
            });

            logger.info("Handled subscription status change", {
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                subscriptionStatus: newSubscriptionStatus,
                trialStatus: newTrialStatus || subscription.trialStatus,
                gymStatus,
                updatedGyms: result.updatedGyms,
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
            id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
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