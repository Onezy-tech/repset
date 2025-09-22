/**
 * Subscription-Gym Status Synchronization Cron Job
 * 
 * Handles automated status synchronization between platform subscriptions and gym statuses.
 * This cron job implements requirements 3.3, 3.4, and 3.6 for automated status management.
 * 
 * Features:
 * - Periodic checks for trial expiration and subscription status changes
 * - Batch processing for gym status updates based on subscription changes
 * - Comprehensive logging and monitoring for synchronization operations
 * - Integration with existing cron job infrastructure
 * 
 * Example usage with node-cron:
 * ```
 * import cron from 'node-cron';
 * import { runSubscriptionGymSyncCron } from './src/server/cron/subscriptionGymSyncCron';
 * 
 * // Run every 30 minutes
 * cron.schedule('0,30 * * * *', runSubscriptionGymSyncCron);
    * ```
 */

import { logger } from '../../lib/logger';
import { subscriptionGymSyncJob } from '../services/scheduled/subscriptionGymSyncJob';

/**
 * Main cron job function for subscription-gym status synchronization
 */
export async function runSubscriptionGymSyncCron(): Promise<void> {
    logger.info('[CRON] Starting subscription-gym status synchronization job...');

    try {
        const result = await subscriptionGymSyncJob.run();

        if (result.success) {
            logger.info('[CRON] Subscription-gym sync job completed successfully', {
                trialExpirationsProcessed: result.trialExpirationsProcessed,
                subscriptionRenewalsProcessed: result.subscriptionRenewalsProcessed,
                gymStatusUpdates: result.gymStatusUpdates,
                totalAdminsProcessed: result.totalAdminsProcessed,
                duration: result.duration,
                errors: result.errors.length,
                startTime: result.startTime,
                endTime: result.endTime,
            });

            // Log detailed statistics if available
            if (result.statistics) {
                logger.info('[CRON] Subscription-gym sync statistics', {
                    expiredTrials: result.statistics.expiredTrials,
                    renewedSubscriptions: result.statistics.renewedSubscriptions,
                    suspendedGyms: result.statistics.suspendedGyms,
                    reactivatedGyms: result.statistics.reactivatedGyms,
                    inconsistentStates: result.statistics.inconsistentStates,
                });
            }
        } else {
            logger.error('[CRON] Subscription-gym sync job completed with errors', {
                trialExpirationsProcessed: result.trialExpirationsProcessed,
                subscriptionRenewalsProcessed: result.subscriptionRenewalsProcessed,
                gymStatusUpdates: result.gymStatusUpdates,
                totalAdminsProcessed: result.totalAdminsProcessed,
                duration: result.duration,
                errors: result.errors,
                startTime: result.startTime,
                endTime: result.endTime,
            });
        }

        // Log performance metrics
        if (result.duration > 30000) { // More than 30 seconds
            logger.warn('[CRON] Subscription-gym sync job took longer than expected', {
                duration: result.duration,
                totalAdminsProcessed: result.totalAdminsProcessed,
                avgTimePerAdmin: result.totalAdminsProcessed > 0 ? result.duration / result.totalAdminsProcessed : 0,
            });
        }

    } catch (error) {
        logger.error('[CRON] Unexpected error in subscription-gym sync cron', error);
    }
}

/**
 * Setup function to initialize subscription-gym sync cron jobs
 * Call this in your application startup
 */
export function setupSubscriptionGymSyncCron(): void {
    logger.info('[CRON] Subscription-gym sync cron setup completed');
    logger.info('[CRON] To enable automatic scheduling, integrate with your preferred cron solution');
    logger.info('[CRON] Recommended: Run every 30 minutes using node-cron or system cron');
    logger.info('[CRON] Example: cron.schedule("0,30 * * * *", runSubscriptionGymSyncCron);');
}

/**
 * Get subscription-gym sync job statistics
 */
export async function getSubscriptionGymSyncStats(): Promise<void> {
    try {
        const stats = await subscriptionGymSyncJob.getJobStatistics();

        if (stats.success && stats.statistics) {
            logger.info('[CRON] Subscription-gym sync job statistics', {
                totalSubscriptions: stats.statistics.totalSubscriptions,
                activeTrials: stats.statistics.activeTrials,
                expiredTrials: stats.statistics.expiredTrials,
                activeSubscriptions: stats.statistics.activeSubscriptions,
                expiredSubscriptions: stats.statistics.expiredSubscriptions,
                totalGyms: stats.statistics.totalGyms,
                gymStatusDistribution: stats.statistics.gymStatusDistribution,
                lastSyncTime: stats.statistics.lastSyncTime,
            });
        } else {
            logger.error('[CRON] Failed to get subscription-gym sync statistics', {
                error: stats.error
            });
        }
    } catch (error) {
        logger.error('[CRON] Unexpected error getting subscription-gym sync statistics', error);
    }
}

/**
 * Check if subscription-gym sync job is currently running
 */
export function isSubscriptionGymSyncRunning(): boolean {
    return subscriptionGymSyncJob.isJobRunning();
}

/**
 * Force run subscription-gym sync job (for manual execution)
 */
export async function forceRunSubscriptionGymSync(): Promise<void> {
    logger.info('[CRON] Force running subscription-gym sync job...');
    await runSubscriptionGymSyncCron();
}