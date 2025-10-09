// src/server/cron/inviteExpirationCron.ts
import { inviteExpirationJob } from '@/server/services/scheduled/inviteExpirationJob';

/**
 * Cron job function to handle invite expiration
 * This should be called daily by your cron scheduler (e.g., node-cron, system cron, etc.)
 * 
 * Example usage with node-cron:
 * ```
 * import cron from 'node-cron';
 * import { runInviteExpirationCron } from './src/server/cron/inviteExpirationCron';
 * 
 * // Run daily at 2:00 AM
 * cron.schedule('0 2 * * *', runInviteExpirationCron);
 * ```
 */
export async function runInviteExpirationCron(): Promise<void> {
  try {
    const result = await inviteExpirationJob.run();

    if (!result.success) {
      throw new Error(result.error || 'Invite expiration job failed');
    }
  } catch (error) {
    throw error;
  }
}

/**
 * Setup function to initialize cron jobs
 * Call this in your application startup
 */
export function setupInviteExpirationCron(): void {
  // This function is deprecated - cron jobs are now handled by cronScheduler.ts
}