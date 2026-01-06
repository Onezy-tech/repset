/**
 * Payment Reminder Cron Job
 * Sends payment reminders to members 7 and 3 days before their billing cycle ends
 * Runs daily to identify subscriptions requiring payment reminders
 */

import { prisma } from '@/db';
import { logger } from '@/lib/logger';
import { getEmailNotificationService } from '@/server/services/email/emailNotificationService';

interface ReminderCheckResult {
    success: boolean;
    remindersSevenDays: number;
    remindersThreeDays: number;
    errors: string[];
}

/**
 * Main function to check and send payment reminders
 */
export async function runPaymentReminderCron(): Promise<void> {
    const startTime = Date.now();
    const result: ReminderCheckResult = {
        success: true,
        remindersSevenDays: 0,
        remindersThreeDays: 0,
        errors: [],
    };

    try {
        logger.info('🔄 Starting payment reminder check...');

        const now = new Date();

        // Calculate dates for 7 and 3 days from now
        const sevenDaysFromNow = new Date(now);
        sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
        sevenDaysFromNow.setHours(0, 0, 0, 0);

        const sevenDaysFromNowEnd = new Date(sevenDaysFromNow);
        sevenDaysFromNowEnd.setHours(23, 59, 59, 999);

        const threeDaysFromNow = new Date(now);
        threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
        threeDaysFromNow.setHours(0, 0, 0, 0);

        const threeDaysFromNowEnd = new Date(threeDaysFromNow);
        threeDaysFromNowEnd.setHours(23, 59, 59, 999);

        // Find subscriptions expiring in 7 days (ACTIVE subscriptions with outstanding payment)
        const subscriptionsSevenDays = await prisma.gymSubscription.findMany({
            where: {
                status: 'ACTIVE',
                currentPeriodEnd: {
                    gte: sevenDaysFromNow,
                    lte: sevenDaysFromNowEnd,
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
                payments: {
                    where: {
                        status: 'CAPTURED',
                    },
                },
            },
        });

        // Find subscriptions expiring in 3 days (ACTIVE subscriptions with outstanding payment)
        const subscriptionsThreeDays = await prisma.gymSubscription.findMany({
            where: {
                status: 'ACTIVE',
                currentPeriodEnd: {
                    gte: threeDaysFromNow,
                    lte: threeDaysFromNowEnd,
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
                payments: {
                    where: {
                        status: 'CAPTURED',
                    },
                },
            },
        });

        if (subscriptionsSevenDays.length === 0 && subscriptionsThreeDays.length === 0) {
            logger.info('✅ No payment reminders needed');
            return;
        }

        logger.info(
            `📋 Found ${subscriptionsSevenDays.length} subscriptions for 7-day reminder and ${subscriptionsThreeDays.length} for 3-day reminder`
        );

        const emailService = getEmailNotificationService();

        // Process 7-day reminders
        for (const subscription of subscriptionsSevenDays) {
            try {
                // Calculate if payment is needed (check outstanding amount)
                const totalPaid = subscription.payments.reduce((sum, payment) => {
                    return sum + (payment.finalAmount ?? payment.amount);
                }, 0);

                const outstandingAmount = Math.max(0, subscription.plan.price - totalPaid);

                // Only send reminder if there's outstanding payment
                if (outstandingAmount > 0) {
                    const reminderSent = await emailService.sendPaymentReminder(subscription.id);

                    if (reminderSent) {
                        result.remindersSevenDays++;
                        logger.info(
                            `✅ Sent 7-day payment reminder for subscription ${subscription.id} (${subscription.memberProfile.user.name} at ${subscription.plan.gym.name})`
                        );
                    } else {
                        logger.warn(
                            `Failed to send 7-day payment reminder for subscription ${subscription.id}`
                        );
                    }
                }
            } catch (error) {
                logger.error(`❌ Failed to process 7-day reminder for subscription ${subscription.id}:`, error);
                result.errors.push(
                    `7-day reminder failed for ${subscription.id}: ${error instanceof Error ? error.message : String(error)}`
                );
                result.success = false;
            }
        }

        // Process 3-day reminders
        for (const subscription of subscriptionsThreeDays) {
            try {
                // Calculate if payment is needed (check outstanding amount)
                const totalPaid = subscription.payments.reduce((sum, payment) => {
                    return sum + (payment.finalAmount ?? payment.amount);
                }, 0);

                const outstandingAmount = Math.max(0, subscription.plan.price - totalPaid);

                // Only send reminder if there's outstanding payment
                if (outstandingAmount > 0) {
                    const reminderSent = await emailService.sendPaymentReminder(subscription.id);

                    if (reminderSent) {
                        result.remindersThreeDays++;
                        logger.info(
                            `✅ Sent 3-day payment reminder for subscription ${subscription.id} (${subscription.memberProfile.user.name} at ${subscription.plan.gym.name})`
                        );
                    } else {
                        logger.warn(
                            `Failed to send 3-day payment reminder for subscription ${subscription.id}`
                        );
                    }
                }
            } catch (error) {
                logger.error(`❌ Failed to process 3-day reminder for subscription ${subscription.id}:`, error);
                result.errors.push(
                    `3-day reminder failed for ${subscription.id}: ${error instanceof Error ? error.message : String(error)}`
                );
                result.success = false;
            }
        }

        const duration = Date.now() - startTime;
        logger.info(
            `✅ Payment reminder check completed in ${duration}ms: ${result.remindersSevenDays} 7-day reminders, ${result.remindersThreeDays} 3-day reminders, ${result.errors.length} errors`
        );
    } catch (error) {
        const duration = Date.now() - startTime;
        logger.error(`❌ Payment reminder check failed after ${duration}ms:`, error);
        result.success = false;
        result.errors.push(error instanceof Error ? error.message : String(error));
    }
}
