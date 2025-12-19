/**
 * Trial Billing Visibility Service
 * 
 * Provides immediate billing visibility for platform admins during trial periods,
 * especially when they make early payments. Solves the UX issue where admins
 * make early payments but don't see billing information until trial ends.
 */

import {  InvoiceStatus, PaymentStatus, PlanScope, PrismaClient, SubscriptionStatus  } from "@/lib/prisma/generated/client";
import { logger } from "../../../lib/logger";

export interface TrialBillingInfo {
  subscription: {
    id: string;
    status: SubscriptionStatus;
    trialStatus: string | null;
    trialEndDate: Date | null;
    plan: {
      name: string;
      price: number;
      duration: number;
      trialDuration: number | null;
    };
  };
  earlyPayment: {
    made: boolean;
    payment?: {
      id: string;
      amount: number;
      finalAmount: number;
      status: PaymentStatus;
      createdAt: Date;
      providerPaymentId: string | null;
    };
    razorpaySubscription?: {
      id: string;
      status: string;
      nextBilling: Date | null;
    };
  };
  billing: {
    hasVisibleBilling: boolean;
    currentBillingCycle?: {
      startDate: Date;
      endDate: Date;
      amount: number;
      status: 'TRIAL' | 'PAID' | 'PENDING';
    };
    nextBilling?: {
      date: Date;
      amount: number;
      automatic: boolean;
    };
    invoices: Array<{
      id: string;
      number: string;
      amount: number;
      status: InvoiceStatus;
      createdAt: Date;
      paidAt: Date | null;
    }>;
  };
  adminExperience: {
    showBillingDashboard: boolean;
    showPaymentHistory: boolean;
    showUpcomingBilling: boolean;
    message: string;
    actionRequired?: string;
  };
}

export interface TrialPaymentConfirmation {
  paymentConfirmed: boolean;
  subscriptionUpdated: boolean;
  billingSetup: boolean;
  invoice: {
    generated: boolean;
    invoiceId?: string;
    emailSent: boolean;
  };
  nextBilling: {
    date: Date;
    amount: number;
    automatic: boolean;
    razorpaySubscriptionId?: string;
  };
  adminMessage: string;
}

export class TrialBillingVisibilityService {
  constructor(private prisma: PrismaClient) { }

  /**
   * Get comprehensive trial billing information for admin dashboard
   * This ensures admins can see billing info immediately after early payment
   */
  async getTrialBillingInfo(subscriptionId: string): Promise<TrialBillingInfo | null> {
    try {
      logger.info('Fetching trial billing information', { subscriptionId });

      // Get subscription with all related data
      const subscription = await this.prisma.platformSubscription.findUnique({
        where: { id: subscriptionId },
        include: {
          plan: true,
          payments: {
            where: { status: 'CAPTURED' },
            orderBy: { createdAt: 'desc' },
            take: 5
          },
          invoices: {
            orderBy: { createdAt: 'desc' },
            take: 10
          }
        }
      });

      if (!subscription) {
        logger.warn('Subscription not found for trial billing info', { subscriptionId });
        return null;
      }

      // Check if early payment was made
      const earlyPayment = subscription.payments.find(p =>
        p.status === 'CAPTURED' &&
        subscription.trialEndDate &&
        p.createdAt <= subscription.trialEndDate
      );

      // Get Razorpay subscription if it exists
      let razorpaySubscription = null;
      if (subscription.razorpaySubscriptionId) {
        // In a real implementation, you'd fetch this from Razorpay API
        // For now, we'll simulate the data based on the subscription status
        razorpaySubscription = {
          id: subscription.razorpaySubscriptionId,
          status: subscription.status === 'ACTIVE' ? 'active' : 'created',
          nextBilling: subscription.nextBillingAt
        };
      }

      // Determine current billing cycle
      const now = new Date();
      let currentBillingCycle = null;

      if (earlyPayment && subscription.trialEndDate) {
        // Early payment made - billing cycle starts from trial end
        const cycleEndDate = new Date(subscription.trialEndDate);
        cycleEndDate.setDate(cycleEndDate.getDate() + subscription.plan.duration);

        currentBillingCycle = {
          startDate: subscription.trialEndDate,
          endDate: cycleEndDate,
          amount: earlyPayment.finalAmount || earlyPayment.amount,
          status: 'PAID' as const
        };
      } else if (subscription.trialEndDate && now < subscription.trialEndDate) {
        // Still in trial
        currentBillingCycle = {
          startDate: subscription.startDate,
          endDate: subscription.trialEndDate,
          amount: 0,
          status: 'TRIAL' as const
        };
      }

      // Determine next billing info
      let nextBilling = null;
      if (earlyPayment && subscription.nextBillingAt) {
        nextBilling = {
          date: subscription.nextBillingAt,
          amount: subscription.plan.price.toNumber(),
          automatic: true
        };
      } else if (!earlyPayment && subscription.trialEndDate && now < subscription.trialEndDate) {
        // Trial active, no early payment - next billing at trial end
        nextBilling = {
          date: subscription.trialEndDate,
          amount: subscription.plan.price.toNumber(),
          automatic: false
        };
      }

      // Determine admin experience settings
      const hasEarlyPayment = !!earlyPayment;
      const isTrialActive = subscription.trialEndDate && now < subscription.trialEndDate;

      let adminMessage = '';
      let actionRequired = undefined;

      if (hasEarlyPayment && isTrialActive) {
        adminMessage = 'Your early payment has been processed! Your subscription will automatically activate when the trial ends.';
      } else if (hasEarlyPayment && !isTrialActive) {
        adminMessage = 'Your subscription is active and billing is set up automatically.';
      } else if (isTrialActive) {
        adminMessage = 'You\'re currently in your trial period. Make an early payment to secure your subscription.';
        actionRequired = 'Consider making an early payment to ensure uninterrupted service.';
      } else {
        adminMessage = 'Your subscription billing is active.';
      }

      const trialBillingInfo: TrialBillingInfo = {
        subscription: {
          id: subscription.id,
          status: subscription.status,
          trialStatus: subscription.trialStatus,
          trialEndDate: subscription.trialEndDate,
          plan: {
            name: subscription.plan.name,
            price: subscription.plan.price.toNumber(),
            duration: subscription.plan.duration,
            trialDuration: subscription.plan.trialDuration
          }
        },
        earlyPayment: {
          made: hasEarlyPayment,
          payment: earlyPayment ? {
            id: earlyPayment.id,
            amount: earlyPayment.amount,
            finalAmount: earlyPayment.finalAmount || earlyPayment.amount,
            status: earlyPayment.status,
            createdAt: earlyPayment.createdAt,
            providerPaymentId: earlyPayment.providerPaymentId
          } : undefined,
          razorpaySubscription: razorpaySubscription || undefined
        },
        billing: {
          hasVisibleBilling: hasEarlyPayment || !isTrialActive,
          currentBillingCycle: currentBillingCycle || undefined,
          nextBilling: nextBilling || undefined,
          invoices: subscription.invoices.map(invoice => ({
            id: invoice.id,
            number: invoice.invoiceNumber,
            amount: invoice.totalAmount,
            status: invoice.status,
            createdAt: invoice.createdAt,
            paidAt: invoice.status === 'PAID' ? invoice.createdAt : null
          }))
        },
        adminExperience: {
          showBillingDashboard: true, // Always show for better UX
          showPaymentHistory: hasEarlyPayment || subscription.payments.length > 0,
          showUpcomingBilling: !!nextBilling,
          message: adminMessage,
          actionRequired
        }
      };

      logger.info('Trial billing information prepared', {
        subscriptionId,
        hasEarlyPayment,
        isTrialActive,
        showBillingDashboard: trialBillingInfo.adminExperience.showBillingDashboard
      });

      return trialBillingInfo;

    } catch (error) {
      logger.error('Failed to fetch trial billing information', {
        subscriptionId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Process early payment confirmation and set up immediate billing visibility
   * Called immediately after payment verification to ensure admin sees billing info
   */
  async processEarlyPaymentConfirmation(
    subscriptionId: string,
    paymentId: string
  ): Promise<TrialPaymentConfirmation> {
    try {
      logger.info('Processing early payment confirmation', { subscriptionId, paymentId });

      // Get subscription and payment details
      const subscription = await this.prisma.platformSubscription.findUnique({
        where: { id: subscriptionId },
        include: {
          plan: true,
          adminProfile: {
            include: { user: true }
          }
        }
      });

      const payment = await this.prisma.payment.findUnique({
        where: { id: paymentId }
      });

      if (!subscription || !payment) {
        throw new Error('Subscription or payment not found');
      }

      // Step 1: Ensure payment is confirmed
      const paymentConfirmed = payment.status === 'CAPTURED';

      // Step 2: Update subscription for billing visibility
      let subscriptionUpdated = false;
      if (paymentConfirmed && !subscription.nextBillingAt) {
        // Set next billing date to ensure billing visibility
        const nextBillingDate = subscription.trialEndDate
          ? new Date(subscription.trialEndDate.getTime() + (subscription.plan.duration * 24 * 60 * 60 * 1000))
          : new Date(Date.now() + (subscription.plan.duration * 24 * 60 * 60 * 1000));

        await this.prisma.platformSubscription.update({
          where: { id: subscriptionId },
          data: {
            nextBillingAt: nextBillingDate,
            // Ensure trial status shows payment was made early
            trialStatus: 'CONVERTED'
          }
        });

        subscriptionUpdated = true;
        logger.info('Subscription updated with billing visibility', {
          subscriptionId,
          nextBillingDate
        });
      }

      // Step 3: Generate invoice immediately for admin visibility using proper service
      let invoiceGenerated = false;
      let invoiceId = undefined;
      let emailSent = false;

      try {
        // Use the proper invoice notification service for consistent invoice generation
        const { createInvoiceNotificationService } = await import('./invoiceNotificationService');
        const invoiceService = createInvoiceNotificationService(this.prisma);

        // Check if invoice already exists for this payment
        const existingInvoice = await invoiceService.getInvoiceByPaymentId(paymentId);

        if (!existingInvoice) {
          // Calculate billing period for trial early payment
          const billingPeriodStart = new Date();
          const billingPeriodEnd = new Date(billingPeriodStart);
          billingPeriodEnd.setDate(billingPeriodEnd.getDate() + subscription.plan.duration);

          // Generate invoice using the proper service
          const invoiceResult = await invoiceService.processSuccessfulPayment({
            paymentId: paymentId,
            userId: subscription.adminProfile.userId,
            planScope: PlanScope.PLATFORM,
            platformSubscriptionId: subscriptionId,
            billingPeriodStart,
            billingPeriodEnd,
            isRenewal: false, // This is a trial early payment, not a renewal
          });

          invoiceGenerated = true;
          invoiceId = invoiceResult.invoice.id;
          emailSent = invoiceResult.emailSent;

          logger.info('Invoice generated for early payment using proper service', {
            subscriptionId,
            paymentId,
            invoiceId: invoiceResult.invoice.id,
            invoiceNumber: invoiceResult.invoice.invoiceNumber,
            emailSent
          });
        } else {
          invoiceGenerated = true;
          invoiceId = existingInvoice.id;
          emailSent = existingInvoice.status !== InvoiceStatus.GENERATED;

          logger.info('Invoice already exists for early payment', {
            subscriptionId,
            paymentId,
            invoiceId: existingInvoice.id,
            invoiceNumber: existingInvoice.invoiceNumber
          });
        }

      } catch (invoiceError) {
        logger.error('Failed to generate invoice for early payment', {
          subscriptionId,
          paymentId,
          error: invoiceError instanceof Error ? invoiceError.message : 'Unknown error'
        });
        // Don't fail the entire process if invoice generation fails
        invoiceGenerated = false;
        emailSent = false;
      }

      // Step 4: Prepare next billing information
      const nextBillingDate = subscription.trialEndDate
        ? new Date(subscription.trialEndDate.getTime() + (subscription.plan.duration * 24 * 60 * 60 * 1000))
        : new Date(Date.now() + (subscription.plan.duration * 24 * 60 * 60 * 1000));

      const confirmation: TrialPaymentConfirmation = {
        paymentConfirmed,
        subscriptionUpdated,
        billingSetup: paymentConfirmed && (subscriptionUpdated || !!subscription.razorpaySubscriptionId),
        invoice: {
          generated: invoiceGenerated,
          invoiceId,
          emailSent
        },
        nextBilling: {
          date: nextBillingDate,
          amount: subscription.plan.price.toNumber(),
          automatic: !!subscription.razorpaySubscriptionId,
          razorpaySubscriptionId: subscription.razorpaySubscriptionId || undefined
        },
        adminMessage: paymentConfirmed
          ? `Payment confirmed! Your ${subscription.plan.name} subscription is secured. You can view your billing details and invoice in your dashboard immediately.`
          : 'Payment processing... Please check back shortly.'
      };

      logger.info('Early payment confirmation processed', {
        subscriptionId,
        paymentId,
        paymentConfirmed,
        subscriptionUpdated,
        billingSetup: confirmation.billingSetup
      });

      return confirmation;

    } catch (error) {
      logger.error('Failed to process early payment confirmation', {
        subscriptionId,
        paymentId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Get admin billing dashboard data - always shows information, even during trial
   */
  async getAdminBillingDashboard(adminProfileId: string): Promise<{
    subscription: TrialBillingInfo | null;
    summary: {
      currentStatus: string;
      trialStatus: string | null;
      billingActive: boolean;
      nextAction?: string;
      nextActionDate?: Date;
    };
    recentActivity: Array<{
      type: 'PAYMENT' | 'INVOICE' | 'SUBSCRIPTION';
      title: string;
      description: string;
      date: Date;
      amount?: number;
      status: string;
    }>;
  }> {
    try {
      logger.info('Fetching admin billing dashboard', { adminProfileId });

      // Get current subscription
      const subscription = await this.prisma.platformSubscription.findFirst({
        where: {
          adminProfileId,
          status: { not: 'CANCELLED' }
        },
        orderBy: { createdAt: 'desc' }
      });

      if (!subscription) {
        return {
          subscription: null,
          summary: {
            currentStatus: 'No subscription',
            trialStatus: null,
            billingActive: false
          },
          recentActivity: []
        };
      }

      // Get trial billing info
      const trialBillingInfo = await this.getTrialBillingInfo(subscription.id);

      // Prepare summary
      const now = new Date();
      const isTrialActive = subscription.trialEndDate && now < subscription.trialEndDate;
      const hasEarlyPayment = trialBillingInfo?.earlyPayment.made || false;

      const currentStatus = subscription.status;
      let nextAction = undefined;
      let nextActionDate = undefined;

      if (isTrialActive && !hasEarlyPayment) {
        nextAction = 'Make payment to secure subscription';
        nextActionDate = subscription.trialEndDate!;
      } else if (isTrialActive && hasEarlyPayment) {
        nextAction = 'Trial will convert to active subscription';
        nextActionDate = subscription.trialEndDate!;
      } else if (subscription.nextBillingAt) {
        nextAction = 'Next billing cycle';
        nextActionDate = subscription.nextBillingAt;
      }

      // Get recent activity
      const [recentPayments, recentInvoices] = await Promise.all([
        this.prisma.payment.findMany({
          where: { platformSubscriptionId: subscription.id },
          orderBy: { createdAt: 'desc' },
          take: 5
        }),
        this.prisma.invoice.findMany({
          where: { platformSubscriptionId: subscription.id },
          orderBy: { createdAt: 'desc' },
          take: 5
        })
      ]);

      const recentActivity = [
        ...recentPayments.map(payment => ({
          type: 'PAYMENT' as const,
          title: `Payment ${payment.status.toLowerCase()}`,
          description: payment.status === 'CAPTURED'
            ? 'Payment processed successfully'
            : `Payment ${payment.status.toLowerCase()}`,
          date: payment.createdAt,
          amount: payment.finalAmount || payment.amount,
          status: payment.status
        })),
        ...recentInvoices.map(invoice => ({
          type: 'INVOICE' as const,
          title: `Invoice ${invoice.invoiceNumber}`,
          description: `Invoice ${invoice.status.toLowerCase()}`,
          date: invoice.createdAt,
          amount: invoice.totalAmount,
          status: invoice.status
        })),
        {
          type: 'SUBSCRIPTION' as const,
          title: 'Subscription created',
          description: 'Platform subscription created',
          date: subscription.createdAt,
          status: subscription.status
        }
      ].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 10);

      const dashboardData = {
        subscription: trialBillingInfo,
        summary: {
          currentStatus,
          trialStatus: subscription.trialStatus,
          billingActive: hasEarlyPayment || !isTrialActive,
          nextAction,
          nextActionDate
        },
        recentActivity
      };

      logger.info('Admin billing dashboard prepared', {
        adminProfileId,
        subscriptionId: subscription.id,
        billingActive: dashboardData.summary.billingActive,
        recentActivityCount: recentActivity.length
      });

      return dashboardData;

    } catch (error) {
      logger.error('Failed to fetch admin billing dashboard', {
        adminProfileId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }
}

export const createTrialBillingVisibilityService = (prisma: PrismaClient) =>
  new TrialBillingVisibilityService(prisma);
