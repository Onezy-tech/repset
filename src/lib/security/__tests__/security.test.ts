/**
 * Security Features Test Suite
 * Tests for rate limiting, webhook security, audit logging, and data encryption
 */

import { TRPCError } from '@trpc/server';
import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Import security modules
import { createRateLimiter } from '../../middleware/rateLimiter';
import { createTRPCRateLimiter } from '../../middleware/tRPCRateLimiter';
import { EnhancedAuditLogger } from '../auditLogger';
import { DataEncryptionService, SubscriptionDataEncryption } from '../dataEncryption';
import { WebhookSecurityService } from '../webhookSecurity';

// Mock dependencies
vi.mock('@/lib/logger', () => ({
    logger: {
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn()
    }
}));

// Mock crypto module
vi.mock('crypto', () => ({
    default: {
        createHmac: vi.fn().mockReturnValue({
            update: vi.fn().mockReturnThis(),
            digest: vi.fn().mockReturnValue('mocked-hash'),
        }),
        randomBytes: vi.fn().mockReturnValue(Buffer.from('mocked-random-bytes')),
        createCipherGCM: vi.fn().mockReturnValue({
            update: vi.fn().mockReturnValue('encrypted'),
            final: vi.fn().mockReturnValue('data'),
            getAuthTag: vi.fn().mockReturnValue(Buffer.from('auth-tag')),
        }),
        createDecipherGCM: vi.fn().mockReturnValue({
            setAuthTag: vi.fn(),
            update: vi.fn().mockReturnValue('decrypted'),
            final: vi.fn().mockReturnValue('data'),
        }),
    },
    createHmac: vi.fn().mockReturnValue({
        update: vi.fn().mockReturnThis(),
        digest: vi.fn().mockReturnValue('mocked-hash'),
    }),
    randomBytes: vi.fn().mockReturnValue(Buffer.from('mocked-random-bytes')),
}));

// Mock Prisma client
const mockPrisma = {
    securityAuditLog: {
        create: vi.fn(),
        findMany: vi.fn(),
        groupBy: vi.fn()
    },
    subscriptionAuditLog: {
        create: vi.fn()
    }
};

describe('Rate Limiting', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('HTTP Rate Limiter', () => {
        it('should allow requests within rate limit', async () => {
            const rateLimiter = createRateLimiter({
                windowMs: 60000, // 1 minute
                maxRequests: 5
            });

            const mockRequest = new NextRequest('http://localhost/api/test', {
                method: 'POST',
                headers: {
                    'x-forwarded-for': '192.168.1.1'
                }
            });

            const mockNext = vi.fn().mockResolvedValue(
                NextResponse.json({ success: true })
            );

            const response = await rateLimiter(mockRequest, mockNext);

            expect(response.status).toBe(200);
            expect(mockNext).toHaveBeenCalled();
        });

        it('should block requests exceeding rate limit', async () => {
            const rateLimiter = createRateLimiter({
                windowMs: 60000,
                maxRequests: 2
            });

            const mockRequest = new NextRequest('http://localhost/api/test', {
                method: 'POST',
                headers: {
                    'x-forwarded-for': '192.168.1.2'
                }
            });

            const mockNext = vi.fn().mockResolvedValue(
                NextResponse.json({ success: true })
            );

            // First two requests should pass
            await rateLimiter(mockRequest, mockNext);
            await rateLimiter(mockRequest, mockNext);

            // Third request should be blocked
            const response = await rateLimiter(mockRequest, mockNext);

            expect(response.status).toBe(429);
            expect(mockNext).toHaveBeenCalledTimes(2);
        });

        it('should include rate limit headers in response', async () => {
            const rateLimiter = createRateLimiter({
                windowMs: 60000,
                maxRequests: 5
            });

            const mockRequest = new NextRequest('http://localhost/api/test', {
                method: 'POST',
                headers: {
                    'x-forwarded-for': '192.168.1.3'
                }
            });

            const mockNext = vi.fn().mockResolvedValue(
                NextResponse.json({ success: true })
            );

            const response = await rateLimiter(mockRequest, mockNext);

            expect(response.headers.get('X-RateLimit-Limit')).toBe('5');
            expect(response.headers.get('X-RateLimit-Remaining')).toBe('4');
            expect(response.headers.has('X-RateLimit-Reset')).toBe(true);
        });
    });

    describe('tRPC Rate Limiter', () => {
        it('should allow requests within rate limit', async () => {
            const rateLimiter = createTRPCRateLimiter({
                windowMs: 60000,
                maxRequests: 5
            });

            const middleware = rateLimiter({
                ctx: { user: { id: 'user123' } },
                path: 'test.procedure',
                type: 'mutation'
            });

            const mockNext = vi.fn().mockResolvedValue({ success: true });

            const result = await middleware(mockNext);

            expect(result).toEqual({ success: true });
            expect(mockNext).toHaveBeenCalled();
        });

        it('should throw TRPCError when rate limit exceeded', async () => {
            const rateLimiter = createTRPCRateLimiter({
                windowMs: 60000,
                maxRequests: 1
            });

            const middleware = rateLimiter({
                ctx: { user: { id: 'user456' } },
                path: 'test.procedure',
                type: 'mutation'
            });

            const mockNext = vi.fn().mockResolvedValue({ success: true });

            // First request should pass
            await middleware(mockNext);

            // Second request should fail
            await expect(middleware(mockNext)).rejects.toThrow(TRPCError);
        });

        it('should skip rate limiting for unauthenticated users', async () => {
            const rateLimiter = createTRPCRateLimiter({
                windowMs: 60000,
                maxRequests: 1
            });

            const middleware = rateLimiter({
                ctx: {}, // No user
                path: 'test.procedure',
                type: 'mutation'
            });

            const mockNext = vi.fn().mockResolvedValue({ success: true });

            const result = await middleware(mockNext);

            expect(result).toEqual({ success: true });
            expect(mockNext).toHaveBeenCalled();
        });
    });
});

describe('Webhook Security', () => {
    let webhookSecurity: WebhookSecurityService;

    beforeEach(() => {
        webhookSecurity = new WebhookSecurityService({
            secretKey: 'test-secret-key',
            algorithm: 'sha256',
            tolerance: 300
        });
    });

    describe('Signature Verification', () => {
        it('should verify valid signatures', () => {
            const payload = JSON.stringify({ test: 'data' });
            const signature = crypto
                .createHmac('sha256', 'test-secret-key')
                .update(payload)
                .digest('hex');

            const result = webhookSecurity.verifySignature(payload, signature);

            expect(result.isValid).toBe(true);
        });

        it('should reject invalid signatures', () => {
            const payload = JSON.stringify({ test: 'data' });
            const invalidSignature = 'invalid-signature';

            const result = webhookSecurity.verifySignature(payload, invalidSignature);

            expect(result.isValid).toBe(false);
            expect(result.error).toBe('Signature verification failed');
        });

        it('should handle signature with prefix', () => {
            const payload = JSON.stringify({ test: 'data' });
            const signature = crypto
                .createHmac('sha256', 'test-secret-key')
                .update(payload)
                .digest('hex');

            const result = webhookSecurity.verifySignature(payload, `sha256=${signature}`);

            expect(result.isValid).toBe(true);
        });
    });

    describe('Payload Validation', () => {
        it('should validate payload with required fields', () => {
            const payload = {
                event: 'subscription.activated',
                account_id: 'acc_123',
                entity: { id: 'sub_123' }
            };

            const result = webhookSecurity.validatePayload(payload, ['event', 'account_id', 'entity']);

            expect(result.isValid).toBe(true);
        });

        it('should reject payload missing required fields', () => {
            const payload = {
                event: 'subscription.activated'
                // Missing account_id and entity
            };

            const result = webhookSecurity.validatePayload(payload, ['event', 'account_id', 'entity']);

            expect(result.isValid).toBe(false);
            expect(result.error).toContain('Missing required field');
        });

        it('should reject oversized payloads', () => {
            const largePayload = {
                data: 'x'.repeat(2 * 1024 * 1024) // 2MB payload
            };

            const result = webhookSecurity.validatePayload(largePayload, ['data']);

            expect(result.isValid).toBe(false);
            expect(result.error).toBe('Payload too large');
        });
    });

    describe('Suspicious Activity Tracking', () => {
        it('should track suspicious activity', () => {
            const ip = '192.168.1.100';

            // First few attempts should not be suspicious
            expect(webhookSecurity.trackSuspiciousActivity(ip, 'INVALID_SIGNATURE')).toBe(false);
            expect(webhookSecurity.trackSuspiciousActivity(ip, 'INVALID_SIGNATURE')).toBe(false);
            expect(webhookSecurity.trackSuspiciousActivity(ip, 'INVALID_SIGNATURE')).toBe(false);
            expect(webhookSecurity.trackSuspiciousActivity(ip, 'INVALID_SIGNATURE')).toBe(false);

            // Fifth attempt should trigger suspicious activity detection
            expect(webhookSecurity.trackSuspiciousActivity(ip, 'INVALID_SIGNATURE')).toBe(true);
        });
    });
});

describe('Data Encryption', () => {
    let encryptionService: DataEncryptionService;

    beforeEach(() => {
        // Mock environment variable for testing
        process.env.SUBSCRIPTION_ENCRYPTION_KEY = 'test-encryption-key-for-testing';
        encryptionService = new DataEncryptionService();
    });

    afterEach(() => {
        delete process.env.SUBSCRIPTION_ENCRYPTION_KEY;
    });

    describe('String Encryption/Decryption', () => {
        it('should encrypt and decrypt strings correctly', () => {
            const plaintext = 'sensitive data to encrypt';

            const encrypted = encryptionService.encrypt(plaintext);
            const decrypted = encryptionService.decrypt(encrypted);

            expect(decrypted).toBe(plaintext);
            expect(encrypted.encrypted).not.toBe(plaintext);
            expect(encrypted.algorithm).toBe('aes-256-gcm');
        });

        it('should produce different encrypted output for same input', () => {
            const plaintext = 'same input data';

            const encrypted1 = encryptionService.encrypt(plaintext);
            const encrypted2 = encryptionService.encrypt(plaintext);

            // Should be different due to random IV
            expect(encrypted1.encrypted).not.toBe(encrypted2.encrypted);
            expect(encrypted1.iv).not.toBe(encrypted2.iv);

            // But both should decrypt to same plaintext
            expect(encryptionService.decrypt(encrypted1)).toBe(plaintext);
            expect(encryptionService.decrypt(encrypted2)).toBe(plaintext);
        });
    });

    describe('Subscription Data Encryption', () => {
        it('should encrypt and decrypt subscription data', () => {
            const sensitiveData = {
                paymentMethodDetails: {
                    last4: '1234',
                    brand: 'visa',
                    expiryMonth: 12,
                    expiryYear: 2025
                },
                billingAddress: {
                    line1: '123 Main St',
                    city: 'New York',
                    state: 'NY',
                    postalCode: '10001',
                    country: 'US'
                },
                customerNotes: 'VIP customer',
                razorpayCustomerId: 'cust_123456789'
            };

            const encrypted = encryptionService.encryptSubscriptionData(sensitiveData);
            const decrypted = encryptionService.decryptSubscriptionData(encrypted);

            expect(decrypted).toEqual(sensitiveData);
        });

        it('should mask sensitive data for logging', () => {
            const sensitiveData = {
                paymentMethodDetails: {
                    last4: '1234',
                    brand: 'visa'
                },
                billingAddress: {
                    line1: '123 Main St',
                    city: 'New York',
                    postalCode: '10001'
                },
                customerNotes: 'Sensitive customer notes',
                razorpayCustomerId: 'cust_123456789'
            };

            const masked = encryptionService.maskSensitiveData(sensitiveData);

            expect(masked.paymentMethodDetails?.last4).toBe('1234'); // Should keep last4
            expect(masked.paymentMethodDetails?.brand).toBe('visa'); // Should keep brand
            expect(masked.billingAddress?.city).toBe('New York'); // Should keep city
            expect(masked.billingAddress?.line1).toBe('[MASKED]'); // Should mask address
            expect(masked.billingAddress?.postalCode).toBe('[MASKED]'); // Should mask postal code
            expect(masked.customerNotes).toBe('[MASKED]'); // Should mask notes
            expect(masked.razorpayCustomerId).toContain('...'); // Should mask ID
        });
    });

    describe('Utility Functions', () => {
        it('should encrypt metadata for database storage', () => {
            const metadata = {
                customerNotes: 'Test notes',
                razorpayCustomerId: 'cust_test123'
            };

            const encryptedString = SubscriptionDataEncryption.encryptMetadata(metadata);
            const decryptedData = SubscriptionDataEncryption.decryptMetadata(encryptedString);

            expect(decryptedData).toEqual(metadata);
            expect(typeof encryptedString).toBe('string');
        });

        it('should mask data for logging', () => {
            const metadata = {
                customerNotes: 'Sensitive notes',
                billingAddress: {
                    line1: '123 Secret St',
                    city: 'Public City'
                }
            };

            const masked = SubscriptionDataEncryption.maskForLogging(metadata);

            expect(masked.customerNotes).toBe('[MASKED]');
            expect(masked.billingAddress?.city).toBe('Public City');
            expect(masked.billingAddress?.line1).toBe('[MASKED]');
        });
    });
});

describe('Audit Logging', () => {
    let auditLogger: EnhancedAuditLogger;

    beforeEach(() => {
        vi.clearAllMocks();
        auditLogger = new EnhancedAuditLogger(mockPrisma as any);
    });

    describe('Security Event Logging', () => {
        it('should log security events successfully', async () => {
            mockPrisma.securityAuditLog.create.mockResolvedValue({
                id: 'audit_123',
                timestamp: new Date()
            });

            const auditId = await auditLogger.logSecurityEvent({
                userId: 'user123',
                action: 'LOGIN_ATTEMPT',
                resource: 'AUTH',
                result: 'SUCCESS',
                ipAddress: '192.168.1.1',
                severity: 'LOW'
            });

            expect(auditId).toBe('audit_123');
            expect(mockPrisma.securityAuditLog.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    userId: 'user123',
                    action: 'LOGIN_ATTEMPT',
                    resource: 'AUTH',
                    result: 'ALLOWED',
                    ipAddress: '192.168.1.1',
                    severity: 'LOW'
                })
            });
        });

        it('should handle logging failures gracefully', async () => {
            mockPrisma.securityAuditLog.create.mockRejectedValue(new Error('Database error'));

            const auditId = await auditLogger.logSecurityEvent({
                userId: 'user123',
                action: 'LOGIN_ATTEMPT',
                resource: 'AUTH',
                result: 'SUCCESS',
                severity: 'LOW'
            });

            // Should return fallback ID
            expect(auditId).toMatch(/^fallback_/);
        });
    });

    describe('Payment Event Logging', () => {
        it('should log payment events', async () => {
            mockPrisma.securityAuditLog.create.mockResolvedValue({
                id: 'audit_payment_123',
                timestamp: new Date()
            });

            const auditId = await auditLogger.logPaymentEvent({
                paymentId: 'pay_123',
                action: 'PAYMENT_COMPLETED',
                amount: 1000,
                currency: 'INR',
                userId: 'user123',
                result: 'SUCCESS'
            });

            expect(auditId).toBe('audit_payment_123');
            expect(mockPrisma.securityAuditLog.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    action: 'PAYMENT_COMPLETED',
                    resource: 'PAYMENT',
                    resourceId: 'pay_123',
                    result: 'ALLOWED',
                    userId: 'user123',
                    metadata: expect.objectContaining({
                        amount: 1000,
                        currency: 'INR'
                    })
                })
            });
        });
    });

    describe('Subscription Event Logging', () => {
        it('should log subscription events', async () => {
            mockPrisma.subscriptionAuditLog.create.mockResolvedValue({
                id: 'sub_audit_123',
                createdAt: new Date()
            });

            const auditId = await auditLogger.logSubscriptionEvent({
                subscriptionId: 'sub_123',
                action: 'STATUS_CHANGED',
                oldValue: { status: 'TRIAL' },
                newValue: { status: 'ACTIVE' },
                performedBy: 'user123'
            });

            expect(auditId).toBe('sub_audit_123');
            expect(mockPrisma.subscriptionAuditLog.create).toHaveBeenCalledWith({
                data: {
                    subscriptionId: 'sub_123',
                    action: 'STATUS_CHANGED',
                    oldValue: { status: 'TRIAL' },
                    newValue: { status: 'ACTIVE' },
                    performedBy: 'user123',
                    reason: undefined
                }
            });
        });
    });

    describe('Webhook Event Logging', () => {
        it('should log webhook events', async () => {
            mockPrisma.securityAuditLog.create.mockResolvedValue({
                id: 'webhook_audit_123',
                timestamp: new Date()
            });

            const auditId = await auditLogger.logWebhookEvent({
                source: 'razorpay',
                eventType: 'subscription.activated',
                eventId: 'evt_123',
                processingResult: 'SUCCESS',
                processingTimeMs: 150
            });

            expect(auditId).toBe('webhook_audit_123');
            expect(mockPrisma.securityAuditLog.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    action: 'WEBHOOK_PROCESSED',
                    resource: 'WEBHOOK',
                    resourceId: 'evt_123',
                    result: 'ALLOWED',
                    userId: 'system',
                    metadata: expect.objectContaining({
                        source: 'razorpay',
                        eventType: 'subscription.activated',
                        processingTimeMs: 150
                    })
                })
            });
        });
    });
});