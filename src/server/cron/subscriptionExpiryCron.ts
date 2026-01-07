/**
 * Subscription Expiry Cron Job
 * Automatically checks for expired subscriptions and updates their status
 * Runs daily to identify subscriptions with currentPeriodEnd before current date
 */

import { prisma } from '@/db';
import { logger } from '@/lib/logger';
import { getEmailNotificationService } from '@/server/services/email/emailNotificationService';

interface ExpiryCheckResult {
    success: boolean;
    expiredCount: number;
    notifiedCount: number;
    errors: string[];
}

/**
 * Main function to check and process expired subscriptions
 */
export async function runSubscriptionExpiryCron(): Promise<void> {
    const startTime = Date.now();
    const result: ExpiryCheckResult = {
        success: true,
        expiredCount: 0,
        notifiedCount: 0,
        errors: [],
    };

    try {
        logger.info('🔄 Starting subscription expiry check...');

        // Find all ACTIVE subscriptions with currentPeriodEnd before current date
        const now = new Date();
        const expiredSubscriptions = await prisma.gymSubscription.findMany({
            where: {
                status: 'ACTIVE',
                currentPeriodEnd: {
                    lt: now,
                },
            },
            include: {
                memberProfile: {
                    include: {
                        user: true,
                    },
                },
                plan: {
                    include: {
                        gym: true,
                    },
                },
            },
        });

        if (expiredSubscriptions.length === 0) {
            logger.info('✅ No expired subscriptions found');
            return;
        }

        logger.info(`📋 Found ${expiredSubscriptions.length} expired subscriptions to process`);

        // Process each expired subscription
        for (const subscription of expiredSubscriptions) {
            try {
                // Update subscription status to EXPIRED
                await prisma.gymSubscription.update({
                    where: { id: subscription.id },
                    data: {
                        status: 'EXPIRED',
                        lastStatusChange: now,
                    },
                });

                // Create audit log entry (if we have a system user)
                // Note: In a production system, you should create a dedicated system user
                // For now, we'll skip audit log creation for automated processes
                // This can be enhanced by creating a SYSTEM user in the database
                try {
                    // Try to find or create a system user for audit logging
                    const systemUser = await prisma.user.findFirst({
                        where: {
                            email: 'system@repset.internal',
                        },
                    });

                    if (systemUser) {
                        await prisma.subscriptionAuditLog.create({
                            data: {
                                subscriptionId: subscription.id,
                                action: 'STATUS_CHANGED',
                                oldValue: { status: 'ACTIVE' },
                                newValue: { status: 'EXPIRED' },
                                reason: 'Automatic expiration - period ended',
                                performedBy: systemUser.id,
                            },
                        });
                    } else {
                        logger.warn(
                            `No system user found for audit logging. Subscription ${subscription.id} status changed without audit log.`
                        );
                    }
                } catch (auditError) {
                    // Log audit creation failure but don't fail the entire operation
                    logger.warn(
                        `Failed to create audit log for subscription ${subscription.id}:`,
                        auditError instanceof Error ? auditError : new Error(String(auditError))
                    );
                }

                result.expiredCount++;

                // Send notification to member
                try {
                    const emailService = getEmailNotificationService();
                    const notificationSent = await emailService.sendSubscriptionExpiryReminder(
                        subscription.id,
                        'gym'
                    );

                    if (notificationSent) {
                        result.notifiedCount++;
                    } else {
                        logger.warn(`Failed to send expiry notification for subscription ${subscription.id}`);
                    }
                } catch (notificationError) {
                    logger.error(
                        `Error sending notification for subscription ${subscription.id}:`,
                        notificationError
                    );
                    result.errors.push(
                        `Notification failed for ${subscription.id}: ${notificationError instanceof Error ? notificationError.message : String(notificationError)}`
                    );
                }

                logger.info(
                    `✅ Expired subscription ${subscription.id} for member ${subscription.memberProfile.user.name} at gym ${subscription.plan.gym.name}`
                );
            } catch (error) {
                logger.error(`❌ Failed to process subscription ${subscription.id}:`, error);
                result.errors.push(
                    `Failed to process ${subscription.id}: ${error instanceof Error ? error.message : String(error)}`
                );
                result.success = false;
            }
        }

        const duration = Date.now() - startTime;
        logger.info(
            `✅ Subscription expiry check completed in ${duration}ms: ${result.expiredCount} expired, ${result.notifiedCount} notified, ${result.errors.length} errors`
        );
    } catch (error) {
        const duration = Date.now() - startTime;
        logger.error(`❌ Subscription expiry check failed after ${duration}ms:`, error);
        result.success = false;
        result.errors.push(error instanceof Error ? error.message : String(error));
    }
}
