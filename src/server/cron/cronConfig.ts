/**
 * Cron Job Configuration
 * Controls logging levels and behavior for cron jobs
 */

export interface CronConfig {
    // Logging configuration
    enableDebugLogging: boolean;
    enableVerboseLogging: boolean;
    logOnlyChanges: boolean;
    logJobStart: boolean;
    logJobCompletion: boolean;

    // Performance configuration
    maxJobDuration: number; // milliseconds
    logSlowJobs: boolean;

    // Job frequency configuration
    reducedFrequencyMode: boolean;
}

/**
 * Get cron configuration from environment variables
 */
export function getCronConfig(): CronConfig {
    return {
        // Enable debug logging in development or when explicitly enabled
        enableDebugLogging: process.env.CRON_DEBUG === 'true' || process.env.NODE_ENV === 'development',

        // Verbose logging (logs all operations, even when no changes)
        enableVerboseLogging: process.env.CRON_VERBOSE === 'true',

        // Only log when there are actual changes or errors (default: true)
        logOnlyChanges: process.env.CRON_LOG_ONLY_CHANGES !== 'false',

        // Log job start (default: false for production)
        logJobStart: process.env.CRON_LOG_START === 'true' || process.env.NODE_ENV === 'development',

        // Log job completion (default: true)
        logJobCompletion: process.env.CRON_LOG_COMPLETION !== 'false',

        // Maximum expected job duration (default: 30 seconds)
        maxJobDuration: parseInt(process.env.CRON_MAX_DURATION || '30000'),

        // Log slow jobs (default: true)
        logSlowJobs: process.env.CRON_LOG_SLOW !== 'false',

        // Use reduced frequency for jobs (default: true in production)
        reducedFrequencyMode: process.env.CRON_REDUCED_FREQUENCY !== 'false' && process.env.NODE_ENV === 'production',
    };
}

/**
 * Check if we should log based on configuration and job results
 */
export function shouldLogJobResult(
    config: CronConfig,
    hasChanges: boolean,
    hasErrors: boolean,
    duration: number
): boolean {
    // Always log errors
    if (hasErrors) return true;

    // Always log slow jobs if enabled
    if (config.logSlowJobs && duration > config.maxJobDuration) return true;

    // If verbose logging is enabled, log everything
    if (config.enableVerboseLogging) return true;

    // If log only changes is enabled, only log when there are changes
    if (config.logOnlyChanges) return hasChanges;

    // Default: log completion if enabled
    return config.logJobCompletion;
}

/**
 * Get job schedules based on configuration
 */
export function getJobSchedules(config: CronConfig) {
    if (config.reducedFrequencyMode) {
        return {
            gymStatusSync: '0 */2 * * *',        // Every 2 hours
            subscriptionGymSync: '15 */4 * * *',  // Every 4 hours at 15 minutes past
            monitoring: '*/30 * * * *',           // Every 30 minutes (reduced from 15)
        };
    } else {
        return {
            gymStatusSync: '0 * * * *',           // Every hour
            subscriptionGymSync: '0,30 * * * *',  // Every 30 minutes
            monitoring: '*/15 * * * *',           // Every 15 minutes
        };
    }
}

// Export singleton config
export const cronConfig = getCronConfig();