import {  PlanScope, PrismaClient  } from "@/lib/prisma/generated/client";
import { logger } from "../../../lib/logger";
import { getEmailNotificationService } from "../email/emailNotificationService";
import { createInvoiceNotificationService } from "./invoiceNotificationService";

export interface PaymentConfirmationData {
    paymentId: string;
    userId: string;
    amount: number;
    currency: string;
    planName: string;
    gymName?: string;
    transactionId: string;
    paymentDate: string;
    nextBillingDate?: string;
    isRenewal?: boolean;
}

export interface PaymentFailureData {
    userId: string;
    amount: number;
    currency: string;
    planName: string;
    gymName?: string;
    failureReason?: string;
    retryUrl?: string;
    gracePeriodDays?: number;
    suspensionDate?: string;
}

export class PaymentNotificationService {
    private emailService;
    private invoiceService;

    constructor(private prisma: PrismaClient) {
        this.emailService = getEmailNotificationService();
        this.invoiceService = createInvoiceNotificationService(prisma);
    }

    /**
     * Send comprehensive payment confirmation with invoice
     */
    async sendPaymentConfirmation(data: PaymentConfirmationData): Promise<{
        emailSent: boolean;
        invoiceGenerated: boolean;
        invoiceEmailSent: boolean;
    }> {
        try {
            // Get payment details
            const payment = await this.prisma.payment.findUnique({
                where: { id: data.paymentId },
                include: {
                    user: true,
                    gymSubscription: {
                        include: {
                            plan: {
                                include: {
                                    gym: true,
                                },
                            },
                        },
                    },
                    platformSubscription: {
                        include: {
                            plan: true,
                        },
                    },
                },
            });

            if (!payment || !payment.user) {
                throw new Error(`Payment or user not found: ${data.paymentId}`);
            }

            // Send payment confirmation email
            const confirmationSent = await this.emailService.sendPaymentConfirmation(data.paymentId);

            // Generate and send invoice
            let invoiceGenerated = false;
            let invoiceEmailSent = false;

            try {
                const invoiceData = {
                    paymentId: data.paymentId,
                    userId: data.userId,
                    planScope: payment.planScope,
                    gymId: payment.gymId || undefined,
                    gymSubscriptionId: payment.gymSubscriptionId || undefined,
                    platformSubscriptionId: payment.platformSubscriptionId || undefined,
                    isRenewal: data.isRenewal,
                };

                const invoiceResult = await this.invoiceService.processSuccessfulPayment(invoiceData);
                invoiceGenerated = true;
                invoiceEmailSent = invoiceResult.emailSent;

                logger.info("Payment confirmation and invoice sent", {
                    paymentId: data.paymentId,
                    userId: data.userId,
                    confirmationSent,
                    invoiceGenerated,
                    invoiceEmailSent,
                });
            } catch (invoiceError) {
                logger.error("Failed to generate invoice for payment confirmation", {
                    error: invoiceError,
                    paymentId: data.paymentId,
                });
                // Don't fail the entire process if invoice generation fails
            }

            return {
                emailSent: confirmationSent,
                invoiceGenerated,
                invoiceEmailSent,
            };
        } catch (error) {
            logger.error("Failed to send payment confirmation", { error, data });
            throw error;
        }
    }

    /**
     * Send payment failure notification
     */
    async sendPaymentFailure(data: PaymentFailureData): Promise<boolean> {
        try {
            const success = await this.emailService.sendPaymentFailureNotification({
                userId: data.userId,
                planName: data.planName,
                gymName: data.gymName,
                amount: data.amount,
                currency: data.currency,
                failureReason: data.failureReason,
                retryUrl: data.retryUrl || `${process.env.NEXTAUTH_URL}/billing/retry`,
                gracePeriodDays: data.gracePeriodDays,
                suspensionDate: data.suspensionDate,
            });

            logger.info("Payment failure notification sent", {
                userId: data.userId,
                planName: data.planName,
                success,
            });

            return success;
        } catch (error) {
            logger.error("Failed to send payment failure notification", { error, data });
            return false;
        }
    }

    /**
     * Send payment receipt email (separate from invoice)
     */
    async sendPaymentReceipt(paymentId: string): Promise<boolean> {
        try {
            const payment = await this.prisma.payment.findUnique({
                where: { id: paymentId },
                include: {
                    user: true,
                    gymSubscription: {
                        include: {
                            plan: {
                                include: {
                                    gym: true,
                                },
                            },
                        },
                    },
                    platformSubscription: {
                        include: {
                            plan: true,
                        },
                    },
                },
            });

            if (!payment || !payment.user) {
                throw new Error(`Payment or user not found: ${paymentId}`);
            }

            const isGymPayment = payment.planScope === PlanScope.GYM;
            const planName = isGymPayment
                ? payment.gymSubscription?.plan.name || 'Gym Membership'
                : payment.platformSubscription?.plan.name || 'Platform Subscription';
            const gymName = isGymPayment ? payment.gymSubscription?.plan.gym?.name : undefined;

            // Use the existing payment confirmation template for receipt
            const success = await this.emailService.sendPaymentConfirmation(paymentId);

            logger.info("Payment receipt sent", {
                paymentId,
                userId: payment.user.id,
                success,
            });

            return success;
        } catch (error) {
            logger.error("Failed to send payment receipt", { error, paymentId });
            return false;
        }
    }

    /**
     * Send subscription renewal confirmation
     */
    async sendRenewalConfirmation(data: {
        userId: string;
        planName: string;
        gymName?: string;
        amount: number;
        currency: string;
        renewalDate: string;
        nextBillingDate: string;
        invoiceNumber?: string;
        transactionId: string;
    }): Promise<boolean> {
        try {
            const success = await this.emailService.sendSubscriptionRenewalConfirmation(data);

            logger.info("Renewal confirmation sent", {
                userId: data.userId,
                planName: data.planName,
                success,
            });

            return success;
        } catch (error) {
            logger.error("Failed to send renewal confirmation", { error, data });
            return false;
        }
    }

    /**
     * Send bulk payment notifications (for batch processing)
     */
    async sendBulkPaymentNotifications(
        notifications: Array<{
            type: 'confirmation' | 'failure' | 'receipt';
            data: PaymentConfirmationData | PaymentFailureData | { paymentId: string };
        }>
    ): Promise<{
        successful: number;
        failed: number;
        results: Array<{ type: string; success: boolean; error?: string }>;
    }> {
        const results: Array<{ type: string; success: boolean; error?: string }> = [];
        let successful = 0;
        let failed = 0;

        for (const notification of notifications) {
            try {
                let success = false;

                switch (notification.type) {
                    case 'confirmation':
                        const confirmationResult = await this.sendPaymentConfirmation(
                            notification.data as PaymentConfirmationData
                        );
                        success = confirmationResult.emailSent;
                        break;

                    case 'failure':
                        success = await this.sendPaymentFailure(
                            notification.data as PaymentFailureData
                        );
                        break;

                    case 'receipt':
                        success = await this.sendPaymentReceipt(
                            (notification.data as { paymentId: string }).paymentId
                        );
                        break;
                }

                results.push({ type: notification.type, success });
                if (success) successful++;
                else failed++;
            } catch (error) {
                results.push({
                    type: notification.type,
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                });
                failed++;
            }
        }

        logger.info("Bulk payment notifications completed", {
            total: notifications.length,
            successful,
            failed,
        });

        return { successful, failed, results };
    }

    /**
     * Schedule payment reminder (for upcoming renewals)
     */
    async schedulePaymentReminder(data: {
        userId: string;
        planName: string;
        gymName?: string;
        amount: number;
        currency: string;
        dueDate: string;
        gracePeriodDays?: number;
    }): Promise<boolean> {
        try {
            // This would integrate with a job queue system in production
            // For now, we'll just log the reminder scheduling
            logger.info("Payment reminder scheduled", {
                userId: data.userId,
                planName: data.planName,
                dueDate: data.dueDate,
            });

            // In production, you would:
            // 1. Add to job queue (Bull, Agenda, etc.)
            // 2. Schedule email to be sent before due date
            // 3. Handle retry logic for failed reminders

            return true;
        } catch (error) {
            logger.error("Failed to schedule payment reminder", { error, data });
            return false;
        }
    }

    /**
     * Get notification history for user
     */
    async getNotificationHistory(
        userId: string,
        options: {
            limit?: number;
            offset?: number;
            type?: 'payment' | 'invoice' | 'reminder';
        } = {}
    ): Promise<{
        notifications: Array<{
            id: string;
            type: string;
            status: string;
            sentAt: Date;
            subject: string;
            recipient: string;
        }>;
        total: number;
    }> {
        try {
            // This would query a notifications table in production
            // For now, return mock data structure
            return {
                notifications: [],
                total: 0,
            };
        } catch (error) {
            logger.error("Failed to get notification history", { error, userId });
            throw error;
        }
    }
}

// Singleton instance
let paymentNotificationServiceInstance: PaymentNotificationService | null = null;

export const createPaymentNotificationService = (prisma: PrismaClient): PaymentNotificationService => {
    if (!paymentNotificationServiceInstance) {
        paymentNotificationServiceInstance = new PaymentNotificationService(prisma);
    }
    return paymentNotificationServiceInstance;
};
