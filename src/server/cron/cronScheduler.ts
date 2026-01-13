/**
 * Main Cron Scheduler
 * Initializes and manages all scheduled jobs using node-cron
 */

import { logger } from '@/lib/logger';

// Dynamic import to avoid build-time module resolution issues
let cron: any = null;

// Function to lazily load node-cron
async function loadCronModule() {
    if (cron) return cron;

    try {
        // Use dynamic import to avoid build-time issues
        const nodeCron = await import('node-cron');
        cron = nodeCron.default || nodeCron;
        logger.info('✓ Successfully loaded node-cron module');
        return cron;
    } catch (error) {
        logger.warn('node-cron not available, cron jobs will be disabled:', { error: error instanceof Error ? error.message : String(error) });
        return null;
    }
}

// Import cron job functions
import { runCleanupMaintenanceCron } from './cleanupMaintenanceCron';
import { runGymStatusSyncCron } from './gymStatusSyncCron';
import { runInviteExpirationCron } from './inviteExpirationCron';
import { checkMembershipExpiry } from './membershipExpiryNotifications';
import { runDailyMonitoringSummary, runMonitoringCron, runWeeklyMonitoringHealthCheck } from './monitoringCron';
import { runPaymentReminderCron } from './paymentReminderCron';
import { runPlanChangeCron } from './planChangeCron';
import { runSubscriptionExpiryCron } from './subscriptionExpiryCron';
import { runSubscriptionGymSyncCron } from './subscriptionGymSyncCron';
import { runTrialExpiryCron } from './trialExpiryCron';

// Inline configuration to avoid module resolution issues
const cronConfig = {
    enableDebugLogging: process.env.CRON_DEBUG === 'true' || process.env.NODE_ENV === 'development',
    enableVerboseLogging: process.env.CRON_VERBOSE === 'true',
    logOnlyChanges: process.env.CRON_LOG_ONLY_CHANGES !== 'false',
    logJobStart: process.env.CRON_LOG_START === 'true' || process.env.NODE_ENV === 'development',
    logJobCompletion: process.env.CRON_LOG_COMPLETION !== 'false',
    maxJobDuration: parseInt(process.env.CRON_MAX_DURATION || '30000'),
    logSlowJobs: process.env.CRON_LOG_SLOW !== 'false',
    reducedFrequencyMode: process.env.CRON_REDUCED_FREQUENCY !== 'false' && process.env.NODE_ENV === 'production',
};

function shouldLogJobResult(config: typeof cronConfig, hasChanges: boolean, hasErrors: boolean, duration: number): boolean {
    if (hasErrors) return true;
    if (config.logSlowJobs && duration > config.maxJobDuration) return true;
    if (config.enableVerboseLogging) return true;
    if (config.logOnlyChanges) return hasChanges;
    return config.logJobCompletion;
}

function getJobSchedules(config: typeof cronConfig) {
    if (config.reducedFrequencyMode) {
        return {
            gymStatusSync: '0 */2 * * *',
            subscriptionGymSync: '15 */4 * * *',
            monitoring: '*/30 * * * *',
        };
    } else {
        return {
            gymStatusSync: '0 * * * *',
            subscriptionGymSync: '0,30 * * * *',
            monitoring: '*/15 * * * *',
        };
    }
}

interface CronJobConfig {
    name: string;
    schedule: string;
    handler: () => Promise<void | any>;
    enabled: boolean;
    description: string;
}

class CronScheduler {
    private static instance: CronScheduler;
    private jobs: Map<string, any> = new Map();
    private isInitialized = false;

    private constructor() { }

    public static getInstance(): CronScheduler {
        if (!CronScheduler.instance) {
            CronScheduler.instance = new CronScheduler();
        }
        return CronScheduler.instance;
    }

    /**
     * Initialize all cron jobs
     */
    public async initialize(): Promise<void> {
        if (this.isInitialized) {
            // Only warn in production to avoid spam in development
            if (process.env.NODE_ENV === 'production') {
                logger.warn('Cron scheduler already initialized');
            }
            return;
        }

        // Try to load cron module dynamically
        const cronModule = await loadCronModule();
        if (!cronModule) {
            if (process.env.NODE_ENV === 'production') {
                logger.warn('⏸️  Cron scheduler disabled: node-cron not available');
            }
            return;
        }

        cron = cronModule;

        // Only log initialization in production or when explicitly enabled
        const shouldLog = process.env.NODE_ENV === 'production' ||
            process.env.ENABLE_CRON_LOGS === 'true';

        if (shouldLog) {
            logger.info('🚀 Initializing cron scheduler...');
        }

        // Get job schedules based on configuration
        const jobSchedules = getJobSchedules(cronConfig);

        // Define all cron jobs with their schedules
        const cronJobs: CronJobConfig[] = [
            {
                name: 'trialExpiry',
                schedule: '0 9 * * *', // Daily at 9:00 AM
                handler: runTrialExpiryCron,
                enabled: true,
                description: 'Check and process trial expirations'
            },
            {
                name: 'subscriptionExpiry',
                schedule: '0 10 * * *', // Daily at 10:00 AM
                handler: runSubscriptionExpiryCron,
                enabled: true,
                description: 'Check and process subscription expirations'
            },
            {
                name: 'paymentReminder',
                schedule: '0 8 * * *', // Daily at 8:00 AM
                handler: runPaymentReminderCron,
                enabled: true,
                description: 'Send payment reminders for upcoming billing cycles'
            },
            {
                name: 'planChange',
                schedule: '0 11 * * *', // Daily at 11:00 AM
                handler: runPlanChangeCron,
                enabled: true,
                description: 'Apply scheduled plan changes at cycle end'
            },
            {
                name: 'inviteExpiration',
                schedule: '0 2 * * *', // Daily at 2:00 AM
                handler: runInviteExpirationCron,
                enabled: true,
                description: 'Process invite expirations and send reminders'
            },
            {
                name: 'membershipExpiry',
                schedule: '0 * * * *', // Every hour
                handler: checkMembershipExpiry,
                enabled: true,
                description: 'Check for memberships expiring in 72 hours and send WhatsApp notifications'
            },
            {
                name: 'gymStatusSync',
                schedule: jobSchedules.gymStatusSync,
                handler: runGymStatusSyncCron,
                enabled: true,
                description: 'Sync gym statuses with subscription states'
            },
            {
                name: 'subscriptionGymSync',
                schedule: jobSchedules.subscriptionGymSync,
                handler: runSubscriptionGymSyncCron,
                enabled: true,
                description: 'Comprehensive subscription and gym status sync'
            },
            {
                name: 'cleanupMaintenance',
                schedule: '0 3 * * 0', // Weekly on Sundays at 3:00 AM
                handler: runCleanupMaintenanceCron,
                enabled: true,
                description: 'Clean up expired invites and orphaned records'
            },
            {
                name: 'monitoring',
                schedule: jobSchedules.monitoring,
                handler: runMonitoringCron,
                enabled: true,
                description: 'System monitoring and alerting'
            },
            {
                name: 'dailyMonitoringSummary',
                schedule: '0 1 * * *', // Daily at 1:00 AM
                handler: runDailyMonitoringSummary,
                enabled: true,
                description: 'Generate daily monitoring summary'
            },
            {
                name: 'weeklyMonitoringHealthCheck',
                schedule: '0 2 * * 1', // Weekly on Mondays at 2:00 AM
                handler: runWeeklyMonitoringHealthCheck,
                enabled: true,
                description: 'Weekly system health check'
            }
        ];

        // Schedule each job
        for (const jobConfig of cronJobs) {
            this.scheduleJob(jobConfig, shouldLog);
        }

        this.isInitialized = true;
        if (shouldLog) {
            logger.info(`✅ Cron scheduler initialized with ${this.jobs.size} jobs`);
            this.logScheduledJobs();
        }
    }

    /**
     * Schedule a single cron job
     */
    private scheduleJob(config: CronJobConfig, shouldLog: boolean = false): void {
        if (!cron) {
            if (shouldLog) {
                logger.warn(`⏸️  Cannot schedule job ${config.name}: node-cron not available`);
            }
            return;
        }

        if (!config.enabled) {
            if (shouldLog) {
                logger.info(`⏸️  Skipping disabled job: ${config.name}`);
            }
            return;
        }

        try {
            // Validate cron expression
            if (!cron.validate(config.schedule)) {
                if (shouldLog) {
                    logger.error(`❌ Invalid cron schedule for ${config.name}: ${config.schedule}`);
                }
                return;
            }

            // Create the scheduled task
            const task = cron.schedule(config.schedule, async () => {
                const startTime = Date.now();

                // Log start based on configuration and environment
                if (cronConfig.logJobStart && shouldLog) {
                    logger.info(`🔄 Starting cron job: ${config.name}`);
                }

                try {
                    await config.handler();
                    const duration = Date.now() - startTime;

                    // Log completion based on configuration and job results
                    const shouldLogResult = shouldLogJobResult(cronConfig, false, false, duration);
                    if (shouldLogResult && shouldLog) {
                        logger.info(`✅ Completed cron job: ${config.name} (${duration}ms)`);
                    }
                } catch (error) {
                    const duration = Date.now() - startTime;
                    // Always log errors regardless of environment
                    logger.error(`❌ Failed cron job: ${config.name} (${duration}ms)`, error);
                }
            }, {
                timezone: 'UTC' // Use UTC timezone for consistency
            });

            // Store the task
            this.jobs.set(config.name, task);

            // Start the task
            task.start();

            if (shouldLog) {
                logger.info(`📅 Scheduled job: ${config.name} (${config.schedule}) - ${config.description}`);
            }

        } catch (error) {
            logger.error(`❌ Failed to schedule job ${config.name}:`, error);
        }
    }

    /**
     * Start all scheduled jobs
     */
    public startAll(): void {
        logger.info('▶️  Starting all cron jobs...');

        for (const [name, task] of this.jobs) {
            try {
                task.start();
                logger.info(`▶️  Started job: ${name}`);
            } catch (error) {
                logger.error(`❌ Failed to start job ${name}:`, error);
            }
        }
    }

    /**
     * Stop all scheduled jobs
     */
    public stopAll(): void {
        logger.info('⏹️  Stopping all cron jobs...');

        for (const [name, task] of this.jobs) {
            try {
                task.stop();
                logger.info(`⏹️  Stopped job: ${name}`);
            } catch (error) {
                logger.error(`❌ Failed to stop job ${name}:`, error);
            }
        }
    }

    /**
     * Stop a specific job
     */
    public stopJob(jobName: string): boolean {
        const task = this.jobs.get(jobName);
        if (!task) {
            logger.warn(`Job not found: ${jobName}`);
            return false;
        }

        try {
            task.stop();
            logger.info(`⏹️  Stopped job: ${jobName}`);
            return true;
        } catch (error) {
            logger.error(`❌ Failed to stop job ${jobName}:`, error);
            return false;
        }
    }

    /**
     * Start a specific job
     */
    public startJob(jobName: string): boolean {
        const task = this.jobs.get(jobName);
        if (!task) {
            logger.warn(`Job not found: ${jobName}`);
            return false;
        }

        try {
            task.start();
            logger.info(`▶️  Started job: ${jobName}`);
            return true;
        } catch (error) {
            logger.error(`❌ Failed to start job ${jobName}:`, error);
            return false;
        }
    }

    /**
     * Get status of all jobs
     */
    public getJobStatus(): Record<string, { running: boolean; nextRun?: Date }> {
        const status: Record<string, { running: boolean; nextRun?: Date }> = {};

        for (const [name, task] of this.jobs) {
            status[name] = {
                running: task.getStatus() === 'scheduled',
                // Note: node-cron doesn't provide next run time directly
            };
        }

        return status;
    }

    /**
     * Manually trigger a specific job
     */
    public async triggerJob(jobName: string): Promise<boolean> {
        logger.info(`🔄 Manually triggering job: ${jobName}`);

        // Map job names to their handlers
        const jobHandlers: Record<string, () => Promise<void | any>> = {
            trialExpiry: runTrialExpiryCron,
            subscriptionExpiry: runSubscriptionExpiryCron,
            paymentReminder: runPaymentReminderCron,
            planChange: runPlanChangeCron,
            inviteExpiration: runInviteExpirationCron,
            membershipExpiry: checkMembershipExpiry,
            gymStatusSync: runGymStatusSyncCron,
            subscriptionGymSync: runSubscriptionGymSyncCron,
            cleanupMaintenance: runCleanupMaintenanceCron,
            monitoring: runMonitoringCron,
            dailyMonitoringSummary: runDailyMonitoringSummary,
            weeklyMonitoringHealthCheck: runWeeklyMonitoringHealthCheck,
        };

        const handler = jobHandlers[jobName];
        if (!handler) {
            logger.error(`❌ Job handler not found: ${jobName}`);
            return false;
        }

        try {
            const startTime = Date.now();
            await handler();
            const duration = Date.now() - startTime;
            logger.info(`✅ Manually triggered job completed: ${jobName} (${duration}ms)`);
            return true;
        } catch (error) {
            logger.error(`❌ Manually triggered job failed: ${jobName}`, error);
            return false;
        }
    }

    /**
     * Log all scheduled jobs
     */
    private logScheduledJobs(): void {
        logger.info('📋 Scheduled Jobs Summary:');
        logger.info('='.repeat(60));

        const jobConfigs = [
            { name: 'trialExpiry', schedule: '0 9 * * *', description: 'Daily at 9:00 AM - Trial expiry check' },
            { name: 'subscriptionExpiry', schedule: '0 10 * * *', description: 'Daily at 10:00 AM - Subscription expiry check' },
            { name: 'paymentReminder', schedule: '0 8 * * *', description: 'Daily at 8:00 AM - Payment reminders' },
            { name: 'planChange', schedule: '0 11 * * *', description: 'Daily at 11:00 AM - Apply plan changes' },
            { name: 'inviteExpiration', schedule: '0 2 * * *', description: 'Daily at 2:00 AM - Invite expiration' },
            { name: 'membershipExpiry', schedule: '0 * * * *', description: 'Every hour - Membership expiry notifications' },
            { name: 'gymStatusSync', schedule: '0 */2 * * *', description: 'Every 2 hours - Gym status sync' },
            { name: 'subscriptionGymSync', schedule: '15 */4 * * *', description: 'Every 4 hours - Subscription sync' },
            { name: 'cleanupMaintenance', schedule: '0 3 * * 0', description: 'Weekly Sun 3:00 AM - Cleanup' },
            { name: 'monitoring', schedule: '*/15 * * * *', description: 'Every 15 min - Monitoring' },
            { name: 'dailyMonitoringSummary', schedule: '0 1 * * *', description: 'Daily at 1:00 AM - Summary' },
            { name: 'weeklyMonitoringHealthCheck', schedule: '0 2 * * 1', description: 'Weekly Mon 2:00 AM - Health check' },
        ];

        for (const job of jobConfigs) {
            const isScheduled = this.jobs.has(job.name);
            const status = isScheduled ? '✅' : '❌';
            logger.info(`${status} ${job.name}: ${job.description}`);
        }

        logger.info('='.repeat(60));
    }

    /**
     * Graceful shutdown
     */
    public async shutdown(): Promise<void> {
        logger.info('🛑 Shutting down cron scheduler...');

        this.stopAll();

        // Wait a bit for jobs to finish
        await new Promise(resolve => setTimeout(resolve, 2000));

        this.jobs.clear();
        this.isInitialized = false;

        logger.info('✅ Cron scheduler shutdown complete');
    }

    /**
     * Check if scheduler is initialized
     */
    public isReady(): boolean {
        return this.isInitialized;
    }

    /**
     * Get number of scheduled jobs
     */
    public getJobCount(): number {
        return this.jobs.size;
    }
}

// Export singleton instance
export const cronScheduler = CronScheduler.getInstance();

// Export convenience functions
export const initializeCronJobs = () => cronScheduler.initialize();
export const startAllCronJobs = () => cronScheduler.startAll();
export const stopAllCronJobs = () => cronScheduler.stopAll();
export const triggerCronJob = (jobName: string) => cronScheduler.triggerJob(jobName);
export const getCronJobStatus = () => cronScheduler.getJobStatus();
export const shutdownCronScheduler = () => cronScheduler.shutdown();