import {  PaymentStatus, PlanScope, PrismaClient  } from "@/lib/prisma/generated/client";
import { logger } from "../../../lib/logger";
import { getEmailNotificationService } from "../email/emailNotificationService";
import { InvoiceWithDetails, createInvoiceService } from "./invoiceService";

export interface InvoiceNotificationData {
    paymentId: string;
    userId: string;
    gymId?: string;
    planScope: PlanScope;
    gymSubscriptionId?: string;
    platformSubscriptionId?: string;
    billingPeriodStart?: Date;
    billingPeriodEnd?: Date;
    isRenewal?: boolean;
    nextBillingDate?: Date;
}

export class InvoiceNotificationService {
    private invoiceService;
    private emailService;

    constructor(private prisma: PrismaClient) {
        this.invoiceService = createInvoiceService(prisma);
        this.emailService = getEmailNotificationService();
    }

    /**
     * Process successful payment and generate invoice with email notification
     * This is the main method called when a payment is captured
     */
    async processSuccessfulPayment(data: InvoiceNotificationData): Promise<{
        invoice: InvoiceWithDetails;
        emailSent: boolean;
    }> {
        try {
            // Verify payment exists and is captured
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

            if (!payment) {
                throw new Error(`Payment not found: ${data.paymentId}`);
            }

            if (payment.status !== PaymentStatus.CAPTURED) {
                throw new Error(`Payment not captured: ${data.paymentId}, status: ${payment.status}`);
            }

            // Check if invoice already exists
            const existingInvoice = await this.invoiceService.getInvoiceByPaymentId(data.paymentId);
            if (existingInvoice) {
                logger.info("Invoice already exists for payment", {
                    paymentId: data.paymentId,
                    invoiceId: existingInvoice.id,
                    invoiceNumber: existingInvoice.invoiceNumber,
                    currentStatus: existingInvoice.status,
                });

                // Try to send email if not already sent (status is GENERATED)
                let emailSent = existingInvoice.status !== 'GENERATED';

                if (!emailSent) {
                    try {
                        emailSent = await this.emailService.sendInvoiceEmail(existingInvoice.id);
                        logger.info("Email sent for existing invoice", {
                            invoiceId: existingInvoice.id,
                            emailSent,
                        });
                    } catch (emailError) {
                        logger.error("Failed to send email for existing invoice", {
                            error: emailError,
                            invoiceId: existingInvoice.id,
                        });
                        emailSent = false;
                    }
                }

                return {
                    invoice: existingInvoice,
                    emailSent,
                };
            }

            // Generate description based on subscription type and renewal status
            let description: string;
            if (data.isRenewal) {
                if (data.planScope === PlanScope.PLATFORM && payment.platformSubscription) {
                    description = `Platform Subscription Renewal - ${payment.platformSubscription.plan.name}`;
                } else if (data.planScope === PlanScope.GYM && payment.gymSubscription) {
                    description = `Gym Membership Renewal - ${payment.gymSubscription.plan.name} at ${payment.gymSubscription.plan.gym.name}`;
                } else {
                    description = "Subscription Renewal";
                }
            } else {
                if (data.planScope === PlanScope.PLATFORM && payment.platformSubscription) {
                    description = `Platform Subscription - ${payment.platformSubscription.plan.name}`;
                } else if (data.planScope === PlanScope.GYM && payment.gymSubscription) {
                    description = `Gym Membership - ${payment.gymSubscription.plan.name} at ${payment.gymSubscription.plan.gym.name}`;
                } else {
                    description = "Subscription Payment";
                }
            }

            // Create invoice
            const invoice = await this.invoiceService.createInvoice({
                paymentId: data.paymentId,
                userId: data.userId,
                gymId: data.gymId,
                planScope: data.planScope,
                gymSubscriptionId: data.gymSubscriptionId,
                platformSubscriptionId: data.platformSubscriptionId,
                description,
                billingPeriodStart: data.billingPeriodStart,
                billingPeriodEnd: data.billingPeriodEnd,
            });

            // Send invoice email
            const emailSent = await this.emailService.sendInvoiceEmail(invoice.id);

            // If this is a renewal, also send renewal confirmation
            if (data.isRenewal && data.nextBillingDate) {
                const isGymPayment = data.planScope === PlanScope.GYM;
                const planName = isGymPayment
                    ? payment.gymSubscription?.plan.name || 'Gym Membership'
                    : payment.platformSubscription?.plan.name || 'Platform Subscription';
                const gymName = isGymPayment ? payment.gymSubscription?.plan.gym.name : undefined;

                await this.emailService.sendSubscriptionRenewalConfirmation({
                    userId: data.userId,
                    planName,
                    gymName,
                    amount: payment.amount,
                    currency: payment.currency,
                    renewalDate: payment.createdAt.toISOString(),
                    nextBillingDate: data.nextBillingDate.toISOString(),
                    invoiceNumber: invoice.invoiceNumber,
                    transactionId: payment.providerPaymentId || payment.providerOrderId,
                });
            }

            logger.info("Invoice generated and notification sent", {
                invoiceId: invoice.id,
                invoiceNumber: invoice.invoiceNumber,
                paymentId: data.paymentId,
                emailSent,
                isRenewal: data.isRenewal,
            });

            return {
                invoice,
                emailSent,
            };
        } catch (error) {
            logger.error("Failed to process successful payment for invoice", { error, data });
            throw error;
        }
    }

    /**
     * Send payment failure notification
     */
    async sendPaymentFailureNotification(data: {
        userId: string;
        planName: string;
        gymName?: string;
        amount: number;
        currency: string;
        failureReason?: string;
        gracePeriodDays?: number;
        suspensionDate?: Date;
    }): Promise<boolean> {
        try {
            const retryUrl = `${process.env.NEXTAUTH_URL}/billing/retry`;

            const success = await this.emailService.sendPaymentFailureNotification({
                userId: data.userId,
                planName: data.planName,
                gymName: data.gymName,
                amount: data.amount,
                currency: data.currency,
                failureReason: data.failureReason,
                retryUrl,
                gracePeriodDays: data.gracePeriodDays,
                suspensionDate: data.suspensionDate?.toISOString(),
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
     * Get user's invoice history with pagination
     */
    async getUserInvoiceHistory(
        userId: string,
        options: {
            limit?: number;
            offset?: number;
            planScope?: PlanScope;
        } = {}
    ) {
        return this.invoiceService.getUserInvoices(userId, options);
    }

    /**
     * Get gym's invoice history (for gym admins)
     */
    async getGymInvoiceHistory(
        gymId: string,
        options: {
            limit?: number;
            offset?: number;
        } = {}
    ) {
        return this.invoiceService.getGymInvoices(gymId, options);
    }

    /**
     * Get invoice details by ID
     */
    async getInvoiceDetails(invoiceId: string): Promise<InvoiceWithDetails | null> {
        return this.invoiceService.getInvoiceById(invoiceId);
    }

    /**
     * Get invoice details by payment ID
     */
    async getInvoiceByPaymentId(paymentId: string): Promise<InvoiceWithDetails | null> {
        return this.invoiceService.getInvoiceByPaymentId(paymentId);
    }

    /**
     * Resend invoice email
     */
    async resendInvoiceEmail(invoiceId: string): Promise<boolean> {
        try {
            const invoice = await this.invoiceService.getInvoiceById(invoiceId);
            if (!invoice) {
                throw new Error(`Invoice not found: ${invoiceId}`);
            }

            const success = await this.emailService.sendInvoiceEmail(invoiceId);

            logger.info("Invoice email resent", {
                invoiceId,
                invoiceNumber: invoice.invoiceNumber,
                success,
            });

            return success;
        } catch (error) {
            logger.error("Failed to resend invoice email", { error, invoiceId });
            return false;
        }
    }

    /**
     * Generate and send invoice for existing payment (manual trigger)
     */
    async generateInvoiceForPayment(paymentId: string): Promise<{
        invoice: InvoiceWithDetails;
        emailSent: boolean;
    }> {
        try {
            // Get payment details
            const payment = await this.prisma.payment.findUnique({
                where: { id: paymentId },
                include: {
                    user: true,
                    gymSubscription: true,
                    platformSubscription: true,
                },
            });

            if (!payment) {
                throw new Error(`Payment not found: ${paymentId}`);
            }

            if (!payment.user) {
                throw new Error(`Payment has no associated user: ${paymentId}`);
            }

            // Determine subscription details
            const data: InvoiceNotificationData = {
                paymentId,
                userId: payment.user.id,
                planScope: payment.planScope,
                gymId: payment.gymId || undefined,
                gymSubscriptionId: payment.gymSubscriptionId || undefined,
                platformSubscriptionId: payment.platformSubscriptionId || undefined,
            };

            return this.processSuccessfulPayment(data);
        } catch (error) {
            logger.error("Failed to generate invoice for payment", { error, paymentId });
            throw error;
        }
    }
}

// Singleton instance
let invoiceNotificationServiceInstance: InvoiceNotificationService | null = null;

export const createInvoiceNotificationService = (prisma: PrismaClient): InvoiceNotificationService => {
    if (!invoiceNotificationServiceInstance) {
        invoiceNotificationServiceInstance = new InvoiceNotificationService(prisma);
    }
    return invoiceNotificationServiceInstance;
};
