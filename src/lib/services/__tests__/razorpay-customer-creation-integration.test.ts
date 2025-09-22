/**
 * Integration tests for Razorpay customer creation with error recovery
 * Tests the createOrFindCustomer method in a more realistic scenario
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RazorpayService } from '../razorpay';

// Mock the Razorpay module
const mockRazorpayInstance = {
    customers: {
        create: vi.fn(),
        edit: vi.fn(),
        all: vi.fn(),
        fetch: vi.fn()
    }
};

vi.mock('razorpay', () => {
    return {
        default: vi.fn().mockImplementation(() => mockRazorpayInstance)
    };
});

// Mock the logger
vi.mock('../../logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn()
    }
}));

// Mock the environment config
vi.mock('../../env', () => ({
    razorpayConfig: {
        keyId: 'rzp_test_key',
        keySecret: 'test_secret',
        webhookSecret: 'webhook_secret'
    }
}));

// Mock error handling utilities
vi.mock('../../utils/errorHandling', () => ({
    ErrorCategory: {
        PAYMENT: 'PAYMENT',
        CONFIGURATION: 'CONFIGURATION',
        NETWORK: 'NETWORK'
    },
    ErrorClassifier: {
        classifyRazorpayError: vi.fn().mockReturnValue({
            category: 'PAYMENT',
            severity: 'MEDIUM',
            retryable: false
        })
    },
    ErrorContext: {},
    ErrorMonitor: {
        getInstance: vi.fn().mockReturnValue({
            recordError: vi.fn(),
            getMetrics: vi.fn().mockReturnValue({
                totalErrors: 0,
                errorsByCategory: {},
                errorsBySeverity: {}
            }),
            clearOldMetrics: vi.fn()
        })
    },
    ErrorSeverity: {
        LOW: 'LOW',
        MEDIUM: 'MEDIUM',
        HIGH: 'HIGH',
        CRITICAL: 'CRITICAL'
    },
    GracefulDegradation: {
        withFallback: vi.fn().mockImplementation((primary, fallback) => primary())
    },
    HealthChecker: {
        registerCheck: vi.fn()
    },
    PaymentError: class PaymentError extends Error {
        constructor(message: string, category: string, severity: string, retryable: boolean, context?: any, originalError?: any) {
            super(message);
            this.name = 'PaymentError';
        }
    }
}));

// Mock retry utilities
vi.mock('../../utils/retry', () => ({
    CircuitBreaker: class CircuitBreaker {
        constructor(threshold: number, timeout: number, name: string) { }
        execute = vi.fn().mockImplementation((fn) => fn());
        getState = vi.fn().mockReturnValue({
            state: 'CLOSED',
            failures: 0,
            lastFailureTime: 0
        });
    },
    DEFAULT_RETRY_OPTIONS: {
        razorpayApi: {
            maxAttempts: 3,
            delay: 1000
        }
    },
    RateLimiter: class RateLimiter {
        constructor(limit: number, window: number, name: string) { }
        execute = vi.fn().mockImplementation((fn) => fn());
    },
    withRetry: vi.fn().mockImplementation((fn) => fn())
}));

// Mock API validator
vi.mock('../../utils/razorpay-api-validator', () => ({
    RazorpayApiValidator: {
        validateCreateCustomerParams: vi.fn().mockImplementation((params) => ({
            isValid: true,
            errors: [],
            warnings: [],
            correctedParams: params
        })),
        validateListCustomersParams: vi.fn().mockImplementation((params) => ({
            isValid: true,
            errors: [],
            warnings: [],
            correctedParams: params
        }))
    }
}));

describe('RazorpayService - Customer Creation Integration Tests', () => {
    let razorpayService: RazorpayService;

    beforeEach(() => {
        vi.clearAllMocks();
        razorpayService = new RazorpayService();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('createOrFindCustomer - Integration Scenarios', () => {
        const testCustomerData = {
            name: 'John Doe',
            email: 'john.doe@example.com',
            contact: '+919876543210',
            notes: {
                source: 'test'
            },
            localUserId: 'user_123'
        };

        it('should successfully create a new customer', async () => {
            // Mock successful customer creation
            const mockCustomer = {
                id: 'cust_123',
                name: 'John Doe',
                email: 'john.doe@example.com',
                contact: '+919876543210'
            };

            mockRazorpayInstance.customers.create.mockResolvedValue(mockCustomer);

            const result = await razorpayService.createOrFindCustomer(testCustomerData);

            expect(result).toEqual({
                customerId: 'cust_123',
                isNew: true,
                source: 'created',
                metadata: {}
            });

            expect(mockRazorpayInstance.customers.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'John Doe',
                    email: 'john.doe@example.com',
                    contact: '+919876543210'
                })
            );
        });

        it('should handle customer exists error and find existing customer', async () => {
            // Mock customer creation failure due to duplicate
            const createError = {
                error: {
                    description: 'Customer already exists for the merchant',
                    code: 'BAD_REQUEST_ERROR'
                }
            };

            mockRazorpayInstance.customers.create.mockRejectedValue(createError);

            // Mock successful customer search
            const existingCustomer = {
                id: 'cust_existing_123',
                name: 'John Doe',
                email: 'john.doe@example.com',
                contact: '+919876543210',
                notes: {}
            };

            mockRazorpayInstance.customers.all.mockResolvedValue({
                items: [existingCustomer]
            });

            mockRazorpayInstance.customers.edit.mockResolvedValue({
                ...existingCustomer,
                notes: {
                    source: 'test',
                    user_id: 'user_123'
                }
            });

            const result = await razorpayService.createOrFindCustomer(testCustomerData);

            expect(result).toEqual({
                customerId: 'cust_existing_123',
                isNew: false,
                source: 'razorpay',
                metadata: {
                    searchAttempts: 1,
                    fallbackUsed: false,
                    reconciled: true
                }
            });

            expect(mockRazorpayInstance.customers.create).toHaveBeenCalled();
            expect(mockRazorpayInstance.customers.all).toHaveBeenCalled();
            expect(mockRazorpayInstance.customers.edit).toHaveBeenCalledWith(
                'cust_existing_123',
                expect.objectContaining({
                    notes: expect.objectContaining({
                        source: 'test',
                        user_id: 'user_123'
                    })
                })
            );
        });

        it('should throw error when customer exists but cannot be found', async () => {
            // Mock customer creation failure due to duplicate
            const createError = {
                error: {
                    description: 'Customer already exists for the merchant',
                    code: 'BAD_REQUEST_ERROR'
                }
            };

            mockRazorpayInstance.customers.create.mockRejectedValue(createError);

            // Mock customer search returning no results (customer exists but not found)
            mockRazorpayInstance.customers.all.mockResolvedValue({
                items: []
            });

            await expect(razorpayService.createOrFindCustomer(testCustomerData))
                .rejects
                .toThrow(/A Razorpay customer with this email already exists, but we couldn't locate it/);

            expect(mockRazorpayInstance.customers.create).toHaveBeenCalled();
            expect(mockRazorpayInstance.customers.all).toHaveBeenCalled();
        });

        it('should re-throw non-customer-exists errors', async () => {
            // Mock customer creation failure with different error
            const createError = {
                error: {
                    description: 'Invalid API key',
                    code: 'UNAUTHORIZED'
                }
            };

            mockRazorpayInstance.customers.create.mockRejectedValue(createError);

            await expect(razorpayService.createOrFindCustomer(testCustomerData))
                .rejects
                .toThrow();

            expect(mockRazorpayInstance.customers.create).toHaveBeenCalled();
            expect(mockRazorpayInstance.customers.all).not.toHaveBeenCalled();
        });

        it('should handle reconciliation gracefully when edit fails', async () => {
            // Mock customer creation failure due to duplicate
            const createError = {
                error: {
                    description: 'Customer already exists for the merchant',
                    code: 'BAD_REQUEST_ERROR'
                }
            };

            mockRazorpayInstance.customers.create.mockRejectedValue(createError);

            // Mock existing customer
            const existingCustomer = {
                id: 'cust_reconcile_error_123',
                name: 'Old Name',
                email: 'john.doe@example.com',
                contact: '+919999999999',
                notes: {}
            };

            mockRazorpayInstance.customers.all.mockResolvedValue({
                items: [existingCustomer]
            });

            // Mock reconciliation failure
            mockRazorpayInstance.customers.edit.mockRejectedValue(new Error('Update failed'));

            const result = await razorpayService.createOrFindCustomer(testCustomerData);

            expect(result).toEqual({
                customerId: 'cust_reconcile_error_123',
                isNew: false,
                source: 'razorpay',
                metadata: {
                    searchAttempts: 1,
                    fallbackUsed: false,
                    reconciled: false
                }
            });

            expect(mockRazorpayInstance.customers.edit).toHaveBeenCalled();
        });
    });

    describe('Helper Methods', () => {
        it('should correctly identify customer exists errors', () => {
            const testCases = [
                'Customer already exists',
                'already exists for the merchant',
                'duplicate customer',
                'Customer with this email already exists',
                'Email already registered'
            ];

            testCases.forEach(errorMessage => {
                const isCustomerExists = (razorpayService as any).isCustomerExistsError(errorMessage);
                expect(isCustomerExists).toBe(true);
            });
        });

        it('should not identify non-customer-exists errors', () => {
            const testCases = [
                'Invalid API key',
                'Network error',
                'Unauthorized access',
                'Rate limit exceeded'
            ];

            testCases.forEach(errorMessage => {
                const isCustomerExists = (razorpayService as any).isCustomerExistsError(errorMessage);
                expect(isCustomerExists).toBe(false);
            });
        });

        it('should extract error messages correctly', () => {
            const razorpayError = {
                error: {
                    description: 'Customer already exists',
                    code: 'BAD_REQUEST_ERROR'
                }
            };

            const message = (razorpayService as any).extractErrorMessage(razorpayError);
            expect(message).toBe('Customer already exists');
        });

        it('should identify when customer data needs reconciliation', () => {
            const razorpayCustomer = {
                id: 'cust_123',
                name: 'Old Name',
                email: 'john@example.com',
                contact: '+919999999999',
                notes: {}
            };

            const localCustomerData = {
                name: 'New Name',
                email: 'john@example.com',
                contact: '+919876543210',
                localUserId: 'user_123'
            };

            const result = (razorpayService as any).customerDataNeedsReconciliation(
                razorpayCustomer,
                localCustomerData
            );

            expect(result.shouldUpdate).toBe(true);
            expect(result.updates).toEqual(['name', 'contact', 'notes']);
        });
    });
});