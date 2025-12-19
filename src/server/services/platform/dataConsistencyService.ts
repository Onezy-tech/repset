/**
 * Data Consistency Service
 * Performs comprehensive data consistency checks and automatic corrections
 * Requirements: 10.1, 10.3 - Data consistency checks and automatic correction
 */

import { logger } from "@/lib/logger";
import { prisma } from "../../../db";

export interface ConsistencyCheckResult {
    checkType: string;
    passed: boolean;
    issuesFound: number;
    issuesFixed: number;
    criticalIssues: ConsistencyIssue[];
    warnings: ConsistencyIssue[];
    recommendations: string[];
    executionTime: number;
}

export interface ConsistencyIssue {
    id: string;
    type: 'payment_orphan' | 'subscription_mismatch' | 'webhook_missing' | 'duplicate_payment' | 'status_inconsistency';
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    affectedRecords: string[];
    suggestedFix: string;
    autoFixable: boolean;
    metadata?: Record<string, any>;
}

export interface DataConsistencyConfig {
    batchSize: number;
    maxRetries: number;
    alertThreshold: number;
    autoFixEnabled: boolean;
}

/**
 * Data Consistency Service
 * Performs comprehensive data consistency checks and automatic corrections
 */
export class DataConsistencyService {
    private readonly config: DataConsistencyConfig = {
        batchSize: 100,
        maxRetries: 3,
        alertThreshold: 10,
        autoFixEnabled: true
    };

    constructor(config?: Partial<DataConsistencyConfig>) {
        if (config) {
            this.config = { ...this.config, ...config };
        }
    }

    /**
     * Perform comprehensive data consistency check
     */
    async performConsistencyCheck(): Promise<ConsistencyCheckResult> {
        const startTime = Date.now();
        const issues: ConsistencyIssue[] = [];

        try {
            logger.info("Starting comprehensive data consistency check");

            // Check payment consistency
            const paymentIssues = await this.checkPaymentConsistency();
            issues.push(...paymentIssues);

            // Check subscription consistency
            const subscriptionIssues = await this.checkSubscriptionConsistency();
            issues.push(...subscriptionIssues);

            // Check webhook consistency
            const webhookIssues = await this.checkWebhookConsistency();
            issues.push(...webhookIssues);

            // Check for duplicates
            const duplicateIssues = await this.checkDuplicatePayments();
            issues.push(...duplicateIssues);

            // Auto-fix issues if enabled
            let issuesFixed = 0;
            if (this.config.autoFixEnabled) {
                issuesFixed = await this.autoFixIssues(issues);
            }

            const criticalIssues = issues.filter(i => i.severity === 'critical');
            const warnings = issues.filter(i => i.severity === 'medium' || i.severity === 'low');

            const result: ConsistencyCheckResult = {
                checkType: 'comprehensive',
                passed: criticalIssues.length === 0,
                issuesFound: issues.length,
                issuesFixed,
                criticalIssues,
                warnings,
                recommendations: this.generateRecommendations(issues),
                executionTime: Date.now() - startTime
            };

            logger.info("Data consistency check completed", {
                issuesFound: result.issuesFound,
                issuesFixed: result.issuesFixed,
                criticalIssues: result.criticalIssues.length,
                executionTime: result.executionTime
            });

            return result;

        } catch (error) {
            logger.error("Data consistency check failed", {
                error: error instanceof Error ? error.message : error,
                executionTime: Date.now() - startTime
            });

            return {
                checkType: 'comprehensive',
                passed: false,
                issuesFound: issues.length,
                issuesFixed: 0,
                criticalIssues: issues.filter(i => i.severity === 'critical'),
                warnings: issues.filter(i => i.severity !== 'critical'),
                recommendations: ['Manual review required due to check failure'],
                executionTime: Date.now() - startTime
            };
        }
    }

    /**
     * Check payment data consistency
     */
    private async checkPaymentConsistency(): Promise<ConsistencyIssue[]> {
        const issues: ConsistencyIssue[] = [];

        try {
            // Find orphaned payments (payments without valid subscriptions)
            const orphanedPayments = await prisma.payment.findMany({
                where: {
                    platformSubscriptionId: { not: null },
                    platformSubscription: null
                },
                take: this.config.batchSize
            });

            if (orphanedPayments.length > 0) {
                issues.push({
                    id: `orphaned-payments-${Date.now()}`,
                    type: 'payment_orphan',
                    severity: 'high',
                    description: `Found ${orphanedPayments.length} orphaned payments without valid subscriptions`,
                    affectedRecords: orphanedPayments.map(p => p.id),
                    suggestedFix: 'Link payments to correct subscriptions or mark as standalone',
                    autoFixable: false,
                    metadata: { count: orphanedPayments.length }
                });
            }

            // Find payments with inconsistent amounts (where finalAmount exists but doesn't match calculated value)
            // We'll fetch all payments and filter in JavaScript to avoid Prisma null filter issues
            const allPayments = await prisma.payment.findMany({
                take: this.config.batchSize
            });

            const inconsistentPayments = allPayments.filter(payment => {
                // Skip payments without finalAmount
                if (!payment.finalAmount || payment.finalAmount === null) return false;

                // Calculate expected final amount
                const expectedFinalAmount = payment.amount - (payment.discountAmount || 0);

                // Check if final amount doesn't match expected calculation
                return Math.abs(payment.finalAmount - expectedFinalAmount) > 0.01; // Allow for small floating point differences
            });

            if (inconsistentPayments.length > 0) {
                issues.push({
                    id: `inconsistent-amounts-${Date.now()}`,
                    type: 'payment_orphan',
                    severity: 'medium',
                    description: `Found ${inconsistentPayments.length} payments with inconsistent amount fields`,
                    affectedRecords: inconsistentPayments.map(p => p.id),
                    suggestedFix: 'Recalculate and update final amounts based on original amounts and discounts',
                    autoFixable: true,
                    metadata: { count: inconsistentPayments.length }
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
     * Check subscription data consistency
     */
    private async checkSubscriptionConsistency(): Promise<ConsistencyIssue[]> {
        const issues: ConsistencyIssue[] = [];

        try {
            // Find active subscriptions without payments
            const activeWithoutPayments = await prisma.platformSubscription.findMany({
                where: {
                    status: 'ACTIVE',
                    payments: { none: {} }
                },
                take: this.config.batchSize
            });

            if (activeWithoutPayments.length > 0) {
                issues.push({
                    id: `active-no-payments-${Date.now()}`,
                    type: 'subscription_mismatch',
                    severity: 'critical',
                    description: `Found ${activeWithoutPayments.length} active subscriptions without payment records`,
                    affectedRecords: activeWithoutPayments.map(s => s.id),
                    suggestedFix: 'Verify with payment gateway and create missing payment records',
                    autoFixable: false,
                    metadata: { count: activeWithoutPayments.length }
                });
            }

            // Find expired subscriptions still marked as active
            const expiredActive = await prisma.platformSubscription.findMany({
                where: {
                    status: 'ACTIVE',
                    currentPeriodEnd: { lt: new Date() }
                },
                take: this.config.batchSize
            });

            if (expiredActive.length > 0) {
                issues.push({
                    id: `expired-active-${Date.now()}`,
                    type: 'status_inconsistency',
                    severity: 'high',
                    description: `Found ${expiredActive.length} expired subscriptions still marked as active`,
                    affectedRecords: expiredActive.map(s => s.id),
                    suggestedFix: 'Update subscription status to EXPIRED or CANCELLED',
                    autoFixable: true,
                    metadata: { count: expiredActive.length }
                });
            }

            // Find trial subscriptions past trial end date
            const expiredTrials = await prisma.platformSubscription.findMany({
                where: {
                    trialStatus: 'ACTIVE',
                    trialEndDate: { lt: new Date() }
                },
                take: this.config.batchSize
            });

            if (expiredTrials.length > 0) {
                issues.push({
                    id: `expired-trials-${Date.now()}`,
                    type: 'status_inconsistency',
                    severity: 'high',
                    description: `Found ${expiredTrials.length} trial subscriptions past their end date`,
                    affectedRecords: expiredTrials.map(s => s.id),
                    suggestedFix: 'Convert to paid subscription or mark as expired',
                    autoFixable: true,
                    metadata: { count: expiredTrials.length }
                });
            }

        } catch (error) {
            logger.error("Failed to check subscription consistency", {
                error: error instanceof Error ? error.message : error
            });
        }

        return issues;
    }

    /**
     * Check webhook processing consistency
     */
    private async checkWebhookConsistency(): Promise<ConsistencyIssue[]> {
        const issues: ConsistencyIssue[] = [];

        try {
            // Find recent payments that might have missed webhook processing
            const recentPayments = await prisma.payment.findMany({
                where: {
                    createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }, // Last 24 hours
                    status: 'CAPTURED',
                    metadata: {
                        path: ['verificationMethod'],
                        not: 'webhook'
                    }
                },
                take: this.config.batchSize
            });

            if (recentPayments.length > 0) {
                issues.push({
                    id: `missing-webhooks-${Date.now()}`,
                    type: 'webhook_missing',
                    severity: 'medium',
                    description: `Found ${recentPayments.length} recent payments that may have missed webhook processing`,
                    affectedRecords: recentPayments.map(p => p.id),
                    suggestedFix: 'Trigger backup verification for these payments',
                    autoFixable: true,
                    metadata: { count: recentPayments.length }
                });
            }

        } catch (error) {
            logger.error("Failed to check webhook consistency", {
                error: error instanceof Error ? error.message : error
            });
        }

        return issues;
    }

    /**
     * Check for duplicate payments
     */
    private async checkDuplicatePayments(): Promise<ConsistencyIssue[]> {
        const issues: ConsistencyIssue[] = [];

        try {
            // Find duplicate payments by provider payment ID
            const duplicateGroups = await prisma.$queryRaw<Array<{
                providerPaymentId: string;
                count: number;
            }>>`
                SELECT "providerPaymentId", COUNT(*) as count
                FROM "Payment"
                WHERE "providerPaymentId" IS NOT NULL
                GROUP BY "providerPaymentId"
                HAVING COUNT(*) > 1
                LIMIT ${this.config.batchSize}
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
                    id: `duplicate-payments-${Date.now()}`,
                    type: 'duplicate_payment',
                    severity: 'critical',
                    description: `Found ${duplicateGroups.length} groups of duplicate payments`,
                    affectedRecords: affectedPaymentIds,
                    suggestedFix: 'Review and merge or remove duplicate payment records',
                    autoFixable: false,
                    metadata: {
                        duplicateGroups: duplicateGroups.length,
                        totalDuplicates: affectedPaymentIds.length
                    }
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
     * Auto-fix issues where possible
     */
    private async autoFixIssues(issues: ConsistencyIssue[]): Promise<number> {
        let fixedCount = 0;

        for (const issue of issues) {
            if (!issue.autoFixable) continue;

            try {
                const fixed = await this.fixIssue(issue);
                if (fixed) {
                    fixedCount++;
                    logger.info("Auto-fixed consistency issue", {
                        issueId: issue.id,
                        type: issue.type,
                        affectedRecords: issue.affectedRecords.length
                    });
                }
            } catch (error) {
                logger.error("Failed to auto-fix issue", {
                    error: error instanceof Error ? error.message : error,
                    issueId: issue.id,
                    type: issue.type
                });
            }
        }

        return fixedCount;
    }

    /**
     * Fix individual consistency issue
     */
    private async fixIssue(issue: ConsistencyIssue): Promise<boolean> {
        try {
            switch (issue.type) {
                case 'payment_orphan':
                    if (issue.description.includes('inconsistent amount')) {
                        return await this.fixInconsistentAmounts(issue.affectedRecords);
                    }
                    break;

                case 'status_inconsistency':
                    if (issue.description.includes('expired subscriptions')) {
                        return await this.fixExpiredSubscriptions(issue.affectedRecords);
                    } else if (issue.description.includes('trial subscriptions')) {
                        return await this.fixExpiredTrials(issue.affectedRecords);
                    }
                    break;

                case 'webhook_missing':
                    return await this.triggerBackupVerification(issue.affectedRecords);

                default:
                    logger.warn("No auto-fix available for issue type", { type: issue.type });
                    return false;
            }

            return false;

        } catch (error) {
            logger.error("Failed to fix individual issue", {
                error: error instanceof Error ? error.message : error,
                issueId: issue.id
            });
            return false;
        }
    }

    /**
     * Fix inconsistent payment amounts
     */
    private async fixInconsistentAmounts(paymentIds: string[]): Promise<boolean> {
        try {
            for (const paymentId of paymentIds) {
                const payment = await prisma.payment.findUnique({
                    where: { id: paymentId }
                });

                if (payment && payment.amount && payment.discountAmount !== null) {
                    const correctFinalAmount = payment.amount - (payment.discountAmount || 0);

                    await prisma.payment.update({
                        where: { id: paymentId },
                        data: { finalAmount: correctFinalAmount }
                    });
                }
            }

            return true;
        } catch (error) {
            logger.error("Failed to fix inconsistent amounts", {
                error: error instanceof Error ? error.message : error
            });
            return false;
        }
    }

    /**
     * Fix expired subscriptions
     */
    private async fixExpiredSubscriptions(subscriptionIds: string[]): Promise<boolean> {
        try {
            await prisma.platformSubscription.updateMany({
                where: { id: { in: subscriptionIds } },
                data: {
                    status: 'EXPIRED'
                }
            });

            return true;
        } catch (error) {
            logger.error("Failed to fix expired subscriptions", {
                error: error instanceof Error ? error.message : error
            });
            return false;
        }
    }

    /**
     * Fix expired trials
     */
    private async fixExpiredTrials(subscriptionIds: string[]): Promise<boolean> {
        try {
            // Check each trial individually to determine if it should be converted or expired
            for (const subscriptionId of subscriptionIds) {
                const subscription = await prisma.platformSubscription.findUnique({
                    where: { id: subscriptionId },
                    include: { payments: true }
                });

                if (subscription) {
                    // If there are successful payments, convert to active
                    const hasSuccessfulPayment = subscription.payments.some(p => p.status === 'CAPTURED');

                    if (hasSuccessfulPayment) {
                        await prisma.platformSubscription.update({
                            where: { id: subscriptionId },
                            data: {
                                status: 'ACTIVE',
                                trialStatus: 'CONVERTED'
                            }
                        });
                    } else {
                        await prisma.platformSubscription.update({
                            where: { id: subscriptionId },
                            data: {
                                status: 'EXPIRED',
                                trialStatus: 'EXPIRED'
                            }
                        });
                    }
                }
            }

            return true;
        } catch (error) {
            logger.error("Failed to fix expired trials", {
                error: error instanceof Error ? error.message : error
            });
            return false;
        }
    }

    /**
     * Trigger backup verification for payments
     */
    private async triggerBackupVerification(paymentIds: string[]): Promise<boolean> {
        try {
            // This would integrate with the backup payment verification service
            // For now, we'll mark these payments for manual review
            await prisma.payment.updateMany({
                where: { id: { in: paymentIds } },
                data: {
                    metadata: {
                        needsBackupVerification: true,
                        flaggedAt: new Date().toISOString()
                    }
                }
            });

            return true;
        } catch (error) {
            logger.error("Failed to trigger backup verification", {
                error: error instanceof Error ? error.message : error
            });
            return false;
        }
    }

    /**
     * Generate recommendations based on issues found
     */
    private generateRecommendations(issues: ConsistencyIssue[]): string[] {
        const recommendations: string[] = [];

        const criticalCount = issues.filter(i => i.severity === 'critical').length;
        const highCount = issues.filter(i => i.severity === 'high').length;

        if (criticalCount > 0) {
            recommendations.push(`Immediate attention required: ${criticalCount} critical data consistency issues found`);
        }

        if (highCount > 0) {
            recommendations.push(`High priority: ${highCount} high-severity issues need resolution`);
        }

        const duplicateIssues = issues.filter(i => i.type === 'duplicate_payment');
        if (duplicateIssues.length > 0) {
            recommendations.push('Review duplicate payment detection rules and implement stronger prevention');
        }

        const webhookIssues = issues.filter(i => i.type === 'webhook_missing');
        if (webhookIssues.length > 0) {
            recommendations.push('Consider implementing more robust webhook retry mechanisms');
        }

        if (issues.length > this.config.alertThreshold) {
            recommendations.push('Consider running consistency checks more frequently');
        }

        return recommendations;
    }

    /**
     * Schedule periodic consistency checks
     */
    schedulePeriodicChecks(intervalHours: number = 24): void {
        setInterval(async () => {
            try {
                const result = await this.performConsistencyCheck();

                if (result.criticalIssues.length > 0) {
                    logger.error("ADMIN ALERT: Critical data consistency issues found", {
                        criticalIssues: result.criticalIssues.length,
                        totalIssues: result.issuesFound
                    });
                }
            } catch (error) {
                logger.error("Scheduled consistency check failed", {
                    error: error instanceof Error ? error.message : error
                });
            }
        }, intervalHours * 60 * 60 * 1000);

        logger.info("Scheduled periodic consistency checks", { intervalHours });
    }
}

// Export singleton instance
export const dataConsistencyService = new DataConsistencyService();
