/**
 * Membership Expiry Notifications Cron Job
 * 
 * Checks for memberships expiring in 72 hours and triggers WhatsApp notifications
 * Requirements: 6.5
 */

import { logger } from '@/lib/logger';
import { db as prisma } from '@/server/db';
import { triggerMembershipExpiryNotification } from '@/server/services/whatsapp/eventHooks';

/**
 * Check for memberships expiring in 72 hours and send notifications
 */
export async function checkMembershipExpiry() {
    try {
        logger.info('Starting membership expiry check...');

        // Calculate time window: 71-72 hours from now
        const now = new Date();
        const in72Hours = new Date(now.getTime() + 72 * 60 * 60 * 1000);
        const in71Hours = new Date(now.getTime() + 71 * 60 * 60 * 1000);

        // Find memberships expiring in this window
        const expiringMemberships = await prisma.gymSubscription.findMany({
            where: {
                currentPeriodEnd: {
                    gte: in71Hours,
                    lte: in72Hours,
                },
                status: 'ACTIVE',
            },
            include: {
                memberProfile: {
                    include: {
                        user: true,
                    }
                },
                plan: {
                    include: {
                        gym: true,
                    }
                }
            }
        });

        logger.info(`Found ${expiringMemberships.length} memberships expiring in 72 hours`);

        let successCount = 0;
        let failureCount = 0;
        let skippedCount = 0;

        // Process each expiring membership
        for (const subscription of expiringMemberships) {
            try {
                // Get phone number from user
                const phone = subscription.memberProfile.user.phone;

                if (!phone) {
                    logger.warn(`No phone number for member ${subscription.memberProfileId}, skipping notification`);
                    skippedCount++;
                    continue;
                }

                // Trigger WhatsApp notification
                const result = await triggerMembershipExpiryNotification(prisma, {
                    gymId: subscription.plan.gym.id,
                    memberId: subscription.memberProfileId,
                    expiryDate: subscription.currentPeriodEnd!,
                    recipientPhone: phone,
                });

                if (result.success) {
                    if (result.skipped) {
                        logger.debug(`Notification skipped for member ${subscription.memberProfileId}: ${result.skipReason}`);
                        skippedCount++;
                    } else {
                        logger.debug(`Notification queued for member ${subscription.memberProfileId}: ${result.messageId}`);
                        successCount++;
                    }
                } else {
                    logger.error(`Failed to queue notification for member ${subscription.memberProfileId}: ${result.error}`);
                    failureCount++;
                }
            } catch (error) {
                logger.error(`Error processing membership expiry for member ${subscription.memberProfileId}:`, error);
                failureCount++;
            }
        }

        logger.info('Membership expiry check completed', {
            total: expiringMemberships.length,
            success: successCount,
            failed: failureCount,
            skipped: skippedCount,
        });

        return {
            total: expiringMemberships.length,
            success: successCount,
            failed: failureCount,
            skipped: skippedCount,
        };
    } catch (error) {
        logger.error('Error in membership expiry check:', error);
        throw error;
    }
}
