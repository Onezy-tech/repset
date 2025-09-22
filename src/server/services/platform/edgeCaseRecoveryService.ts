/**
 * Edge Case Recovery Service
 * Handles edge cases and recovery scenarios for payment processing
 * Requirements: 10.1, 10.2, 10.3, 10.4 - Edge case handling and recovery
 */

import { logger } from "@/lib/logger";
import { prisma } from "../../../db";
import { razorpayService, type RazorpayOrder } from "../../../lib/services/razorpay";
import { DEFAULT_RETRY_OPTIONS, withRetry } from "../../../lib/utils/retry";
import { backupPaymentVerificationService } from "./backupPaymentVerificationService";

export interface BrowserClosureContext {
    userId: string;
    sessionId: string;
    paymentId?: string;
    orderId?: string;
    subscriptionId?: string;
    timestamp: Date;
    userAgent?: string;
    ipAddress?: string;
}

export interface SubscriptionActivationContext {
    platformSubscriptionId: string;
    razorpaySubscriptionId?: string;
    paymentId?: string;
    attemptCount: number;
    lastError?: string;
    maxAttempts: number;
}

export interface RazorpayOrderApiResponse {
    success: boolean;
    order?: any;
}

export interface DataConsistencyIssue {
    type: 'payment_mismatch' | 'subscription_status_mismatch' | 'webhook_missing' | 'duplicate_payment';
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    affectedRecords: string[];
    suggestedFix: string;
    autoFixable: boolean;
}

export interface ReconciliationResult {
    success: boolean;
    issuesFound: number;
    issuesFixed: number;
    criticalIssues: DataConsistencyIssue[];
    summary: string;
}

/**
 * Edge Case Recovery Service Class
 * Handles various edge cases and recovery scenarios in payment processing
 */
export class EdgeCaseRecoveryService {
    private readonly BROWSER_CLOSURE_TIMEOUT_MS = 300000; // 5 minutes
    private readonly SUBSCRIPTION_RETRY_MAX_ATTEMPTS = 5;
    private readonly RECONCILIATION_BATCH_SIZE = 100;

    // ============================================================================
    // BROWSER CLOSURE HANDLING (Requirement 10.2)
    // ============================================================================

    /**
     * Handle browser closure during payment processing
     * Detects incomplete payments and attempts recovery
     */
    async handleBrowserClosure(context: BrowserClosureContext): Promise<void> {
        try {
            logger.info("Handling browser closure during payment", {
                userId: context.userId,
                sessionId: context.sessionId,
                paymentId: context.paymentId,
                orderId: context.orderId
            });

            // Check if payment was completed despite browser closure
            if (context.paymentId) {
                const paymentStatus = await this.checkPaymentCompletionStatus(context.paymentId);

                if (paymentStatus.isCompleted) {
                    logger.info("Payment completed despite browser closure", {
                        paymentId: context.paymentId,
                        status: paymentStatus.status
                    });

                    // Process the completed payment
                    await this.processCompletedPaymentAfterClosure(context, paymentStatus);
                    return;
                }
            }

            // Check for pending orders that might need cleanup
            if (context.orderId) {
                await this.handlePendingOrderAfterClosure(context);
            }

            // Check for incomplete subscription activations
            if (context.subscriptionId) {
                await this.handleIncompleteSubscriptionAfterClosure(context);
            }

            // Log browser closure event for analytics
            await this.logBrowserClosureEvent(context);

        } catch (error) {
            logger.error("Failed to handle browser closure", {
                error: error instanceof Error ? error.message : error,
                userId: context.userId,
                sessionId: context.sessionId
            });
        }
    }

    /**
     * Check if payment was completed despite browser closure
     */
    private async checkPaymentCompletionStatus(paymentId: string): Promise<{
        isCompleted: boolean;
        status: string;
        payment?: any;
    }> {
        try {
            // First check local database
            const localPayment = await prisma.payment.findFirst({
                where: {
                    OR: [
                        { providerPaymentId: paymentId },
                        { gatewayTransactionId: paymentId }
                    ]
                }
            });

            if (localPayment && localPayment.status === 'CAPTURED') {
                return {
                    isCompleted: true,
                    status: localPayment.status,
                    payment: localPayment
                };
            }

            // Check with Razorpay API
            const razorpayResult = await razorpayService.getPayment(paymentId);

            if (razorpayResult.success && razorpayResult.payment) {
                const isCompleted = razorpayResult.payment.status === 'captured';

                return {
                    isCompleted,
                    status: razorpayResult.payment.status,
                    payment: razorpayResult.payment
                };
            }

            return {
                isCompleted: false,
                status: 'unknown'
            };

        } catch (error) {
            logger.error("Failed to check payment completion status", {
                error: error instanceof Error ? error.message : error,
                paymentId
            });

            return {
                isCompleted: false,
                status: 'error'
            };
        }
    }

    /**
     * Process completed payment after browser closure
     */
    private async processCompletedPaymentAfterClosure(
        context: BrowserClosureContext,
        paymentStatus: any
    ): Promise<void> {
        try {
            logger.info("Processing completed payment after browser closure", {
                paymentId: context.paymentId,
                userId: context.userId
            });

            // Use backup payment verification service
            if (context.paymentId && paymentStatus.payment) {
                const verificationContext = {
                    paymentId: context.paymentId,
                    orderId: context.orderId || undefined,
                    subscriptionId: context.subscriptionId || undefined,
                    expectedAmount: paymentStatus.payment.amount / 100, // Convert paise to rupees
                    userId: context.userId,
                    platformSubscriptionId: context.subscriptionId || undefined
                };

                await backupPaymentVerificationService.verifyPaymentStatus(verificationContext);
            }

            // Send delayed confirmation email to user
            await this.sendDelayedPaymentConfirmation(context, paymentStatus);

        } catch (error) {
            logger.error("Failed to process completed payment after closure", {
                error: error instanceof Error ? error.message : error,
                paymentId: context.paymentId
            });
        }
    }

    /**
     * Handle pending order after browser closure
     */
    private async handlePendingOrderAfterClosure(context: BrowserClosureContext): Promise<void> {
        try {
            if (!context.orderId) return;

            logger.info("Handling pending order after browser closure", {
                orderId: context.orderId,
                userId: context.userId
            });

            // Check order status with Razorpay
            const order = await razorpayService.getOrder(context.orderId);

            if (order.status === 'paid') {
                // Order was paid, check for payments in our database
                const localPayments = await prisma.payment.findMany({
                    where: {
                        gatewayTransactionId: context.orderId,
                        status: 'CAPTURED'
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 1
                });

                if (localPayments.length > 0) {
                    const payment = localPayments[0];

                    if (payment) {
                        // Process the payment
                        const updatedContext = {
                            ...context,
                            paymentId: payment.providerPaymentId || payment.id
                        };

                        await this.processCompletedPaymentAfterClosure(updatedContext, {
                            isCompleted: true,
                            status: 'captured',
                            payment: {
                                id: payment.providerPaymentId,
                                status: 'captured',
                                amount: payment.amount
                            }
                        });
                    }
                }
            } else if (order.status === 'created' || order.status === 'attempted') {
                // Order is still pending, schedule cleanup
                await this.schedulePendingOrderCleanup(context.orderId, context.userId);
            }
        } catch (error) {
            logger.error("Failed to handle pending order after closure", {
                error: error instanceof Error ? error.message : error,
                orderId: context.orderId
            });
        }
    }

    /**
     * Handle incomplete subscription after browser closure
     */
    private async handleIncompleteSubscriptionAfterClosure(context: BrowserClosureContext): Promise<void> {
        try {
            if (!context.subscriptionId) return;

            logger.info("Handling incomplete subscription after browser closure", {
                subscriptionId: context.subscriptionId,
                userId: context.userId
            });

            // Find platform subscription
            const platformSubscription = await prisma.platformSubscription.findFirst({
                where: {
                    OR: [
                        { id: context.subscriptionId },
                        { razorpaySubscriptionId: context.subscriptionId }
                    ]
                }
            });

            if (platformSubscription) {
                // Check if subscription needs activation retry
                if (platformSubscription.status === 'INACTIVE' || platformSubscription.trialStatus === 'ACTIVE') {
                    const activationContext: SubscriptionActivationContext = {
                        platformSubscriptionId: platformSubscription.id,
                        razorpaySubscriptionId: platformSubscription.razorpaySubscriptionId || undefined,
                        attemptCount: 0,
                        maxAttempts: this.SUBSCRIPTION_RETRY_MAX_ATTEMPTS
                    };

                    await this.retrySubscriptionActivation(activationContext);
                }
            }

        } catch (error) {
            logger.error("Failed to handle incomplete subscription after closure", {
                error: error instanceof Error ? error.message : error,
                subscriptionId: context.subscriptionId
            });
        }
    }

    // ============================================================================
    // SUBSCRIPTION ACTIVATION RETRY (Requirement 10.3)
    // ============================================================================

    /**
     * Retry subscription activation for failures
     */
    async retrySubscriptionActivation(context: SubscriptionActivationContext): Promise<boolean> {
        try {
            logger.info("Retrying subscription activation", {
                platformSubscriptionId: context.platformSubscriptionId,
                attemptCount: context.attemptCount + 1,
                maxAttempts: context.maxAttempts
            });

            if (context.attemptCount >= context.maxAttempts) {
                logger.error("Subscription activation retry attempts exhausted", {
                    platformSubscriptionId: context.platformSubscriptionId,
                    attemptCount: context.attemptCount
                });

                await this.handleExhaustedActivationRetries(context);
                return false;
            }

            // Get current subscription status
            const subscription = await prisma.platformSubscription.findUnique({
                where: { id: context.platformSubscriptionId },
                include: {
                    adminProfile: {
                        include: { user: true }
                    }
                }
            });

            if (!subscription) {
                logger.error("Subscription not found for activation retry", {
                    platformSubscriptionId: context.platformSubscriptionId
                });
                return false;
            }

            // Check if subscription is already active
            if (subscription.status === 'ACTIVE') {
                logger.info("Subscription already active, no retry needed", {
                    platformSubscriptionId: context.platformSubscriptionId
                });
                return true;
            }

            // Attempt activation with retry logic
            const activationResult = await withRetry(
                () => this.performSubscriptionActivation(subscription),
                {
                    ...DEFAULT_RETRY_OPTIONS.subscriptionActivation,
                    onRetry: (attempt, error) => {
                        logger.warn("Subscription activation retry attempt", {
                            platformSubscriptionId: context.platformSubscriptionId,
                            attempt,
                            error: error.message
                        });
                    }
                },
                `subscription-activation-${context.platformSubscriptionId}`
            );

            if (activationResult.success) {
                logger.info("Subscription activation retry successful", {
                    platformSubscriptionId: context.platformSubscriptionId,
                    attemptCount: context.attemptCount + 1
                });
                return true;
            }

            // Schedule next retry
            const nextRetryDelay = this.calculateActivationRetryDelay(context.attemptCount + 1);
            setTimeout(async () => {
                await this.retrySubscriptionActivation({
                    ...context,
                    attemptCount: context.attemptCount + 1,
                    lastError: activationResult.error
                });
            }, nextRetryDelay);

            return false;

        } catch (error) {
            logger.error("Failed to retry subscription activation", {
                error: error instanceof Error ? error.message : error,
                platformSubscriptionId: context.platformSubscriptionId
            });

            return false;
        }
    }

    /**
     * Perform subscription activation
     */
    private async performSubscriptionActivation(subscription: any): Promise<{
        success: boolean;
        error?: string;
    }> {
        try {
            // Update subscription status to ACTIVE
            await prisma.platformSubscription.update({
                where: { id: subscription.id },
                data: {
                    status: 'ACTIVE'
                }
            });

            // Update related gym status if applicable
            if (subscription.adminProfile?.managedGyms?.length > 0) {
                await prisma.gym.updateMany({
                    where: {
                        admins: {
                            some: {
                                id: subscription.adminProfile.id
                            }
                        }
                    },
                    data: {
                        status: 'ACTIVE'
                    }
                });
            }

            return { success: true };

        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : String(error)
            };
        }
    }

    /**
     * Calculate retry delay for subscription activation
     */
    private calculateActivationRetryDelay(attemptCount: number): number {
        // Exponential backoff: 2^attempt * 1000ms, max 5 minutes
        const baseDelay = 1000;
        const maxDelay = 300000; // 5 minutes

        const delay = Math.min(baseDelay * Math.pow(2, attemptCount), maxDelay);

        // Add jitter
        const jitter = Math.random() * 1000;

        return delay + jitter;
    }

    /**
     * Handle exhausted activation retries
     */
    private async handleExhaustedActivationRetries(context: SubscriptionActivationContext): Promise<void> {
        try {
            logger.error("ADMIN ALERT: Subscription activation failed after all retries", {
                platformSubscriptionId: context.platformSubscriptionId,
                attemptCount: context.attemptCount,
                lastError: context.lastError
            });

            // Mark subscription for manual review
            await prisma.platformSubscription.update({
                where: { id: context.platformSubscriptionId },
                data: {
                    status: 'CANCELLED'
                }
            });

            // Log detailed failure information for admin review
            logger.error("Subscription marked as CANCELLED due to activation failure", {
                platformSubscriptionId: context.platformSubscriptionId,
                activationFailure: {
                    reason: 'exhausted_retries',
                    attemptCount: context.attemptCount,
                    lastError: context.lastError,
                    timestamp: new Date().toISOString()
                }
            });

            // Alert administrators
            await this.alertAdministrators(
                'Subscription activation failed after all retries',
                {
                    platformSubscriptionId: context.platformSubscriptionId,
                    attemptCount: context.attemptCount,
                    lastError: context.lastError
                }
            );

        } catch (error) {
            logger.error("Failed to handle exhausted activation retries", {
                error: error instanceof Error ? error.message : error,
                platformSubscriptionId: context.platformSubscriptionId
            });
        }
    }

    // ============================================================================
    // DATA CONSISTENCY CHECKS (Requirement 10.1)
    // ============================================================================

    /**
     * Perform comprehensive data consistency checks
     */
    async performDataConsistencyCheck(): Promise<DataConsistencyIssue[]> {
        try {
            logger.info("Starting comprehensive data consistency check");

            const issues: DataConsistencyIssue[] = [];

            // Check payment-subscription mismatches
            const paymentIssues = await this.checkPaymentConsistency();
            issues.push(...paymentIssues);

            // Check subscription status consistency
            const subscriptionIssues = await this.checkSubscriptionStatusConsistency();
            issues.push(...subscriptionIssues);

            // Check for missing webhooks
            const webhookIssues = await this.checkMissingWebhooks();
            issues.push(...webhookIssues);

            // Check for duplicate payments
            const duplicateIssues = await this.checkDuplicatePayments();
            issues.push(...duplicateIssues);

            logger.info("Data consistency check completed", {
                totalIssues: issues.length,
                criticalIssues: issues.filter(i => i.severity === 'critical').length
            });

            return issues;

        } catch (error) {
            logger.error("Failed to perform data consistency check", {
                error: error instanceof Error ? error.message : error
            });
            return [];
        }
    }

    /**
     * Check payment consistency
     */
    private async checkPaymentConsistency(): Promise<DataConsistencyIssue[]> {
        const issues: DataConsistencyIssue[] = [];

        try {
            // Find payments without corresponding subscriptions
            const orphanedPayments = await prisma.payment.findMany({
                where: {
                    platformSubscriptionId: { not: null },
                    platformSubscription: null
                },
                take: this.RECONCILIATION_BATCH_SIZE
            });

            if (orphanedPayments.length > 0) {
                issues.push({
                    type: 'payment_mismatch',
                    severity: 'high',
                    description: `Found ${orphanedPayments.length} payments without corresponding subscriptions`,
                    affectedRecords: orphanedPayments.map(p => p.id),
                    suggestedFix: 'Link payments to correct subscriptions or mark as standalone',
                    autoFixable: false
                });
            }

            // Find subscriptions with missing payment records
            const subscriptionsWithoutPayments = await prisma.platformSubscription.findMany({
                where: {
                    status: 'ACTIVE',
                    payments: { none: {} }
                },
                take: this.RECONCILIATION_BATCH_SIZE
            });

            if (subscriptionsWithoutPayments.length > 0) {
                issues.push({
                    type: 'payment_mismatch',
                    severity: 'critical',
                    description: `Found ${subscriptionsWithoutPayments.length} active subscriptions without payment records`,
                    affectedRecords: subscriptionsWithoutPayments.map(s => s.id),
                    suggestedFix: 'Verify payments with Razorpay and create missing payment records',
                    autoFixable: true
                });
            }

        } catch (error) {
            logger.error("Failed to check payment consistency", {
                error: error instanceof Error ? error.message : error
            });
        }

        return issues;
    }

    /**
     * Check subscription status consistency
     */
    private async checkSubscriptionStatusConsistency(): Promise<DataConsistencyIssue[]> {
        const issues: DataConsistencyIssue[] = [];

        try {
            // Find subscriptions with inconsistent status
            const inconsistentSubscriptions = await prisma.platformSubscription.findMany({
                where: {
                    OR: [
                        {
                            status: 'ACTIVE',
                            currentPeriodEnd: { lt: new Date() }
                        },
                        {
                            trialStatus: 'ACTIVE',
                            trialEndDate: { lt: new Date() }
                        }
                    ]
                },
                take: this.RECONCILIATION_BATCH_SIZE
            });

            if (inconsistentSubscriptions.length > 0) {
                issues.push({
                    type: 'subscription_status_mismatch',
                    severity: 'high',
                    description: `Found ${inconsistentSubscriptions.length} subscriptions with inconsistent status`,
                    affectedRecords: inconsistentSubscriptions.map(s => s.id),
                    suggestedFix: 'Update subscription status based on current date and payment status',
                    autoFixable: true
                });
            }

        } catch (error) {
            logger.error("Failed to check subscription status consistency", {
                error: error instanceof Error ? error.message : error
            });
        }

        return issues;
    }

    /**
     * Check for missing webhooks
     */
    private async checkMissingWebhooks(): Promise<DataConsistencyIssue[]> {
        const issues: DataConsistencyIssue[] = [];

        try {
            // Find recent payments without webhook processing
            const recentPayments = await prisma.payment.findMany({
                where: {
                    createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }, // Last 24 hours
                    status: 'CAPTURED',
                    metadata: {
                        path: ['verificationMethod'],
                        not: 'webhook'
                    }
                },
                take: this.RECONCILIATION_BATCH_SIZE
            });

            if (recentPayments.length > 0) {
                issues.push({
                    type: 'webhook_missing',
                    severity: 'medium',
                    description: `Found ${recentPayments.length} recent payments that may have missed webhook processing`,
                    affectedRecords: recentPayments.map(p => p.id),
                    suggestedFix: 'Verify webhook delivery and trigger backup verification if needed',
                    autoFixable: true
                });
            }

        } catch (error) {
            logger.error("Failed to check missing webhooks", {
                error: error instanceof Error ? error.message : error
            });
        }

        return issues;
    }

    /**
     * Check for duplicate payments
     */
    private async checkDuplicatePayments(): Promise<DataConsistencyIssue[]> {
        const issues: DataConsistencyIssue[] = [];

        try {
            // Find potential duplicate payments
            const duplicateGroups = await prisma.$queryRaw<Array<{
                providerPaymentId: string;
                count: number;
            }>>`
                SELECT "providerPaymentId", COUNT(*) as count
                FROM "Payment"
                WHERE "providerPaymentId" IS NOT NULL
                GROUP BY "providerPaymentId"
                HAVING COUNT(*) > 1
                LIMIT ${this.RECONCILIATION_BATCH_SIZE}
            `;

            if (duplicateGroups.length > 0) {
                const affectedPaymentIds: string[] = [];

                for (const group of duplicateGroups) {
                    const duplicates = await prisma.payment.findMany({
                        where: { providerPaymentId: group.providerPaymentId }
                    });
                    affectedPaymentIds.push(...duplicates.map(p => p.id));
                }

                issues.push({
                    type: 'duplicate_payment',
                    severity: 'critical',
                    description: `Found ${duplicateGroups.length} groups of duplicate payments`,
                    affectedRecords: affectedPaymentIds,
                    suggestedFix: 'Review duplicate payments and merge or remove as appropriate',
                    autoFixable: false
                });
            }

        } catch (error) {
            logger.error("Failed to check duplicate payments", {
                error: error instanceof Error ? error.message : error
            });
        }

        return issues;
    }

    /**
     * Automatically fix data consistency issues where possible
     */
    async autoFixDataConsistencyIssues(issues: DataConsistencyIssue[]): Promise<ReconciliationResult> {
        let issuesFixed = 0;
        const criticalIssues: DataConsistencyIssue[] = [];

        try {
            logger.info("Starting automatic fix for data consistency issues", {
                totalIssues: issues.length,
                autoFixableIssues: issues.filter(i => i.autoFixable).length
            });

            for (const issue of issues) {
                if (issue.severity === 'critical') {
                    criticalIssues.push(issue);
                }

                if (issue.autoFixable) {
                    try {
                        const fixed = await this.fixConsistencyIssue(issue);
                        if (fixed) {
                            issuesFixed++;
                        }
                    } catch (error) {
                        logger.error("Failed to auto-fix consistency issue", {
                            error: error instanceof Error ? error.message : error,
                            issueType: issue.type,
                            affectedRecords: issue.affectedRecords.length
                        });
                    }
                }
            }

            const result: ReconciliationResult = {
                success: true,
                issuesFound: issues.length,
                issuesFixed,
                criticalIssues,
                summary: `Fixed ${issuesFixed} out of ${issues.length} issues. ${criticalIssues.length} critical issues require manual attention.`
            };

            logger.info("Data consistency auto-fix completed", result);
            return result;

        } catch (error) {
            logger.error("Failed to auto-fix data consistency issues", {
                error: error instanceof Error ? error.message : error
            });

            return {
                success: false,
                issuesFound: issues.length,
                issuesFixed,
                criticalIssues,
                summary: `Auto-fix failed. Fixed ${issuesFixed} issues before failure.`
            };
        }
    }

    /**
     * Fix individual consistency issue
     */
    private async fixConsistencyIssue(issue: DataConsistencyIssue): Promise<boolean> {
        try {
            switch (issue.type) {
                case 'subscription_status_mismatch':
                    return await this.fixSubscriptionStatusMismatch(issue.affectedRecords);

                case 'webhook_missing':
                    return await this.triggerBackupVerificationForIssue(issue.affectedRecords);

                default:
                    logger.warn("No auto-fix available for issue type", { type: issue.type });
                    return false;
            }
        } catch (error) {
            logger.error("Failed to fix consistency issue", {
                error: error instanceof Error ? error.message : error,
                issueType: issue.type
            });
            return false;
        }
    }

    /**
     * Fix subscription status mismatch
     */
    private async fixSubscriptionStatusMismatch(subscriptionIds: string[]): Promise<boolean> {
        try {
            for (const subscriptionId of subscriptionIds) {
                const subscription = await prisma.platformSubscription.findUnique({
                    where: { id: subscriptionId },
                    include: { payments: true }
                });

                if (!subscription) continue;

                // Determine correct status based on current date and payments
                let correctStatus = subscription.status;

                if (subscription.status === 'ACTIVE' && subscription.currentPeriodEnd && subscription.currentPeriodEnd < new Date()) {
                    correctStatus = 'EXPIRED';
                } else if (subscription.trialStatus === 'ACTIVE' && subscription.trialEndDate && subscription.trialEndDate < new Date()) {
                    // Check if there are successful payments to convert to active
                    const hasSuccessfulPayment = subscription.payments.some(p => p.status === 'CAPTURED');
                    correctStatus = hasSuccessfulPayment ? 'ACTIVE' : 'EXPIRED';
                }

                if (correctStatus !== subscription.status) {
                    await prisma.platformSubscription.update({
                        where: { id: subscriptionId },
                        data: {
                            status: correctStatus,
                            updatedAt: new Date()
                        }
                    });

                    logger.info("Fixed subscription status mismatch", {
                        subscriptionId,
                        oldStatus: subscription.status,
                        newStatus: correctStatus
                    });
                }
            }

            return true;
        } catch (error) {
            logger.error("Failed to fix subscription status mismatch", {
                error: error instanceof Error ? error.message : error
            });
            return false;
        }
    }

    /**
     * Trigger backup verification for consistency issue
     */
    private async triggerBackupVerificationForIssue(paymentIds: string[]): Promise<boolean> {
        try {
            for (const paymentId of paymentIds) {
                const payment = await prisma.payment.findUnique({
                    where: { id: paymentId }
                });

                if (payment && payment.providerPaymentId && payment.userId) {
                    const verificationContext = {
                        paymentId: payment.providerPaymentId,
                        orderId: payment.gatewayTransactionId || undefined,
                        subscriptionId: payment.platformSubscriptionId || undefined,
                        expectedAmount: payment.finalAmount || payment.amount,
                        userId: payment.userId,
                        platformSubscriptionId: payment.platformSubscriptionId || undefined
                    };

                    await backupPaymentVerificationService.verifyPaymentStatus(verificationContext);
                }
            }

            return true;
        } catch (error) {
            logger.error("Failed to trigger backup verification for issue", {
                error: error instanceof Error ? error.message : error
            });
            return false;
        }
    }

    // ============================================================================
    // PAYMENT RECONCILIATION (Requirement 10.4)
    // ============================================================================

    /**
     * Implement payment reconciliation for webhook failures
     */
    async performPaymentReconciliation(): Promise<ReconciliationResult> {
        try {
            logger.info("Starting payment reconciliation for webhook failures");

            const issues = await this.identifyReconciliationIssues();
            const fixedIssues = await this.reconcilePaymentIssues(issues);

            const result: ReconciliationResult = {
                success: true,
                issuesFound: issues.length,
                issuesFixed: fixedIssues,
                criticalIssues: issues.filter(i => i.severity === 'critical'),
                summary: `Reconciliation completed. Fixed ${fixedIssues} out of ${issues.length} issues.`
            };

            logger.info("Payment reconciliation completed", result);
            return result;

        } catch (error) {
            logger.error("Payment reconciliation failed", {
                error: error instanceof Error ? error.message : error
            });

            return {
                success: false,
                issuesFound: 0,
                issuesFixed: 0,
                criticalIssues: [],
                summary: "Reconciliation failed due to system error"
            };
        }
    }

    /**
     * Identify reconciliation issues
     */
    private async identifyReconciliationIssues(): Promise<DataConsistencyIssue[]> {
        const issues: DataConsistencyIssue[] = [];

        try {
            // Find payments that might have webhook failures
            const suspiciousPayments = await prisma.payment.findMany({
                where: {
                    createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }, // Last 7 days
                    OR: [
                        {
                            status: 'PENDING',
                            createdAt: { lt: new Date(Date.now() - 30 * 60 * 1000) } // Pending for more than 30 minutes
                        },
                        {
                            metadata: {
                                path: ['verificationMethod'],
                                not: 'webhook'
                            }
                        }
                    ]
                },
                take: this.RECONCILIATION_BATCH_SIZE
            });

            if (suspiciousPayments.length > 0) {
                issues.push({
                    type: 'webhook_missing',
                    severity: 'high',
                    description: `Found ${suspiciousPayments.length} payments that may have webhook processing issues`,
                    affectedRecords: suspiciousPayments.map(p => p.id),
                    suggestedFix: 'Verify payment status with Razorpay and update local records',
                    autoFixable: true
                });
            }

            // Find subscriptions that should be active but aren't
            const subscriptionsNeedingActivation = await prisma.platformSubscription.findMany({
                where: {
                    OR: [
                        { status: 'INACTIVE' },
                        { trialStatus: 'ACTIVE' }
                    ],
                    payments: {
                        some: {
                            status: 'CAPTURED',
                            createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
                        }
                    }
                },
                take: this.RECONCILIATION_BATCH_SIZE
            });

            if (subscriptionsNeedingActivation.length > 0) {
                issues.push({
                    type: 'subscription_status_mismatch',
                    severity: 'critical',
                    description: `Found ${subscriptionsNeedingActivation.length} subscriptions with successful payments but not activated`,
                    affectedRecords: subscriptionsNeedingActivation.map(s => s.id),
                    suggestedFix: 'Activate subscriptions with successful payments',
                    autoFixable: true
                });
            }

        } catch (error) {
            logger.error("Failed to identify reconciliation issues", {
                error: error instanceof Error ? error.message : error
            });
        }

        return issues;
    }

    /**
     * Reconcile payment issues
     */
    private async reconcilePaymentIssues(issues: DataConsistencyIssue[]): Promise<number> {
        let fixedCount = 0;

        for (const issue of issues) {
            if (!issue.autoFixable) continue;

            try {
                if (issue.type === 'webhook_missing') {
                    const fixed = await this.reconcileWebhookFailures(issue.affectedRecords);
                    if (fixed) fixedCount++;
                } else if (issue.type === 'subscription_status_mismatch') {
                    const fixed = await this.reconcileSubscriptionActivation(issue.affectedRecords);
                    if (fixed) fixedCount++;
                }
            } catch (error) {
                logger.error("Failed to reconcile issue", {
                    error: error instanceof Error ? error.message : error,
                    issueType: issue.type
                });
            }
        }

        return fixedCount;
    }

    /**
     * Reconcile webhook failures
     */
    private async reconcileWebhookFailures(paymentIds: string[]): Promise<boolean> {
        try {
            for (const paymentId of paymentIds) {
                const payment = await prisma.payment.findUnique({
                    where: { id: paymentId }
                });

                if (!payment || !payment.providerPaymentId) continue;

                // Verify payment status with Razorpay
                const razorpayResult = await razorpayService.getPayment(payment.providerPaymentId);

                if (razorpayResult.success && razorpayResult.payment) {
                    const razorpayPayment = razorpayResult.payment;

                    // Update local payment record based on Razorpay status
                    let localStatus = payment.status;
                    if (razorpayPayment.status === 'captured') {
                        localStatus = 'CAPTURED';
                    } else if (razorpayPayment.status === 'failed') {
                        localStatus = 'FAILED';
                    }

                    if (localStatus !== payment.status) {
                        await prisma.payment.update({
                            where: { id: paymentId },
                            data: {
                                status: localStatus,
                                metadata: {
                                    ...payment.metadata as any,
                                    reconciledAt: new Date().toISOString(),
                                    reconciledFrom: razorpayPayment.status,
                                    verificationMethod: 'reconciliation'
                                }
                            }
                        });

                        logger.info("Reconciled payment status", {
                            paymentId,
                            oldStatus: payment.status,
                            newStatus: localStatus,
                            razorpayStatus: razorpayPayment.status
                        });

                        // If payment was captured, trigger subscription activation
                        if (localStatus === 'CAPTURED' && payment.platformSubscriptionId) {
                            await this.retrySubscriptionActivation({
                                platformSubscriptionId: payment.platformSubscriptionId,
                                paymentId: payment.providerPaymentId,
                                attemptCount: 0,
                                maxAttempts: this.SUBSCRIPTION_RETRY_MAX_ATTEMPTS
                            });
                        }
                    }
                }
            }

            return true;
        } catch (error) {
            logger.error("Failed to reconcile webhook failures", {
                error: error instanceof Error ? error.message : error
            });
            return false;
        }
    }

    /**
     * Reconcile subscription activation
     */
    private async reconcileSubscriptionActivation(subscriptionIds: string[]): Promise<boolean> {
        try {
            for (const subscriptionId of subscriptionIds) {
                await this.retrySubscriptionActivation({
                    platformSubscriptionId: subscriptionId,
                    attemptCount: 0,
                    maxAttempts: this.SUBSCRIPTION_RETRY_MAX_ATTEMPTS
                });
            }

            return true;
        } catch (error) {
            logger.error("Failed to reconcile subscription activation", {
                error: error instanceof Error ? error.message : error
            });
            return false;
        }
    }

    // ============================================================================
    // UTILITY METHODS
    // ============================================================================

    /**
     * Schedule pending order cleanup
     */
    private async schedulePendingOrderCleanup(orderId: string, userId: string): Promise<void> {
        // Schedule cleanup after 24 hours
        setTimeout(async () => {
            try {
                const order: RazorpayOrder = await razorpayService.getOrder(orderId);

                if (order && order.id) {
                    if (order.status === 'created' || order.status === 'attempted') {
                        logger.info("Cleaning up abandoned order", {
                            orderId,
                            userId,
                            status: order.status
                        });

                        // Mark any related payments as failed due to abandonment
                        await prisma.payment.updateMany({
                            where: {
                                gatewayTransactionId: orderId,
                                status: 'PENDING'
                            },
                            data: {
                                status: 'FAILED',
                                metadata: {
                                    abandonedAt: new Date().toISOString(),
                                    reason: 'browser_closure_timeout'
                                }
                            }
                        });
                    }
                }
            } catch (error) {
                logger.error("Failed to cleanup pending order", {
                    error: error instanceof Error ? error.message : error,
                    orderId
                });
            }
        }, 24 * 60 * 60 * 1000); // 24 hours
    }

    /**
     * Send delayed payment confirmation
     */
    private async sendDelayedPaymentConfirmation(
        context: BrowserClosureContext,
        paymentStatus: any
    ): Promise<void> {
        try {
            // This would integrate with the email service
            logger.info("Sending delayed payment confirmation", {
                userId: context.userId,
                paymentId: context.paymentId
            });

            // Implementation would depend on your email service
            // For now, we'll just log the intent
        } catch (error) {
            logger.error("Failed to send delayed payment confirmation", {
                error: error instanceof Error ? error.message : error,
                userId: context.userId
            });
        }
    }

    /**
     * Log browser closure event
     */
    private async logBrowserClosureEvent(context: BrowserClosureContext): Promise<void> {
        try {
            // Log to analytics/monitoring system
            logger.info("Browser closure event logged", {
                userId: context.userId,
                sessionId: context.sessionId,
                paymentId: context.paymentId,
                timestamp: context.timestamp,
                userAgent: context.userAgent,
                ipAddress: context.ipAddress
            });

            // Could also store in database for analytics
        } catch (error) {
            logger.error("Failed to log browser closure event", {
                error: error instanceof Error ? error.message : error
            });
        }
    }

    /**
     * Alert administrators
     */
    private async alertAdministrators(message: string, context: any): Promise<void> {
        try {
            logger.error(`ADMIN ALERT: ${message}`, context);

            // Implementation would depend on your alerting system
            // Could send emails, Slack messages, etc.
        } catch (error) {
            logger.error("Failed to alert administrators", {
                error: error instanceof Error ? error.message : error,
                originalMessage: message
            });
        }
    }

    /**
     * Schedule periodic reconciliation
     */
    schedulePeriodicReconciliation(intervalHours: number = 6): void {
        setInterval(async () => {
            try {
                await this.performPaymentReconciliation();
            } catch (error) {
                logger.error("Scheduled reconciliation failed", {
                    error: error instanceof Error ? error.message : error
                });
            }
        }, intervalHours * 60 * 60 * 1000);

        logger.info("Scheduled periodic payment reconciliation", { intervalHours });
    }
}

// Export singleton instance
export const edgeCaseRecoveryService = new EdgeCaseRecoveryService();

