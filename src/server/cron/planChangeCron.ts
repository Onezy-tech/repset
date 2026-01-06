/**
 * Plan Change Cron Job
 * Applies scheduled plan changes when billing cycles end
 * Requirements: 11.4, 11.5
 */

import { prisma } from '@/db';
import { logger } from '@/lib/logger';
import { SubscriptionManagementService } from '../services/gym/subscription/subscriptionManagementService';

/**
 * Run plan change application cron job
 * Checks all gyms and applies scheduled plan changes for subscriptions that have reached their cycle end
 */
export async function runPlanChangeCron(): Promise<void> {
    const startTime = Date.now();
    logger.info('🔄 Starting plan change cron job...');

    try {
        // Get all active gyms
        const gyms = await prisma.gym.findMany({
            where: {
                status: 'ACTIVE',
                deletedAt: null
            },
            select: {
                id: true,
                name: true
            }
        });

        if (gyms.length === 0) {
            logger.info('No active gyms found for plan change processing');
            return;
        }

        let totalProcessed = 0;
        let totalSuccessful = 0;
        let totalFailed = 0;

        // Process each gym
        for (const gym of gyms) {
            try {
                // Create subscription service with system user
                const subscriptionService = new SubscriptionManagementService(
                    prisma,
                    'SYSTEM' // System user for automated tasks
                );

                // Apply scheduled plan changes for this gym
                const result = await subscriptionService.applyScheduledPlanChanges(gym.id);

                totalProcessed += result.processed;

                // Count successes and failures
                for (const res of result.results) {
                    if (res.success) {
                        totalSuccessful++;
                    } else {
                        totalFailed++;
                    }
                }

                if (result.processed > 0) {
                    logger.info(`Applied ${result.processed} plan changes for gym: ${gym.name}`, {
                        gymId: gym.id,
                        successful: result.results.filter(r => r.success).length,
                        failed: result.results.filter(r => !r.success).length
                    });
                }
            } catch (error) {
                logger.error(`Failed to process plan changes for gym: ${gym.name}`, {
                    gymId: gym.id,
                    error: error instanceof Error ? error.message : String(error)
                });
            }
        }

        const duration = Date.now() - startTime;
        logger.info('✅ Plan change cron job completed', {
            duration: `${duration}ms`,
            gymsProcessed: gyms.length,
            totalProcessed,
            totalSuccessful,
            totalFailed
        });

    } catch (error) {
        const duration = Date.now() - startTime;
        logger.error('❌ Plan change cron job failed', {
            duration: `${duration}ms`,
            error: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined
        });
        throw error;
    }
}
