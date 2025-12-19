/**
 * Subscription-related error classes for trial management, payment processing, and multi-gym operations
 */

import { BaseAppError, ErrorCode, ErrorSeverity } from './error-types';

// Trial-specific error codes
export enum TrialErrorCode {
    TRIAL_ALREADY_EXISTS = 'TRIAL_ALREADY_EXISTS',
    TRIAL_NOT_FOUND = 'TRIAL_NOT_FOUND',
    TRIAL_EXPIRED = 'TRIAL_EXPIRED',
    TRIAL_INVALID_STATE = 'TRIAL_INVALID_STATE',
    TRIAL_CONVERSION_FAILED = 'TRIAL_CONVERSION_FAILED',
    TRIAL_DUPLICATE_CREATION = 'TRIAL_DUPLICATE_CREATION',
    TRIAL_INVALID_TRANSITION = 'TRIAL_INVALID_TRANSITION'
}

// Payment processing error codes
export enum PaymentProcessingErrorCode {
    RAZORPAY_ORDER_CREATION_FAILED = 'RAZORPAY_ORDER_CREATION_FAILED',
    RAZORPAY_SUBSCRIPTION_CREATION_FAILED = 'RAZORPAY_SUBSCRIPTION_CREATION_FAILED',
    PAYMENT_VERIFICATION_FAILED = 'PAYMENT_VERIFICATION_FAILED',
    PAYMENT_SIGNATURE_INVALID = 'PAYMENT_SIGNATURE_INVALID',
    PAYMENT_ORDER_NOT_FOUND = 'PAYMENT_ORDER_NOT_FOUND',
    PAYMENT_ALREADY_PROCESSED = 'PAYMENT_ALREADY_PROCESSED',
    RAZORPAY_SERVICE_UNAVAILABLE = 'RAZORPAY_SERVICE_UNAVAILABLE',
    PAYMENT_TIMEOUT = 'PAYMENT_TIMEOUT',
    PAYMENT_AMOUNT_MISMATCH = 'PAYMENT_AMOUNT_MISMATCH'
}

// Multi-gym error codes
export enum MultiGymErrorCode {
    GYM_LIMIT_EXCEEDED = 'GYM_LIMIT_EXCEEDED',
    INVALID_SUBSCRIPTION_FOR_MULTI_GYM = 'INVALID_SUBSCRIPTION_FOR_MULTI_GYM',
    STATUS_PROPAGATION_FAILED = 'STATUS_PROPAGATION_FAILED',
    GYM_REGISTRATION_FAILED = 'GYM_REGISTRATION_FAILED',
    MULTI_GYM_NOT_SUPPORTED = 'MULTI_GYM_NOT_SUPPORTED',
    SUBSCRIPTION_INHERITANCE_FAILED = 'SUBSCRIPTION_INHERITANCE_FAILED'
}

/**
 * Trial-specific error class with proper error codes and recovery actions
 */
export class TrialError extends BaseAppError {
    public readonly trialErrorCode: TrialErrorCode;
    public readonly recoveryAction?: string;
    public readonly subscriptionId?: string;
    public readonly trialStatus?: string;

    constructor(
        message: string,
        trialErrorCode: TrialErrorCode,
        options: {
            recoveryAction?: string;
            subscriptionId?: string;
            trialStatus?: string;
            userMessage?: string;
            context?: Record<string, any>;
            cause?: Error;
            requestId?: string;
            userId?: string;
            gymId?: string;
        } = {}
    ) {
        const statusCode = TrialError.getStatusCodeForTrialError(trialErrorCode);
        const severity = TrialError.getSeverityForTrialError(trialErrorCode);

        super(message, ErrorCode.VALIDATION_ERROR, statusCode, true, {
            ...options,
            severity,
            context: {
                ...options.context,
                trialErrorCode,
                subscriptionId: options.subscriptionId,
                trialStatus: options.trialStatus,
            }
        });

        this.name = 'TrialError';
        this.trialErrorCode = trialErrorCode;
        this.recoveryAction = options.recoveryAction;
        this.subscriptionId = options.subscriptionId;
        this.trialStatus = options.trialStatus;
    }

    private static getStatusCodeForTrialError(code: TrialErrorCode): number {
        switch (code) {
            case TrialErrorCode.TRIAL_NOT_FOUND:
                return 404;
            case TrialErrorCode.TRIAL_ALREADY_EXISTS:
            case TrialErrorCode.TRIAL_DUPLICATE_CREATION:
                return 409;
            case TrialErrorCode.TRIAL_EXPIRED:
            case TrialErrorCode.TRIAL_INVALID_STATE:
            case TrialErrorCode.TRIAL_INVALID_TRANSITION:
                return 400;
            case TrialErrorCode.TRIAL_CONVERSION_FAILED:
                return 500;
            default:
                return 400;
        }
    }

    private static getSeverityForTrialError(code: TrialErrorCode): ErrorSeverity {
        switch (code) {
            case TrialErrorCode.TRIAL_CONVERSION_FAILED:
                return ErrorSeverity.HIGH;
            case TrialErrorCode.TRIAL_EXPIRED:
            case TrialErrorCode.TRIAL_INVALID_STATE:
                return ErrorSeverity.MEDIUM;
            default:
                return ErrorSeverity.LOW;
        }
    }

    /**
     * Get user-friendly error message with recovery action
     */
    getUserMessage(): string {
        const baseMessage = this.userMessage || this.getDefaultUserMessage();
        return this.recoveryAction ? `${baseMessage} ${this.recoveryAction}` : baseMessage;
    }

    private getDefaultUserMessage(): string {
        switch (this.trialErrorCode) {
            case TrialErrorCode.TRIAL_ALREADY_EXISTS:
                return 'You already have an active trial subscription.';
            case TrialErrorCode.TRIAL_NOT_FOUND:
                return 'Trial subscription not found.';
            case TrialErrorCode.TRIAL_EXPIRED:
                return 'Your trial period has expired.';
            case TrialErrorCode.TRIAL_INVALID_STATE:
                return 'Trial subscription is in an invalid state.';
            case TrialErrorCode.TRIAL_CONVERSION_FAILED:
                return 'Failed to convert trial to active subscription.';
            case TrialErrorCode.TRIAL_DUPLICATE_CREATION:
                return 'Cannot create duplicate trial subscription.';
            case TrialErrorCode.TRIAL_INVALID_TRANSITION:
                return 'Invalid trial status transition.';
            default:
                return 'An error occurred with your trial subscription.';
        }
    }
}

/**
 * Payment processing error class for Razorpay integration failures
 */
export class PaymentProcessingError extends BaseAppError {
    public readonly paymentErrorCode: PaymentProcessingErrorCode;
    public readonly retryable: boolean;
    public readonly razorpayError?: any;
    public readonly orderId?: string;
    public readonly paymentId?: string;
    public readonly retryAfter?: number;

    constructor(
        message: string,
        paymentErrorCode: PaymentProcessingErrorCode,
        options: {
            retryable?: boolean;
            razorpayError?: any;
            orderId?: string;
            paymentId?: string;
            retryAfter?: number;
            userMessage?: string;
            context?: Record<string, any>;
            cause?: Error;
            requestId?: string;
            userId?: string;
            gymId?: string;
        } = {}
    ) {
        const statusCode = PaymentProcessingError.getStatusCodeForPaymentError(paymentErrorCode);
        const severity = PaymentProcessingError.getSeverityForPaymentError(paymentErrorCode);

        super(message, ErrorCode.EXTERNAL_SERVICE_ERROR, statusCode, true, {
            ...options,
            severity,
            context: {
                ...options.context,
                paymentErrorCode,
                orderId: options.orderId,
                paymentId: options.paymentId,
                razorpayError: options.razorpayError,
                retryable: options.retryable,
            }
        });

        this.name = 'PaymentProcessingError';
        this.paymentErrorCode = paymentErrorCode;
        this.retryable = options.retryable ?? PaymentProcessingError.isRetryableError(paymentErrorCode);
        this.razorpayError = options.razorpayError;
        this.orderId = options.orderId;
        this.paymentId = options.paymentId;
        this.retryAfter = options.retryAfter;
    }

    private static getStatusCodeForPaymentError(code: PaymentProcessingErrorCode): number {
        switch (code) {
            case PaymentProcessingErrorCode.PAYMENT_ORDER_NOT_FOUND:
                return 404;
            case PaymentProcessingErrorCode.PAYMENT_VERIFICATION_FAILED:
            case PaymentProcessingErrorCode.PAYMENT_SIGNATURE_INVALID:
            case PaymentProcessingErrorCode.PAYMENT_AMOUNT_MISMATCH:
                return 400;
            case PaymentProcessingErrorCode.PAYMENT_ALREADY_PROCESSED:
                return 409;
            case PaymentProcessingErrorCode.RAZORPAY_SERVICE_UNAVAILABLE:
                return 503;
            case PaymentProcessingErrorCode.PAYMENT_TIMEOUT:
                return 408;
            default:
                return 500;
        }
    }

    private static getSeverityForPaymentError(code: PaymentProcessingErrorCode): ErrorSeverity {
        switch (code) {
            case PaymentProcessingErrorCode.RAZORPAY_ORDER_CREATION_FAILED:
            case PaymentProcessingErrorCode.RAZORPAY_SUBSCRIPTION_CREATION_FAILED:
                return ErrorSeverity.HIGH;
            case PaymentProcessingErrorCode.PAYMENT_VERIFICATION_FAILED:
            case PaymentProcessingErrorCode.RAZORPAY_SERVICE_UNAVAILABLE:
                return ErrorSeverity.MEDIUM;
            default:
                return ErrorSeverity.LOW;
        }
    }

    private static isRetryableError(code: PaymentProcessingErrorCode): boolean {
        return [
            PaymentProcessingErrorCode.RAZORPAY_SERVICE_UNAVAILABLE,
            PaymentProcessingErrorCode.PAYMENT_TIMEOUT,
            PaymentProcessingErrorCode.RAZORPAY_ORDER_CREATION_FAILED,
            PaymentProcessingErrorCode.RAZORPAY_SUBSCRIPTION_CREATION_FAILED
        ].includes(code);
    }

    /**
     * Get user-friendly error message
     */
    getUserMessage(): string {
        if (this.userMessage) return this.userMessage;

        switch (this.paymentErrorCode) {
            case PaymentProcessingErrorCode.RAZORPAY_ORDER_CREATION_FAILED:
                return 'Failed to create payment order. Please try again.';
            case PaymentProcessingErrorCode.PAYMENT_VERIFICATION_FAILED:
                return 'Payment verification failed. Please contact support if the amount was deducted.';
            case PaymentProcessingErrorCode.PAYMENT_SIGNATURE_INVALID:
                return 'Invalid payment signature. Please try again.';
            case PaymentProcessingErrorCode.RAZORPAY_SERVICE_UNAVAILABLE:
                return 'Payment service is temporarily unavailable. Please try again later.';
            case PaymentProcessingErrorCode.PAYMENT_TIMEOUT:
                return 'Payment request timed out. Please try again.';
            case PaymentProcessingErrorCode.PAYMENT_ALREADY_PROCESSED:
                return 'This payment has already been processed.';
            default:
                return 'Payment processing failed. Please try again or contact support.';
        }
    }
}

/**
 * Multi-gym error class for gym limit and propagation failures
 */
export class MultiGymError extends BaseAppError {
    public readonly multiGymErrorCode: MultiGymErrorCode;
    public readonly currentCount?: number;
    public readonly limit?: number;
    public readonly failedGyms?: string[];
    public readonly subscriptionId?: string;

    constructor(
        message: string,
        multiGymErrorCode: MultiGymErrorCode,
        options: {
            currentCount?: number;
            limit?: number;
            failedGyms?: string[];
            subscriptionId?: string;
            userMessage?: string;
            context?: Record<string, any>;
            cause?: Error;
            requestId?: string;
            userId?: string;
            gymId?: string;
        } = {}
    ) {
        const statusCode = MultiGymError.getStatusCodeForMultiGymError(multiGymErrorCode);
        const severity = MultiGymError.getSeverityForMultiGymError(multiGymErrorCode);

        super(message, ErrorCode.VALIDATION_ERROR, statusCode, true, {
            ...options,
            severity,
            context: {
                ...options.context,
                multiGymErrorCode,
                currentCount: options.currentCount,
                limit: options.limit,
                failedGyms: options.failedGyms,
                subscriptionId: options.subscriptionId,
            }
        });

        this.name = 'MultiGymError';
        this.multiGymErrorCode = multiGymErrorCode;
        this.currentCount = options.currentCount;
        this.limit = options.limit;
        this.failedGyms = options.failedGyms;
        this.subscriptionId = options.subscriptionId;
    }

    private static getStatusCodeForMultiGymError(code: MultiGymErrorCode): number {
        switch (code) {
            case MultiGymErrorCode.GYM_LIMIT_EXCEEDED:
            case MultiGymErrorCode.MULTI_GYM_NOT_SUPPORTED:
                return 400;
            case MultiGymErrorCode.INVALID_SUBSCRIPTION_FOR_MULTI_GYM:
                return 409;
            case MultiGymErrorCode.STATUS_PROPAGATION_FAILED:
            case MultiGymErrorCode.GYM_REGISTRATION_FAILED:
            case MultiGymErrorCode.SUBSCRIPTION_INHERITANCE_FAILED:
                return 500;
            default:
                return 400;
        }
    }

    private static getSeverityForMultiGymError(code: MultiGymErrorCode): ErrorSeverity {
        switch (code) {
            case MultiGymErrorCode.STATUS_PROPAGATION_FAILED:
            case MultiGymErrorCode.SUBSCRIPTION_INHERITANCE_FAILED:
                return ErrorSeverity.HIGH;
            case MultiGymErrorCode.GYM_REGISTRATION_FAILED:
                return ErrorSeverity.MEDIUM;
            default:
                return ErrorSeverity.LOW;
        }
    }

    /**
     * Get user-friendly error message
     */
    getUserMessage(): string {
        if (this.userMessage) return this.userMessage;

        switch (this.multiGymErrorCode) {
            case MultiGymErrorCode.GYM_LIMIT_EXCEEDED:
                return `You have reached the maximum number of gyms (${this.limit}) for your current plan. Please upgrade to add more gyms.`;
            case MultiGymErrorCode.INVALID_SUBSCRIPTION_FOR_MULTI_GYM:
                return 'Your current subscription does not support multiple gyms.';
            case MultiGymErrorCode.STATUS_PROPAGATION_FAILED:
                return 'Failed to update status for some gyms. Please contact support.';
            case MultiGymErrorCode.GYM_REGISTRATION_FAILED:
                return 'Failed to register gym under your subscription. Please try again.';
            case MultiGymErrorCode.MULTI_GYM_NOT_SUPPORTED:
                return 'Multi-gym functionality is not supported for this subscription type.';
            case MultiGymErrorCode.SUBSCRIPTION_INHERITANCE_FAILED:
                return 'Failed to inherit subscription status for new gym.';
            default:
                return 'An error occurred with multi-gym operations.';
        }
    }
}

// Recovery action constants
export const TRIAL_RECOVERY_ACTIONS = {
    TRIAL_ALREADY_EXISTS: 'Please check your existing trial subscription or contact support.',
    TRIAL_EXPIRED: 'Please complete payment to activate your subscription.',
    TRIAL_INVALID_STATE: 'Please contact support to resolve the trial status.',
    TRIAL_CONVERSION_FAILED: 'Please try the payment again or contact support.',
    TRIAL_DUPLICATE_CREATION: 'Please use your existing trial subscription.',
    TRIAL_INVALID_TRANSITION: 'Please contact support to resolve the status issue.'
} as const;

// Payment retry configuration
export const PAYMENT_RETRY_CONFIG = {
    MAX_RETRIES: 3,
    RETRY_DELAYS: [1000, 2000, 5000], // milliseconds
    RETRYABLE_ERRORS: [
        PaymentProcessingErrorCode.RAZORPAY_SERVICE_UNAVAILABLE,
        PaymentProcessingErrorCode.PAYMENT_TIMEOUT,
        PaymentProcessingErrorCode.RAZORPAY_ORDER_CREATION_FAILED,
        PaymentProcessingErrorCode.RAZORPAY_SUBSCRIPTION_CREATION_FAILED
    ]
} as const;
