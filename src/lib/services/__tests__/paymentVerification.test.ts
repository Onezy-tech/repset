/**
 * Payment Verification and Order Creation Tests
 * Comprehensive tests for payment verification logic and order creation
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

import { RazorpayService, type OrderCreateInput, type PaymentVerificationInput } from '../razorpay';

// Mock the environment configuration
vi.mock('../../env', () => ({
    razorpayConfig: {
        keyId: 'rzp_test_1234567890',
        keySecret: 'test_secret_key_for_payment_verification',
        webhookSecret: 'test_webhook_secret_for_verification',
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
    orders: {
        create: vi.fn(),
        fetch: vi.fn(),
    },
    payments: {
        fetch: vi.fn(),
    },
    utils: {
        verifyPaymentSignature: vi.fn(),
    },
};

vi.mock('razorpay', () => {
    return {
        default: vi.fn().mockImplementation(() => mockRazorpayInstance),
    };
});

describe('Payment Verification and Order Creation Tests', () => {
    let razorpayService: RazorpayService;

    beforeEach(() => {
        vi.clearAllMocks();
        razorpayService = new RazorpayService();
    });

    describe('Payment Signature Verification', () => {
        const validPaymentData: PaymentVerificationInput = {
            razorpay_order_id: 'order_MkXbmjqQNvBQqJ',
            razorpay_payment_id: 'pay_MkXcGpZyNvBQqJ',
            razorpay_signature: 'valid_signature_hash',
        };

        beforeEach(() => {
            // Reset crypto mock for each test
            mockCrypto.createHmac.mockReturnValue({
                update: vi.fn().mockReturnValue({
                    digest: vi.fn().mockReturnValue('valid_signature_hash'),
                }),
            });
        });

        it('should verify valid payment signature correctly', async () => {
            const result = await razorpayService.verifyPayment(validPaymentData);

            expect(mockCrypto.createHmac).toHaveBeenCalledWith('sha256', 'test_secret_key_for_payment_verification');
            expect(result).toBe(true);
        });

        it('should verify payment signature synchronously', () => {
            const result = razorpayService.verifyPaymentSync(validPaymentData);

            expect(mockCrypto.createHmac).toHaveBeenCalledWith('sha256', 'test_secret_key_for_payment_verification');
            expect(result).toBe(true);
        });

        it('should reject invalid payment signature', async () => {
            mockCrypto.createHmac.mockReturnValue({
                update: vi.fn().mockReturnValue({
                    digest: vi.fn().mockReturnValue('different_signature_hash'),
                }),
            });

            const result = await razorpayService.verifyPayment(validPaymentData);

            expect(result).toBe(false);
        });

        it('should handle payment verification with special characters in IDs', async () => {
            const specialPaymentData: PaymentVerificationInput = {
                razorpay_order_id: 'order_Test123_Special-Chars',
                razorpay_payment_id: 'pay_Test123_Special-Chars',
                razorpay_signature: 'special_signature_hash',
            };

            mockCrypto.createHmac.mockReturnValue({
                update: vi.fn().mockReturnValue({
                    digest: vi.fn().mockReturnValue('special_signature_hash'),
                }),
            });

            const result = await razorpayService.verifyPayment(specialPaymentData);

            expect(result).toBe(true);

            // Verify the correct concatenation format
            const updateMock = mockCrypto.createHmac().update;
            expect(updateMock).toHaveBeenCalledWith('order_Test123_Special-Chars|pay_Test123_Special-Chars');
        });

        it('should handle empty payment data gracefully', async () => {
            const emptyPaymentData: PaymentVerificationInput = {
                razorpay_order_id: '',
                razorpay_payment_id: '',
                razorpay_signature: '',
            };

            mockCrypto.createHmac.mockReturnValue({
                update: vi.fn().mockReturnValue({
                    digest: vi.fn().mockReturnValue(''),
                }),
            });

            const result = await razorpayService.verifyPayment(emptyPaymentData);

            expect(result).toBe(true); // Empty signature matches empty digest
        });

        it('should handle crypto errors gracefully in sync verification', () => {
            mockCrypto.createHmac.mockImplementation(() => {
                throw new Error('Crypto module error');
            });

            const result = razorpayService.verifyPaymentSync(validPaymentData);

            expect(result).toBe(false);
        });

        it('should verify payment signature with correct string concatenation', async () => {
            const paymentData: PaymentVerificationInput = {
                razorpay_order_id: 'order_123',
                razorpay_payment_id: 'pay_456',
                razorpay_signature: 'expected_hash',
            };

            const mockUpdate = vi.fn().mockReturnValue({
                digest: vi.fn().mockReturnValue('expected_hash'),
            });

            mockCrypto.createHmac.mockReturnValue({
                update: mockUpdate,
            });

            await razorpayService.verifyPayment(paymentData);

            // Verify the exact concatenation format: order_id|payment_id
            expect(mockUpdate).toHaveBeenCalledWith('order_123|pay_456');
        });
    });

    describe('Order Creation', () => {
        const validOrderData: OrderCreateInput = {
            amount: 9999, // ₹99.99 in paise
            currency: 'INR',
            receipt: 'order_receipt_123',
            notes: {
                subscription_id: 'sub_123',
                admin_id: 'admin_456',
            },
        };

        const mockCreatedOrder = {
            id: 'order_MkXbmjqQNvBQqJ',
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
                admin_id: 'admin_456',
            },
            created_at: 1640995200,
        };

        it('should create order with valid data successfully', async () => {
            mockRazorpayInstance.orders.create.mockResolvedValue(mockCreatedOrder);

            const result = await razorpayService.createOrder(validOrderData);

            expect(mockRazorpayInstance.orders.create).toHaveBeenCalledWith(validOrderData);
            expect(result).toEqual(mockCreatedOrder);
        });

        it('should create order with minimum required fields', async () => {
            const minimalOrderData: OrderCreateInput = {
                amount: 5000,
                currency: 'INR',
            };

            const minimalOrder = {
                ...mockCreatedOrder,
                amount: 5000,
                amount_due: 5000,
                receipt: null,
                notes: {},
            };

            mockRazorpayInstance.orders.create.mockResolvedValue(minimalOrder);

            const result = await razorpayService.createOrder(minimalOrderData);

            expect(mockRazorpayInstance.orders.create).toHaveBeenCalledWith(minimalOrderData);
            expect(result).toEqual(minimalOrder);
        });

        it('should handle order creation with large amounts', async () => {
            const largeAmountOrder: OrderCreateInput = {
                amount: 10000000, // ₹1,00,000 in paise
                currency: 'INR',
                receipt: 'large_order_123',
            };

            const largeOrder = {
                ...mockCreatedOrder,
                amount: 10000000,
                amount_due: 10000000,
                receipt: 'large_order_123',
            };

            mockRazorpayInstance.orders.create.mockResolvedValue(largeOrder);

            const result = await razorpayService.createOrder(largeAmountOrder);

            expect(result.amount).toBe(10000000);
        });

        it('should handle order creation errors', async () => {
            const error = new Error('Invalid amount');
            mockRazorpayInstance.orders.create.mockRejectedValue(error);

            await expect(razorpayService.createOrder(validOrderData)).rejects.toThrow();
        });

        it('should create order with complex notes structure', async () => {
            const complexOrderData: OrderCreateInput = {
                amount: 9999,
                currency: 'INR',
                receipt: 'complex_order_123',
                notes: {
                    subscription_id: 'sub_123',
                    admin_id: 'admin_456',
                    plan_name: 'Premium Plan',
                    trial_conversion: 'true',
                    metadata: JSON.stringify({ source: 'web', campaign: 'summer2024' }),
                },
            };

            const complexOrder = {
                ...mockCreatedOrder,
                notes: complexOrderData.notes,
            };

            mockRazorpayInstance.orders.create.mockResolvedValue(complexOrder);

            const result = await razorpayService.createOrder(complexOrderData);

            expect(result.notes).toEqual(complexOrderData.notes);
        });
    });

    describe('Order Retrieval', () => {
        const mockOrder = {
            id: 'order_MkXbmjqQNvBQqJ',
            entity: 'order',
            amount: 9999,
            amount_paid: 9999,
            amount_due: 0,
            currency: 'INR',
            receipt: 'order_receipt_123',
            status: 'paid',
            attempts: 1,
            notes: {
                subscription_id: 'sub_123',
            },
            created_at: 1640995200,
        };

        it('should fetch order details successfully', async () => {
            mockRazorpayInstance.orders.fetch.mockResolvedValue(mockOrder);

            const result = await razorpayService.getOrder('order_MkXbmjqQNvBQqJ');

            expect(mockRazorpayInstance.orders.fetch).toHaveBeenCalledWith('order_MkXbmjqQNvBQqJ');
            expect(result).toEqual(mockOrder);
        });

        it('should handle order not found error', async () => {
            const error = new Error('Order not found');
            mockRazorpayInstance.orders.fetch.mockRejectedValue(error);

            await expect(razorpayService.getOrder('invalid_order_id')).rejects.toThrow();
        });
    });

    describe('Payment Details Retrieval', () => {
        const mockPayment = {
            id: 'pay_MkXcGpZyNvBQqJ',
            entity: 'payment',
            amount: 9999,
            currency: 'INR',
            status: 'captured',
            order_id: 'order_MkXbmjqQNvBQqJ',
            method: 'card',
            amount_refunded: 0,
            refund_status: null,
            captured: true,
            description: 'Payment for subscription',
            card_id: 'card_MkXcGpZyNvBQqJ',
            email: 'customer@example.com',
            contact: '+919876543210',
            fee: 236,
            tax: 36,
            created_at: 1640995200,
        };

        it('should fetch payment details successfully', async () => {
            mockRazorpayInstance.payments.fetch.mockResolvedValue(mockPayment);

            const result = await razorpayService.getPayment('pay_MkXcGpZyNvBQqJ');

            expect(mockRazorpayInstance.payments.fetch).toHaveBeenCalledWith('pay_MkXcGpZyNvBQqJ');
            expect(result).toEqual(mockPayment);
        });

        it('should handle payment not found error', async () => {
            const error = new Error('Payment not found');
            mockRazorpayInstance.payments.fetch.mockRejectedValue(error);

            await expect(razorpayService.getPayment('invalid_payment_id')).rejects.toThrow();
        });
    });

    describe('Currency Conversion Utilities', () => {
        it('should convert rupees to paise correctly for various amounts', () => {
            expect(razorpayService.rupeesToPaise(0)).toBe(0);
            expect(razorpayService.rupeesToPaise(1)).toBe(100);
            expect(razorpayService.rupeesToPaise(99.99)).toBe(9999);
            expect(razorpayService.rupeesToPaise(100.50)).toBe(10050);
            expect(razorpayService.rupeesToPaise(1000)).toBe(100000);
            expect(razorpayService.rupeesToPaise(0.01)).toBe(1);
        });

        it('should convert paise to rupees correctly for various amounts', () => {
            expect(razorpayService.paiseToRupees(0)).toBe(0);
            expect(razorpayService.paiseToRupees(100)).toBe(1);
            expect(razorpayService.paiseToRupees(9999)).toBe(99.99);
            expect(razorpayService.paiseToRupees(10050)).toBe(100.50);
            expect(razorpayService.paiseToRupees(100000)).toBe(1000);
            expect(razorpayService.paiseToRupees(1)).toBe(0.01);
        });

        it('should handle rounding correctly for rupees to paise conversion', () => {
            // Test rounding behavior
            expect(razorpayService.rupeesToPaise(99.994)).toBe(9999); // Rounds down
            expect(razorpayService.rupeesToPaise(99.995)).toBe(10000); // Rounds up
            expect(razorpayService.rupeesToPaise(99.999)).toBe(10000); // Rounds up
        });

        it('should be reversible for round amounts', () => {
            const amounts = [0, 1, 10, 99.99, 100, 1000, 9999.99];

            amounts.forEach(amount => {
                const paise = razorpayService.rupeesToPaise(amount);
                const backToRupees = razorpayService.paiseToRupees(paise);
                expect(Math.abs(backToRupees - amount)).toBeLessThan(0.01); // Allow for floating point precision
            });
        });
    });

    describe('Receipt ID Generation', () => {
        it('should generate unique receipt IDs', () => {
            const receipt1 = razorpayService.generateReceiptId();
            const receipt2 = razorpayService.generateReceiptId();

            expect(receipt1).not.toBe(receipt2);
            expect(receipt1).toMatch(/^order_\d+_[a-z0-9]{6}$/);
            expect(receipt2).toMatch(/^order_\d+_[a-z0-9]{6}$/);
        });

        it('should generate receipt IDs with custom prefix', () => {
            const receipt = razorpayService.generateReceiptId('subscription');

            expect(receipt).toMatch(/^subscription_\d+_[a-z0-9]{6}$/);
        });

        it('should generate receipt IDs with different prefixes', () => {
            const orderReceipt = razorpayService.generateReceiptId('order');
            const subReceipt = razorpayService.generateReceiptId('sub');
            const paymentReceipt = razorpayService.generateReceiptId('payment');

            expect(orderReceipt).toMatch(/^order_\d+_[a-z0-9]{6}$/);
            expect(subReceipt).toMatch(/^sub_\d+_[a-z0-9]{6}$/);
            expect(paymentReceipt).toMatch(/^payment_\d+_[a-z0-9]{6}$/);
        });

        it('should generate receipt IDs with timestamp component', () => {
            const beforeTime = Date.now();
            const receipt = razorpayService.generateReceiptId('test');
            const afterTime = Date.now();

            // Extract timestamp from receipt ID
            const parts = receipt.split('_');
            const timestamp = parseInt(parts[1]);

            expect(timestamp).toBeGreaterThanOrEqual(beforeTime);
            expect(timestamp).toBeLessThanOrEqual(afterTime);
        });

        it('should handle empty prefix gracefully', () => {
            const receipt = razorpayService.generateReceiptId('');

            expect(receipt).toMatch(/^_\d+_[a-z0-9]{6}$/);
        });
    });

    describe('Integration Scenarios', () => {
        it('should handle complete payment flow', async () => {
            // 1. Create order
            const orderData: OrderCreateInput = {
                amount: 9999,
                currency: 'INR',
                receipt: razorpayService.generateReceiptId('sub'),
                notes: { subscription_id: 'sub_123' },
            };

            mockRazorpayInstance.orders.create.mockResolvedValue({
                id: 'order_created_123',
                ...orderData,
                status: 'created',
                created_at: Date.now(),
            });

            const order = await razorpayService.createOrder(orderData);

            // 2. Verify payment
            const paymentData: PaymentVerificationInput = {
                razorpay_order_id: order.id,
                razorpay_payment_id: 'pay_success_123',
                razorpay_signature: 'valid_signature',
            };

            mockCrypto.createHmac.mockReturnValue({
                update: vi.fn().mockReturnValue({
                    digest: vi.fn().mockReturnValue('valid_signature'),
                }),
            });

            const isValid = await razorpayService.verifyPayment(paymentData);

            expect(order.id).toBe('order_created_123');
            expect(isValid).toBe(true);
        });

        it('should handle failed payment verification in complete flow', async () => {
            // Create order first
            const orderData: OrderCreateInput = {
                amount: 9999,
                currency: 'INR',
                receipt: 'failed_payment_order',
            };

            mockRazorpayInstance.orders.create.mockResolvedValue({
                id: 'order_failed_123',
                ...orderData,
                status: 'created',
            });

            const order = await razorpayService.createOrder(orderData);

            // Attempt payment verification with invalid signature
            const paymentData: PaymentVerificationInput = {
                razorpay_order_id: order.id,
                razorpay_payment_id: 'pay_failed_123',
                razorpay_signature: 'invalid_signature',
            };

            mockCrypto.createHmac.mockReturnValue({
                update: vi.fn().mockReturnValue({
                    digest: vi.fn().mockReturnValue('expected_signature'),
                }),
            });

            const isValid = await razorpayService.verifyPayment(paymentData);

            expect(isValid).toBe(false);
        });
    });
});