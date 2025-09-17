import {
    GymStatus,
    PrismaClient,
    SubscriptionStatus,
    TrialStatus,
} from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { getEmailNotificationService } from "../email/emailNotificationService";
import { createGymStatusManagementService } from "./gymStatusManagementService";

export interface CreateTrialSubscriptionInput {
    planId: string;
    adminProfileId: string;
}

export interface TrialSubscriptionResult {
    id: string;
    planId: string;
    adminProfileId: string;
    startDate: Date;
    trialEndDate: Date;
    status: SubscriptionStatus;
    trialStatus: TrialStatus;
    plan: {
        id: string;
        name: string;
        trialDuration: number;
        price: string;
    };
}

export interface TrialExpiryCheckResult {
    processedSubscriptions: number;
    expiredTrials: number;
    expiringTrials: number;
    notificationsSent: number;
    errors: string[];
}

export class TrialManagementService {
    private prisma: PrismaClient;
    private emailService;

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
        this.emailService = getEmailNotificationService();
    }

    /**
     * Create a new trial subscription for an admin
     */
    async createTrialSubscription(
        input: CreateTrialSubscriptionInput
    ): Promise<TrialSubscriptionResult> {
        // Check if admin already has an active subscription
        const existingSubscription = await this.prisma.platformSubscription.findUnique({
            where: { adminProfileId: input.adminProfileId },
            include: { plan: true },
        });

        if (
            existingSubscription &&
            (existingSubscription.status === SubscriptionStatus.ACTIVE ||
                existingSubscription.trialStatus === TrialStatus.ACTIVE)
        ) {
            throw new TRPCError({
                code: "CONFLICT",
                message: "Admin already has an active subscription or trial",
            });
        }

        // Get the plan details
        const plan = await this.prisma.platformPlan.findUnique({
            where: { id: input.planId },
        });

        if (!plan) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Platform plan not found",
            });
        }

        if (plan.trialDuration <= 0) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Selected plan does not offer a trial period",
            });
        }

        const startDate = new Date();
        const trialEndDate = new Date(startDate);
        trialEndDate.setDate(trialEndDate.getDate() + plan.trialDuration);

        // Create or update the subscription
        const subscription = existingSubscription
            ? await this.prisma.platformSubscription.update({
                where: { id: existingSubscription.id },
                data: {
                    planId: input.planId,
                    startDate,
                    trialEndDate,
                    status: SubscriptionStatus.INACTIVE, // Will be activated when trial starts
                    trialStatus: TrialStatus.ACTIVE,
                },
                include: { plan: true },
            })
            : await this.prisma.platformSubscription.create({
                data: {
                    planId: input.planId,
                    adminProfileId: input.adminProfileId,
                    startDate,
                    trialEndDate,
                    status: SubscriptionStatus.INACTIVE,
                    trialStatus: TrialStatus.ACTIVE,
                },
                include: { plan: true },
            });

        // Update gym status to ON_TRIAL using gym status management service
        const gymStatusService = createGymStatusManagementService(this.prisma);
        await gymStatusService.updateGymStatusForAdmin({
            adminProfileId: input.adminProfileId,
            newStatus: GymStatus.ON_TRIAL,
            reason: "Trial subscription started",
            subscriptionId: subscription.id,
        });

        // Assert that trialEndDate is not null since we just created it
        if (!subscription.trialEndDate) {
            throw new Error("Trial end date should not be null for a newly created trial subscription");
        }

        return {
            ...subscription,
            trialEndDate: subscription.trialEndDate, // Explicitly assert non-null
            plan: {
                ...subscription.plan,
                price: subscription.plan.price.toNumber().toString(),
            },
        };
    }

    /**
     * Check for trial expiry and send notifications
     */
    async checkTrialExpiry(): Promise<TrialExpiryCheckResult> {
        const result: TrialExpiryCheckResult = {
            processedSubscriptions: 0,
            expiredTrials: 0,
            expiringTrials: 0,
            notificationsSent: 0,
            errors: [],
        };

        try {
            const now = new Date();
            const threeDaysFromNow = new Date(now);
            threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

            // Find all active trials
            const activeTrials = await this.prisma.platformSubscription.findMany({
                where: {
                    trialStatus: {
                        in: [TrialStatus.ACTIVE, TrialStatus.EXPIRING_SOON],
                    },
                    trialEndDate: {
                        not: null,
                    },
                },
                include: {
                    plan: true,
                    adminProfile: {
                        include: {
                            user: true,
                        },
                    },
                },
            });

            result.processedSubscriptions = activeTrials.length;

            for (const subscription of activeTrials) {
                try {
                    if (!subscription.trialEndDate) continue;

                    const trialEndDate = subscription.trialEndDate;
                    const isExpired = trialEndDate <= now;
                    const isExpiringSoon = trialEndDate <= threeDaysFromNow && trialEndDate > now;

                    if (isExpired) {
                        await this.handleTrialExpiry(subscription.id);
                        result.expiredTrials++;
                    } else if (isExpiringSoon && subscription.trialStatus === TrialStatus.ACTIVE) {
                        await this.handleTrialExpiringSoon(subscription.id);
                        result.expiringTrials++;
                        result.notificationsSent++;
                    }
                } catch (error) {
                    const errorMessage = `Failed to process trial for subscription ${subscription.id}: ${error instanceof Error ? error.message : "Unknown error"
                        }`;
                    result.errors.push(errorMessage);
                    console.error(errorMessage, error);
                }
            }
        } catch (error) {
            const errorMessage = `Failed to check trial expiry: ${error instanceof Error ? error.message : "Unknown error"
                }`;
            result.errors.push(errorMessage);
            console.error(errorMessage, error);
        }

        return result;
    }

    /**
     * Handle trial expiry - attempt to charge and update status
     */
    private async handleTrialExpiry(subscriptionId: string): Promise<void> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { id: subscriptionId },
            include: {
                plan: true,
                adminProfile: {
                    include: {
                        user: true,
                    },
                },
            },
        });

        if (!subscription) {
            throw new Error(`Subscription ${subscriptionId} not found`);
        }

        // Update trial status to expired
        await this.prisma.platformSubscription.update({
            where: { id: subscriptionId },
            data: {
                trialStatus: TrialStatus.EXPIRED,
            },
        });

        // Update gym status to EXPIRED since trial ended without payment
        const gymStatusService = createGymStatusManagementService(this.prisma);
        await gymStatusService.updateGymStatusForAdmin({
            adminProfileId: subscription.adminProfileId,
            newStatus: GymStatus.EXPIRED,
            reason: "Trial period expired without payment",
            subscriptionId: subscription.id,
        });

        // Send trial expired notification
        await this.sendTrialExpiredNotification(subscription);
    }

    /**
     * Handle trial expiring soon - send notification
     */
    private async handleTrialExpiringSoon(subscriptionId: string): Promise<void> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { id: subscriptionId },
            include: {
                plan: true,
                adminProfile: {
                    include: {
                        user: true,
                    },
                },
            },
        });

        if (!subscription) {
            throw new Error(`Subscription ${subscriptionId} not found`);
        }

        // Update trial status to expiring soon
        await this.prisma.platformSubscription.update({
            where: { id: subscriptionId },
            data: {
                trialStatus: TrialStatus.EXPIRING_SOON,
            },
        });

        // Send expiring soon notification
        await this.sendTrialExpiringSoonNotification(subscription);
    }

    /**
     * Activate subscription after successful payment during trial
     */
    async activateTrialSubscription(
        subscriptionId: string,
        razorpaySubscriptionId?: string
    ): Promise<void> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { id: subscriptionId },
            include: { plan: true },
        });

        if (!subscription) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Subscription not found",
            });
        }

        const now = new Date();
        const currentPeriodEnd = new Date(now);
        currentPeriodEnd.setDate(currentPeriodEnd.getDate() + subscription.plan.duration);

        // Update subscription to active
        await this.prisma.platformSubscription.update({
            where: { id: subscriptionId },
            data: {
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                currentPeriodEnd,
                nextBillingAt: currentPeriodEnd,
                razorpaySubscriptionId,
            },
        });

        // Update gym status to ACTIVE using gym status management service
        const gymStatusService = createGymStatusManagementService(this.prisma);
        await gymStatusService.updateGymStatusForAdmin({
            adminProfileId: subscription.adminProfileId,
            newStatus: GymStatus.ACTIVE,
            reason: "Trial converted to active subscription",
            subscriptionId: subscription.id,
        });
    }



    /**
     * Send trial expiring soon notification
     */
    private async sendTrialExpiringSoonNotification(subscription: any): Promise<void> {
        if (!subscription.trialEndDate || !subscription.adminProfile?.user) return;

        const daysRemaining = Math.ceil(
            (subscription.trialEndDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
        );

        try {
            await this.emailService.sendRawEmail({
                to: subscription.adminProfile.user.email,
                subject: `Your ${subscription.plan.name} trial expires in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}`,
                html: this.generateTrialExpiringSoonEmailHtml({
                    userName: subscription.adminProfile.user.name || 'User',
                    planName: subscription.plan.name,
                    daysRemaining,
                    trialEndDate: subscription.trialEndDate.toLocaleDateString(),
                    upgradeUrl: `${process.env.NEXTAUTH_URL}/billing/upgrade`,
                }),
                text: `Hi ${subscription.adminProfile.user.name || 'User'},\n\nYour ${subscription.plan.name} trial expires in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} on ${subscription.trialEndDate.toLocaleDateString()}.\n\nUpgrade now to continue accessing premium features: ${process.env.NEXTAUTH_URL}/billing/upgrade`,
            });
        } catch (error) {
            console.error('Failed to send trial expiring soon notification:', error);
            throw error;
        }
    }

    /**
     * Send trial expired notification
     */
    private async sendTrialExpiredNotification(subscription: any): Promise<void> {
        if (!subscription.adminProfile?.user) return;

        try {
            await this.emailService.sendRawEmail({
                to: subscription.adminProfile.user.email,
                subject: `Your ${subscription.plan.name} trial has expired`,
                html: this.generateTrialExpiredEmailHtml({
                    userName: subscription.adminProfile.user.name || 'User',
                    planName: subscription.plan.name,
                    upgradeUrl: `${process.env.NEXTAUTH_URL}/billing/upgrade`,
                }),
                text: `Hi ${subscription.adminProfile.user.name || 'User'},\n\nYour ${subscription.plan.name} trial has expired. Your gym status has been updated to reflect this change.\n\nUpgrade now to reactivate your subscription: ${process.env.NEXTAUTH_URL}/billing/upgrade`,
            });
        } catch (error) {
            console.error('Failed to send trial expired notification:', error);
            throw error;
        }
    }

    /**
     * Generate HTML for trial expiring soon email
     */
    private generateTrialExpiringSoonEmailHtml(data: {
        userName: string;
        planName: string;
        daysRemaining: number;
        trialEndDate: string;
        upgradeUrl: string;
    }): string {
        return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Trial Expiring Soon</h2>
        <p>Hi ${data.userName},</p>
        <p>Your <strong>${data.planName}</strong> trial expires in <strong>${data.daysRemaining} day${data.daysRemaining === 1 ? '' : 's'}</strong> on ${data.trialEndDate}.</p>
        <p>To continue accessing premium features and keep your gym active, please upgrade your subscription.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${data.upgradeUrl}" style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Upgrade Now</a>
        </div>
        <p>If you have any questions, please contact our support team.</p>
        <p>Best regards,<br>The Repset Team</p>
      </div>
    `;
    }

    /**
     * Generate HTML for trial expired email
     */
    private generateTrialExpiredEmailHtml(data: {
        userName: string;
        planName: string;
        upgradeUrl: string;
    }): string {
        return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Trial Expired</h2>
        <p>Hi ${data.userName},</p>
        <p>Your <strong>${data.planName}</strong> trial has expired. Your gym status has been updated to reflect this change.</p>
        <p>To reactivate your subscription and restore full access to premium features, please upgrade now.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${data.upgradeUrl}" style="background-color: #dc3545; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Upgrade Now</a>
        </div>
        <p>If you have any questions, please contact our support team.</p>
        <p>Best regards,<br>The Repset Team</p>
      </div>
    `;
    }

    /**
     * Get trial status for an admin
     */
    async getTrialStatus(adminProfileId: string): Promise<{
        hasActiveTrial: boolean;
        trialEndDate?: Date;
        daysRemaining?: number;
        trialStatus?: TrialStatus;
        planName?: string;
    }> {
        const subscription = await this.prisma.platformSubscription.findUnique({
            where: { adminProfileId },
            include: { plan: true },
        });

        if (!subscription || !subscription.trialEndDate) {
            return { hasActiveTrial: false };
        }

        const now = new Date();
        const daysRemaining = Math.ceil(
            (subscription.trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );

        return {
            hasActiveTrial: subscription.trialStatus === TrialStatus.ACTIVE || subscription.trialStatus === TrialStatus.EXPIRING_SOON,
            trialEndDate: subscription.trialEndDate,
            daysRemaining: Math.max(0, daysRemaining),
            trialStatus: subscription.trialStatus,
            planName: subscription.plan.name,
        };
    }
}

// Factory function to create service instance
export function createTrialManagementService(prisma: PrismaClient): TrialManagementService {
    return new TrialManagementService(prisma);
}