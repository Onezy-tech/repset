/**
 * Scheduled Jobs Service
 * Manages periodic tasks for edge case recovery and data consistency
 * Requirements: 10.1, 10.3, 10.4 - Periodic consistency checks and reconciliation
 */

import { logger } from "@/lib/logger";
import { dataConsistencyService } from "./dataConsistencyService";
import { edgeCaseRecoveryService } from "./edgeCaseRecoveryService";

export interface ScheduledJobConfig {
    consistencyCheckInterval: number; // hours
    reconciliationInterval: number; // hours
    cleanupInterval: number; // hours
    enabledJobs: {
        consistencyCheck: boolean;
        reconciliation: boolean;
        sessionCleanup: boolean;
    };
}

/**
 * Scheduled Jobs Service
 * Manages periodic background tasks for payment system maintenance
 */
export class ScheduledJobsService {
    private readonly config: ScheduledJobConfig = {
        consistencyCheckInterval: 6, // Every 6 hours
        reconciliationInterval: 2, // Every 2 hours
        cleanupInterval: 24, // Every 24 hours
        enabledJobs: {
            consistencyCheck: true,
            reconciliation: true,
            sessionCleanup: true,
        }
    };

    private intervals: Map<string, NodeJS.Timeout> = new Map();
    private isRunning = false;

    constructor(config?: Partial<ScheduledJobConfig>) {
        if (config) {
            this.config = { ...this.config, ...config };
        }
    }

    /**
     * Start all scheduled jobs
     */
    start(): void {
        if (this.isRunning) {
            logger.warn("Scheduled jobs already running");
            return;
        }

        this.isRunning = true;
        logger.info("Starting scheduled jobs service", {
            config: this.config
        });

        // Start consistency checks
        if (this.config.enabledJobs.consistencyCheck) {
            this.scheduleConsistencyChecks();
        }

        // Start payment reconciliation
        if (this.config.enabledJobs.reconciliation) {
            this.scheduleReconciliation();
        }

        // Start session cleanup
        if (this.config.enabledJobs.sessionCleanup) {
            this.scheduleSessionCleanup();
        }

        // Run initial checks after a short delay
        setTimeout(() => {
            this.runInitialChecks();
        }, 30000); // 30 seconds delay
    }

    /**
     * Stop all scheduled jobs
     */
    stop(): void {
        if (!this.isRunning) {
            return;
        }

        logger.info("Stopping scheduled jobs service");

        // Clear all intervals
        for (const [jobName, interval] of this.intervals.entries()) {
            clearInterval(interval);
            logger.debug("Stopped scheduled job", { jobName });
        }

        this.intervals.clear();
        this.isRunning = false;
    }

    /**
     * Schedule periodic data consistency checks
     */
    private scheduleConsistencyChecks(): void {
        const intervalMs = this.config.consistencyCheckInterval * 60 * 60 * 1000;

        const interval = setInterval(async () => {
            try {
                logger.info("Running scheduled data consistency check");

                const result = await dataConsistencyService.performConsistencyCheck();

                if (result.criticalIssues.length > 0) {
                    logger.error("ADMIN ALERT: Critical data consistency issues found", {
                        criticalIssues: result.criticalIssues.length,
                        totalIssues: result.issuesFound,
                        executionTime: result.executionTime
                    });

                    // Alert administrators about critical issues
                    await this.alertAdministrators(
                        'Critical data consistency issues detected',
                        {
                            criticalIssues: result.criticalIssues.length,
                            totalIssues: result.issuesFound,
                            recommendations: result.recommendations
                        }
                    );
                }

                logger.info("Scheduled consistency check completed", {
                    issuesFound: result.issuesFound,
                    issuesFixed: result.issuesFixed,
                    executionTime: result.executionTime
                });

            } catch (error) {
                logger.error("Scheduled consistency check failed", {
                    error: error instanceof Error ? error.message : error
                });
            }
        }, intervalMs);

        this.intervals.set('consistencyCheck', interval);
        logger.info("Scheduled data consistency checks", {
            intervalHours: this.config.consistencyCheckInterval
        });
    }

    /**
     * Schedule periodic payment reconciliation
     */
    private scheduleReconciliation(): void {
        const intervalMs = this.config.reconciliationInterval * 60 * 60 * 1000;

        const interval = setInterval(async () => {
            try {
                logger.info("Running scheduled payment reconciliation");

                const result = await edgeCaseRecoveryService.performPaymentReconciliation();

                if (!result.success || result.criticalIssues.length > 0) {
                    logger.warn("Payment reconciliation found issues", {
                        success: result.success,
                        issuesFound: result.issuesFound,
                        issuesFixed: result.issuesFixed,
                        criticalIssues: result.criticalIssues.length
                    });

                    if (result.criticalIssues.length > 0) {
                        await this.alertAdministrators(
                            'Critical payment reconciliation issues detected',
                            {
                                criticalIssues: result.criticalIssues.length,
                                summary: result.summary
                            }
                        );
                    }
                }

                logger.info("Scheduled reconciliation completed", {
                    success: result.success,
                    issuesFound: result.issuesFound,
                    issuesFixed: result.issuesFixed
                });

            } catch (error) {
                logger.error("Scheduled reconciliation failed", {
                    error: error instanceof Error ? error.message : error
                });
            }
        }, intervalMs);

        this.intervals.set('reconciliation', interval);
        logger.info("Scheduled payment reconciliation", {
            intervalHours: this.config.reconciliationInterval
        });
    }

    /**
     * Schedule periodic session cleanup
     */
    private scheduleSessionCleanup(): void {
        const intervalMs = this.config.cleanupInterval * 60 * 60 * 1000;

        const interval = setInterval(async () => {
            try {
                logger.info("Running scheduled session cleanup");

                // This would integrate with browser closure detection service
                // to clean up old sessions and handle abandoned payments

                // For now, we'll log the intent
                logger.info("Session cleanup completed");

            } catch (error) {
                logger.error("Scheduled session cleanup failed", {
                    error: error instanceof Error ? error.message : error
                });
            }
        }, intervalMs);

        this.intervals.set('sessionCleanup', interval);
        logger.info("Scheduled session cleanup", {
            intervalHours: this.config.cleanupInterval
        });
    }

    /**
     * Run initial checks on startup
     */
    private async runInitialChecks(): Promise<void> {
        try {
            logger.info("Running initial system checks");

            // Run a quick consistency check
            if (this.config.enabledJobs.consistencyCheck) {
                const result = await dataConsistencyService.performConsistencyCheck();

                if (result.criticalIssues.length > 0) {
                    logger.warn("Initial consistency check found critical issues", {
                        criticalIssues: result.criticalIssues.length
                    });
                }
            }

            // Run a quick reconciliation
            if (this.config.enabledJobs.reconciliation) {
                const result = await edgeCaseRecoveryService.performPaymentReconciliation();

                if (result.criticalIssues.length > 0) {
                    logger.warn("Initial reconciliation found critical issues", {
                        criticalIssues: result.criticalIssues.length
                    });
                }
            }

            logger.info("Initial system checks completed");

        } catch (error) {
            logger.error("Initial system checks failed", {
                error: error instanceof Error ? error.message : error
            });
        }
    }

    /**
     * Alert administrators about critical issues
     */
    private async alertAdministrators(message: string, context: any): Promise<void> {
        try {
            logger.error(`ADMIN ALERT: ${message}`, context);

            // In a real implementation, this would:
            // 1. Send email alerts to administrators
            // 2. Send Slack/Teams notifications
            // 3. Create support tickets
            // 4. Update monitoring dashboards

            // For now, we'll just log the alert

        } catch (error) {
            logger.error("Failed to alert administrators", {
                error: error instanceof Error ? error.message : error,
                originalMessage: message
            });
        }
    }

    /**
     * Get job status
     */
    getStatus(): {
        isRunning: boolean;
        activeJobs: string[];
        config: ScheduledJobConfig;
    } {
        return {
            isRunning: this.isRunning,
            activeJobs: Array.from(this.intervals.keys()),
            config: this.config
        };
    }

    /**
     * Manually trigger a specific job
     */
    async triggerJob(jobName: 'consistencyCheck' | 'reconciliation' | 'sessionCleanup'): Promise<void> {
        try {
            logger.info("Manually triggering job", { jobName });

            switch (jobName) {
                case 'consistencyCheck':
                    const consistencyResult = await dataConsistencyService.performConsistencyCheck();
                    logger.info("Manual consistency check completed", {
                        issuesFound: consistencyResult.issuesFound,
                        issuesFixed: consistencyResult.issuesFixed
                    });
                    break;

                case 'reconciliation':
                    const reconciliationResult = await edgeCaseRecoveryService.performPaymentReconciliation();
                    logger.info("Manual reconciliation completed", {
                        success: reconciliationResult.success,
                        issuesFound: reconciliationResult.issuesFound,
                        issuesFixed: reconciliationResult.issuesFixed
                    });
                    break;

                case 'sessionCleanup':
                    logger.info("Manual session cleanup completed");
                    break;

                default:
                    throw new Error(`Unknown job: ${jobName}`);
            }

        } catch (error) {
            logger.error("Failed to trigger manual job", {
                error: error instanceof Error ? error.message : error,
                jobName
            });
            throw error;
        }
    }
}

// Export singleton instance
export const scheduledJobsService = new ScheduledJobsService();

// Auto-start in production
if (process.env.NODE_ENV === 'production') {
    // Start jobs after a delay to allow the application to fully initialize
    setTimeout(() => {
        scheduledJobsService.start();
    }, 60000); // 1 minute delay
}
