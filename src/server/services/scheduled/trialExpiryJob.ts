// src/server/services/scheduled/trialExpiryJob.ts
import { prisma } from '@/db';
import { createTrialManagementService } from '@/server/services/platform/trialManagementService';

/**
 * Scheduled job to handle trial expiry checking and notifications
 * This should be run daily via a cron job or similar scheduling mechanism
 */
export class TrialExpiryJob {
    private static instance: TrialExpiryJob;
    private isRunning = false;

    private constructor() { }

    public static getInstance(): TrialExpiryJob {
        if (!TrialExpiryJob.instance) {
            TrialExpiryJob.instance = new TrialExpiryJob();
        }
        return TrialExpiryJob.instance;
    }

    /**
     * Run the trial expiry job
     */
    public async run(): Promise<{
        success: boolean;
        result?: any;
        error?: string;
    }> {
        if (this.isRunning) {
            return {
                success: false,
                error: 'Trial expiry job is already running',
            };
        }

        this.isRunning = true;
        const startTime = new Date();

        try {
            console.log(`[${startTime.toISOString()}] Starting trial expiry job...`);

            // Create trial management service
            const trialService = createTrialManagementService(prisma);

            // Run the trial expiry checking
            const result = await trialService.checkTrialExpiry();

            const endTime = new Date();
            const duration = endTime.getTime() - startTime.getTime();

            console.log(`[${endTime.toISOString()}] Trial expiry job completed in ${duration}ms`);
            console.log(`- Processed subscriptions: ${result.processedSubscriptions}`);
            console.log(`- Expired trials: ${result.expiredTrials}`);
            console.log(`- Expiring trials: ${result.expiringTrials}`);
            console.log(`- Notifications sent: ${result.notificationsSent}`);
            console.log(`- Errors: ${result.errors.length}`);

            if (result.errors.length > 0) {
                console.error('Trial expiry job errors:', result.errors);
            }

            return {
                success: true,
                result: {
                    ...result,
                    duration,
                    startTime: startTime.toISOString(),
                    endTime: endTime.toISOString(),
                },
            };
        } catch (error) {
            const endTime = new Date();
            const duration = endTime.getTime() - startTime.getTime();

            console.error(`[${endTime.toISOString()}] Trial expiry job failed after ${duration}ms:`, error);

            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        } finally {
            this.isRunning = false;
        }
    }

    /**
     * Get statistics about trial expiry status
     */
    public async getStats(): Promise<{
        success: boolean;
        stats?: any;
        error?: string;
    }> {
        try {
            const trialService = createTrialManagementService(prisma);

            // Get current trial statistics
            const activeTrials = await prisma.platformSubscription.count({
                where: {
                    trialStatus: 'ACTIVE',
                },
            });

            const expiringSoonTrials = await prisma.platformSubscription.count({
                where: {
                    trialStatus: 'EXPIRING_SOON',
                },
            });

            const expiredTrials = await prisma.platformSubscription.count({
                where: {
                    trialStatus: 'EXPIRED',
                },
            });

            const convertedTrials = await prisma.platformSubscription.count({
                where: {
                    trialStatus: 'CONVERTED',
                },
            });

            const stats = {
                activeTrials,
                expiringSoonTrials,
                expiredTrials,
                convertedTrials,
                totalTrials: activeTrials + expiringSoonTrials + expiredTrials + convertedTrials,
                conversionRate: convertedTrials > 0 ? (convertedTrials / (convertedTrials + expiredTrials)) * 100 : 0,
            };

            return {
                success: true,
                stats,
            };
        } catch (error) {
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
export const trialExpiryJob = TrialExpiryJob.getInstance();