import { cleanupMaintenanceJob } from '@/server/services/scheduled/cleanupMaintenanceJob';

/**
 * Cron job function to handle cleanup maintenance
 * This should be called weekly by your cron scheduler (e.g., node-cron, system cron, etc.)
 * 
 * Example usage with node-cron:
 * ```
 * import cron from 'node-cron';
 * import { runCleanupMaintenanceCron } from './src/server/cron/cleanupMaintenanceCron';
 * 
 * // Run weekly on Sundays at 3:00 AM
 * cron.schedule('0 3 * * 0', runCleanupMaintenanceCron);
 * ```
 */
export async function runCleanupMaintenanceCron(): Promise<void> {
  console.log('[CRON] Starting cleanup maintenance job...');
  
  try {
    const result = await cleanupMaintenanceJob.run();
    
    if (result.success) {
      console.log('[CRON] Cleanup maintenance job completed successfully:', result.result);
      
      // Log summary for monitoring
      const summary = result.result;
      console.log(`[CRON] Cleanup Summary:
        - Processed invites: ${summary.processedInvites}
        - Soft deleted users: ${summary.softDeletedUsers}
        - Deactivated subscriptions: ${summary.deactivatedSubscriptions}
        - Cancelled payments: ${summary.cancelledPayments}
        - Orphaned records cleaned: ${summary.orphanedRecordsCleaned}
        - Duration: ${summary.duration}ms
        - Errors: ${summary.errors?.length || 0}
        - Warnings: ${summary.warnings?.length || 0}`);
    } else {
      console.error('[CRON] Cleanup maintenance job failed:', result.error);
    }
  } catch (error) {
    console.error('[CRON] Unexpected error in cleanup maintenance cron:', error);
  }
}

/**
 * Run a dry-run of the cleanup maintenance to see what would be cleaned up
 */
export async function runCleanupMaintenanceDryRun(): Promise<void> {
  console.log('[CRON] Starting cleanup maintenance dry-run...');
  
  try {
    const result = await cleanupMaintenanceJob.dryRun();
    
    if (result.success) {
      console.log('[CRON] Cleanup maintenance dry-run completed successfully:', result.result);
      
      // Log what would be cleaned up
      const summary = result.result;
      console.log(`[CRON] Dry-run Summary (no changes made):
        - Would process invites: ${summary.processedInvites}
        - Would soft delete users: ${summary.softDeletedUsers}
        - Would deactivate subscriptions: ${summary.deactivatedSubscriptions}
        - Would cancel payments: ${summary.cancelledPayments}
        - Would clean orphaned records: ${summary.orphanedRecordsCleaned}
        - Duration: ${summary.duration}ms`);
    } else {
      console.error('[CRON] Cleanup maintenance dry-run failed:', result.error);
    }
  } catch (error) {
    console.error('[CRON] Unexpected error in cleanup maintenance dry-run:', error);
  }
}

/**
 * Get cleanup statistics for monitoring
 */
export async function getCleanupMaintenanceStats(gymId?: string): Promise<void> {
  console.log('[CRON] Getting cleanup maintenance statistics...');
  
  try {
    const result = await cleanupMaintenanceJob.getStats(gymId);
    
    if (result.success) {
      console.log('[CRON] Cleanup statistics:', result.stats);
      
      const stats = result.stats;
      console.log(`[CRON] Current Status:
        - Expired invites ready for cleanup: ${stats.expiredInvitesReadyForCleanup}
        - Orphaned users found: ${stats.orphanedUsersFound}
        - Total temp users: ${stats.totalStorageImpact.users}
        - Total temp member profiles: ${stats.totalStorageImpact.memberProfiles}
        - Recommendations: ${stats.recommendations.join(', ')}`);
    } else {
      console.error('[CRON] Failed to get cleanup statistics:', result.error);
    }
  } catch (error) {
    console.error('[CRON] Unexpected error getting cleanup statistics:', error);
  }
}

/**
 * Emergency cleanup function for critical situations
 */
export async function runEmergencyCleanup(): Promise<void> {
  console.log('[CRON] Starting emergency cleanup...');
  
  try {
    const result = await cleanupMaintenanceJob.emergencyCleanup();
    
    if (result.success) {
      console.log('[CRON] Emergency cleanup completed successfully:', result.result);
    } else {
      console.error('[CRON] Emergency cleanup failed:', result.error);
    }
  } catch (error) {
    console.error('[CRON] Unexpected error in emergency cleanup:', error);
  }
}

/**
 * Setup function to initialize cleanup maintenance cron jobs
 * Call this in your application startup
 */
export function setupCleanupMaintenanceCron(): void {
  console.log('[CRON] Cleanup maintenance cron setup completed');
  console.log('[CRON] Available functions:');
  console.log('  - runCleanupMaintenanceCron(): Weekly cleanup job');
  console.log('  - runCleanupMaintenanceDryRun(): Preview what would be cleaned');
  console.log('  - getCleanupMaintenanceStats(): Get current statistics');
  console.log('  - runEmergencyCleanup(): Aggressive cleanup for critical situations');
  console.log('[CRON] Recommended schedule: Weekly on Sundays at 3:00 AM');
}