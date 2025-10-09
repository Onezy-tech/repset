/**
 * Server initialization file
 * This file is imported when the server starts to set up background jobs and services
 */

import { logger } from '@/lib/logger';
import { initializeCronJobs } from './cron/cronScheduler';

let initialized = false;

export function initializeServer() {
    if (initialized) {
        return;
    }

    logger.info('🚀 Initializing server background services...');

    try {
        // Initialize cron jobs
        const shouldRunCronJobs = process.env.NODE_ENV === 'production' ||
            process.env.ENABLE_CRON_JOBS === 'true';

        if (shouldRunCronJobs) {
            logger.info('📅 Initializing cron jobs...');
            initializeCronJobs();
        } else {
            logger.info('⏸️  Cron jobs disabled (not in production, set ENABLE_CRON_JOBS=true to enable)');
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
initializeServer();
