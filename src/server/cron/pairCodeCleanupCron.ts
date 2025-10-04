import { runPairCodeCleanup } from "@/server/services/gym/pairCodeCleanup";
import * as cron from 'node-cron';

/**
 * Scheduled job to clean up expired and used pair codes
 * Should be run daily to maintain database hygiene
 */
export async function pairCodeCleanupJob() {
    try {
        console.log('🧹 Starting scheduled pair code cleanup job...');

        const stats = await runPairCodeCleanup();

        console.log('✅ Pair code cleanup job completed successfully:', {
            expiredCodes: stats.expiredCodes,
            usedCodes: stats.usedCodes,
            totalCleaned: stats.totalCleaned,
            timestamp: new Date().toISOString()
        });

        // Log warning if cleanup removed a lot of codes (might indicate an issue)
        if (stats.totalCleaned > 100) {
            console.warn(`⚠️  Large number of pair codes cleaned up: ${stats.totalCleaned}. This might indicate an issue with pair code generation or usage.`);
        }

        return stats;
    } catch (error) {
        console.error('❌ Pair code cleanup job failed:', error);
        throw error;
    }
}

/**
 * Setup function to register the cron job
 * Call this during application startup
 */
export function setupPairCodeCleanupCron() {
    // Schedule cleanup to run daily at 2 AM UTC
    const task = cron.schedule('0 2 * * *', async () => {
        try {
            await pairCodeCleanupJob();
        } catch (error) {
            console.error('❌ Scheduled pair code cleanup failed:', error);
        }
    }, {
        timezone: "UTC"
    });

    // Start the task
    task.start();

    console.log('📅 Pair code cleanup cron job registered (daily at 2 AM UTC)');
}

/**
 * Manual cleanup function for testing or emergency use
 */
export async function manualPairCodeCleanup(force: boolean = false) {
    console.log('🔧 Manual pair code cleanup triggered...');

    const { getPairCodeStats } = await import("@/server/services/gym/pairCodeCleanup");
    const currentStats = await getPairCodeStats();

    console.log('Current pair code stats:', currentStats);

    if (!force && !currentStats.cleanupRecommended) {
        console.log('ℹ️  Cleanup not recommended at this time. Use force=true to override.');
        return {
            cleaned: false,
            reason: 'Cleanup not recommended',
            stats: currentStats
        };
    }

    const cleanupStats = await runPairCodeCleanup();

    console.log('✅ Manual cleanup completed:', cleanupStats);
    return {
        cleaned: true,
        stats: cleanupStats
    };
}