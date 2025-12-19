/**
 * Subscription-Gym Status Synchronization Job
 * 
 * Background job to handle automated synchronization between platform subscriptions 
 * and gym statuses. Implements requirements 3.3, 3.4, and 3.6 for automated status management.
 * 
 * This job integrates with existing services to provide:
 * - Trial expiration checks and gym status updates (Requirement 3.3)
 * - Subscription expiration handling (Requirement 3.4) 
 * - Subscription renewal processing (Requirement 3.6)
 * - Batch processing for efficient updates
 * - Comprehensive logging and monitoring
 */

import { logger } from '../../../lib/logger';
import { gymStatusSyncJob } from './gymStatusSyncJob';
import { trialExpiryJob } from './trialExpiryJob';

export interface SubscriptionGymSyncJobResult {
    success: boolean;
    trialExpirationsProcessed: number;
    subscriptionRenewalsProcessed: number;
    gymStatusUpdates: number;
    totalAdminsProcessed: number;
    errors: string[];
    duration: number;
    startTime: string;
    endTime: string;
    statistics?: {
        expiredTrials: number;
        renewedSubscriptions: number;
        suspendedGyms: number;
        reactivatedGyms: number;
        inconsistentStates: number;
    };
}

export interface SubscriptionGymSyncStatistics {
    totalSubscriptions: number;
    activeTrials: number;
    expiredTrials: number;
    activeSubscriptions: number;
    expiredSubscriptions: number;
    totalGyms: number;
    gymStatusDistribution: Record<string, number>;
    lastSyncTime?: string;
}

export class SubscriptionGymSyncJob {
    private static instance: SubscriptionGymSyncJob;
    private isRunning = false;

    private constructor() { }

    public static getInstance(): SubscriptionGymSyncJob {
        if (!SubscriptionGymSyncJob.instance) {
            SubscriptionGymSyncJob.instance = new SubscriptionGymSyncJob();
        }
        return SubscriptionGymSyncJob.instance;
    }

    /**
     * Run the subscription-gym status synchronization job
     * This integrates with existing services to handle the requirements
     */
    public async run(): Promise<SubscriptionGymSyncJobResult> {
        if (this.isRunning) {
            const error = 'Subscription-gym sync job is already running';
            // Don't log warning every time - this is expected behavior
            return {
                success: false,
                trialExpirationsProcessed: 0,
                subscriptionRenewalsProcessed: 0,
                gymStatusUpdates: 0,
                totalAdminsProcessed: 0,
                errors: [error],
                duration: 0,
                startTime: new Date().toISOString(),
                endTime: new Date().toISOString(),
            };
        }

        this.isRunning = true;
        const startTime = new Date();

        try {
            logger.info(`Starting subscription-gym sync job at ${startTime.toISOString()}`);

            const result: SubscriptionGymSyncJobResult = {
                success: true,
                trialExpirationsProcessed: 0,
                subscriptionRenewalsProcessed: 0,
                gymStatusUpdates: 0,
                totalAdminsProcessed: 0,
                errors: [],
                duration: 0,
                startTime: startTime.toISOString(),
                endTime: '',
                statistics: {
                    expiredTrials: 0,
                    renewedSubscriptions: 0,
                    suspendedGyms: 0,
                    reactivatedGyms: 0,
                    inconsistentStates: 0,
                },
            };

            // Step 1: Run trial expiry job (Requirement 3.3)
            logger.info('Processing trial expirations...');
            try {
                const trialResult = await trialExpiryJob.run();
                if (trialResult.success && trialResult.result) {
                    result.trialExpirationsProcessed = trialResult.result.expiredTrials || 0;
                    result.statistics!.expiredTrials = trialResult.result.expiredTrials || 0;
                    logger.info('Trial expiration processing completed', {
                        expiredTrials: trialResult.result.expiredTrials,
                        processedSubscriptions: trialResult.result.processedSubscriptions,
                    });
                } else {
                    result.errors.push(trialResult.error || 'Trial expiry job failed');
                    result.success = false;
                }
            } catch (error) {
                const errorMessage = `Trial expiry job failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
                result.errors.push(errorMessage);
                result.success = false;
                logger.error('Trial expiry job failed', error);
            }

            // Step 2: Run gym status sync job (Requirements 3.4, 3.6)
            logger.info('Processing gym status synchronization...');
            try {
                const gymSyncResult = await gymStatusSyncJob.run();
                if (gymSyncResult.success) {
                    result.gymStatusUpdates = gymSyncResult.updatedGyms;
                    result.totalAdminsProcessed = gymSyncResult.syncedAdmins;
                    result.subscriptionRenewalsProcessed = gymSyncResult.processedSubscriptions;
                    result.statistics!.inconsistentStates = gymSyncResult.syncedAdmins;

                    logger.info('Gym status sync processing completed', {
                        updatedGyms: gymSyncResult.updatedGyms,
                        syncedAdmins: gymSyncResult.syncedAdmins,
                        processedSubscriptions: gymSyncResult.processedSubscriptions,
                    });
                } else {
                    // Even on failure, capture what was processed
                    result.gymStatusUpdates = gymSyncResult.updatedGyms || 0;
                    result.totalAdminsProcessed = gymSyncResult.syncedAdmins || 0;
                    result.subscriptionRenewalsProcessed = gymSyncResult.processedSubscriptions || 0;
                    result.errors.push(...gymSyncResult.errors);
                    result.success = false;
                }
            } catch (error) {
                const errorMessage = `Gym status sync job failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
                result.errors.push(errorMessage);
                result.success = false;
                logger.error('Gym status sync job failed', error);
            }

            const endTime = new Date();
            result.duration = endTime.getTime() - startTime.getTime();
            result.endTime = endTime.toISOString();

            logger.info(`Subscription-gym sync job completed in ${result.duration}ms`, {
                trialExpirationsProcessed: result.trialExpirationsProcessed,
                subscriptionRenewalsProcessed: result.subscriptionRenewalsProcessed,
                gymStatusUpdates: result.gymStatusUpdates,
                totalAdminsProcessed: result.totalAdminsProcessed,
                errors: result.errors.length,
                success: result.success,
            });

            return result;

        } catch (error) {
            const endTime = new Date();
            const duration = endTime.getTime() - startTime.getTime();
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';

            logger.error(`Subscription-gym sync job failed after ${duration}ms`, error);

            return {
                success: false,
                trialExpirationsProcessed: 0,
                subscriptionRenewalsProcessed: 0,
                gymStatusUpdates: 0,
                totalAdminsProcessed: 0,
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
     * Get comprehensive statistics about subscription-gym sync status
     */
    public async getJobStatistics(): Promise<{
        success: boolean;
        statistics?: SubscriptionGymSyncStatistics;
        error?: string;
    }> {
        try {
            // Get statistics from existing gym status sync job
            const gymStats = await gymStatusSyncJob.getGymStatusStats();
            const trialStats = await trialExpiryJob.getStats();

            if (gymStats.success && gymStats.stats && trialStats.success && trialStats.stats) {
                return {
                    success: true,
                    statistics: {
                        totalSubscriptions: trialStats.stats.totalTrials || 0,
                        activeTrials: trialStats.stats.activeTrials || 0,
                        expiredTrials: trialStats.stats.expiredTrials || 0,
                        activeSubscriptions: gymStats.stats.subscriptionStats.activeSubscriptions,
                        expiredSubscriptions: gymStats.stats.subscriptionStats.expiredSubscriptions,
                        totalGyms: gymStats.stats.totalGyms,
                        gymStatusDistribution: gymStats.stats.statusDistribution,
                        lastSyncTime: new Date().toISOString(),
                    },
                };
            } else {
                return {
                    success: false,
                    error: 'Failed to retrieve statistics from underlying services',
                };
            }
        } catch (error) {
            logger.error('Failed to get subscription-gym sync statistics', error);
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
export const subscriptionGymSyncJob = SubscriptionGymSyncJob.getInstance();
