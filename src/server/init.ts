/**
 * Server initialization file
 * This file is imported when the server starts to set up background jobs and services
 * Updated to fix module resolution issues
 */

import { logger } from '@/lib/logger';
import { autoSeedPlatformPlans } from '@/lib/seed/platformPlans';
import { initializeCronJobs } from './cron/cronScheduler';
import { startWhatsAppWorkers, stopWhatsAppWorkers } from './services/whatsapp/startWorkers';

let initialized = false;
let initializationPromise: Promise<void> | null = null;

export async function initializeServer() {
    // If already initialized, return immediately
    if (initialized) {
        return;
    }

    // If initialization is in progress, wait for it
    if (initializationPromise) {
        return initializationPromise;
    }

    // Start initialization
    initializationPromise = (async () => {
        // Double-check in case another call completed while we were waiting
        if (initialized) {
            return;
        }

        // Only log in production or when explicitly enabled
        const shouldLog = process.env.NODE_ENV === 'production' ||
            process.env.ENABLE_SERVER_LOGS === 'true';

        if (shouldLog) {
            logger.info('🚀 Initializing server background services...');
        }

        try {
            // Initialize cron jobs only in production or if explicitly enabled
            const shouldRunCronJobs = process.env.NODE_ENV === 'production' ||
                process.env.ENABLE_CRON_JOBS === 'true';

            if (shouldRunCronJobs) {
                if (shouldLog) {
                    logger.info('📅 Attempting to initialize cron jobs...');
                }
                try {
                    // Check if node-cron is available before importing
                    await import('node-cron');
                    await initializeCronJobs();
                    if (shouldLog) {
                        logger.info('✅ Cron jobs initialized successfully');
                    }
                } catch (error) {
                    if (shouldLog) {
                        logger.warn('⚠️  Cron jobs unavailable, continuing without scheduled tasks. This is normal in development.', {
                            error: error instanceof Error ? error.message : 'Unknown error'
                        });
                    }
                }
            } else {
                if (shouldLog) {
                    logger.info('⏸️  Cron jobs disabled (not in production mode, set ENABLE_CRON_JOBS=true to enable)');
                }
            }

            // Auto-seed platform plans if needed (skip during build and dev hot reloads)
            const shouldAutoSeed = process.env.NEXT_PHASE !== 'phase-production-build' &&
                (process.env.NODE_ENV === 'production' || process.env.ENABLE_AUTO_SEED === 'true');

            if (shouldAutoSeed) {
                // Only log and check once per server instance
                if (shouldLog) {
                    logger.info('🌱 Checking platform plans...');
                }
                try {
                    await autoSeedPlatformPlans();
                } catch (error) {
                    if (shouldLog) {
                        logger.warn('⚠️  Platform plans seeding encountered an issue, but continuing startup', {
                            error: error instanceof Error ? error.message : 'Unknown error'
                        });
                    }
                }
            } else if (shouldLog) {
                logger.info('⏸️  Auto-seed disabled in development (set ENABLE_AUTO_SEED=true to enable)');
            }

            // Start WhatsApp background workers only in production or if explicitly enabled
            const shouldRunWhatsAppWorkers = process.env.NODE_ENV === 'production' ||
                process.env.ENABLE_WHATSAPP_WORKERS === 'true';

            if (shouldRunWhatsAppWorkers) {
                if (shouldLog) {
                    logger.info('📱 Starting WhatsApp background workers...');
                }
                try {
                    startWhatsAppWorkers();
                    if (shouldLog) {
                        logger.info('✅ WhatsApp workers started successfully');
                    }
                } catch (error) {
                    if (shouldLog) {
                        logger.error('❌ Failed to start WhatsApp workers:', {
                            error: error instanceof Error ? error.message : 'Unknown error'
                        });
                    }
                }
            } else {
                if (shouldLog) {
                    logger.info('⏸️  WhatsApp workers disabled (not in production mode, set ENABLE_WHATSAPP_WORKERS=true to enable)');
                }
            }

            // Initialize other services here as needed

            initialized = true;
            if (shouldLog) {
                logger.info('✅ Server initialization completed successfully');
            }
        } catch (error) {
            logger.error('❌ Server initialization failed:', error);
            throw error;
        } finally {
            initializationPromise = null;
        }
    })();

    return initializationPromise;
}

// Graceful shutdown handler
export async function shutdownServer() {
    const shouldLog = process.env.NODE_ENV === 'production' ||
        process.env.ENABLE_SERVER_LOGS === 'true';

    if (shouldLog) {
        logger.info('🛑 Shutting down server...');
    }

    try {
        // Stop WhatsApp workers
        stopWhatsAppWorkers();
        if (shouldLog) {
            logger.info('✅ WhatsApp workers stopped');
        }
    } catch (error) {
        if (shouldLog) {
            logger.error('❌ Error during shutdown:', error);
        }
    }
}

// Auto-initialize when this module is imported
initializeServer().catch(error => {
    logger.error('Failed to initialize server on startup:', error);
});

// Handle graceful shutdown
process.on('SIGTERM', async () => {
    await shutdownServer();
    process.exit(0);
});

process.on('SIGINT', async () => {
    await shutdownServer();
    process.exit(0);
});
