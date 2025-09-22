/**
 * Razorpay Service Tests
 * Comprehensive tests for Razorpay service methods with mocked API responses
 * Tests for payment verification, order creation, and webhook signature verification
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock crypto module FIRST before any imports that use it
vi.mock('crypto', () => ({
    createHmac: vi.fn().mockReturnValue({
        update: vi.fn().mockReturnValue({
            digest: vi.fn().mockReturnValue('expected_signature'),
        }),
    }),
}));

import { RazorpayService, type OrderCreateInput, type PaymentVerificationInput, type PlatformPlan, type SubscriptionCreateInput } from '../razorpay';

// Mock the environment configuration
vi.mock('../../env', () => ({
    razorpayConfig: {
        keyId: 'rzp_test_1234567890',
        keySecret: 'test_secret_key',
        webhookSecret: 'test_webhook_secret',
    },
}));

// Mock the logger
vi.mock('../../logger', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
    },
}));

// Mock error handling utilities
vi.mock('../../utils/errorHandling', () => ({
    ErrorCategory: {
        PAYMENT: 'PAYMENT',
        CONFIGURATION: 'CONFIGURATION',
        NETWORK: 'NETWORK',
    },
    ErrorSeverity: {
        LOW: 'LOW',
        MEDIUM: 'MEDIUM',
        HIGH: 'HIGH',
        CRITICAL: 'CRITICAL',
    },
    PaymentError: class PaymentError extends Error {
        constructor(message: string, category: string, severity: string, retryable: boolean, context: any, originalError?: any) {
            super(message);
            this.name = 'PaymentError';
        }
    },
    ErrorClassifier: {
        classifyRazorpayError: vi.fn().mockReturnValue({
            category: 'PAYMENT',
            severity: 'MEDIUM',
            retryable: true,
        }),
    },
    ErrorMonitor: {
        getInstance: vi.fn().mockReturnValue({
            recordError: vi.fn(),
            getMetrics: vi.fn().mockReturnValue({
                totalErrors: 0,
                errorsByCategory: {},
                errorsBySeverity: {},
            }),
        }),
    },
    HealthChecker: {
        registerCheck: vi.fn(),
    },
    GracefulDegradation: {
        withFallback: vi.fn().mockImplementation((primary, fallback, name) => primary()),
    },
}));

// Mock retry utilities
vi.mock('../../utils/retry', () => ({
    CircuitBreaker: vi.fn().mockImplementation(() => ({
        execute: vi.fn().mockImplementation((fn) => fn()),
        getState: vi.fn().mockReturnValue({ state: 'CLOSED', failures: 0, lastFailureTime: 0 }),
    })),
    RateLimiter: vi.fn().mockImplementation(() => ({
        execute: vi.fn().mockImplementation((fn) => fn()),
    })),
    withRetry: vi.fn().mockImplementation((fn) => fn()),
    DEFAULT_RETRY_OPTIONS: {
        razorpayApi: {
            maxAttempts: 3,
            baseDelay: 1000,
        },
    },
}));

// Crypto module is already mocked above

// Mock Razorpay SDK
const mockRazorpayInstance = {
    plans: {
        create: vi.fn(),
        fetch: vi.fn(),
    },
    subscriptions: {
        create: vi.fn(),
        cancel: vi.fn(),
        fetch: vi.fn(),
        pause: vi.fn(),
        resume: vi.fn(),
        update: vi.fn(),
    },
    orders: {
        create: vi.fn(),
        fetch: vi.fn(),
    },
    payments: {
        fetch: vi.fn(),
    },
    customers: {
        create: vi.fn(),
        fetch: vi.fn(),
    },
    utils: {
        verifyPaymentSignature: vi.fn(),
        verifyWebhookSignature: vi.fn(),
    },
};

vi.mock('razorpay', () => {
    return {
        default: vi.fn().mockImplementation(() => mockRazorpayInstance),
    };
});

describe('RazorpayService', () => {
    let razorpayService: RazorpayService;

    beforeEach(() => {
        vi.clearAllMocks();
        razorpayService = new RazorpayService();
    });

    describe('Initialization', () => {
        it('should initialize successfully with valid configuration', () => {
            const healthStatus = razorpayService.getHealthStatus();

            expect(healthStatus.initialized).toBe(true);
            expect(healthStatus.config.hasKeyId).toBe(true);
            expect(healthStatus.config.hasKeySecret).toBe(true);
            expect(healthStatus.config.hasWebhookSecret).toBe(true);
        });

        it('should return comprehensive health status', () => {
            const healthStatus = razorpayService.getHealthStatus();

            expect(healthStatus).toMatchObject({
                initialized: true,
                healthy: expect.any(Boolean),
                config: {
                    hasKeyId: true,
                    hasKeySecret: true,
                    hasWebhookSecret: true,
                    keyIdFormat: expect.any(Boolean),
                },
                circuitBreaker: {
                    state: expect.any(String),
                    failures: expect.any(Number),
                    lastFailureTime: expect.any(Number),
                },
                errorMetrics: {
                    totalErrors: expect.any(Number),
                    errorsByCategory: expect.any(Object),
                    errorsBySeverity: expect.any(Object),
                },
            });
        });
    });

    describe('Plan Management', () => {
        const mockPlatformPlan: PlatformPlan = {
            id: 'plan_123',
            name: 'Basic Plan',
            description: 'Basic subscription plan',
            price: 99.99,
            duration: 30,
            trialDuration: 14,
            gymLimit: 5,
            features: ['feature1', 'feature2'],
        };

        const mockRazorpayPlan = {
            id: 'plan_razorpay_123',
            entity: 'plan',
            interval: 1,
            period: 'monthly',
            item: {
                id: 'item_123',
                active: true,
                name: 'Basic Plan',
                description: 'Basic subscription plan',
                amount: 9999,
                unit_amount: 9999,
                currency: 'INR',
                type: 'plan',
                tax_inclusive: false,
                created_at: 1640995200,
                updated_at: 1640995200,
            },
            notes: {
                platform_plan_id: 'plan_123',
                gym_limit: '5',
                trial_duration: '14',
                features: '["feature1","feature2"]',
            },
            created_at: 1640995200,
            updated_at: 1640995200,
        };

        it('should create a plan successfully', async () => {
            mockRazorpayInstance.plans.create.mockResolvedValue(mockRazorpayPlan);

            const result = await razorpayService.createPlan(mockPlatformPlan);

            expect(mockRazorpayInstance.plans.create).toHaveBeenCalledWith({
                period: 'monthly',
                interval: 1,
                item: {
                    name: 'Basic Plan',
                    amount: 9999, // 99.99 * 100
                    currency: 'INR',
                    description: 'Basic subscription plan',
                },
                notes: {
                    platform_plan_id: 'plan_123',
                    gym_limit: '5',
                    trial_duration: '14',
                    features: '["feature1","feature2"]',
                },
            });
            expect(result).toEqual(mockRazorpayPlan);
        });

        it('should fetch a plan successfully', async () => {
            mockRazorpayInstance.plans.fetch.mockResolvedValue(mockRazorpayPlan);

            const result = await razorpayService.getPlan('plan_razorpay_123');

            expect(mockRazorpayInstance.plans.fetch).toHaveBeenCalledWith('plan_razorpay_123');
            expect(result).toEqual(mockRazorpayPlan);
        });

        it('should handle plan creation errors', async () => {
            const error = new Error('Plan creation failed');
            mockRazorpayInstance.plans.create.mockRejectedValue(error);

            await expect(razorpayService.createPlan(mockPlatformPlan)).rejects.toThrow();
        });
    });

    describe('Subscription Management', () => {
        const mockSubscriptionInput: SubscriptionCreateInput = {
            plan_id: 'plan_razorpay_123',
            customer_notify: true,
            total_count: 12,
            notes: {
                admin_id: 'admin_123',
            },
        };

        const mockRazorpaySubscription = {
            id: 'sub_razorpay_123',
            entity: 'subscription',
            plan_id: 'plan_razorpay_123',
            status: 'created',
            current_start: null,
            current_end: null,
            ended_at: null,
            quantity: 1,
            notes: {
                admin_id: 'admin_123',
            },
            charge_at: 1640995200,
            total_count: 12,
            paid_count: 0,
            customer_notify: true,
            created_at: 1640995200,
            auth_attempts: 0,
            has_scheduled_changes: false,
            source: 'api',
            remaining_count: 12,
        };

        it('should create a subscription successfully', async () => {
            mockRazorpayInstance.subscriptions.create.mockResolvedValue(mockRazorpaySubscription);

            const result = await razorpayService.createSubscription(mockSubscriptionInput);

            expect(mockRazorpayInstance.subscriptions.create).toHaveBeenCalledWith(mockSubscriptionInput);
            expect(result).toEqual(mockRazorpaySubscription);
        });

        it('should cancel a subscription successfully', async () => {
            mockRazorpayInstance.subscriptions.cancel.mockResolvedValue(undefined);

            await razorpayService.cancelSubscription('sub_razorpay_123', true);

            expect(mockRazorpayInstance.subscriptions.cancel).toHaveBeenCalledWith('sub_razorpay_123', true);
        });

        it('should fetch a subscription successfully', async () => {
            mockRazorpayInstance.subscriptions.fetch.mockResolvedValue(mockRazorpaySubscription);

            const result = await razorpayService.getSubscription('sub_razorpay_123');

            expect(mockRazorpayInstance.subscriptions.fetch).toHaveBeenCalledWith('sub_razorpay_123');
            expect(result).toEqual(mockRazorpaySubscription);
        });

        it('should pause a subscription successfully', async () => {
            const pausedSubscription = { ...mockRazorpaySubscription, status: 'paused' };
            mockRazorpayInstance.subscriptions.pause.mockResolvedValue(pausedSubscription);

            const result = await razorpayService.pauseSubscription('sub_razorpay_123');

            expect(mockRazorpayInstance.subscriptions.pause).toHaveBeenCalledWith('sub_razorpay_123');
            expect(result).toEqual(pausedSubscription);
        });

        it('should resume a subscription successfully', async () => {
            const resumedSubscription = { ...mockRazorpaySubscription, status: 'active' };
            mockRazorpayInstance.subscriptions.resume.mockResolvedValue(resumedSubscription);

            const result = await razorpayService.resumeSubscription('sub_razorpay_123');

            expect(mockRazorpayInstance.subscriptions.resume).toHaveBeenCalledWith('sub_razorpay_123');
            expect(result).toEqual(resumedSubscription);
        });

        it('should update a subscription successfully', async () => {
            const updates = { plan_id: 'new_plan_123', schedule_change_at: 'now' as const };
            const updatedSubscription = { ...mockRazorpaySubscription, plan_id: 'new_plan_123' };
            mockRazorpayInstance.subscriptions.update.mockResolvedValue(updatedSubscription);

            const result = await razorpayService.updateSubscription('sub_razorpay_123', updates);

            expect(mockRazorpayInstance.subscriptions.update).toHaveBeenCalledWith('sub_razorpay_123', updates);
            expect(result).toEqual(updatedSubscription);
        });
    });

    describe('Order Management', () => {
        const mockOrderInput: OrderCreateInput = {
            amount: 9999, // in paise
            currency: 'INR',
            receipt: 'order_receipt_123',
            notes: {
                subscription_id: 'sub_123',
            },
        };

        const mockRazorpayOrder = {
            id: 'order_razorpay_123',
            entity: 'order',
            amount: 9999,
            amount_paid: 0,
            amount_due: 9999,
            currency: 'INR',
            receipt: 'order_receipt_123',
            status: 'created',
            attempts: 0,
            notes: {
                subscription_id: 'sub_123',
            },
            created_at: 1640995200,
        };

        it('should create an order successfully', async () => {
            mockRazorpayInstance.orders.create.mockResolvedValue(mockRazorpayOrder);

            const result = await razorpayService.createOrder(mockOrderInput);

            expect(mockRazorpayInstance.orders.create).toHaveBeenCalledWith(mockOrderInput);
            expect(result).toEqual(mockRazorpayOrder);
        });

        it('should fetch an order successfully', async () => {
            mockRazorpayInstance.orders.fetch.mockResolvedValue(mockRazorpayOrder);

            const result = await razorpayService.getOrder('order_razorpay_123');

            expect(mockRazorpayInstance.orders.fetch).toHaveBeenCalledWith('order_razorpay_123');
            expect(result).toEqual(mockRazorpayOrder);
        });
    });

    describe('Payment Verification', () => {
        const mockPaymentData: PaymentVerificationInput = {
            razorpay_order_id: 'order_test123',
            razorpay_payment_id: 'pay_test123',
            razorpay_signature: 'expected_signature',
        };

        beforeEach(() => {
            // Reset crypto mock for each test
            mockCrypto.createHmac.mockReturnValue({
                update: vi.fn().mockReturnValue({
                    digest: vi.fn().mockReturnValue('expected_signature'),
                }),
            });
        });

        it('should verify payment signature successfully', async () => {
            const result = await razorpayService.verifyPayment(mockPaymentData);

            expect(mockCrypto.createHmac).toHaveBeenCalledWith('sha256', 'test_secret_key');
            expect(result).toBe(true);
        });

        it('should verify payment signature synchronously', () => {
            const result = razorpayService.verifyPaymentSync(mockPaymentData);

            expect(mockCrypto.createHmac).toHaveBeenCalledWith('sha256', 'test_secret_key');
            expect(result).toBe(true);
        });

        it('should return false for invalid payment signature', async () => {
            mockCrypto.createHmac.mockReturnValue({
                update: vi.fn().mockReturnValue({
                    digest: vi.fn().mockReturnValue('different_signature'),
                }),
            });

            const result = await razorpayService.verifyPayment(mockPaymentData);

            expect(result).toBe(false);
        });

        it('should handle payment verification errors gracefully', () => {
            mockCrypto.createHmac.mockImplementation(() => {
                throw new Error('Crypto error');
            });

            const result = razorpayService.verifyPaymentSync(mockPaymentData);

            expect(result).toBe(false);
        });
    });

    describe('Webhook Signature Verification', () => {
        const payload = '{"event":"subscription.activated","payload":{"subscription":{"entity":{"id":"sub_123"}}}}';
        const signature = 'expected_signature';

        beforeEach(() => {
            mockCrypto.createHmac.mockReturnValue({
                update: vi.fn().mockReturnValue({
                    digest: vi.fn().mockReturnValue('expected_signature'),
                }),
            });
        });

        it('should verify webhook signature successfully', () => {
            const result = razorpayService.verifyWebhookSignature(payload, signature);

            expect(mockCrypto.createHmac).toHaveBeenCalledWith('sha256', 'test_webhook_secret');
            expect(result).toBe(true);
        });

        it('should return false for invalid webhook signature', () => {
            mockCrypto.createHmac.mockReturnValue({
                update: vi.fn().mockReturnValue({
                    digest: vi.fn().mockReturnValue('different_signature'),
                }),
            });

            const result = razorpayService.verifyWebhookSignature(payload, signature);

            expect(result).toBe(false);
        });

        it('should handle webhook verification errors gracefully', () => {
            mockCrypto.createHmac.mockImplementation(() => {
                throw new Error('Crypto error');
            });

            const result = razorpayService.verifyWebhookSignature(payload, signature);

            expect(result).toBe(false);
        });
    });

    describe('Customer Management', () => {
        const mockCustomerData = {
            name: 'John Doe',
            email: 'john@example.com',
            contact: '+919876543210',
            notes: {
                admin_id: 'admin_123',
            },
        };

        const mockRazorpayCustomer = {
            id: 'cust_razorpay_123',
            entity: 'customer',
            name: 'John Doe',
            email: 'john@example.com',
            contact: '+919876543210',
            gstin: null,
            notes: {
                admin_id: 'admin_123',
            },
            created_at: 1640995200,
        };

        it('should create a customer successfully', async () => {
            mockRazorpayInstance.customers.create.mockResolvedValue(mockRazorpayCustomer);

            const result = await razorpayService.createCustomer(mockCustomerData);

            expect(mockRazorpayInstance.customers.create).toHaveBeenCalledWith(mockCustomerData);
            expect(result).toEqual(mockRazorpayCustomer);
        });

        it('should fetch a customer successfully', async () => {
            mockRazorpayInstance.customers.fetch.mockResolvedValue(mockRazorpayCustomer);

            const result = await razorpayService.getCustomer('cust_razorpay_123');

            expect(mockRazorpayInstance.customers.fetch).toHaveBeenCalledWith('cust_razorpay_123');
            expect(result).toEqual(mockRazorpayCustomer);
        });
    });

    describe('Payment Details', () => {
        const mockPayment = {
            id: 'pay_razorpay_123',
            entity: 'payment',
            amount: 9999,
            currency: 'INR',
            status: 'captured',
            order_id: 'order_razorpay_123',
            invoice_id: null,
            international: false,
            method: 'card',
            amount_refunded: 0,
            refund_status: null,
            captured: true,
            description: 'Payment for subscription',
            card_id: 'card_123',
            bank: null,
            wallet: null,
            vpa: null,
            email: 'john@example.com',
            contact: '+919876543210',
            notes: {},
            fee: 236,
            tax: 36,
            error_code: null,
            error_description: null,
            error_source: null,
            error_step: null,
            error_reason: null,
            acquirer_data: {},
            created_at: 1640995200,
        };

        it('should fetch payment details successfully', async () => {
            mockRazorpayInstance.payments.fetch.mockResolvedValue(mockPayment);

            const result = await razorpayService.getPayment('pay_razorpay_123');

            expect(mockRazorpayInstance.payments.fetch).toHaveBeenCalledWith('pay_razorpay_123');
            expect(result).toEqual(mockPayment);
        });
    });

    describe('Utility Methods', () => {
        it('should convert rupees to paise correctly', () => {
            expect(razorpayService.rupeesToPaise(99.99)).toBe(9999);
            expect(razorpayService.rupeesToPaise(100)).toBe(10000);
            expect(razorpayService.rupeesToPaise(0.01)).toBe(1);
        });

        it('should convert paise to rupees correctly', () => {
            expect(razorpayService.paiseToRupees(9999)).toBe(99.99);
            expect(razorpayService.paiseToRupees(10000)).toBe(100);
            expect(razorpayService.paiseToRupees(1)).toBe(0.01);
        });

        it('should generate unique receipt IDs', () => {
            const receipt1 = razorpayService.generateReceiptId('order');
            const receipt2 = razorpayService.generateReceiptId('order');

            expect(receipt1).toMatch(/^order_\d+_[a-z0-9]{6}$/);
            expect(receipt2).toMatch(/^order_\d+_[a-z0-9]{6}$/);
            expect(receipt1).not.toBe(receipt2);
        });

        it('should generate receipt IDs with custom prefix', () => {
            const receipt = razorpayService.generateReceiptId('subscription');

            expect(receipt).toMatch(/^subscription_\d+_[a-z0-9]{6}$/);
        });
    });
});