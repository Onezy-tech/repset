/**
 * Webhook Retry Service
 * Implements webhook retry mechanism with exponential backoff
 * Requirements: 10.4 - Webhook retry mechanism with exponential backoff
 */

import { logger } from "@/lib/logger";
import { prisma } from "../../../db";
import { RazorpayWebhookEvent } from "../../../lib/services/razorpay";
import { withRetry } from "../../../lib/utils/retry";
import { backupPaymentVerificationService } from "./backupPaymentVerificationService";
import { webhookProcessorService } from "./webhookProcessorService";

export interface WebhookRetryContext {
    webhookId: string;
    event: RazorpayWebhookEvent;
    originalError: string;
    attemptCount: number;
    maxAttempts: number;
    nextRetryAt: Date;
    lastAttemptAt: Date;
}

export interface RetryConfiguration {
    maxAttempts: number;
    baseDelayMs: number;
    maxDelayMs: number;
    backoffMultiplier: number;
    jitterMs: number;
    retryableErrors: string[];
}

/**
 * Webhook Retry Service Class
 * Manages failed webhook processing with intelligent retry logic
 */
export class WebhookRetryService {
    private readonly DEFAULT_RETRY_CONFIG: RetryConfiguration = {
        maxAttempts: 5,
        baseDelayMs: 2000, // 2 seconds
        maxDelayMs: 300000, // 5 minutes
        backoffMultiplier: 2,
        jitterMs: 1000,
        retryableErrors: [
            'ECONNRESET',
            'ETIMEDOUT',
            'ENOTFOUND',
            'Database connection error',
            'Temporary service unavailable',
            'Rate limit exceeded'
        ]
    };

    private retryQueue: Map<string, WebhookRetryContext> = new Map();
    private retryTimers: Map<string, NodeJS.Timeout> = new Map();

    /**
     * Schedule webhook for retry with exponential backoff
     */
    async scheduleWebhookRetry(
        webhookId: string,
        event: RazorpayWebhookEvent,
        error: Error,
        attemptCount: number = 1,
        config: Partial<RetryConfiguration> = {}
    ): Promise<void> {
        try {
            const retryConfig = { ...this.DEFAULT_RETRY_CONFIG, ...config };

            // Check if we should retry this error
            if (!this.shouldRetryError(error, retryConfig)) {
                logger.info("Error not retryable, skipping retry", {
                    webhookId,
                    error: error.message,
                    eventType: event.event
                });

                // Trigger backup verification instead
                await this.triggerBackupVerification(event);
                return;
            }

            // Check if we've exceeded max attempts
            if (attemptCount >= retryConfig.maxAttempts) {
                logger.error("Webhook retry attempts exhausted", {
                    webhookId,
                    attemptCount,
                    maxAttempts: retryConfig.maxAttempts,
                    eventType: event.event
                });

                // Trigger backup verification as last resort
                await this.triggerBackupVerification(event);
                await this.handleExhaustedRetries(webhookId, event, error);
                return;
            }

            // Calculate next retry delay with exponential backoff
            const delay = this.calculateRetryDelay(attemptCount, retryConfig);
            const nextRetryAt = new Date(Date.now() + delay);

            const retryContext: WebhookRetryContext = {
                webhookId,
                event,
                originalError: error.message,
                attemptCount,
                maxAttempts: retryConfig.maxAttempts,
                nextRetryAt,
                lastAttemptAt: new Date()
            };

            // Store retry context
            this.retryQueue.set(webhookId, retryContext);

            // Schedule the retry
            const timer = setTimeout(async () => {
                await this.executeWebhookRetry(webhookId);
            }, delay);

            this.retryTimers.set(webhookId, timer);

            logger.info("Webhook retry scheduled", {
                webhookId,
                attemptCount,
                nextRetryAt: nextRetryAt.toISOString(),
                delayMs: delay,
                eventType: event.event
            });

            // Log retry attempt for audit
            await this.logRetryAttempt(retryContext);

        } catch (retryError) {
            logger.error("Failed to schedule webhook retry", {
                error: retryError instanceof Error ? retryError.message : retryError,
                webhookId,
                originalError: error.message
            });
        }
    }

    /**
     * Execute a scheduled webhook retry
     */
    private async executeWebhookRetry(webhookId: string): Promise<void> {
        const retryContext = this.retryQueue.get(webhookId);

        if (!retryContext) {
            logger.warn("Retry context not found for webhook", { webhookId });
            return;
        }

        try {
            logger.info("Executing webhook retry", {
                webhookId,
                attemptCount: retryContext.attemptCount + 1,
                eventType: retryContext.event.event
            });

            // Process the webhook event with retry logic
            const result = await withRetry(
                () => this.processWebhookEvent(retryContext.event),
                {
                    maxAttempts: 1, // Single attempt here, we handle retries at higher level
                    baseDelayMs: 0,
                    maxDelayMs: 0,
                    backoffMultiplier: 1
                },
                `webhook-retry-${webhookId}`
            );

            // Success - remove from retry queue
            this.cleanupRetry(webhookId);

            logger.info("Webhook retry successful", {
                webhookId,
                attemptCount: retryContext.attemptCount + 1,
                eventType: retryContext.event.event,
                result
            });

            // Log successful retry
            await this.logRetrySuccess(retryContext);

        } catch (error) {
            logger.warn("Webhook retry failed", {
                webhookId,
                attemptCount: retryContext.attemptCount + 1,
                error: error instanceof Error ? error.message : error,
                eventType: retryContext.event.event
            });

            // Schedule next retry
            await this.scheduleWebhookRetry(
                webhookId,
                retryContext.event,
                error instanceof Error ? error : new Error(String(error)),
                retryContext.attemptCount + 1
            );
        }
    }

    /**
     * Process webhook event (wrapper for webhook processor)
     */
    private async processWebhookEvent(event: RazorpayWebhookEvent): Promise<any> {
        // Use the existing webhook processor service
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
                throw new Error(`Unhandled webhook event type: ${event.event}`);
        }
    }

    /**
     * Trigger backup verification when webhook processing fails
     */
    private async triggerBackupVerification(event: RazorpayWebhookEvent): Promise<void> {
        try {
            logger.info("Triggering backup verification for failed webhook", {
                eventType: event.event,
                accountId: event.account_id
            });

            // Extract relevant information based on event type
            if (event.event.startsWith('payment.')) {
                const payment = event.payload.payment?.entity;
                if (payment) {
                    // Find related subscription or order
                    let platformSubscriptionId: string | undefined;
                    let userId: string | undefined;

                    if (payment.subscription_id) {
                        const subscription = await prisma.platformSubscription.findFirst({
                            where: { razorpaySubscriptionId: payment.subscription_id },
                            include: { adminProfile: true }
                        });

                        if (subscription) {
                            platformSubscriptionId = subscription.id;
                            userId = subscription.adminProfile.userId;
                        }
                    }

                    if (userId) {
                        const verificationContext = {
                            paymentId: payment.id,
                            orderId: payment.order_id,
                            subscriptionId: payment.subscription_id,
                            expectedAmount: payment.amount / 100, // Convert paise to rupees
                            userId,
                            platformSubscriptionId
                        };

                        await backupPaymentVerificationService.verifyPaymentStatus(verificationContext);
                    }
                }
            } else if (event.event.startsWith('subscription.')) {
                const subscription = event.payload.subscription?.entity;
                if (subscription) {
                    await backupPaymentVerificationService.verifySubscriptionPayment(subscription.id);
                }
            }

        } catch (error) {
            logger.error("Failed to trigger backup verification", {
                error: error instanceof Error ? error.message : error,
                eventType: event.event
            });
        }
    }

    /**
     * Calculate retry delay with exponential backoff and jitter
     */
    private calculateRetryDelay(attemptCount: number, config: RetryConfiguration): number {
        const baseDelay = Math.min(
            config.baseDelayMs * Math.pow(config.backoffMultiplier, attemptCount - 1),
            config.maxDelayMs
        );

        // Add jitter to prevent thundering herd
        const jitter = Math.random() * config.jitterMs;

        return Math.floor(baseDelay + jitter);
    }

    /**
     * Check if an error should be retried
     */
    private shouldRetryError(error: Error, config: RetryConfiguration): boolean {
        const errorMessage = error.message.toLowerCase();

        return config.retryableErrors.some(retryableError =>
            errorMessage.includes(retryableError.toLowerCase())
        );
    }

    /**
     * Handle webhooks that have exhausted all retry attempts
     */
    private async handleExhaustedRetries(
        webhookId: string,
        event: RazorpayWebhookEvent,
        error: Error
    ): Promise<void> {
        try {
            logger.error("Webhook processing failed after all retries", {
                webhookId,
                eventType: event.event,
                finalError: error.message,
                accountId: event.account_id
            });

            // Clean up retry context
            this.cleanupRetry(webhookId);

            // Log to audit system
            await this.logExhaustedRetries(webhookId, event, error);

            // Alert administrators
            await this.alertAdministrators(webhookId, event, error);

            // Store failed webhook for manual review
            await this.storeFailedWebhook(webhookId, event, error);

        } catch (handlingError) {
            logger.error("Failed to handle exhausted retries", {
                error: handlingError instanceof Error ? handlingError.message : handlingError,
                webhookId
            });
        }
    }

    /**
     * Clean up retry context and timers
     */
    private cleanupRetry(webhookId: string): void {
        // Clear timer
        const timer = this.retryTimers.get(webhookId);
        if (timer) {
            clearTimeout(timer);
            this.retryTimers.delete(webhookId);
        }

        // Remove from queue
        this.retryQueue.delete(webhookId);
    }

    /**
     * Cancel a scheduled retry
     */
    async cancelRetry(webhookId: string): Promise<boolean> {
        const retryContext = this.retryQueue.get(webhookId);

        if (retryContext) {
            this.cleanupRetry(webhookId);

            logger.info("Webhook retry cancelled", {
                webhookId,
                eventType: retryContext.event.event,
                attemptCount: retryContext.attemptCount
            });

            return true;
        }

        return false;
    }

    /**
     * Get retry status for a webhook
     */
    getRetryStatus(webhookId: string): WebhookRetryContext | null {
        return this.retryQueue.get(webhookId) || null;
    }

    /**
     * Get all pending retries
     */
    getPendingRetries(): WebhookRetryContext[] {
        return Array.from(this.retryQueue.values());
    }

    /**
     * Log retry attempt for audit
     */
    private async logRetryAttempt(retryContext: WebhookRetryContext): Promise<void> {
        try {
            logger.info("Webhook retry attempt logged", {
                webhookId: retryContext.webhookId,
                attemptCount: retryContext.attemptCount,
                nextRetryAt: retryContext.nextRetryAt.toISOString(),
                eventType: retryContext.event.event,
                originalError: retryContext.originalError
            });

            // In production, you might want to store this in a dedicated retry_log table
        } catch (error) {
            logger.error("Failed to log retry attempt", {
                error: error instanceof Error ? error.message : error,
                webhookId: retryContext.webhookId
            });
        }
    }

    /**
     * Log successful retry
     */
    private async logRetrySuccess(retryContext: WebhookRetryContext): Promise<void> {
        try {
            logger.info("Webhook retry success logged", {
                webhookId: retryContext.webhookId,
                totalAttempts: retryContext.attemptCount + 1,
                eventType: retryContext.event.event,
                originalError: retryContext.originalError
            });
        } catch (error) {
            logger.error("Failed to log retry success", {
                error: error instanceof Error ? error.message : error,
                webhookId: retryContext.webhookId
            });
        }
    }

    /**
     * Log exhausted retries
     */
    private async logExhaustedRetries(
        webhookId: string,
        event: RazorpayWebhookEvent,
        error: Error
    ): Promise<void> {
        try {
            logger.error("Webhook retry exhaustion logged", {
                webhookId,
                eventType: event.event,
                accountId: event.account_id,
                finalError: error.message,
                timestamp: new Date().toISOString()
            });
        } catch (logError) {
            logger.error("Failed to log exhausted retries", {
                error: logError instanceof Error ? logError.message : logError,
                webhookId
            });
        }
    }

    /**
     * Alert administrators about failed webhooks
     */
    private async alertAdministrators(
        webhookId: string,
        event: RazorpayWebhookEvent,
        error: Error
    ): Promise<void> {
        try {
            logger.error("ADMIN ALERT: Webhook processing failed after all retries", {
                webhookId,
                eventType: event.event,
                accountId: event.account_id,
                error: error.message,
                timestamp: new Date().toISOString(),
                action: "MANUAL_REVIEW_REQUIRED"
            });

            // In production, implement:
            // 1. Email alerts to administrators
            // 2. Slack notifications
            // 3. PagerDuty alerts for critical events
            // 4. Dashboard notifications

        } catch (alertError) {
            logger.error("Failed to alert administrators", {
                error: alertError instanceof Error ? alertError.message : alertError,
                webhookId
            });
        }
    }

    /**
     * Store failed webhook for manual review
     */
    private async storeFailedWebhook(
        webhookId: string,
        event: RazorpayWebhookEvent,
        error: Error
    ): Promise<void> {
        try {
            // In production, you might want to create a failed_webhooks table
            // For now, we'll use comprehensive logging

            const failedWebhookRecord = {
                webhookId,
                eventType: event.event,
                accountId: event.account_id,
                payload: event,
                error: error.message,
                failedAt: new Date().toISOString(),
                status: 'FAILED_AFTER_RETRIES'
            };

            logger.error("Failed webhook stored for manual review", failedWebhookRecord);

            // You could store this in a database table for admin review:
            // await prisma.failedWebhook.create({ data: failedWebhookRecord });

        } catch (storeError) {
            logger.error("Failed to store failed webhook", {
                error: storeError instanceof Error ? storeError.message : storeError,
                webhookId
            });
        }
    }

    /**
     * Cleanup old retry contexts (should be called periodically)
     */
    cleanupOldRetries(): void {
        const now = Date.now();
        const maxAge = 24 * 60 * 60 * 1000; // 24 hours

        for (const [webhookId, context] of this.retryQueue.entries()) {
            if (now - context.lastAttemptAt.getTime() > maxAge) {
                this.cleanupRetry(webhookId);
                logger.info("Cleaned up old retry context", { webhookId });
            }
        }
    }
}

// Export singleton instance
export const webhookRetryService = new WebhookRetryService();
