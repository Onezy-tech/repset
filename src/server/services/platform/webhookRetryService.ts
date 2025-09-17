/**
 * Webhook Retry Service
 * Handles retry logic for failed webhook processing with exponential backoff
 * Requirements: 5.4, 7.4 - Retry mechanisms for webhook processing failures
 */

import { PrismaClient } from "@prisma/client";
import { logger } from "../../../lib/logger";
import { RazorpayWebhookEvent } from "../../../lib/services/razorpay";
import {
    ErrorCategory,
    ErrorMonitor,
    ErrorSeverity,
    PaymentError
} from "../../../lib/utils/errorHandling";
import { DEFAULT_RETRY_OPTIONS } from "../../../lib/utils/retry";
import { webhookProcessorService } from "./webhookProcessorService";

export interface WebhookRetryRecord {
    id: string;
    eventType: string;
    eventId: string;
    payload: any;
    attempts: number;
    maxAttempts: number;
    nextRetryAt: Date;
    lastError?: string;
    status: 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED';
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Webhook Retry Service Class
 * Manages failed webhook processing with intelligent retry mechanisms
 */
export class WebhookRetryService {
    private errorMonitor: ErrorMonitor;
    private isProcessing = false;
    private retryIntervalMs = 30000; // 30 seconds

    constructor(private prisma: PrismaClient) {
        this.errorMonitor = ErrorMonitor.getInstance();
        this.startRetryProcessor();
    }

    /**
     * Get webhook retry options with fallback defaults
     */
    private getWebhookOptions() {
        return DEFAULT_RETRY_OPTIONS.webhookProcessing || {
            maxAttempts: 5,
            baseDelayMs: 2000,
            maxDelayMs: 30000,
            backoffMultiplier: 2,
            jitterMs: 500,
            retryCondition: () => true
        };
    }

    /**
     * Queue a webhook for retry processing
     */
    async queueWebhookForRetry(
        event: RazorpayWebhookEvent,
        error: any,
        attempts: number = 0
    ): Promise<void> {
        try {
            const webhookOptions = this.getWebhookOptions();
            const maxAttempts = webhookOptions.maxAttempts;
            const nextRetryDelay = this.calculateRetryDelay(attempts);
            const nextRetryAt = new Date(Date.now() + nextRetryDelay);

            // Store webhook retry record in database (you'll need to create this table)
            // For now, we'll use a simple in-memory approach or log-based approach

            logger.warn('Queueing webhook for retry', {
                eventType: event.event,
                eventId: event.account_id,
                attempts,
                maxAttempts,
                nextRetryAt,
                error: error instanceof Error ? error.message : String(error),
            });

            // In a production system, you would store this in a database table
            // or use a proper queue system like Redis, Bull, or AWS SQS
            setTimeout(() => {
                this.retryWebhook(event, attempts + 1);
            }, nextRetryDelay);

        } catch (queueError) {
            logger.error('Failed to queue webhook for retry', {
                error: queueError instanceof Error ? queueError.message : String(queueError),
                originalError: error instanceof Error ? error.message : String(error),
            });
        }
    }

    /**
     * Retry processing a webhook
     */
    private async retryWebhook(event: RazorpayWebhookEvent, attempt: number): Promise<void> {
        const webhookOptions = this.getWebhookOptions();
        const maxAttempts = webhookOptions.maxAttempts;

        if (attempt > maxAttempts) {
            logger.error('Webhook retry attempts exhausted', {
                eventType: event.event,
                eventId: event.account_id,
                attempts: attempt,
                maxAttempts,
            });

            // Record final failure
            const paymentError = new PaymentError(
                `Webhook processing failed after ${maxAttempts} attempts: ${event.event}`,
                ErrorCategory.EXTERNAL_SERVICE,
                ErrorSeverity.HIGH,
                false,
                {
                    operation: `webhook-retry-${event.event}`,
                    component: 'webhook-retry-service',
                    timestamp: new Date(),
                }
            );
            this.errorMonitor.recordError(paymentError);
            return;
        }

        try {
            logger.info('Retrying webhook processing', {
                eventType: event.event,
                attempt,
                maxAttempts,
            });

            await this.processWebhookEvent(event);

            logger.info('Webhook retry successful', {
                eventType: event.event,
                attempt,
            });

        } catch (error) {
            logger.warn('Webhook retry failed', {
                eventType: event.event,
                attempt,
                error: error instanceof Error ? error.message : String(error),
            });

            // Queue for next retry
            await this.queueWebhookForRetry(event, error, attempt);
        }
    }

    /**
     * Process webhook event using the main processor
     */
    private async processWebhookEvent(event: RazorpayWebhookEvent): Promise<any> {
        switch (event.event) {
            case 'subscription.activated':
                return await webhookProcessorService.handleSubscriptionActivated(event);

            case 'subscription.charged':
                return await webhookProcessorService.handleSubscriptionCharged(event);

            case 'subscription.cancelled':
                return await webhookProcessorService.handleSubscriptionCancelled(event);

            case 'subscription.completed':
                return await webhookProcessorService.handleSubscriptionCompleted(event);

            case 'subscription.updated':
                return await webhookProcessorService.handleSubscriptionUpdated(event);

            case 'subscription.paused':
                return await webhookProcessorService.handleSubscriptionPaused(event);

            case 'subscription.resumed':
                return await webhookProcessorService.handleSubscriptionResumed(event);

            case 'subscription.pending':
                return await webhookProcessorService.handleSubscriptionPending(event);

            case 'subscription.halted':
                return await webhookProcessorService.handleSubscriptionHalted(event);

            case 'payment.authorized':
                return await webhookProcessorService.handlePaymentAuthorized(event);

            case 'payment.captured':
                return await webhookProcessorService.handlePaymentCaptured(event);

            case 'payment.failed':
                return await webhookProcessorService.handlePaymentFailed(event);

            case 'order.paid':
                return await webhookProcessorService.handleOrderPaid(event);

            default:
                logger.warn('Unknown webhook event type', { eventType: event.event });
                throw new Error(`Unknown webhook event type: ${event.event}`);
        }
    }

    /**
     * Calculate retry delay with exponential backoff
     */
    private calculateRetryDelay(attempt: number): number {
        const webhookOptions = this.getWebhookOptions();
        const baseDelay = webhookOptions.baseDelayMs;
        const maxDelay = webhookOptions.maxDelayMs;
        const backoffMultiplier = webhookOptions.backoffMultiplier;
        const jitter = webhookOptions.jitterMs || 0;

        const exponentialDelay = Math.min(
            baseDelay * Math.pow(backoffMultiplier, attempt - 1),
            maxDelay
        );

        const jitterAmount = Math.random() * jitter;
        return exponentialDelay + jitterAmount;
    }

    /**
     * Start the retry processor (in production, this would be a separate worker process)
     */
    private startRetryProcessor(): void {
        // In a production system, this would be handled by a proper job queue
        // For now, we'll just log that the retry processor is ready
        logger.info('Webhook retry processor initialized', {
            retryIntervalMs: this.retryIntervalMs,
        });
    }

    /**
     * Process webhook with automatic retry on failure
     */
    async processWebhookWithRetry(event: RazorpayWebhookEvent): Promise<any> {
        try {
            return await this.processWebhookEvent(event);
        } catch (error) {
            logger.warn('Initial webhook processing failed, queueing for retry', {
                eventType: event.event,
                error: error instanceof Error ? error.message : String(error),
            });

            // Queue for retry
            await this.queueWebhookForRetry(event, error, 0);

            // Re-throw the error so the webhook endpoint can return appropriate status
            throw error;
        }
    }

    /**
     * Get retry statistics for monitoring
     */
    getRetryStats(): {
        totalRetries: number;
        successfulRetries: number;
        failedRetries: number;
        pendingRetries: number;
    } {
        // In a production system, this would query the database
        // For now, return placeholder values
        return {
            totalRetries: 0,
            successfulRetries: 0,
            failedRetries: 0,
            pendingRetries: 0,
        };
    }

    /**
     * Clean up old retry records
     */
    async cleanupOldRetries(maxAgeMs: number = 7 * 24 * 60 * 60 * 1000): Promise<void> {
        // In a production system, this would clean up old records from the database
        logger.info('Cleaning up old webhook retry records', { maxAgeMs });
    }
}

/**
 * Create webhook retry service instance
 */
export function createWebhookRetryService(prisma: PrismaClient): WebhookRetryService {
    return new WebhookRetryService(prisma);
}

// Export singleton instance for convenience
export const webhookRetryService = new WebhookRetryService(
    // Note: In a real implementation, you'd inject the prisma instance properly
    {} as PrismaClient
);