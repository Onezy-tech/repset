/**
 * Enhanced Audit Logging Service
 * Implements requirement 5.4 - Create audit logging for all subscription and payment operations
 */

import { logger } from "@/lib/logger";
import {  PrismaClient  } from "@/lib/prisma/generated/client.js";

export interface AuditLogEntry {
    userId?: string;
    sessionId?: string;
    action: string;
    resource: string;
    resourceId?: string;
    gymId?: string;
    result: 'SUCCESS' | 'FAILURE' | 'DENIED';
    reason?: string;
    ipAddress?: string;
    userAgent?: string;
    requestId?: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    metadata?: Record<string, any>;
}

export interface SubscriptionAuditEntry {
    subscriptionId: string;
    action: 'CREATED' | 'STATUS_CHANGED' | 'EXTENDED' | 'SUSPENDED' | 'CANCELLED' | 'PAYMENT_RECORDED' | 'DISCOUNT_APPLIED' | 'GYM_STATUS_SYNC' | 'UPGRADED' | 'DOWNGRADED';
    oldValue?: any;
    newValue?: any;
    reason?: string;
    performedBy: string;
    metadata?: Record<string, any>;
}

export interface PaymentAuditEntry {
    paymentId?: string;
    subscriptionId?: string;
    action: 'PAYMENT_INITIATED' | 'PAYMENT_COMPLETED' | 'PAYMENT_FAILED' | 'REFUND_INITIATED' | 'REFUND_COMPLETED' | 'BILLING_VISIBILITY_SETUP';
    amount?: number;
    currency?: string;
    paymentMethod?: string;
    providerTransactionId?: string;
    userId: string;
    result: 'SUCCESS' | 'FAILURE';
    reason?: string;
    metadata?: Record<string, any>;
}

/**
 * Enhanced Audit Logger Class
 * Provides comprehensive audit logging for security, subscription, and payment operations
 */
export class EnhancedAuditLogger {
    private prisma: PrismaClient;

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
    }

    /**
     * Log security audit events
     * Stores in SecurityAuditLog table for compliance and monitoring
     */
    async logSecurityEvent(entry: AuditLogEntry): Promise<string> {
        try {
            const auditLog = await this.prisma.securityAuditLog.create({
                data: {
                    userId: entry.userId || 'system',
                    sessionId: entry.sessionId,
                    action: entry.action,
                    resource: entry.resource,
                    resourceId: entry.resourceId,
                    gymId: entry.gymId,
                    result: entry.result === 'SUCCESS' ? 'ALLOWED' : 'DENIED',
                    reason: entry.reason,
                    ipAddress: entry.ipAddress || 'unknown',
                    userAgent: entry.userAgent || 'unknown',
                    requestId: entry.requestId,
                    severity: entry.severity,
                    metadata: entry.metadata || {}
                }
            });

            logger.info("Security audit event logged", {
                auditLogId: auditLog.id,
                action: entry.action,
                resource: entry.resource,
                result: entry.result,
                severity: entry.severity
            });

            return auditLog.id;

        } catch (error) {
            logger.error("Failed to log security audit event", {
                error: error instanceof Error ? error.message : error,
                entry: {
                    action: entry.action,
                    resource: entry.resource,
                    userId: entry.userId
                }
            });

            // Return a fallback ID so operations can continue
            return `fallback_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        }
    }

    /**
     * Log subscription audit events
     * Stores in SubscriptionAuditLog table for subscription lifecycle tracking
     */
    async logSubscriptionEvent(entry: SubscriptionAuditEntry): Promise<string> {
        try {
            const auditLog = await this.prisma.subscriptionAuditLog.create({
                data: {
                    subscriptionId: entry.subscriptionId,
                    action: entry.action,
                    oldValue: entry.oldValue || {},
                    newValue: entry.newValue || {},
                    reason: entry.reason,
                    performedBy: entry.performedBy
                }
            });

            logger.info("Subscription audit event logged", {
                auditLogId: auditLog.id,
                subscriptionId: entry.subscriptionId,
                action: entry.action,
                performedBy: entry.performedBy
            });

            return auditLog.id;

        } catch (error) {
            logger.error("Failed to log subscription audit event", {
                error: error instanceof Error ? error.message : error,
                entry: {
                    subscriptionId: entry.subscriptionId,
                    action: entry.action,
                    performedBy: entry.performedBy
                }
            });

            return `fallback_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        }
    }

    /**
     * Log payment audit events
     * Creates comprehensive audit trail for all payment operations
     */
    async logPaymentEvent(entry: PaymentAuditEntry): Promise<string> {
        try {
            // Create a security audit log entry for payment events
            const auditLogId = await this.logSecurityEvent({
                userId: entry.userId,
                action: entry.action,
                resource: 'PAYMENT',
                resourceId: entry.paymentId,
                result: entry.result,
                reason: entry.reason,
                severity: entry.result === 'FAILURE' ? 'MEDIUM' : 'LOW',
                metadata: {
                    subscriptionId: entry.subscriptionId,
                    amount: entry.amount,
                    currency: entry.currency,
                    paymentMethod: entry.paymentMethod,
                    providerTransactionId: entry.providerTransactionId,
                    ...entry.metadata
                }
            });

            logger.info("Payment audit event logged", {
                auditLogId,
                paymentId: entry.paymentId,
                action: entry.action,
                result: entry.result,
                amount: entry.amount,
                userId: entry.userId
            });

            return auditLogId;

        } catch (error) {
            logger.error("Failed to log payment audit event", {
                error: error instanceof Error ? error.message : error,
                entry: {
                    paymentId: entry.paymentId,
                    action: entry.action,
                    userId: entry.userId
                }
            });

            return `fallback_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        }
    }

    /**
     * Log webhook processing events
     * Provides audit trail for all webhook operations
     */
    async logWebhookEvent(data: {
        source: string;
        eventType: string;
        eventId?: string;
        processingResult: 'SUCCESS' | 'FAILURE';
        processingTimeMs?: number;
        error?: string;
        ipAddress?: string;
        metadata?: Record<string, any>;
    }): Promise<string> {
        try {
            const auditLogId = await this.logSecurityEvent({
                action: 'WEBHOOK_PROCESSED',
                resource: 'WEBHOOK',
                resourceId: data.eventId,
                result: data.processingResult,
                reason: data.error,
                ipAddress: data.ipAddress,
                severity: data.processingResult === 'FAILURE' ? 'MEDIUM' : 'LOW',
                metadata: {
                    source: data.source,
                    eventType: data.eventType,
                    processingTimeMs: data.processingTimeMs,
                    ...data.metadata
                }
            });

            logger.info("Webhook audit event logged", {
                auditLogId,
                source: data.source,
                eventType: data.eventType,
                result: data.processingResult,
                processingTimeMs: data.processingTimeMs
            });

            return auditLogId;

        } catch (error) {
            logger.error("Failed to log webhook audit event", {
                error: error instanceof Error ? error.message : error,
                data: {
                    source: data.source,
                    eventType: data.eventType,
                    result: data.processingResult
                }
            });

            return `fallback_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        }
    }

    /**
     * Log API access events for sensitive endpoints
     */
    async logAPIAccess(data: {
        userId?: string;
        endpoint: string;
        method: string;
        statusCode: number;
        responseTimeMs?: number;
        ipAddress?: string;
        userAgent?: string;
        requestId?: string;
        metadata?: Record<string, any>;
    }): Promise<string> {
        try {
            const severity = this.getAPIAccessSeverity(data.endpoint, data.statusCode);
            const result = data.statusCode < 400 ? 'SUCCESS' : 'FAILURE';

            const auditLogId = await this.logSecurityEvent({
                userId: data.userId,
                action: 'API_ACCESS',
                resource: 'API_ENDPOINT',
                resourceId: `${data.method}:${data.endpoint}`,
                result,
                ipAddress: data.ipAddress,
                userAgent: data.userAgent,
                requestId: data.requestId,
                severity,
                metadata: {
                    method: data.method,
                    statusCode: data.statusCode,
                    responseTimeMs: data.responseTimeMs,
                    ...data.metadata
                }
            });

            // Only log successful requests at debug level to reduce noise
            if (result === 'SUCCESS') {
                logger.debug("API access logged", {
                    auditLogId,
                    endpoint: data.endpoint,
                    method: data.method,
                    statusCode: data.statusCode,
                    userId: data.userId
                });
            } else {
                logger.warn("Failed API access logged", {
                    auditLogId,
                    endpoint: data.endpoint,
                    method: data.method,
                    statusCode: data.statusCode,
                    userId: data.userId
                });
            }

            return auditLogId;

        } catch (error) {
            logger.error("Failed to log API access event", {
                error: error instanceof Error ? error.message : error,
                data: {
                    endpoint: data.endpoint,
                    method: data.method,
                    statusCode: data.statusCode,
                    userId: data.userId
                }
            });

            return `fallback_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        }
    }

    /**
     * Get audit logs with filtering and pagination
     */
    async getAuditLogs(options: {
        userId?: string;
        action?: string;
        resource?: string;
        result?: 'ALLOWED' | 'DENIED';
        severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
        startDate?: Date;
        endDate?: Date;
        limit?: number;
        offset?: number;
    }) {
        try {
            const where: any = {};

            if (options.userId) where.userId = options.userId;
            if (options.action) where.action = options.action;
            if (options.resource) where.resource = options.resource;
            if (options.result) where.result = options.result;
            if (options.severity) where.severity = options.severity;

            if (options.startDate || options.endDate) {
                where.timestamp = {};
                if (options.startDate) where.timestamp.gte = options.startDate;
                if (options.endDate) where.timestamp.lte = options.endDate;
            }

            const auditLogs = await this.prisma.securityAuditLog.findMany({
                where,
                orderBy: { timestamp: 'desc' },
                take: options.limit || 100,
                skip: options.offset || 0,
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true
                        }
                    },
                    gym: {
                        select: {
                            id: true,
                            name: true
                        }
                    }
                }
            });

            return auditLogs;

        } catch (error) {
            logger.error("Failed to retrieve audit logs", {
                error: error instanceof Error ? error.message : error,
                options
            });

            return [];
        }
    }

    /**
     * Get security metrics for monitoring dashboard
     */
    async getSecurityMetrics(timeRange: { startDate: Date; endDate: Date }) {
        try {
            const metrics = await this.prisma.securityAuditLog.groupBy({
                by: ['result', 'severity'],
                where: {
                    timestamp: {
                        gte: timeRange.startDate,
                        lte: timeRange.endDate
                    }
                },
                _count: {
                    id: true
                }
            });

            return metrics;

        } catch (error) {
            logger.error("Failed to get security metrics", {
                error: error instanceof Error ? error.message : error,
                timeRange
            });

            return [];
        }
    }

    /**
     * Determine severity level for API access events
     */
    private getAPIAccessSeverity(endpoint: string, statusCode: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
        // Payment and subscription endpoints are more sensitive
        const sensitiveEndpoints = ['/api/trpc/subscription', '/api/webhooks/razorpay', '/payment'];
        const isSensitive = sensitiveEndpoints.some(path => endpoint.includes(path));

        if (statusCode >= 500) {
            return isSensitive ? 'HIGH' : 'MEDIUM';
        }

        if (statusCode >= 400) {
            return isSensitive ? 'MEDIUM' : 'LOW';
        }

        return 'LOW';
    }
}

/**
 * Factory function to create audit logger with Prisma client
 */
export function createAuditLogger(prisma: PrismaClient): EnhancedAuditLogger {
    return new EnhancedAuditLogger(prisma);
}