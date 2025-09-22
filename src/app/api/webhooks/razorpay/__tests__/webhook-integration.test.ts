/**
 * Webhook Integration Tests
 * Tests the enhanced webhook endpoint with retry and backup verification
 */

import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../route';

// Mock dependencies
vi.mock('../../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn()
    }
}));

vi.mock('../../../../../db', () => ({
    prisma: {
        platformSubscription: {
            findFirst: vi.fn(),
            update: vi.fn()
        }
    }
}));

vi.mock('../../../../../lib/middleware/rateLimiter', () => ({
    webhookRateLimiter: vi.fn().mockImplementation((req, next) => next())
}));

vi.mock('../../../../../lib/security/auditLogger', () => ({
    createAuditLogger: vi.fn().mockReturnValue({
        logSecurityEvent: vi.fn(),
        logWebhookEvent: vi.fn()
    })
}));

vi.mock('../../../../../lib/security/webhookSecurity', () => ({
    razorpayWebhookSecurity: {
        verifySignature: vi.fn().mockReturnValue({ isValid: true, timestamp: Date.now() }),
        validatePayload: vi.fn().mockReturnValue({ isValid: true }),
        trackSuspiciousActivity: vi.fn().mockReturnValue(false)
    }
}));

vi.mock('../../../../../server/services/platform/webhookAuditService', () => ({
    webhookAuditService: {
        logWebhookEvent: vi.fn().mockResolvedValue('audit_123'),
        updateWebhookEventStatus: vi.fn(),
        logSecurityEvent: vi.fn()
    },
    WebhookProcessingStatus: {
        PROCESSING: 'PROCESSING',
        SUCCESS: 'SUCCESS',
        FAILED: 'FAILED'
    }
}));

vi.mock('../../../../../server/services/platform/webhookProcessorService', () => ({
    webhookProcessorService: {
        handlePaymentCaptured: vi.fn().mockResolvedValue({ handled: true, status: 'captured' })
    }
}));

vi.mock('../../../../../server/services/platform/webhookRetryService', () => ({
    webhookRetryService: {
        scheduleWebhookRetry: vi.fn()
    }
}));

vi.mock('../../../../../server/services/platform/backupPaymentVerificationService', () => ({
    backupPaymentVerificationService: {
        verifyPaymentStatus: vi.fn()
    }
}));

describe('Webhook Integration', () => {
    const mockWebhookPayload = {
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
    });

    it('should process webhook successfully', async () => {
        const request = new NextRequest('http://localhost:3000/api/webhooks/razorpay', {
            method: 'POST',
            body: JSON.stringify(mockWebhookPayload),
            headers: {
                'x-razorpay-signature': 'valid_signature',
                'content-type': 'application/json'
            }
        });

        const response = await POST(request);
        const responseData = await response.json();

        expect(response.status).toBe(200);
        expect(responseData.success).toBe(true);
        expect(responseData.eventType).toBe('payment.captured');
    });



    it('should reject webhook with invalid signature', async () => {
        const { razorpayWebhookSecurity } = await import('../../../../../lib/security/webhookSecurity');

        // Mock invalid signature
        (razorpayWebhookSecurity.verifySignature as any).mockReturnValue({
            isValid: false,
            error: 'Invalid signature'
        });

        const request = new NextRequest('http://localhost:3000/api/webhooks/razorpay', {
            method: 'POST',
            body: JSON.stringify(mockWebhookPayload),
            headers: {
                'x-razorpay-signature': 'invalid_signature',
                'content-type': 'application/json'
            }
        });

        const response = await POST(request);
        const responseData = await response.json();

        expect(response.status).toBe(401);
        expect(responseData.success).toBe(false);
        expect(responseData.error).toBe('Invalid webhook signature');
    });

    it('should reject webhook without signature', async () => {
        const request = new NextRequest('http://localhost:3000/api/webhooks/razorpay', {
            method: 'POST',
            body: JSON.stringify(mockWebhookPayload),
            headers: {
                'content-type': 'application/json'
                // No signature header
            }
        });

        const response = await POST(request);
        const responseData = await response.json();

        expect(response.status).toBe(400);
        expect(responseData.success).toBe(false);
        expect(responseData.error).toBe('Missing webhook signature');
    });

    it('should handle malformed JSON payload', async () => {
        // For malformed JSON, signature verification will fail first since it can't parse the body
        // So we expect a signature error, not a JSON parsing error
        const { razorpayWebhookSecurity } = await import('../../../../../lib/security/webhookSecurity');

        // Mock signature verification to pass so we can test JSON parsing
        (razorpayWebhookSecurity.verifySignature as any).mockReturnValue({
            isValid: true,
            timestamp: Date.now()
        });

        const request = new NextRequest('http://localhost:3000/api/webhooks/razorpay', {
            method: 'POST',
            body: 'invalid json',
            headers: {
                'x-razorpay-signature': 'valid_signature',
                'content-type': 'application/json'
            }
        });

        const response = await POST(request);
        const responseData = await response.json();

        expect(response.status).toBe(400);
        expect(responseData.success).toBe(false);
        expect(responseData.error).toBe('Invalid webhook payload');
    });
});