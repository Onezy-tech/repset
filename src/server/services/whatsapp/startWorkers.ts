/**
 * Start WhatsApp Background Workers
 * 
 * This file starts the message worker and template sync job
 * Should be called when the server starts
 */

import { prisma } from "@/db";
import { logger } from "@/lib/logger";
import { MessageWorker } from "./messageWorker";
import { TemplateSyncJob } from "./templateSyncJob";

let messageWorker: MessageWorker | null = null;
let templateSyncJob: TemplateSyncJob | null = null;

/**
 * Start all WhatsApp background workers
 */
export function startWhatsAppWorkers(): void {
    try {
        logger.info('Starting WhatsApp background workers...');

        // Start message worker
        messageWorker = new MessageWorker(prisma);
        messageWorker.start();
        logger.info('Message worker started');

        // Start template sync job
        templateSyncJob = new TemplateSyncJob(prisma);
        templateSyncJob.start();
        logger.info('Template sync job started');

        logger.info('All WhatsApp background workers started successfully');
    } catch (error) {
        logger.error('Failed to start WhatsApp background workers', { error });
        throw error;
    }
}

/**
 * Stop all WhatsApp background workers
 */
export function stopWhatsAppWorkers(): void {
    try {
        logger.info('Stopping WhatsApp background workers...');

        if (messageWorker) {
            messageWorker.stop();
            messageWorker = null;
            logger.info('Message worker stopped');
        }

        if (templateSyncJob) {
            templateSyncJob.stop();
            templateSyncJob = null;
            logger.info('Template sync job stopped');
        }

        logger.info('All WhatsApp background workers stopped successfully');
    } catch (error) {
        logger.error('Failed to stop WhatsApp background workers', { error });
        throw error;
    }
}

/**
 * Graceful shutdown handler
 */
export function setupGracefulShutdown(): void {
    const shutdown = () => {
        logger.info('Received shutdown signal, stopping WhatsApp workers...');
        stopWhatsAppWorkers();
        process.exit(0);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
}

// Auto-start workers if this file is run directly
if (require.main === module) {
    startWhatsAppWorkers();
    setupGracefulShutdown();

    logger.info('WhatsApp workers running. Press Ctrl+C to stop.');
}
