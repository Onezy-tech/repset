/**
 * Payment Audit Service
 * 
 * Implements comprehensive audit logging for all payment operations
 * Requirements: 7.1, 7.2, 10.2, 10.3
 */

import {  PaymentStatus, PrismaClient  } from "@/lib/prisma/generated/client";

export interface PaymentAuditEvent {
    paymentId?: string;
    userId: string;
    subscriptionId?: string;
    action: PaymentAuditAction;
    result: 'SUCCESS' | 'FAILURE' | 'PENDING';
    amount?: number;
    currency?: string;
    paymentMethod?: string;
    providerTransactionId?: string;
    reason?: string;
    metadata?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
    sessionId?: string;
}

export enum PaymentAuditAction {
    PAYMENT_INITIATED = 'PAYMENT_INITIATED',
    PAYMENT_AUTHORIZED = 'PAYMENT_AUTHORIZED',
    PAYMENT_CAPTURED = 'PAYMENT_CAPTURED',
    PAYMENT_FAILED = 'PAYMENT_FAILED',
    PAYMENT_REFUNDED = 'PAYMENT_REFUNDED',
    PAYMENT_CANCELLED = 'PAYMENT_CANCELLED',
    DUPLICATE_DETECTED = 'DUPLICATE_DETECTED',
    RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
    IDEMPOTENCY_KEY_USED = 'IDEMPOTENCY_KEY_USED',
    WEBHOOK_RECEIVED = 'WEBHOOK_RECEIVED',
    WEBHOOK_PROCESSED = 'WEBHOOK_PROCESSED',
    WEBHOOK_FAILED = 'WEBHOOK_FAILED',
    SUBSCRIPTION_ACTIVATED = 'SUBSCRIPTION_ACTIVATED',
    SUBSCRIPTION_FAILED = 'SUBSCRIPTION_FAILED',
    PAYMENT_METHOD_ADDED = 'PAYMENT_METHOD_ADDED',
    PAYMENT_METHOD_REMOVED = 'PAYMENT_METHOD_REMOVED',
    FRAUD_DETECTED = 'FRAUD_DETECTED',
    SECURITY_VIOLATION = 'SECURITY_VIOLATION'
}

export interface PaymentAuditQuery {
    userId?: string;
    paymentId?: string;
    subscriptionId?: string;
    actions?: PaymentAuditAction[];
    results?: ('SUCCESS' | 'FAILURE' | 'PENDING')[];
    dateFrom?: Date;
    dateTo?: Date;
    ipAddress?: string;
    limit?: number;
    offset?: number;
}

export interface PaymentAuditSummary {
    totalEvents: number;
    successfulPayments: number;
    failedPayments: number;
    duplicatesDetected: number;
    rateLimitViolations: number;
    securityViolations: number;
    averagePaymentAmount: number;
    topFailureReasons: Array<{ reason: string; count: number }>;
    paymentMethodDistribution: Array<{ method: string; count: number }>;
    hourlyDistribution: Array<{ hour: number; count: number }>;
}

export class PaymentAuditService {
    constructor(private prisma: PrismaClient) { }

    /**
     * Log a payment audit event
     */
    async logPaymentEvent(event: PaymentAuditEvent): Promise<string> {
        try {
            // Create the audit log entry
            const auditLog = await this.prisma.payment.create({
                data: {
                    providerOrderId: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                    amount: event.amount || 0,
                    currency: event.currency || 'INR',
                    status: this.mapResultToPaymentStatus(event.result),
                    planScope: 'PLATFORM',
                    userId: event.userId,
                    platformSubscriptionId: event.subscriptionId,
                    providerPaymentId: event.providerTransactionId,
                    metadata: {
                        auditEvent: true,
                        action: event.action,
                        result: event.result,
                        reason: event.reason,
                        paymentId: event.paymentId,
                        paymentMethod: event.paymentMethod,
                        ipAddress: event.ipAddress,
                        userAgent: event.userAgent,
                        sessionId: event.sessionId,
                        timestamp: new Date().toISOString(),
                        ...event.metadata
                    }
                }
            });

            // Also create a security audit log for high-priority events
            if (this.isHighPriorityEvent(event.action)) {
                await this.createSecurityAuditLog(event, auditLog.id);
            }

            return auditLog.id;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to log payment audit event:', error);
            // Don't throw - audit logging should not break payment flow
            return '';
        }
    }

    /**
     * Log multiple payment events in batch
     */
    async logPaymentEventsBatch(events: PaymentAuditEvent[]): Promise<string[]> {
        const auditLogIds: string[] = [];

        for (const event of events) {
            const auditLogId = await this.logPaymentEvent(event);
            auditLogIds.push(auditLogId);
        }

        return auditLogIds;
    }

    /**
     * Query payment audit logs
     */
    async queryPaymentAuditLogs(query: PaymentAuditQuery): Promise<{
        logs: any[];
        total: number;
        pagination: {
            limit: number;
            offset: number;
            hasMore: boolean;
        };
    }> {
        const where: any = {
            AND: [
                {
                    metadata: {
                        path: ['auditEvent'],
                        equals: true
                    }
                }
            ]
        };

        if (query.userId) {
            where.userId = query.userId;
        }

        if (query.paymentId) {
            where.AND.push({
                metadata: {
                    path: ['paymentId'],
                    equals: query.paymentId
                }
            });
        }

        if (query.subscriptionId) {
            where.platformSubscriptionId = query.subscriptionId;
        }

        if (query.actions && query.actions.length > 0) {
            where.AND.push({
                metadata: {
                    path: ['action'],
                    in: query.actions
                }
            });
        }

        if (query.results && query.results.length > 0) {
            where.AND.push({
                metadata: {
                    path: ['result'],
                    in: query.results
                }
            });
        }

        if (query.dateFrom || query.dateTo) {
            where.createdAt = {};
            if (query.dateFrom) {
                where.createdAt.gte = query.dateFrom;
            }
            if (query.dateTo) {
                where.createdAt.lte = query.dateTo;
            }
        }

        if (query.ipAddress) {
            where.AND.push({
                metadata: {
                    path: ['ipAddress'],
                    equals: query.ipAddress
                }
            });
        }

        const limit = query.limit || 50;
        const offset = query.offset || 0;

        const [logs, total] = await Promise.all([
            this.prisma.payment.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                take: limit,
                skip: offset,
                select: {
                    id: true,
                    userId: true,
                    amount: true,
                    currency: true,
                    status: true,
                    platformSubscriptionId: true,
                    providerPaymentId: true,
                    metadata: true,
                    createdAt: true
                }
            }),
            this.prisma.payment.count({ where })
        ]);

        return {
            logs: logs.map(log => ({
                id: log.id,
                userId: log.userId,
                subscriptionId: log.platformSubscriptionId,
                amount: log.amount,
                currency: log.currency,
                status: log.status,
                providerTransactionId: log.providerPaymentId,
                timestamp: log.createdAt,
                ...(log.metadata as any)
            })),
            total,
            pagination: {
                limit,
                offset,
                hasMore: offset + limit < total
            }
        };
    }

    /**
     * Generate payment audit summary
     */
    async generatePaymentAuditSummary(
        userId?: string,
        dateFrom?: Date,
        dateTo?: Date
    ): Promise<PaymentAuditSummary> {
        const where: any = {
            metadata: {
                path: ['auditEvent'],
                equals: true
            }
        };

        if (userId) {
            where.userId = userId;
        }

        if (dateFrom || dateTo) {
            where.createdAt = {};
            if (dateFrom) {
                where.createdAt.gte = dateFrom;
            }
            if (dateTo) {
                where.createdAt.lte = dateTo;
            }
        }

        const logs = await this.prisma.payment.findMany({
            where,
            select: {
                amount: true,
                metadata: true,
                createdAt: true
            }
        });

        const summary: PaymentAuditSummary = {
            totalEvents: logs.length,
            successfulPayments: 0,
            failedPayments: 0,
            duplicatesDetected: 0,
            rateLimitViolations: 0,
            securityViolations: 0,
            averagePaymentAmount: 0,
            topFailureReasons: [],
            paymentMethodDistribution: [],
            hourlyDistribution: Array.from({ length: 24 }, (_, i) => ({ hour: i, count: 0 }))
        };

        const failureReasons: Record<string, number> = {};
        const paymentMethods: Record<string, number> = {};
        let totalPaymentAmount = 0;
        let paymentCount = 0;

        for (const log of logs) {
            const metadata = log.metadata as any;

            // Count by result
            if (metadata.result === 'SUCCESS') {
                summary.successfulPayments++;
            } else if (metadata.result === 'FAILURE') {
                summary.failedPayments++;
            }

            // Count specific actions
            if (metadata.action === PaymentAuditAction.DUPLICATE_DETECTED) {
                summary.duplicatesDetected++;
            }
            if (metadata.action === PaymentAuditAction.RATE_LIMIT_EXCEEDED) {
                summary.rateLimitViolations++;
            }
            if (metadata.action === PaymentAuditAction.SECURITY_VIOLATION ||
                metadata.action === PaymentAuditAction.FRAUD_DETECTED) {
                summary.securityViolations++;
            }

            // Collect failure reasons
            if (metadata.result === 'FAILURE' && metadata.reason) {
                failureReasons[metadata.reason] = (failureReasons[metadata.reason] || 0) + 1;
            }

            // Collect payment methods
            if (metadata.paymentMethod) {
                paymentMethods[metadata.paymentMethod] = (paymentMethods[metadata.paymentMethod] || 0) + 1;
            }

            // Calculate payment amounts
            if (log.amount > 0) {
                totalPaymentAmount += log.amount;
                paymentCount++;
            }

            // Hourly distribution
            const hour = log.createdAt.getHours();
            summary.hourlyDistribution[hour]!.count++;
        }

        // Calculate average payment amount
        summary.averagePaymentAmount = paymentCount > 0 ? totalPaymentAmount / paymentCount : 0;

        // Top failure reasons
        summary.topFailureReasons = Object.entries(failureReasons)
            .map(([reason, count]) => ({ reason, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);

        // Payment method distribution
        summary.paymentMethodDistribution = Object.entries(paymentMethods)
            .map(([method, count]) => ({ method, count }))
            .sort((a, b) => b.count - a.count);

        return summary;
    }

    /**
     * Get payment audit events for a specific payment
     */
    async getPaymentAuditTrail(paymentId: string): Promise<any[]> {
        const logs = await this.prisma.payment.findMany({
            where: {
                metadata: {
                    path: ['auditEvent'],
                    equals: true
                },
                OR: [
                    { id: paymentId },
                    {
                        metadata: {
                            path: ['paymentId'],
                            equals: paymentId
                        }
                    }
                ]
            },
            orderBy: { createdAt: 'asc' },
            select: {
                id: true,
                userId: true,
                amount: true,
                currency: true,
                status: true,
                metadata: true,
                createdAt: true
            }
        });

        return logs.map(log => ({
            id: log.id,
            userId: log.userId,
            amount: log.amount,
            currency: log.currency,
            status: log.status,
            timestamp: log.createdAt,
            ...(log.metadata as any)
        }));
    }

    /**
     * Clean up old audit logs (older than specified days)
     */
    async cleanupOldAuditLogs(olderThanDays: number = 90): Promise<number> {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

        const result = await this.prisma.payment.deleteMany({
            where: {
                metadata: {
                    path: ['auditEvent'],
                    equals: true
                },
                createdAt: {
                    lt: cutoffDate
                }
            }
        });

        return result.count;
    }

    /**
     * Map audit result to payment status
     */
    private mapResultToPaymentStatus(result: 'SUCCESS' | 'FAILURE' | 'PENDING'): PaymentStatus {
        switch (result) {
            case 'SUCCESS':
                return PaymentStatus.CAPTURED;
            case 'FAILURE':
                return PaymentStatus.FAILED;
            case 'PENDING':
                return PaymentStatus.PENDING;
            default:
                return PaymentStatus.PENDING;
        }
    }

    /**
     * Check if an event is high priority and needs security audit log
     */
    private isHighPriorityEvent(action: PaymentAuditAction): boolean {
        const highPriorityActions = [
            PaymentAuditAction.DUPLICATE_DETECTED,
            PaymentAuditAction.RATE_LIMIT_EXCEEDED,
            PaymentAuditAction.FRAUD_DETECTED,
            PaymentAuditAction.SECURITY_VIOLATION,
            PaymentAuditAction.WEBHOOK_FAILED
        ];

        return highPriorityActions.includes(action);
    }

    /**
     * Create a security audit log for high-priority events
     */
    private async createSecurityAuditLog(event: PaymentAuditEvent, auditLogId: string): Promise<void> {
        try {
            await this.prisma.securityAuditLog.create({
                data: {
                    userId: event.userId,
                    action: event.action,
                    resource: 'PAYMENT',
                    resourceId: event.paymentId || auditLogId,
                    ipAddress: event.ipAddress || 'unknown',
                    userAgent: event.userAgent || 'unknown',
                    result: event.result === 'SUCCESS' ? 'ALLOWED' : 'DENIED',
                    reason: event.reason,
                    metadata: {
                        paymentAuditLogId: auditLogId,
                        subscriptionId: event.subscriptionId,
                        amount: event.amount,
                        currency: event.currency,
                        paymentMethod: event.paymentMethod,
                        providerTransactionId: event.providerTransactionId,
                        sessionId: event.sessionId,
                        ...event.metadata
                    }
                }
            });
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to create security audit log:', error);
            // Don't throw - this is a secondary logging mechanism
        }
    }
}

/**
 * Singleton instance for the payment audit service
 */
let paymentAuditServiceInstance: PaymentAuditService | null = null;

export const createPaymentAuditService = (prisma: PrismaClient): PaymentAuditService => {
    if (!paymentAuditServiceInstance) {
        paymentAuditServiceInstance = new PaymentAuditService(prisma);
    }
    return paymentAuditServiceInstance;
};
