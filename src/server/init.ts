/**
 * Server initialization file
 * This file is imported when the server starts to set up background jobs and services
 */

let initialized = false;

export function initializeServer() {
    if (initialized) {
        return;
    }

    console.log('🚀 Initializing server background services...');

    try {
        // Initialize other services here as needed
        
        initialized = true;
        console.log('✅ Server initialization completed successfully');
    } catch (error) {
        console.error('❌ Server initialization failed:', error);
        throw error;
    }
}

// Auto-initialize when this module is imported
initializeServer();
