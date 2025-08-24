import { prisma } from '@/db';
import { cleanupExpiredInvites, getCleanupStats, CleanupOptions } from '@/server/services/gym/member/invites/cleanupExpiredInvites';
import { ServiceContext } from '@/server/types/serviceContext';

/**
 * Scheduled maintenance job for cleaning up expired invites and orphaned records
 * This should be run weekly via a cron job or similar scheduling mechanism
 */
export class CleanupMaintenanceJob {
  private static instance: CleanupMaintenanceJob;
  private isRunning = false;

  private constructor() {}

  public static getInstance(): CleanupMaintenanceJob {
    if (!CleanupMaintenanceJob.instance) {
      CleanupMaintenanceJob.instance = new CleanupMaintenanceJob();
    }
    return CleanupMaintenanceJob.instance;
  }

  /**
   * Run the cleanup maintenance job
   */
  public async run(options: CleanupOptions = {}): Promise<{
    success: boolean;
    result?: any;
    error?: string;
  }> {
    if (this.isRunning) {
      return {
        success: false,
        error: 'Cleanup maintenance job is already running',
      };
    }

    this.isRunning = true;
    const startTime = new Date();

    try {
      console.log(`[MAINTENANCE] Starting cleanup maintenance job at ${startTime.toISOString()}`);

      // Create service context for the job (system context)
      const ctx: ServiceContext = {
        prisma,
        requestId: `cleanup-maintenance-job-${Date.now()}`,
        user: { id: 'system' }, // System user for scheduled jobs
      };

      // Get cleanup statistics before running
      const statsBefore = await getCleanupStats(ctx);
      console.log('[MAINTENANCE] Pre-cleanup statistics:', statsBefore);

      // Run the cleanup with default options unless overridden
      const cleanupOptions: CleanupOptions = {
        dryRun: false,
        batchSize: 100,
        maxAge: 90, // Clean up invites expired for more than 90 days
        cleanupOrphaned: true,
        ...options,
      };

      const result = await cleanupExpiredInvites(ctx, cleanupOptions);

      // Get cleanup statistics after running
      const statsAfter = await getCleanupStats(ctx);
      console.log('[MAINTENANCE] Post-cleanup statistics:', statsAfter);

      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();

      console.log(`[MAINTENANCE] Cleanup maintenance job completed in ${duration}ms`);
      console.log(`[MAINTENANCE] Results:`, result);

      // Log warnings and errors
      if (result.warnings.length > 0) {
        console.warn('[MAINTENANCE] Warnings during cleanup:', result.warnings);
      }

      if (result.errors.length > 0) {
        console.error('[MAINTENANCE] Errors during cleanup:', result.errors);
      }

      return {
        success: true,
        result: {
          ...result,
          duration,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
          statsBefore,
          statsAfter,
        },
      };
    } catch (error) {
      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();
      
      console.error(`[MAINTENANCE] Cleanup maintenance job failed after ${duration}ms:`, error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Run a dry-run to see what would be cleaned up without making changes
   */
  public async dryRun(options: Omit<CleanupOptions, 'dryRun'> = {}): Promise<{
    success: boolean;
    result?: any;
    error?: string;
  }> {
    return this.run({ ...options, dryRun: true });
  }

  /**
   * Get current cleanup statistics
   */
  public async getStats(gymId?: string): Promise<{
    success: boolean;
    stats?: any;
    error?: string;
  }> {
    try {
      const ctx: ServiceContext = {
        prisma,
        requestId: `cleanup-stats-${Date.now()}`,
        user: { id: 'system' },
      };

      const stats = await getCleanupStats(ctx, gymId);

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

  /**
   * Emergency cleanup for critical situations
   * Uses more aggressive settings to clean up large backlogs
   */
  public async emergencyCleanup(): Promise<{
    success: boolean;
    result?: any;
    error?: string;
  }> {
    console.log('[MAINTENANCE] Running emergency cleanup with aggressive settings');
    
    return this.run({
      dryRun: false,
      batchSize: 200, // Larger batch size
      maxAge: 30, // More aggressive - clean up invites expired for more than 30 days
      cleanupOrphaned: true,
    });
  }
}

// Export singleton instance
export const cleanupMaintenanceJob = CleanupMaintenanceJob.getInstance();