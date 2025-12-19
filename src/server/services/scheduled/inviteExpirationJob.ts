// src/server/services/scheduled/inviteExpirationJob.ts
import { prisma } from '@/db';
import { handleInviteExpiration, getInviteExpirationStats } from '@/server/services/gym/member/invites/handleInviteExpiration';
import { ServiceContext } from '@/server/types/serviceContext';

/**
 * Scheduled job to handle invite expiration and send reminder emails
 * This should be run daily via a cron job or similar scheduling mechanism
 */
export class InviteExpirationJob {
  private static instance: InviteExpirationJob;
  private isRunning = false;

  private constructor() {}

  public static getInstance(): InviteExpirationJob {
    if (!InviteExpirationJob.instance) {
      InviteExpirationJob.instance = new InviteExpirationJob();
    }
    return InviteExpirationJob.instance;
  }

  /**
   * Run the invite expiration job
   */
  public async run(): Promise<{
    success: boolean;
    result?: any;
    error?: string;
  }> {
    if (this.isRunning) {
      return {
        success: false,
        error: 'Invite expiration job is already running',
      };
    }

    this.isRunning = true;
    const startTime = new Date();

    try {
      process.env.NODE_ENV === "development" && console.log(`[${startTime.toISOString()}] Starting invite expiration job...`);

      // Create service context for the job (system context)
      const ctx: ServiceContext = {
        prisma,
        requestId: `invite-expiration-job-${Date.now()}`,
        user: { id: 'system' }, // System user for scheduled jobs
      };

      // Run the invite expiration handling
      const result = await handleInviteExpiration(ctx);

      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();

      process.env.NODE_ENV === "development" && console.log(`[${endTime.toISOString()}] Invite expiration job completed in ${duration}ms`);
      if (result.errors.length > 0) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Invite expiration job errors:', result.errors);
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
      
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`[${endTime.toISOString()}] Invite expiration job failed after ${duration}ms:`, error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Get statistics about invite expiration status
   */
  public async getStats(gymId?: string): Promise<{
    success: boolean;
    stats?: any;
    error?: string;
  }> {
    try {
      const ctx: ServiceContext = {
        prisma,
        requestId: `invite-stats-${Date.now()}`,
        user: { id: 'system' }, // System user for scheduled jobs
      };

      const stats = await getInviteExpirationStats(ctx, gymId);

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
export const inviteExpirationJob = InviteExpirationJob.getInstance();
