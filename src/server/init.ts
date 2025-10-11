/**
 * Server initialization file
 * This file is imported when the server starts to set up background jobs and services
 */

import { logger } from '@/lib/logger';
import { initializeCronJobs } from './cron/cronScheduler';

let initialized = false;

export async function initializeServer() {
    if (initialized) {
        return;
    }

    logger.info('🚀 Initializing server background services...');

    try {
        // Initialize cron jobs only in production or if explicitly enabled
        const shouldRunCronJobs = process.env.NODE_ENV === 'production' ||
            process.env.ENABLE_CRON_JOBS === 'true';

        if (shouldRunCronJobs) {
            logger.info('📅 Attempting to initialize cron jobs...');
            try {
                // Check if node-cron is available before importing
                await import('node-cron');
                await initializeCronJobs();
                logger.info('✅ Cron jobs initialized successfully');
            } catch (error) {
                logger.warn('⚠️  Cron jobs unavailable, continuing without scheduled tasks. This is normal in development.', {
                    error: error instanceof Error ? error.message : 'Unknown error'
                });
            }
        } else {
            logger.info('⏸️  Cron jobs disabled (not in production mode, set ENABLE_CRON_JOBS=true to enable)');
        }

        // Initialize other services here as needed

        initialized = true;
        logger.info('✅ Server initialization completed successfully');
    } catch (error) {
        logger.error('❌ Server initialization failed:', error);
        throw error;
    }
}

// Auto-initialize when this module is imported
initializeServer().catch(error => {
    logger.error('Failed to initialize server on startup:', error);
});
