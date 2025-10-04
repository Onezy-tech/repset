/**
 * Server initialization file
 * This file is imported when the server starts to set up background jobs and services
 */

import { setupPairCodeCleanupCron } from './cron/pairCodeCleanupCron';

let initialized = false;

export function initializeServer() {
    if (initialized) {
        return;
    }

    console.log('🚀 Initializing server background services...');

    try {
        // Initialize cron jobs
        setupPairCodeCleanupCron();

        initialized = true;
        console.log('✅ Server initialization completed successfully');
    } catch (error) {
        console.error('❌ Server initialization failed:', error);
        throw error;
    }
}

// Auto-initialize when this module is imported
initializeServer();