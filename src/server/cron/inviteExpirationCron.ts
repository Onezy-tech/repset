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
  console.log('[CRON] Starting invite expiration job...');
  
  try {
    const result = await inviteExpirationJob.run();
    
    if (result.success) {
      console.log('[CRON] Invite expiration job completed successfully:', result.result);
    } else {
      console.error('[CRON] Invite expiration job failed:', result.error);
    }
  } catch (error) {
    console.error('[CRON] Unexpected error in invite expiration cron:', error);
  }
}

/**
 * Setup function to initialize cron jobs
 * Call this in your application startup
 */
export function setupInviteExpirationCron(): void {
  // This is a placeholder - implement based on your cron solution
  console.log('[CRON] Invite expiration cron setup completed');
  console.log('[CRON] To enable automatic scheduling, integrate with your preferred cron solution');
  console.log('[CRON] Recommended: Run daily at 2:00 AM using node-cron or system cron');
}