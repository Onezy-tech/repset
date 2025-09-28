import { prisma } from '@/db';
import { logger } from '@/lib/logger';

/**
 * Cleanup expired installation commands
 * This function should be called periodically (e.g., every hour) to clean up expired commands
 */
export async function cleanupExpiredInstallationCommands(): Promise<{
  expiredCount: number;
  deletedCount: number;
}> {
  try {
    const now = new Date();
    
    // Find expired commands that haven't been used
    const expiredCommands = await prisma.installationCommand.findMany({
      where: {
        expiresAt: {
          lt: now
        },
        status: 'ACTIVE'
      },
      select: {
        id: true,
        gymId: true,
        nonce: true,
        expiresAt: true
      }
    });

    logger.info(`Found ${expiredCommands.length} expired installation commands to cleanup`);

    if (expiredCommands.length === 0) {
      return { expiredCount: 0, deletedCount: 0 };
    }

    // Update expired commands status
    const updateResult = await prisma.installationCommand.updateMany({
      where: {
        id: {
          in: expiredCommands.map(cmd => cmd.id)
        }
      },
      data: {
        status: 'EXPIRED',
        updatedAt: now
      }
    });

    // Delete very old expired commands (older than 30 days) to keep database clean
    const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
    
    const deleteResult = await prisma.installationCommand.deleteMany({
      where: {
        status: 'EXPIRED',
        expiresAt: {
          lt: thirtyDaysAgo
        }
      }
    });

    logger.info(`Marked ${updateResult.count} commands as expired, deleted ${deleteResult.count} old commands`);

    return {
      expiredCount: updateResult.count,
      deletedCount: deleteResult.count
    };

  } catch (error) {
    logger.error('Error cleaning up expired installation commands:', error);
    throw error;
  }
}

/**
 * Cleanup old installation logs
 * Remove logs older than 90 days to prevent database bloat
 */
export async function cleanupOldInstallationLogs(): Promise<number> {
  try {
    const ninetyDaysAgo = new Date(Date.now() - (90 * 24 * 60 * 60 * 1000));
    
    const deleteResult = await prisma.installationLog.deleteMany({
      where: {
        timestamp: {
          lt: ninetyDaysAgo
        }
      }
    });

    logger.info(`Deleted ${deleteResult.count} old installation logs`);
    return deleteResult.count;

  } catch (error) {
    logger.error('Error cleaning up old installation logs:', error);
    throw error;
  }
}

/**
 * Get installation command statistics
 */
export async function getInstallationCommandStats(): Promise<{
  total: number;
  active: number;
  used: number;
  expired: number;
  revoked: number;
  recentUsage: Array<{
    date: string;
    count: number;
  }>;
}> {
  try {
    // Get counts by status
    const statusCounts = await prisma.installationCommand.groupBy({
      by: ['status'],
      _count: {
        id: true
      }
    });

    const stats = {
      total: 0,
      active: 0,
      used: 0,
      expired: 0,
      revoked: 0,
      recentUsage: [] as Array<{ date: string; count: number }>
    };

    // Process status counts
    statusCounts.forEach(({ status, _count }) => {
      stats.total += _count.id;
      switch (status) {
        case 'ACTIVE':
          stats.active = _count.id;
          break;
        case 'USED':
          stats.used = _count.id;
          break;
        case 'EXPIRED':
          stats.expired = _count.id;
          break;
        case 'REVOKED':
          stats.revoked = _count.id;
          break;
      }
    });

    // Get recent usage (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - (7 * 24 * 60 * 60 * 1000));
    
    const recentUsage = await prisma.installationCommand.findMany({
      where: {
        usedAt: {
          gte: sevenDaysAgo
        },
        status: 'USED'
      },
      select: {
        usedAt: true
      }
    });

    // Group by date
    const usageByDate = new Map<string, number>();
    recentUsage.forEach(({ usedAt }) => {
      if (usedAt) {
        const date = usedAt.toISOString().split('T')[0];
        if (date) {
          usageByDate.set(date, (usageByDate.get(date) || 0) + 1);
        }
      }
    });

    stats.recentUsage = Array.from(usageByDate.entries()).map(([date, count]) => ({
      date,
      count
    })).sort((a, b) => a.date.localeCompare(b.date));

    return stats;

  } catch (error) {
    logger.error('Error getting installation command statistics:', error);
    throw error;
  }
}

/**
 * Revoke installation command by ID
 */
export async function revokeInstallationCommand(commandId: string): Promise<boolean> {
  try {
    const result = await prisma.installationCommand.update({
      where: {
        id: commandId,
        status: 'ACTIVE' // Only revoke active commands
      },
      data: {
        status: 'REVOKED',
        updatedAt: new Date()
      }
    });

    logger.info(`Revoked installation command: ${commandId}`);
    return true;

  } catch (error) {
    logger.error(`Error revoking installation command ${commandId}:`, error);
    return false;
  }
}

/**
 * Revoke all active installation commands for a gym
 */
export async function revokeGymInstallationCommands(gymId: string): Promise<number> {
  try {
    const result = await prisma.installationCommand.updateMany({
      where: {
        gymId,
        status: 'ACTIVE'
      },
      data: {
        status: 'REVOKED',
        updatedAt: new Date()
      }
    });

    logger.info(`Revoked ${result.count} installation commands for gym: ${gymId}`);
    return result.count;

  } catch (error) {
    logger.error(`Error revoking installation commands for gym ${gymId}:`, error);
    throw error;
  }
}