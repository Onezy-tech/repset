import { logger } from '@/lib/logger';
// Commented out until installation-command-cleanup module is implemented
// import { 
//   cleanupExpiredInstallationCommands, 
//   cleanupOldInstallationLogs,
//   getInstallationCommandStats 
// } from './installation-command-cleanup';

// Track running jobs to prevent overlaps
const runningJobs = new Set<string>();

/**
 * Schedule cleanup jobs to run periodically
 */
export function scheduleInstallationCommandCleanup() {
  // Run cleanup every hour
  const cleanupInterval = 60 * 60 * 1000; // 1 hour in milliseconds
  
  setInterval(async () => {
    if (runningJobs.has('cleanup')) {
      logger.warn('Installation command cleanup job already running, skipping...');
      return;
    }

    runningJobs.add('cleanup');
    
    try {
      logger.info('Starting installation command cleanup job...');
      
      // Cleanup expired commands - commented out until implementation
      // const cleanupResult = await cleanupExpiredInstallationCommands();
      // logger.info(`Cleanup completed: ${cleanupResult.expiredCount} expired, ${cleanupResult.deletedCount} deleted`);
      
      // Cleanup old logs (run less frequently - every 6 hours) - commented out until implementation
      // if (Math.random() < 0.17) { // ~1/6 chance = every 6 hours on average
      //   const deletedLogs = await cleanupOldInstallationLogs();
      //   logger.info(`Log cleanup completed: ${deletedLogs} old logs deleted`);
      // }
      
      logger.info('Installation command cleanup job completed (functionality disabled)');
      
    } catch (error) {
      logger.error('Installation command cleanup job failed:', error);
    } finally {
      runningJobs.delete('cleanup');
    }
  }, cleanupInterval);

  logger.info('Installation command cleanup scheduler started');
}

/**
 * Schedule statistics collection (for monitoring)
 */
export function scheduleInstallationCommandStats() {
  // Collect stats every 15 minutes
  const statsInterval = 15 * 60 * 1000; // 15 minutes in milliseconds
  
  setInterval(async () => {
    if (runningJobs.has('stats')) {
      return;
    }

    runningJobs.add('stats');
    
    try {
      // const stats = await getInstallationCommandStats();
      
      // Log stats for monitoring (could be sent to external monitoring service) - commented out until implementation
      // logger.info('Installation command stats:', {
      //   total: stats.total,
      //   active: stats.active,
      //   used: stats.used,
      //   expired: stats.expired,
      //   revoked: stats.revoked,
      //   recentUsageCount: stats.recentUsage.length
      // });
      
      logger.info('Installation command stats collection completed (functionality disabled)');
      
    } catch (error) {
      logger.error('Installation command stats collection failed:', error);
    } finally {
      runningJobs.delete('stats');
    }
  }, statsInterval);

  logger.info('Installation command stats scheduler started');
}

/**
 * Initialize all installation command background jobs
 */
export function initializeInstallationCommandJobs() {
  // Only run in production or when explicitly enabled
  const shouldRunJobs = process.env.NODE_ENV === 'production' || 
                       process.env.ENABLE_INSTALLATION_COMMAND_JOBS === 'true';
  
  if (!shouldRunJobs) {
    logger.info('Installation command background jobs disabled (not in production)');
    return;
  }

  logger.info('Initializing installation command background jobs...');
  
  scheduleInstallationCommandCleanup();
  scheduleInstallationCommandStats();
  
  // Run initial cleanup on startup
  setTimeout(async () => {
    try {
      logger.info('Running initial installation command cleanup...');
      // const result = await cleanupExpiredInstallationCommands();
      // logger.info(`Initial cleanup completed: ${result.expiredCount} expired, ${result.deletedCount} deleted`);
      logger.info('Initial installation command cleanup completed (functionality disabled)');
    } catch (error) {
      logger.error('Initial installation command cleanup failed:', error);
    }
  }, 5000); // Wait 5 seconds after startup
}

/**
 * Graceful shutdown of background jobs
 */
export function shutdownInstallationCommandJobs() {
  logger.info('Shutting down installation command background jobs...');
  
  // Wait for running jobs to complete (with timeout)
  const shutdownTimeout = 30000; // 30 seconds
  const startTime = Date.now();
  
  const waitForJobs = () => {
    if (runningJobs.size === 0) {
      logger.info('All installation command jobs completed, shutdown complete');
      return;
    }
    
    if (Date.now() - startTime > shutdownTimeout) {
      logger.warn(`Shutdown timeout reached, ${runningJobs.size} jobs still running:`, Array.from(runningJobs));
      return;
    }
    
    setTimeout(waitForJobs, 1000);
  };
  
  waitForJobs();
}