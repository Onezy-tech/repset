/**
 * Gym Status Sync Cron Job
 * Handles automatic gym status updates based on subscription changes
 * This should be called regularly by your cron scheduler
 * 
 * Example usage with node-cron:
 * ```
 * import cron from 'node-cron';
 * import { runGymStatusSyncCron } from './src/server/cron/gymStatusSyncCron';
 * 
 * // Run every hour
 * cron.schedule('0 * * * *', runGymStatusSyncCron);
 * ```
 */

import { logger } from '../../lib/logger';
import { gymStatusSyncJob } from '../services/scheduled/gymStatusSyncJob';

/**
 * Cron job function to handle gym status synchronization
 */
export async function runGymStatusSyncCron(): Promise<void> {
    logger.info('[CRON] Starting gym status sync job...');

    try {
        const result = await gymStatusSyncJob.run();

        // Only log if there were actual changes or errors
        if (!result.success || result.expiredSubscriptions > 0 || result.updatedGyms > 0 || result.errors.length > 0) {
            if (result.success) {
                logger.info('[CRON] Gym status sync job completed successfully', {
                    processedSubscriptions: result.processedSubscriptions,
                    expiredSubscriptions: result.expiredSubscriptions,
                    updatedGyms: result.updatedGyms,
                    syncedAdmins: result.syncedAdmins,
                    duration: result.duration,
                    errors: result.errors.length,
                });
            } else {
                logger.error('[CRON] Gym status sync job completed with errors', {
                    errorDetails: {
                        trialExpirationsProcessed: result.processedSubscriptions,
                        subscriptionRenewalsProcessed: result.expiredSubscriptions,
                        gymStatusUpdates: result.updatedGyms,
                        totalAdminsProcessed: result.syncedAdmins,
                        duration: result.duration,
                        errors: result.errors,
                        startTime: result.startTime,
                        endTime: result.endTime,
                    }
                });
            }
        }
    } catch (error) {
        logger.error('[CRON] Unexpected error in gym status sync cron', error);
    }
}

/**
 * Setup function to initialize gym status sync cron jobs
 * Call this in your application startup
 */
export function setupGymStatusSyncCron(): void {
    logger.info('[CRON] Gym status sync cron setup completed');
    logger.info('[CRON] To enable automatic scheduling, integrate with your preferred cron solution');
    logger.info('[CRON] Recommended: Run every hour using node-cron or system cron');
    logger.info('[CRON] Example: cron.schedule("0 * * * *", runGymStatusSyncCron);');
}

/**
 * Get gym status sync job statistics
 */
export async function getGymStatusSyncStats(): Promise<void> {
    try {
        const stats = await gymStatusSyncJob.getGymStatusStats();

        if (stats.success && stats.stats) {
            logger.info('[CRON] Gym status sync statistics', {
                totalGyms: stats.stats.totalGyms,
                statusDistribution: stats.stats.statusDistribution,
                subscriptionStats: stats.stats.subscriptionStats,
            });
        } else {
            logger.error('[CRON] Failed to get gym status sync statistics', { error: stats.error });
        }
    } catch (error) {
        logger.error('[CRON] Unexpected error getting gym status sync statistics', error);
    }
}

/**
 * Check if gym status sync job is currently running
 */
export function isGymStatusSyncRunning(): boolean {
    return gymStatusSyncJob.isJobRunning();
}