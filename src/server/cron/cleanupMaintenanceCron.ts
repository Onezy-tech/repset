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
  try {
    const result = await cleanupMaintenanceJob.run();

    if (!result.success) {
      throw new Error(result.error || 'Cleanup maintenance job failed');
    }
  } catch (error) {
    throw error;
  }
}

/**
 * Run a dry-run of the cleanup maintenance to see what would be cleaned up
 */
export async function runCleanupMaintenanceDryRun(): Promise<void> {
  try {
    const result = await cleanupMaintenanceJob.dryRun();

    if (!result.success) {
      throw new Error(result.error || 'Cleanup maintenance dry-run failed');
    }
  } catch (error) {
    throw error;
  }
}

/**
 * Get cleanup statistics for monitoring
 */
export async function getCleanupMaintenanceStats(gymId?: string): Promise<any> {
  try {
    const result = await cleanupMaintenanceJob.getStats(gymId);

    if (!result.success) {
      throw new Error(result.error || 'Failed to get cleanup statistics');
    }

    return result.stats;
  } catch (error) {
    throw error;
  }
}

/**
 * Emergency cleanup function for critical situations
 */
export async function runEmergencyCleanup(): Promise<void> {
  try {
    const result = await cleanupMaintenanceJob.emergencyCleanup();

    if (!result.success) {
      throw new Error(result.error || 'Emergency cleanup failed');
    }
  } catch (error) {
    throw error;
  }
}

/**
 * Setup function to initialize cleanup maintenance cron jobs
 * Call this in your application startup
 */
export function setupCleanupMaintenanceCron(): void {
  // This function is deprecated - cron jobs are now handled by cronScheduler.ts
}