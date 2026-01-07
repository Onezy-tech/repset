import { AuditAction, PrismaClient } from "@/lib/prisma/generated/client";

/**
 * Service for creating audit trail entries for financial operations
 * Implements Requirements 8.1-8.7: Audit Trail for Financial Operations
 */
export class AuditTrailService {
    constructor(
        private prisma: PrismaClient,
        private userId: string
    ) { }

    /**
     * Creates an audit log entry for payment creation
     * Requirement 8.1: Create audit log entry for every payment creation
     */
    async logPaymentCreation({
        subscriptionId,
        paymentId,
        amount,
        paymentType,
        discountAmount,
        finalAmount,
        reason
    }: {
        subscriptionId?: string;
        paymentId: string;
        amount: number;
        paymentType: string;
        discountAmount?: number;
        finalAmount: number;
        reason?: string;
    }): Promise<void> {
        if (!subscriptionId) {
            // If no subscription, we can't log to SubscriptionAuditLog
            // This is acceptable for platform-level payments
            return;
        }

        try {
            await this.prisma.subscriptionAuditLog.create({
                data: {
                    subscriptionId,
                    action: 'PAYMENT_RECORDED' as AuditAction,
                    oldValue: undefined,
                    newValue: {
                        paymentId,
                        amount,
                        paymentType,
                        discountAmount: discountAmount || 0,
                        finalAmount,
                        timestamp: new Date().toISOString()
                    },
                    reason: reason || `Payment created: ${paymentId}`,
                    performedBy: this.userId
                }
            });
        } catch (error) {
            // Log error but don't throw - audit log failure shouldn't block payment
            console.error('Failed to create payment creation audit log:', error);
        }
    }

    /**
     * Creates an audit log entry for payment status change
     * Requirement 8.2: Create audit log entry for every payment status change
     */
    async logPaymentStatusChange({
        subscriptionId,
        paymentId,
        oldStatus,
        newStatus,
        reason
    }: {
        subscriptionId?: string;
        paymentId: string;
        oldStatus: string;
        newStatus: string;
        reason?: string;
    }): Promise<void> {
        if (!subscriptionId) {
            return;
        }

        try {
            await this.prisma.subscriptionAuditLog.create({
                data: {
                    subscriptionId,
                    action: 'STATUS_CHANGED' as AuditAction,
                    oldValue: {
                        paymentId,
                        status: oldStatus
                    },
                    newValue: {
                        paymentId,
                        status: newStatus
                    },
                    reason: reason || `Payment status changed from ${oldStatus} to ${newStatus}`,
                    performedBy: this.userId
                }
            });
        } catch (error) {
            console.error('Failed to create payment status change audit log:', error);
        }
    }

    /**
     * Creates an audit log entry for subscription status change
     * Requirement 8.3: Create audit log entry for every subscription status change
     */
    async logSubscriptionStatusChange({
        subscriptionId,
        oldStatus,
        newStatus,
        reason
    }: {
        subscriptionId: string;
        oldStatus: string;
        newStatus: string;
        reason?: string;
    }): Promise<void> {
        try {
            await this.prisma.subscriptionAuditLog.create({
                data: {
                    subscriptionId,
                    action: 'STATUS_CHANGED' as AuditAction,
                    oldValue: {
                        status: oldStatus
                    },
                    newValue: {
                        status: newStatus
                    },
                    reason: reason || `Subscription status changed from ${oldStatus} to ${newStatus}`,
                    performedBy: this.userId
                }
            });
        } catch (error) {
            console.error('Failed to create subscription status change audit log:', error);
        }
    }

    /**
     * Creates an audit log entry for outstanding amount adjustment
     * Requirement 8.4: Create audit log entry for every outstanding amount adjustment
     */
    async logOutstandingAmountAdjustment({
        subscriptionId,
        oldAmount,
        newAmount,
        totalPaid,
        reason
    }: {
        subscriptionId: string;
        oldAmount: number;
        newAmount: number;
        totalPaid: number;
        reason?: string;
    }): Promise<void> {
        try {
            await this.prisma.subscriptionAuditLog.create({
                data: {
                    subscriptionId,
                    action: 'PAYMENT_RECORDED' as AuditAction,
                    oldValue: {
                        outstandingAmount: oldAmount
                    },
                    newValue: {
                        outstandingAmount: newAmount,
                        totalPaid
                    },
                    reason: reason || `Outstanding amount adjusted from ${oldAmount} to ${newAmount}`,
                    performedBy: this.userId
                }
            });
        } catch (error) {
            console.error('Failed to create outstanding amount adjustment audit log:', error);
        }
    }

    /**
     * Creates an audit log entry for discount application
     * Requirement 8.1: Track discount applications as part of payment creation
     */
    async logDiscountApplication({
        subscriptionId,
        paymentId,
        discountType,
        discountValue,
        discountAmount,
        originalAmount,
        finalAmount,
        reason
    }: {
        subscriptionId?: string;
        paymentId: string;
        discountType: string;
        discountValue: number;
        discountAmount: number;
        originalAmount: number;
        finalAmount: number;
        reason?: string;
    }): Promise<void> {
        if (!subscriptionId) {
            return;
        }

        try {
            await this.prisma.subscriptionAuditLog.create({
                data: {
                    subscriptionId,
                    action: 'DISCOUNT_APPLIED' as AuditAction,
                    oldValue: {
                        amount: originalAmount
                    },
                    newValue: {
                        paymentId,
                        discountType,
                        discountValue,
                        discountAmount,
                        finalAmount
                    },
                    reason: reason || `Discount applied: ${discountType} - ${discountValue}`,
                    performedBy: this.userId
                }
            });
        } catch (error) {
            console.error('Failed to create discount application audit log:', error);
        }
    }

    /**
     * Creates an audit log entry for subscription extension
     */
    async logSubscriptionExtension({
        subscriptionId,
        extensionDays,
        oldEndDate,
        newEndDate,
        reason
    }: {
        subscriptionId: string;
        extensionDays: number;
        oldEndDate: Date;
        newEndDate: Date;
        reason?: string;
    }): Promise<void> {
        try {
            await this.prisma.subscriptionAuditLog.create({
                data: {
                    subscriptionId,
                    action: 'EXTENDED' as AuditAction,
                    oldValue: {
                        currentPeriodEnd: oldEndDate.toISOString()
                    },
                    newValue: {
                        currentPeriodEnd: newEndDate.toISOString(),
                        extensionDays
                    },
                    reason: reason || `Subscription extended by ${extensionDays} days`,
                    performedBy: this.userId
                }
            });
        } catch (error) {
            console.error('Failed to create subscription extension audit log:', error);
        }
    }

    /**
     * Creates an audit log entry for subscription suspension
     */
    async logSubscriptionSuspension({
        subscriptionId,
        reason
    }: {
        subscriptionId: string;
        reason?: string;
    }): Promise<void> {
        try {
            await this.prisma.subscriptionAuditLog.create({
                data: {
                    subscriptionId,
                    action: 'SUSPENDED' as AuditAction,
                    oldValue: undefined,
                    newValue: {
                        suspendedAt: new Date().toISOString()
                    },
                    reason: reason || 'Subscription suspended',
                    performedBy: this.userId
                }
            });
        } catch (error) {
            console.error('Failed to create subscription suspension audit log:', error);
        }
    }

    /**
     * Creates an audit log entry for subscription cancellation
     */
    async logSubscriptionCancellation({
        subscriptionId,
        reason
    }: {
        subscriptionId: string;
        reason?: string;
    }): Promise<void> {
        try {
            await this.prisma.subscriptionAuditLog.create({
                data: {
                    subscriptionId,
                    action: 'CANCELLED' as AuditAction,
                    oldValue: undefined,
                    newValue: {
                        cancelledAt: new Date().toISOString()
                    },
                    reason: reason || 'Subscription cancelled',
                    performedBy: this.userId
                }
            });
        } catch (error) {
            console.error('Failed to create subscription cancellation audit log:', error);
        }
    }

    /**
     * Queries audit logs for a subscription
     * Requirement 8.6: Allow querying audit logs by entity type, entity ID, date range, and user
     */
    async getSubscriptionAuditLogs({
        subscriptionId,
        actions,
        dateRange,
        performedBy
    }: {
        subscriptionId: string;
        actions?: AuditAction[];
        dateRange?: {
            start: Date;
            end: Date;
        };
        performedBy?: string;
    }) {
        const where: any = {
            subscriptionId
        };

        if (actions && actions.length > 0) {
            where.action = { in: actions };
        }

        if (dateRange) {
            where.createdAt = {
                gte: dateRange.start,
                lte: dateRange.end
            };
        }

        if (performedBy) {
            where.performedBy = performedBy;
        }

        return await this.prisma.subscriptionAuditLog.findMany({
            where,
            include: {
                performedByUser: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                },
                subscription: {
                    select: {
                        id: true,
                        status: true,
                        plan: {
                            select: {
                                name: true,
                                price: true
                            }
                        }
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
    }

    /**
     * Gets audit logs for multiple subscriptions (for gym-level reporting)
     */
    async getGymAuditLogs({
        gymId,
        actions,
        dateRange,
        performedBy,
        limit = 100
    }: {
        gymId: string;
        actions?: AuditAction[];
        dateRange?: {
            start: Date;
            end: Date;
        };
        performedBy?: string;
        limit?: number;
    }) {
        const where: any = {
            subscription: {
                plan: {
                    gymId
                }
            }
        };

        if (actions && actions.length > 0) {
            where.action = { in: actions };
        }

        if (dateRange) {
            where.createdAt = {
                gte: dateRange.start,
                lte: dateRange.end
            };
        }

        if (performedBy) {
            where.performedBy = performedBy;
        }

        return await this.prisma.subscriptionAuditLog.findMany({
            where,
            include: {
                performedByUser: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                },
                subscription: {
                    select: {
                        id: true,
                        status: true,
                        memberProfile: {
                            select: {
                                user: {
                                    select: {
                                        name: true,
                                        email: true
                                    }
                                }
                            }
                        },
                        plan: {
                            select: {
                                name: true,
                                price: true
                            }
                        }
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: limit
        });
    }
}
