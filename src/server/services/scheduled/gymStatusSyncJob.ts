/**
 * Gym Status Sync Job
 * Background job to check and update expired subscriptions and sync gym statuses
 * Implements requirement 8.6 - background job to check and update expired subscriptions
 */

import { prisma } from '../../../db';
import { logger } from '../../../lib/logger';
import { createGymStatusManagementService } from '../platform/gymStatusManagementService';

export interface GymStatusSyncJobResult {
    success: boolean;
    processedSubscriptions: number;
    expiredSubscriptions: number;
    updatedGyms: number;
    syncedAdmins: number;
    errors: string[];
    duration: number;
    startTime: string;
    endTime: string;
}

export class GymStatusSyncJob {
    private static instance: GymStatusSyncJob;
    private isRunning = false;

    private constructor() { }

    public static getInstance(): GymStatusSyncJob {
        if (!GymStatusSyncJob.instance) {
            GymStatusSyncJob.instance = new GymStatusSyncJob();
        }
        return GymStatusSyncJob.instance;
    }

    /**
     * Run the gym status sync job
     * This job checks for expired subscriptions and syncs gym statuses
     */
    public async run(): Promise<GymStatusSyncJobResult> {
        if (this.isRunning) {
            const error = 'Gym status sync job is already running';
            logger.warn(error);
            return {
                success: false,
                processedSubscriptions: 0,
                expiredSubscriptions: 0,
                updatedGyms: 0,
                syncedAdmins: 0,
                errors: [error],
                duration: 0,
                startTime: new Date().toISOString(),
                endTime: new Date().toISOString(),
            };
        }

        this.isRunning = true;
        const startTime = new Date();

        try {
            logger.info(`Starting gym status sync job at ${startTime.toISOString()}`);

            const gymStatusService = createGymStatusManagementService(prisma);
            const result: GymStatusSyncJobResult = {
                success: true,
                processedSubscriptions: 0,
                expiredSubscriptions: 0,
                updatedGyms: 0,
                syncedAdmins: 0,
                errors: [],
                duration: 0,
                startTime: startTime.toISOString(),
                endTime: '',
            };

            // Step 1: Check and update expired subscriptions
            logger.info('Checking for expired subscriptions...');
            const expiredResult = await gymStatusService.checkAndUpdateExpiredSubscriptions();

            result.processedSubscriptions = expiredResult.processedSubscriptions;
            result.expiredSubscriptions = expiredResult.expiredSubscriptions;
            result.updatedGyms += expiredResult.updatedGyms;
            result.errors.push(...expiredResult.errors);

            if (expiredResult.errors.length > 0) {
                result.success = false;
            }

            logger.info('Expired subscription check completed', {
                processedSubscriptions: expiredResult.processedSubscriptions,
                expiredSubscriptions: expiredResult.expiredSubscriptions,
                updatedGyms: expiredResult.updatedGyms,
                errors: expiredResult.errors.length,
            });

            // Step 2: Sync gym statuses for admins with inconsistent states
            logger.info('Syncing gym statuses for consistency...');
            const inconsistentAdmins = await this.findInconsistentGymStatuses();

            for (const adminProfileId of inconsistentAdmins) {
                try {
                    const syncResult = await gymStatusService.syncGymStatusWithSubscription(adminProfileId);
                    result.updatedGyms += syncResult.updatedGyms;
                    result.syncedAdmins++;

                    if (!syncResult.success) {
                        result.errors.push(...syncResult.errors);
                        result.success = false;
                    }

                    logger.info('Synced gym status for admin', {
                        adminProfileId,
                        updatedGyms: syncResult.updatedGyms,
                        success: syncResult.success,
                    });

                } catch (error) {
                    const errorMessage = `Failed to sync gym status for admin ${adminProfileId}: ${error instanceof Error ? error.message : 'Unknown error'}`;
                    result.errors.push(errorMessage);
                    result.success = false;
                    logger.error('Failed to sync gym status for admin', error, { adminProfileId });
                }
            }

            const endTime = new Date();
            result.duration = endTime.getTime() - startTime.getTime();
            result.endTime = endTime.toISOString();

            logger.info(`Gym status sync job completed in ${result.duration}ms`, {
                processedSubscriptions: result.processedSubscriptions,
                expiredSubscriptions: result.expiredSubscriptions,
                updatedGyms: result.updatedGyms,
                syncedAdmins: result.syncedAdmins,
                errors: result.errors.length,
                success: result.success,
            });

            return result;

        } catch (error) {
            const endTime = new Date();
            const duration = endTime.getTime() - startTime.getTime();
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';

            logger.error(`Gym status sync job failed after ${duration}ms`, error);

            return {
                success: false,
                processedSubscriptions: 0,
                expiredSubscriptions: 0,
                updatedGyms: 0,
                syncedAdmins: 0,
                errors: [errorMessage],
                duration,
                startTime: startTime.toISOString(),
                endTime: endTime.toISOString(),
            };
        } finally {
            this.isRunning = false;
        }
    }

    /**
     * Find admins with potentially inconsistent gym statuses
     * This helps identify cases where gym status doesn't match subscription state
     */
    private async findInconsistentGymStatuses(): Promise<string[]> {
        try {
            // Find admins where gym status might not match subscription status
            const inconsistentCases = await prisma.$queryRaw<{ adminProfileId: string }[]>`
                SELECT DISTINCT ap.id as "adminProfileId"
                FROM "AdminProfile" ap
                LEFT JOIN "PlatformSubscription" ps ON ap.id = ps."adminProfileId"
                LEFT JOIN "Gym" g ON ap.id = g."creatorId" AND g."deletedAt" IS NULL
                WHERE g.id IS NOT NULL
                AND (
                    -- Case 1: Active subscription but gym not active
                    (ps.status = 'ACTIVE' AND ps."trialStatus" = 'CONVERTED' AND g.status != 'ACTIVE')
                    OR
                    -- Case 2: Active trial but gym not on trial
                    (ps."trialStatus" IN ('ACTIVE', 'EXPIRING_SOON') AND g.status != 'ON_TRIAL')
                    OR
                    -- Case 3: Expired subscription but gym not expired
                    (ps.status = 'EXPIRED' AND g.status != 'EXPIRED')
                    OR
                    -- Case 4: Expired trial but gym not expired
                    (ps."trialStatus" = 'EXPIRED' AND g.status != 'EXPIRED')
                    OR
                    -- Case 5: No subscription but gym not pending approval
                    (ps.id IS NULL AND g.status != 'PENDING_APPROVAL')
                )
            `;

            const adminIds = inconsistentCases.map(row => row.adminProfileId);

            logger.info('Found potentially inconsistent gym statuses', {
                count: adminIds.length,
                adminIds: adminIds.slice(0, 10), // Log first 10 for debugging
            });

            return adminIds;

        } catch (error) {
            logger.error('Failed to find inconsistent gym statuses', error);
            return [];
        }
    }

    /**
     * Get statistics about gym status distribution
     */
    public async getGymStatusStats(): Promise<{
        success: boolean;
        stats?: {
            totalGyms: number;
            statusDistribution: Record<string, number>;
            subscriptionStats: {
                totalSubscriptions: number;
                activeSubscriptions: number;
                expiredSubscriptions: number;
                trialSubscriptions: number;
            };
        };
        error?: string;
    }> {
        try {
            // Get gym status distribution
            const gymStats = await prisma.gym.groupBy({
                by: ['status'],
                where: {
                    deletedAt: null,
                },
                _count: {
                    id: true,
                },
            });

            const statusDistribution: Record<string, number> = {};
            let totalGyms = 0;

            for (const stat of gymStats) {
                statusDistribution[stat.status] = stat._count.id;
                totalGyms += stat._count.id;
            }

            // Get subscription statistics
            const subscriptionStats = await prisma.platformSubscription.groupBy({
                by: ['status'],
                _count: {
                    id: true,
                },
            });

            const trialStats = await prisma.platformSubscription.groupBy({
                by: ['trialStatus'],
                _count: {
                    id: true,
                },
            });

            let totalSubscriptions = 0;
            let activeSubscriptions = 0;
            let expiredSubscriptions = 0;

            for (const stat of subscriptionStats) {
                totalSubscriptions += stat._count.id;
                if (stat.status === 'ACTIVE') {
                    activeSubscriptions = stat._count.id;
                } else if (stat.status === 'EXPIRED') {
                    expiredSubscriptions = stat._count.id;
                }
            }

            let trialSubscriptions = 0;
            for (const stat of trialStats) {
                if (stat.trialStatus === 'ACTIVE' || stat.trialStatus === 'EXPIRING_SOON') {
                    trialSubscriptions += stat._count.id;
                }
            }

            return {
                success: true,
                stats: {
                    totalGyms,
                    statusDistribution,
                    subscriptionStats: {
                        totalSubscriptions,
                        activeSubscriptions,
                        expiredSubscriptions,
                        trialSubscriptions,
                    },
                },
            };

        } catch (error) {
            logger.error('Failed to get gym status stats', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }

    /**
     * Check if the job is currently running
     */
    public isJobRunning(): boolean {
        return this.isRunning;
    }
}

// Export singleton instance
export const gymStatusSyncJob = GymStatusSyncJob.getInstance();