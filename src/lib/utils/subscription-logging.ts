/**
 * Comprehensive logging utilities for subscription operations
 */

import {  GymStatus, SubscriptionStatus, TrialStatus  } from "@/lib/prisma/generated/client.js";
import { logger } from '../logger';

export interface TrialOperationContext {
    subscriptionId: string;
    adminProfileId: string;
    planId?: string;
    gymId?: string;
    trialStatus?: TrialStatus;
    subscriptionStatus?: SubscriptionStatus;
    operation: string;
    requestId?: string;
    userId?: string;
    metadata?: Record<string, any>;
}

export interface PaymentOperationContext {
    subscriptionId?: string;
    orderId?: string;
    paymentId?: string;
    amount?: number;
    currency?: string;
    operation: string;
    razorpayData?: any;
    requestId?: string;
    userId?: string;
    metadata?: Record<string, any>;
}

export interface MultiGymOperationContext {
    adminProfileId: string;
    subscriptionId?: string;
    gymIds?: string[];
    operation: string;
    statusChanges?: Array<{
        gymId: string;
        fromStatus: GymStatus;
        toStatus: GymStatus;
    }>;
    requestId?: string;
    userId?: string;
    metadata?: Record<string, any>;
}

/**
 * Trial operation logging utilities
 */
export class TrialOperationLogger {
    /**
     * Log trial subscription creation
     */
    static logTrialCreation(context: TrialOperationContext & {
        trialEndDate: Date;
        planName?: string;
    }) {
        logger.info('Trial subscription created', {
            operation: 'trial_creation',
            subscriptionId: context.subscriptionId,
            adminProfileId: context.adminProfileId,
            planId: context.planId,
            planName: context.planName,
            trialEndDate: context.trialEndDate,
            trialStatus: context.trialStatus,
            subscriptionStatus: context.subscriptionStatus,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }

    /**
     * Log trial status changes
     */
    static logTrialStatusChange(context: TrialOperationContext & {
        fromStatus: TrialStatus;
        toStatus: TrialStatus;
        reason: string;
    }) {
        logger.info('Trial status changed', {
            operation: 'trial_status_change',
            subscriptionId: context.subscriptionId,
            adminProfileId: context.adminProfileId,
            fromStatus: context.fromStatus,
            toStatus: context.toStatus,
            reason: context.reason,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }

    /**
     * Log trial expiry events
     */
    static logTrialExpiry(context: TrialOperationContext & {
        trialEndDate: Date;
        hasPaymentMethod: boolean;
        autoChargeAttempted: boolean;
        autoChargeSuccess?: boolean;
    }) {
        logger.warn('Trial subscription expired', {
            operation: 'trial_expiry',
            subscriptionId: context.subscriptionId,
            adminProfileId: context.adminProfileId,
            trialEndDate: context.trialEndDate,
            hasPaymentMethod: context.hasPaymentMethod,
            autoChargeAttempted: context.autoChargeAttempted,
            autoChargeSuccess: context.autoChargeSuccess,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }

    /**
     * Log trial conversion to active subscription
     */
    static logTrialConversion(context: TrialOperationContext & {
        paymentId?: string;
        orderId?: string;
        razorpaySubscriptionId?: string;
        conversionType: 'early' | 'expiry' | 'manual';
    }) {
        logger.info('Trial converted to active subscription', {
            operation: 'trial_conversion',
            subscriptionId: context.subscriptionId,
            adminProfileId: context.adminProfileId,
            paymentId: context.paymentId,
            orderId: context.orderId,
            razorpaySubscriptionId: context.razorpaySubscriptionId,
            conversionType: context.conversionType,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }

    /**
     * Log trial operation errors
     */
    static logTrialError(context: TrialOperationContext & {
        error: Error;
        errorCode?: string;
        recoveryAction?: string;
    }) {
        logger.error('Trial operation failed', {
            operation: context.operation,
            subscriptionId: context.subscriptionId,
            adminProfileId: context.adminProfileId,
            error: {
                name: context.error.name,
                message: context.error.message,
                stack: context.error.stack,
                code: context.errorCode
            },
            recoveryAction: context.recoveryAction,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }
}

/**
 * Payment operation logging utilities
 */
export class PaymentOperationLogger {
    /**
     * Log payment order creation
     */
    static logPaymentOrderCreation(context: PaymentOperationContext & {
        amount: number;
        currency: string;
        planId?: string;
    }) {
        logger.info('Payment order created', {
            operation: 'payment_order_creation',
            subscriptionId: context.subscriptionId,
            orderId: context.orderId,
            amount: context.amount,
            currency: context.currency,
            planId: context.planId,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }

    /**
     * Log payment verification attempts
     */
    static logPaymentVerification(context: PaymentOperationContext & {
        success: boolean;
        signature?: string;
        verificationDetails?: any;
    }) {
        logger.info('Payment verification attempted', {
            operation: 'payment_verification',
            subscriptionId: context.subscriptionId,
            orderId: context.orderId,
            paymentId: context.paymentId,
            success: context.success,
            signature: context.signature ? '[REDACTED]' : undefined,
            verificationDetails: context.verificationDetails,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }

    /**
     * Log Razorpay subscription creation
     */
    static logRazorpaySubscriptionCreation(context: PaymentOperationContext & {
        razorpaySubscriptionId: string;
        planId: string;
        startDate?: Date;
    }) {
        logger.info('Razorpay subscription created', {
            operation: 'razorpay_subscription_creation',
            subscriptionId: context.subscriptionId,
            razorpaySubscriptionId: context.razorpaySubscriptionId,
            planId: context.planId,
            startDate: context.startDate,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }

    /**
     * Log payment processing errors
     */
    static logPaymentError(context: PaymentOperationContext & {
        error: Error;
        errorCode?: string;
        retryable?: boolean;
        retryCount?: number;
    }) {
        logger.error('Payment processing failed', {
            operation: context.operation,
            subscriptionId: context.subscriptionId,
            orderId: context.orderId,
            paymentId: context.paymentId,
            error: {
                name: context.error.name,
                message: context.error.message,
                stack: context.error.stack,
                code: context.errorCode
            },
            retryable: context.retryable,
            retryCount: context.retryCount,
            razorpayData: context.razorpayData,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }

    /**
     * Log payment retry attempts
     */
    static logPaymentRetry(context: PaymentOperationContext & {
        retryCount: number;
        maxRetries: number;
        nextRetryDelay?: number;
    }) {
        logger.warn('Payment operation retry', {
            operation: 'payment_retry',
            subscriptionId: context.subscriptionId,
            orderId: context.orderId,
            paymentId: context.paymentId,
            retryCount: context.retryCount,
            maxRetries: context.maxRetries,
            nextRetryDelay: context.nextRetryDelay,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }
}

/**
 * Multi-gym operation logging utilities
 */
export class MultiGymOperationLogger {
    /**
     * Log gym registration under subscription
     */
    static logGymRegistration(context: MultiGymOperationContext & {
        gymId: string;
        gymName?: string;
        inheritedStatus: GymStatus;
        planLimit?: number;
        currentCount?: number;
    }) {
        logger.info('Gym registered under subscription', {
            operation: 'gym_registration',
            adminProfileId: context.adminProfileId,
            subscriptionId: context.subscriptionId,
            gymId: context.gymId,
            gymName: context.gymName,
            inheritedStatus: context.inheritedStatus,
            planLimit: context.planLimit,
            currentCount: context.currentCount,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }

    /**
     * Log status propagation across multiple gyms
     */
    static logStatusPropagation(context: MultiGymOperationContext & {
        totalGyms: number;
        successfulUpdates: number;
        failedUpdates: number;
        newStatus: GymStatus;
    }) {
        logger.info('Status propagated to multiple gyms', {
            operation: 'status_propagation',
            adminProfileId: context.adminProfileId,
            subscriptionId: context.subscriptionId,
            totalGyms: context.totalGyms,
            successfulUpdates: context.successfulUpdates,
            failedUpdates: context.failedUpdates,
            newStatus: context.newStatus,
            statusChanges: context.statusChanges,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }

    /**
     * Log gym limit checks
     */
    static logGymLimitCheck(context: MultiGymOperationContext & {
        currentCount: number;
        limit: number;
        allowed: boolean;
        planName?: string;
    }) {
        logger.info('Gym limit check performed', {
            operation: 'gym_limit_check',
            adminProfileId: context.adminProfileId,
            subscriptionId: context.subscriptionId,
            currentCount: context.currentCount,
            limit: context.limit,
            allowed: context.allowed,
            planName: context.planName,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }

    /**
     * Log multi-gym operation errors
     */
    static logMultiGymError(context: MultiGymOperationContext & {
        error: Error;
        errorCode?: string;
        affectedGyms?: string[];
    }) {
        logger.error('Multi-gym operation failed', {
            operation: context.operation,
            adminProfileId: context.adminProfileId,
            subscriptionId: context.subscriptionId,
            gymIds: context.gymIds,
            affectedGyms: context.affectedGyms,
            error: {
                name: context.error.name,
                message: context.error.message,
                stack: context.error.stack,
                code: context.errorCode
            },
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }
}

/**
 * Audit trail logging for subscription operations
 */
export class SubscriptionAuditLogger {
    /**
     * Log subscription lifecycle events
     */
    static logSubscriptionLifecycle(context: {
        subscriptionId: string;
        adminProfileId: string;
        event: 'created' | 'activated' | 'suspended' | 'cancelled' | 'expired' | 'upgraded' | 'downgraded';
        fromStatus?: SubscriptionStatus;
        toStatus?: SubscriptionStatus;
        reason?: string;
        requestId?: string;
        userId?: string;
        metadata?: Record<string, any>;
    }) {
        logger.info('Subscription lifecycle event', {
            operation: 'subscription_lifecycle',
            subscriptionId: context.subscriptionId,
            adminProfileId: context.adminProfileId,
            event: context.event,
            fromStatus: context.fromStatus,
            toStatus: context.toStatus,
            reason: context.reason,
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }

    /**
     * Log critical subscription failures with recovery options
     */
    static logCriticalFailure(context: {
        subscriptionId?: string;
        adminProfileId?: string;
        operation: string;
        error: Error;
        recoveryOptions?: string[];
        impactedServices?: string[];
        requestId?: string;
        userId?: string;
        metadata?: Record<string, any>;
    }) {
        logger.error('Critical subscription failure', {
            operation: context.operation,
            subscriptionId: context.subscriptionId,
            adminProfileId: context.adminProfileId,
            error: {
                name: context.error.name,
                message: context.error.message,
                stack: context.error.stack
            },
            recoveryOptions: context.recoveryOptions,
            impactedServices: context.impactedServices,
            severity: 'CRITICAL',
            timestamp: new Date().toISOString(),
            requestId: context.requestId,
            userId: context.userId,
            metadata: context.metadata
        });
    }
}

/**
 * Utility function to create request context for logging
 */
export function createLoggingContext(options: {
    requestId?: string;
    userId?: string;
    gymId?: string;
    operation: string;
    metadata?: Record<string, any>;
}) {
    return {
        requestId: options.requestId || `req_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
        userId: options.userId,
        gymId: options.gymId,
        operation: options.operation,
        timestamp: new Date().toISOString(),
        metadata: options.metadata || {}
    };
}