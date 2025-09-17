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
    console.log('[CRON] Starting trial expiry job...');

    try {
        const result = await trialExpiryJob.run();

        if (result.success) {
            console.log('[CRON] Trial expiry job completed successfully:', result.result);
        } else {
            console.error('[CRON] Trial expiry job failed:', result.error);
        }
    } catch (error) {
        console.error('[CRON] Unexpected error in trial expiry cron:', error);
    }
}

/**
 * Setup function to initialize trial expiry cron jobs
 * Call this in your application startup
 */
export function setupTrialExpiryCron(): void {
    // This is a placeholder - implement based on your cron solution
    console.log('[CRON] Trial expiry cron setup completed');
    console.log('[CRON] To enable automatic scheduling, integrate with your preferred cron solution');
    console.log('[CRON] Recommended: Run daily at 9:00 AM using node-cron or system cron');
}