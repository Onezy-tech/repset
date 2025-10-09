// src/server/cron/trialExpiryCron.ts
import { trialExpiryJob } from '@/server/services/scheduled/trialExpiryJob';

/**
 * Cron job function to handle trial expiry checking
 * This should be called daily by your cron scheduler (e.g., node-cron, system cron, etc.)
 * 
 * Example usage with node-cron:
 * ```
 * import cron from 'node-cron';
 * import { runTrialExpiryCron } from './src/server/cron/trialExpiryCron';
 * 
 * // Run daily at 9:00 AM
 * cron.schedule('0 9 * * *', runTrialExpiryCron);
 * ```
 */
export async function runTrialExpiryCron(): Promise<void> {
    try {
        const result = await trialExpiryJob.run();

        if (!result.success) {
            throw new Error(result.error || 'Trial expiry job failed');
        }
    } catch (error) {
        throw error;
    }
}

/**
 * Setup function to initialize trial expiry cron jobs
 * Call this in your application startup
 */
export function setupTrialExpiryCron(): void {
    // This function is deprecated - cron jobs are now handled by cronScheduler.ts
}