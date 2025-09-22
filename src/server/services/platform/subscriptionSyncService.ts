import { GymStatus, PrismaClient, SubscriptionStatus, TrialStatus } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { logger } from "../../../lib/logger";
import { getEnhancedCacheService } from "../cache/enhancedCacheService";
import { ErrorType, getErrorHandlingService } from "./errorHandlingService";
import { getDistributedLockService } from "./distributedLockService";

/**
 * Interface for subscription synchronization result
 */
export interface SubscriptionSyncResult {
    adminProfileId: string;
    gymsUpdated: number;
    previousStatus: GymStatus[];
    newStatus: GymStatus;
    subscriptionId?: string;
    reason: string;
}

/**
 * Interface for trial expiration handling result
 */
export interface TrialExpirationResult {
    subscriptionId: string;
    adminProfileId: string;
    gymsAffected: number;
    previousTrialStatus: TrialStatus;
    newTrialStatus: TrialStatus;
    gymStatusUpdated: boolean;
}

/**
 * Interface for subscription renewal result
 */
export interface SubscriptionRenewalResult {
    subscriptionId: string;
    adminProfileId: string;
    gymsReactivated: number;
    previousStatus: GymStatus[];
    newStatus: GymStatus;
}

/**
 * Subscription Synchronization Service
 * 
 * Manages gym status synchronization based on platform subscription changes.
 * Handles trial expiration, subscription renewal, and status updates to keep
 * gym statuses in sync with subscription states.
 */
export class SubscriptionSyncService {
    private prisma: PrismaClient;
    private cacheService = getEnhancedCacheService();
    private errorHandlingService = getErrorHandlingService();
    private lockService = getDistributedLockService();

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
    }

    /**
     * Synchronize all gym statuses for a user based on their current subscription state
     * Enhanced with comprehensive error handling and distributed locking
     */
    async syncGymStatuses(adminProfileId: string): Promise<SubscriptionSyncResult> {
        const lockKey = `gym_status_sync:${adminProfileId}`;

        return await this.lockService.executeWithLock(
            lockKey,
            async () => {
                return await this.errorHandlingService.executeWithRetry(
                    async () => {
                        return await this.performGymStatusSync(adminProfileId);
                    },
                    {
                        errorType: ErrorType.SYNC_SERVICE_ERROR,
                        adminProfileId,
                        operation: 'syncGymStatuses',
                        retryable: true
                    },
                    {
                        maxAttempts: 3,
                        baseDelayMs: 1000,
                        retryableErrors: [
                            ErrorType.DATABASE_TRANSACTION_FAILED,
                            ErrorType.SUBSCRIPTION_SERVICE_UNAVAILABLE,
                            ErrorType.CACHE_SERVICE_UNAVAILABLE
                        ]
                    }
                );
            },
            {
                ttlMs: 15000, // 15 second lock TTL
                maxRetries: 3
            }
        );
    }

    /**
     * Core gym status synchronization logic with enhanced error handling
     */
    private async performGymStatusSync(adminProfileId: string): Promise<SubscriptionSyncResult> {
        try {
            logger.info('Starting gym status synchronization', { adminProfileId });

            // Get current subscription status with error handling
            let subscription;
            try {
                subscription = await this.prisma.platformSubscription.findUnique({
                    where: { adminProfileId },
                    include: {
                        plan: {
                            select: {
                                id: true,
                                name: true,
                                gymLimit: true
                            }
                        }
                    }
                });
            } catch (dbError) {
                logger.error('Failed to fetch subscription for sync', {
                    adminProfileId,
                    error: dbError instanceof Error ? dbError.message : 'Unknown error'
                });

                // Apply fallback for subscription service unavailability
                const fallbackResult = await this.errorHandlingService.handleSubscriptionServiceUnavailable({
                    adminProfileId,
                    operation: 'syncGymStatuses',
                    originalError: dbError instanceof Error ? dbError : new Error('Unknown error'),
                    metadata: { step: 'fetch_subscription' }
                });

                if (fallbackResult.success) {
                    // Return no-op sync result
                    return {
                        adminProfileId,
                        gymsUpdated: 0,
                        previousStatus: [],
                        newStatus: GymStatus.PENDING_APPROVAL,
                        reason: fallbackResult.message
                    };
                }

                throw dbError;
            }

            // Get all gyms for this admin
            const gyms = await this.prisma.gym.findMany({
                where: {
                    creatorId: adminProfileId,
                    deletedAt: null
                },
                select: {
                    id: true,
                    name: true,
                    status: true
                }
            });

            if (gyms.length === 0) {
                logger.info('No gyms found for admin profile', { adminProfileId });
                return {
                    adminProfileId,
                    gymsUpdated: 0,
                    previousStatus: [],
                    newStatus: GymStatus.PENDING_APPROVAL,
                    reason: 'No gyms found for synchronization'
                };
            }

            const previousStatuses = gyms.map(gym => gym.status);
            let targetStatus: GymStatus;
            let reason: string;

            // Determine target status based on subscription state
            if (!subscription) {
                targetStatus = GymStatus.PENDING_APPROVAL;
                reason = 'No platform subscription found';
            } else {
                const { status, trialStatus } = subscription;

                if (status === SubscriptionStatus.ACTIVE) {
                    if (trialStatus === TrialStatus.ACTIVE || trialStatus === TrialStatus.EXPIRING_SOON) {
                        targetStatus = GymStatus.ON_TRIAL;
                        reason = 'Active trial subscription';
                    } else if (trialStatus === TrialStatus.CONVERTED) {
                        targetStatus = GymStatus.ACTIVE;
                        reason = 'Active paid subscription (trial converted)';
                    } else if (trialStatus === TrialStatus.EXPIRED) {
                        targetStatus = GymStatus.EXPIRED;
                        reason = 'Trial expired without payment';
                    } else {
                        targetStatus = GymStatus.ACTIVE;
                        reason = 'Active subscription';
                    }
                } else if (status === SubscriptionStatus.EXPIRED) {
                    targetStatus = GymStatus.EXPIRED;
                    reason = 'Subscription expired';
                } else if (status === SubscriptionStatus.CANCELLED) {
                    targetStatus = GymStatus.SUSPENDED;
                    reason = 'Subscription cancelled';
                } else {
                    targetStatus = GymStatus.PENDING_APPROVAL;
                    reason = `Inactive subscription status: ${status}`;
                }
            }

            // Update gym statuses if they don't match the target
            const gymsToUpdate = gyms.filter(gym => gym.status !== targetStatus);

            if (gymsToUpdate.length === 0) {
                logger.info('All gyms already have correct status', {
                    adminProfileId,
                    targetStatus,
                    gymCount: gyms.length
                });

                return {
                    adminProfileId,
                    gymsUpdated: 0,
                    previousStatus: previousStatuses,
                    newStatus: targetStatus,
                    subscriptionId: subscription?.id,
                    reason: `All gyms already have correct status: ${targetStatus}`
                };
            }

            // Perform the update
            const updateResult = await this.prisma.gym.updateMany({
                where: {
                    id: { in: gymsToUpdate.map(gym => gym.id) },
                    creatorId: adminProfileId,
                    deletedAt: null
                },
                data: {
                    status: targetStatus
                }
            });

            // Invalidate cache for this admin
            await this.invalidateAdminCache(adminProfileId);

            logger.info('Gym status synchronization completed', {
                adminProfileId,
                gymsUpdated: updateResult.count,
                targetStatus,
                reason,
                subscriptionId: subscription?.id
            });

            return {
                adminProfileId,
                gymsUpdated: updateResult.count,
                previousStatus: previousStatuses,
                newStatus: targetStatus,
                subscriptionId: subscription?.id,
                reason
            };

        } catch (error) {
            logger.error('Error synchronizing gym statuses', error, { adminProfileId });

            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Failed to synchronize gym statuses"
            });
        }
    }

    /**
     * Handle trial expiration by updating subscription and gym statuses
     */
    async handleTrialExpiration(subscriptionId: string): Promise<TrialExpirationResult> {
        try {
            logger.info('Handling trial expiration', { subscriptionId });

            // Get subscription details
            const subscription = await this.prisma.platformSubscription.findUnique({
                where: { id: subscriptionId },
                include: {
                    plan: {
                        select: {
                            name: true
                        }
                    }
                }
            });

            if (!subscription) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Subscription not found"
                });
            }

            // Validate trial can be expired
            if (subscription.trialStatus === TrialStatus.EXPIRED) {
                logger.warn('Trial already expired', {
                    subscriptionId,
                    adminProfileId: subscription.adminProfileId,
                    currentTrialStatus: subscription.trialStatus
                });

                return {
                    subscriptionId,
                    adminProfileId: subscription.adminProfileId,
                    gymsAffected: 0,
                    previousTrialStatus: subscription.trialStatus,
                    newTrialStatus: TrialStatus.EXPIRED,
                    gymStatusUpdated: false
                };
            }

            if (subscription.trialStatus !== TrialStatus.ACTIVE &&
                subscription.trialStatus !== TrialStatus.EXPIRING_SOON) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: `Cannot expire trial with status: ${subscription.trialStatus}`
                });
            }

            const previousTrialStatus = subscription.trialStatus;

            // Use transaction to ensure consistency
            const result = await this.prisma.$transaction(async (tx) => {
                // Update trial status to expired
                await tx.platformSubscription.update({
                    where: { id: subscriptionId },
                    data: {
                        trialStatus: TrialStatus.EXPIRED
                    }
                });

                // Update all gyms to EXPIRED status
                const gymUpdateResult = await tx.gym.updateMany({
                    where: {
                        creatorId: subscription.adminProfileId,
                        deletedAt: null,
                        status: { in: [GymStatus.ON_TRIAL, GymStatus.ACTIVE] }
                    },
                    data: {
                        status: GymStatus.EXPIRED
                    }
                });

                return {
                    gymsAffected: gymUpdateResult.count
                };
            });

            // Invalidate cache for this admin
            await this.invalidateAdminCache(subscription.adminProfileId);

            logger.info('Trial expiration handled successfully', {
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                gymsAffected: result.gymsAffected,
                previousTrialStatus,
                newTrialStatus: TrialStatus.EXPIRED
            });

            return {
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                gymsAffected: result.gymsAffected,
                previousTrialStatus,
                newTrialStatus: TrialStatus.EXPIRED,
                gymStatusUpdated: result.gymsAffected > 0
            };

        } catch (error) {
            logger.error('Error handling trial expiration', error, { subscriptionId });

            if (error instanceof TRPCError) {
                throw error;
            }

            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Failed to handle trial expiration"
            });
        }
    }

    /**
     * Handle subscription renewal by reactivating gyms
     */
    async handleSubscriptionRenewal(subscriptionId: string): Promise<SubscriptionRenewalResult> {
        try {
            logger.info('Handling subscription renewal', { subscriptionId });

            // Get subscription details
            const subscription = await this.prisma.platformSubscription.findUnique({
                where: { id: subscriptionId },
                include: {
                    plan: {
                        select: {
                            name: true,
                            gymLimit: true
                        }
                    }
                }
            });

            if (!subscription) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Subscription not found"
                });
            }

            // Get gyms that need reactivation
            const gymsToReactivate = await this.prisma.gym.findMany({
                where: {
                    creatorId: subscription.adminProfileId,
                    deletedAt: null,
                    status: { in: [GymStatus.EXPIRED, GymStatus.SUSPENDED] }
                },
                select: {
                    id: true,
                    name: true,
                    status: true
                }
            });

            if (gymsToReactivate.length === 0) {
                logger.info('No gyms need reactivation', {
                    subscriptionId,
                    adminProfileId: subscription.adminProfileId
                });

                return {
                    subscriptionId,
                    adminProfileId: subscription.adminProfileId,
                    gymsReactivated: 0,
                    previousStatus: [],
                    newStatus: GymStatus.ACTIVE
                };
            }

            const previousStatuses = gymsToReactivate.map(gym => gym.status);

            // Determine target status based on subscription type
            let targetStatus: GymStatus;
            if (subscription.trialStatus === TrialStatus.ACTIVE ||
                subscription.trialStatus === TrialStatus.EXPIRING_SOON) {
                targetStatus = GymStatus.ON_TRIAL;
            } else {
                targetStatus = GymStatus.ACTIVE;
            }

            // Check gym limits
            const currentActiveGyms = await this.prisma.gym.count({
                where: {
                    creatorId: subscription.adminProfileId,
                    deletedAt: null,
                    status: { in: [GymStatus.ACTIVE, GymStatus.ON_TRIAL] }
                }
            });

            const gymLimit = subscription.plan.gymLimit;
            const availableSlots = gymLimit === -1 ? gymsToReactivate.length :
                Math.max(0, gymLimit - currentActiveGyms);

            if (availableSlots === 0) {
                logger.warn('Cannot reactivate gyms - plan limit reached', {
                    subscriptionId,
                    adminProfileId: subscription.adminProfileId,
                    currentActiveGyms,
                    gymLimit,
                    gymsToReactivate: gymsToReactivate.length
                });

                return {
                    subscriptionId,
                    adminProfileId: subscription.adminProfileId,
                    gymsReactivated: 0,
                    previousStatus: previousStatuses,
                    newStatus: targetStatus
                };
            }

            // Reactivate gyms (up to the limit)
            const gymsToUpdate = gymsToReactivate.slice(0, availableSlots);

            const updateResult = await this.prisma.gym.updateMany({
                where: {
                    id: { in: gymsToUpdate.map(gym => gym.id) },
                    creatorId: subscription.adminProfileId,
                    deletedAt: null
                },
                data: {
                    status: targetStatus
                }
            });

            // Invalidate cache for this admin
            await this.invalidateAdminCache(subscription.adminProfileId);

            logger.info('Subscription renewal handled successfully', {
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                gymsReactivated: updateResult.count,
                targetStatus,
                availableSlots,
                totalGymsToReactivate: gymsToReactivate.length
            });

            return {
                subscriptionId,
                adminProfileId: subscription.adminProfileId,
                gymsReactivated: updateResult.count,
                previousStatus: previousStatuses,
                newStatus: targetStatus
            };

        } catch (error) {
            logger.error('Error handling subscription renewal', error, { subscriptionId });

            if (error instanceof TRPCError) {
                throw error;
            }

            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Failed to handle subscription renewal"
            });
        }
    }

    /**
     * Invalidate cache entries for an admin profile
     */
    private async invalidateAdminCache(adminProfileId: string): Promise<void> {
        try {
            await Promise.all([
                this.cacheService.delete(`subscription_context:${adminProfileId}`),
                this.cacheService.delete(`plan_limits:${adminProfileId}`),
                this.cacheService.delete(`gym_count:${adminProfileId}`)
            ]);

            logger.info('Cache invalidated for admin profile', { adminProfileId });
        } catch (error) {
            logger.warn('Failed to invalidate cache for admin profile', {
                adminProfileId,
                error: error instanceof Error ? error.message : 'Unknown error'
            });
            // Don't throw here as cache invalidation failure shouldn't break the main operation
        }
    }
}

/**
 * Factory function to create subscription sync service
 */
export function createSubscriptionSyncService(prisma: PrismaClient): SubscriptionSyncService {
    return new SubscriptionSyncService(prisma);
}

/**
 * Convenience function for syncing gym statuses
 */
export async function syncGymStatuses(
    prisma: PrismaClient,
    adminProfileId: string
): Promise<SubscriptionSyncResult> {
    const service = createSubscriptionSyncService(prisma);
    return await service.syncGymStatuses(adminProfileId);
}

/**
 * Convenience function for handling trial expiration
 */
export async function handleTrialExpiration(
    prisma: PrismaClient,
    subscriptionId: string
): Promise<TrialExpirationResult> {
    const service = createSubscriptionSyncService(prisma);
    return await service.handleTrialExpiration(subscriptionId);
}

/**
 * Convenience function for handling subscription renewal
 */
export async function handleSubscriptionRenewal(
    prisma: PrismaClient,
    subscriptionId: string
): Promise<SubscriptionRenewalResult> {
    const service = createSubscriptionSyncService(prisma);
    return await service.handleSubscriptionRenewal(subscriptionId);
}