/**
 * Webhook Retry Service Tests
 * Tests the webhook retry mechanism with exponential backoff
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RazorpayWebhookEvent } from '../../../../lib/services/razorpay';
import { webhookRetryService } from '../webhookRetryService';

// Mock dependencies
vi.mock('../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn()
    }
}));

vi.mock('../../../../db', () => ({
    prisma: {
        platformSubscription: {
            findFirst: vi.fn()
        }
    }
}));

vi.mock('../webhookProcessorService', () => ({
    webhookProcessorService: {
        handlePaymentCaptured: vi.fn(),
        handleSubscriptionActivated: vi.fn()
    }
}));

vi.mock('../backupPaymentVerificationService', () => ({
    backupPaymentVerificationService: {
        verifyPaymentStatus: vi.fn(),
        verifySubscriptionPayment: vi.fn()
    }
}));

describe('WebhookRetryService', () => {
    const mockWebhookEvent: RazorpayWebhookEvent = {
        entity: 'event',
        account_id: 'acc_test123',
        event: 'payment.captured',
        contains: ['payment'],
        payload: {
            payment: {
                entity: {
                    id: 'pay_test123',
                    amount: 10000,
                    currency: 'INR',
                    status: 'captured',
                    order_id: 'order_test123',
                    subscription_id: 'sub_test123',
                    method: 'card'
                }
            }
        },
        created_at: Math.floor(Date.now() / 1000)
    };

    beforeEach(() => {
        vi.clearAllMocks();
        vi.useFakeTimers();

        // Clear any existing retry contexts
        const pendingRetries = webhookRetryService.getPendingRetries();
        for (const retry of pendingRetries) {
            webhookRetryService.cancelRetry(retry.webhookId);
        }
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe('scheduleWebhookRetry', () => {
        it('should schedule retry for retryable errors', async () => {
            const error = new Error('ECONNRESET');
            const webhookId = 'webhook_123';

            await webhookRetryService.scheduleWebhookRetry(webhookId, mockWebhookEvent, error);

            const retryStatus = webhookRetryService.getRetryStatus(webhookId);
            expect(retryStatus).toBeTruthy();
            expect(retryStatus?.attemptCount).toBe(1);
            expect(retryStatus?.originalError).toBe('ECONNRESET');
        });

        it('should not schedule retry for non-retryable errors', async () => {
            const error = new Error('validation error occurred');
            const webhookId = 'webhook_123';

            await webhookRetryService.scheduleWebhookRetry(webhookId, mockWebhookEvent, error);

            const retryStatus = webhookRetryService.getRetryStatus(webhookId);
            expect(retryStatus).toBeNull();
        });

        it('should calculate exponential backoff delay correctly', async () => {
            const error = new Error('ETIMEDOUT');
            const webhookId = 'webhook_123';

            // First retry
            await webhookRetryService.scheduleWebhookRetry(webhookId, mockWebhookEvent, error, 1);
            const firstRetry = webhookRetryService.getRetryStatus(webhookId);

            // Second retry
            await webhookRetryService.scheduleWebhookRetry(webhookId, mockWebhookEvent, error, 2);
            const secondRetry = webhookRetryService.getRetryStatus(webhookId);

            expect(secondRetry?.nextRetryAt.getTime()).toBeGreaterThan(firstRetry?.nextRetryAt.getTime() || 0);
        });

        it('should stop retrying after max attempts', async () => {
            const error = new Error('ECONNRESET');
            const webhookId = 'webhook_123';

            // Attempt with max attempts reached
            await webhookRetryService.scheduleWebhookRetry(webhookId, mockWebhookEvent, error, 5);

            const retryStatus = webhookRetryService.getRetryStatus(webhookId);
            expect(retryStatus).toBeNull(); // Should not schedule retry
        });
    });

    describe('cancelRetry', () => {
        it('should cancel scheduled retry', async () => {
            const error = new Error('ECONNRESET');
            const webhookId = 'webhook_123';

            await webhookRetryService.scheduleWebhookRetry(webhookId, mockWebhookEvent, error);
            expect(webhookRetryService.getRetryStatus(webhookId)).toBeTruthy();

            const cancelled = await webhookRetryService.cancelRetry(webhookId);
            expect(cancelled).toBe(true);
            expect(webhookRetryService.getRetryStatus(webhookId)).toBeNull();
        });

        it('should return false for non-existent retry', async () => {
            const cancelled = await webhookRetryService.cancelRetry('non_existent');
            expect(cancelled).toBe(false);
        });
    });

    describe('getPendingRetries', () => {
        it('should return all pending retries', async () => {
            const error = new Error('ECONNRESET');

            await webhookRetryService.scheduleWebhookRetry('webhook_1', mockWebhookEvent, error);
            await webhookRetryService.scheduleWebhookRetry('webhook_2', mockWebhookEvent, error);

            const pendingRetries = webhookRetryService.getPendingRetries();
            expect(pendingRetries).toHaveLength(2);
            expect(pendingRetries.map(r => r.webhookId)).toContain('webhook_1');
            expect(pendingRetries.map(r => r.webhookId)).toContain('webhook_2');
        });
    });
});