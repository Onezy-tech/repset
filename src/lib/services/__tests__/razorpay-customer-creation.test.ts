/**
 * Unit tests for Razorpay customer creation with error recovery
 * Tests the createOrFindCustomer method and related functionality
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { logger } from '../../logger';
import { CustomerSearchResult, RazorpayService } from '../razorpay';

// Mock the Razorpay module
vi.mock('razorpay', () => {
    return {
        default: vi.fn().mockImplementation(() => ({
            customers: {
                create: vi.fn(),
                edit: vi.fn(),
                all: vi.fn(),
                fetch: vi.fn()
            }
        }))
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

describe('RazorpayService - Customer Creation with Error Recovery', () => {
    let razorpayService: RazorpayService;
    let mockRazorpay: any;

    beforeEach(() => {
        vi.clearAllMocks();

        // Create mock Razorpay instance
        mockRazorpay = {
            customers: {
                create: vi.fn(),
                edit: vi.fn(),
                all: vi.fn(),
                fetch: vi.fn()
            }
        };

        razorpayService = new RazorpayService();
        // Inject the mock into the service
        (razorpayService as any).razorpay = mockRazorpay;
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('createOrFindCustomer', () => {
        const testCustomerData = {
            name: 'John Doe',
            email: 'john.doe@example.com',
            contact: '+919876543210',
            notes: {
                source: 'test'
            },
            localUserId: 'user_123'
        };

        it('should create a new customer successfully', async () => {
            // Mock successful customer creation
            const mockCustomer = {
                id: 'cust_123',
                name: 'John Doe',
                email: 'john.doe@example.com',
                contact: '+919876543210'
            };

            mockRazorpay.customers.create.mockResolvedValue(mockCustomer);

            const result = await razorpayService.createOrFindCustomer(testCustomerData);

            expect(result).toEqual({
                customerId: 'cust_123',
                isNew: true,
                source: 'created',
                metadata: {}
            });

            expect(mockRazorpay.customers.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'John Doe',
                    email: 'john.doe@example.com',
                    contact: '+919876543210'
                })
            );

            expect(logger.info).toHaveBeenCalledWith(
                'Successfully created new Razorpay customer',
                expect.objectContaining({
                    customerId: 'cust_123',
                    email: 'john.doe@example.com'
                })
            );
        });

        it('should find existing customer when creation fails due to duplicate', async () => {
            // Mock customer creation failure due to duplicate
            const createError = {
                error: {
                    description: 'Customer already exists for the merchant',
                    code: 'BAD_REQUEST_ERROR'
                }
            };

            mockRazorpay.customers.create.mockRejectedValue(createError);

            // Mock successful customer search
            const existingCustomer = {
                id: 'cust_existing_123',
                name: 'John Doe',
                email: 'john.doe@example.com',
                contact: '+919876543210',
                notes: {}
            };

            mockRazorpay.customers.all.mockResolvedValue({
                items: [existingCustomer]
            });

            const result = await razorpayService.createOrFindCustomer(testCustomerData);

            expect(result).toEqual({
                customerId: 'cust_existing_123',
                isNew: false,
                source: 'razorpay',
                metadata: {
                    searchAttempts: 1,
                    fallbackUsed: false,
                    reconciled: true // Should be reconciled due to notes update
                }
            });

            expect(mockRazorpay.customers.create).toHaveBeenCalled();
            expect(mockRazorpay.customers.all).toHaveBeenCalled();
            expect(mockRazorpay.customers.edit).toHaveBeenCalledWith(
                'cust_existing_123',
                expect.objectContaining({
                    notes: expect.objectContaining({
                        source: 'test',
                        user_id: 'user_123'
                    })
                })
            );
        });

        it('should handle customer exists but not found scenario', async () => {
            // Mock customer creation failure due to duplicate
            const createError = {
                error: {
                    description: 'Customer already exists for the merchant',
                    code: 'BAD_REQUEST_ERROR'
                }
            };

            mockRazorpay.customers.create.mockRejectedValue(createError);

            // Mock customer search returning no results (customer exists but not found)
            mockRazorpay.customers.all.mockResolvedValue({
                items: []
            });

            await expect(razorpayService.createOrFindCustomer(testCustomerData))
                .rejects
                .toThrow(/A Razorpay customer with this email already exists, but we couldn't locate it/);

            expect(mockRazorpay.customers.create).toHaveBeenCalled();
            expect(mockRazorpay.customers.all).toHaveBeenCalled();
        });

        it('should re-throw non-customer-exists errors', async () => {
            // Mock customer creation failure with different error
            const createError = {
                error: {
                    description: 'Invalid API key',
                    code: 'UNAUTHORIZED'
                }
            };

            mockRazorpay.customers.create.mockRejectedValue(createError);

            await expect(razorpayService.createOrFindCustomer(testCustomerData))
                .rejects
                .toThrow('Invalid API key');

            expect(mockRazorpay.customers.create).toHaveBeenCalled();
            expect(mockRazorpay.customers.all).not.toHaveBeenCalled();
        });

        it('should handle customer search with fallback strategy', async () => {
            // Mock customer creation failure due to duplicate
            const createError = {
                error: {
                    description: 'Customer already exists for the merchant',
                    code: 'BAD_REQUEST_ERROR'
                }
            };

            mockRazorpay.customers.create.mockRejectedValue(createError);

            // Mock primary search returning no results but indicating limit reached
            // Then mock fallback search finding the customer
            const existingCustomer = {
                id: 'cust_fallback_123',
                name: 'John Doe',
                email: 'john.doe@example.com',
                contact: '+919876543210',
                notes: {}
            };

            mockRazorpay.customers.all
                .mockResolvedValueOnce({ items: [] }) // Primary search - no results
                .mockResolvedValueOnce({ items: [existingCustomer] }); // Fallback search - found

            const result = await razorpayService.createOrFindCustomer(testCustomerData);

            expect(result).toEqual({
                customerId: 'cust_fallback_123',
                isNew: false,
                source: 'razorpay',
                metadata: {
                    searchAttempts: 2,
                    fallbackUsed: true,
                    reconciled: true
                }
            });
        });

        it('should reconcile customer data correctly', async () => {
            // Mock customer creation failure due to duplicate
            const createError = {
                error: {
                    description: 'Customer already exists for the merchant',
                    code: 'BAD_REQUEST_ERROR'
                }
            };

            mockRazorpay.customers.create.mockRejectedValue(createError);

            // Mock existing customer with outdated information
            const existingCustomer = {
                id: 'cust_reconcile_123',
                name: 'Old Name',
                email: 'john.doe@example.com',
                contact: '+919999999999',
                notes: {
                    old_note: 'value'
                }
            };

            mockRazorpay.customers.all.mockResolvedValue({
                items: [existingCustomer]
            });

            mockRazorpay.customers.edit.mockResolvedValue({
                ...existingCustomer,
                name: 'John Doe',
                contact: '+919876543210'
            });

            const result = await razorpayService.createOrFindCustomer(testCustomerData);

            expect(result.metadata.reconciled).toBe(true);
            expect(mockRazorpay.customers.edit).toHaveBeenCalledWith(
                'cust_reconcile_123',
                {
                    name: 'John Doe',
                    contact: '+919876543210',
                    notes: {
                        old_note: 'value',
                        source: 'test',
                        user_id: 'user_123'
                    }
                }
            );
        });

        it('should handle reconciliation errors gracefully', async () => {
            // Mock customer creation failure due to duplicate
            const createError = {
                error: {
                    description: 'Customer already exists for the merchant',
                    code: 'BAD_REQUEST_ERROR'
                }
            };

            mockRazorpay.customers.create.mockRejectedValue(createError);

            // Mock existing customer
            const existingCustomer = {
                id: 'cust_reconcile_error_123',
                name: 'Old Name',
                email: 'john.doe@example.com',
                contact: '+919999999999',
                notes: {}
            };

            mockRazorpay.customers.all.mockResolvedValue({
                items: [existingCustomer]
            });

            // Mock reconciliation failure
            mockRazorpay.customers.edit.mockRejectedValue(new Error('Update failed'));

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

            expect(logger.warn).toHaveBeenCalledWith(
                'Customer data reconciliation failed, proceeding with existing customer',
                expect.objectContaining({
                    customerId: 'cust_reconcile_error_123'
                })
            );
        });
    });

    describe('Error message extraction', () => {
        it('should extract error message from Razorpay error structure', () => {
            const razorpayError = {
                error: {
                    description: 'Customer already exists',
                    code: 'BAD_REQUEST_ERROR'
                }
            };

            const message = (razorpayService as any).extractErrorMessage(razorpayError);
            expect(message).toBe('Customer already exists');
        });

        it('should extract error message from standard error object', () => {
            const standardError = new Error('Standard error message');
            const message = (razorpayService as any).extractErrorMessage(standardError);
            expect(message).toBe('Standard error message');
        });

        it('should handle string errors', () => {
            const stringError = 'String error message';
            const message = (razorpayService as any).extractErrorMessage(stringError);
            expect(message).toBe('String error message');
        });

        it('should handle unknown error formats', () => {
            const unknownError = { someProperty: 'value' };
            const message = (razorpayService as any).extractErrorMessage(unknownError);
            expect(message).toBe('{"someProperty":"value"}');
        });
    });

    describe('Customer exists error detection', () => {
        it('should detect customer exists errors correctly', () => {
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

        it('should not detect non-customer-exists errors', () => {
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
    });

    describe('Customer data reconciliation logic', () => {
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

        it('should not reconcile when data is already up to date', () => {
            const razorpayCustomer = {
                id: 'cust_123',
                name: 'John Doe',
                email: 'john@example.com',
                contact: '+919876543210',
                notes: {
                    user_id: 'user_123'
                }
            };

            const localCustomerData = {
                name: 'John Doe',
                email: 'john@example.com',
                contact: '+919876543210',
                localUserId: 'user_123'
            };

            const result = (razorpayService as any).customerDataNeedsReconciliation(
                razorpayCustomer,
                localCustomerData
            );

            expect(result.shouldUpdate).toBe(false);
            expect(result.updates).toEqual([]);
        });
    });

    describe('Error message building', () => {
        it('should build detailed error message for search limit reached', () => {
            const searchResult: CustomerSearchResult = {
                customer: null,
                found: false,
                searchStrategy: 'recent-first',
                metadata: {
                    searchAttempts: 10,
                    totalCustomersSearched: 1000,
                    fallbackUsed: false,
                    searchLimitReached: true
                }
            };

            const errorMessage = (razorpayService as any).buildCustomerNotFoundError(
                searchResult,
                'test@example.com'
            );

            expect(errorMessage).toContain('due to search limits');
            expect(errorMessage).toContain('1000 customers');
            expect(errorMessage).toContain('10 pages');
        });

        it('should build error message for fallback used scenario', () => {
            const searchResult: CustomerSearchResult = {
                customer: null,
                found: false,
                searchStrategy: 'fallback-chronological',
                metadata: {
                    searchAttempts: 8,
                    totalCustomersSearched: 800,
                    fallbackUsed: true,
                    searchLimitReached: false
                }
            };

            const errorMessage = (razorpayService as any).buildCustomerNotFoundError(
                searchResult,
                'test@example.com'
            );

            expect(errorMessage).toContain('despite using multiple search strategies');
            expect(errorMessage).toContain('800 customers');
        });
    });
});