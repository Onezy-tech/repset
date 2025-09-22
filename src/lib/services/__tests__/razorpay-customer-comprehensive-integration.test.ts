/**
 * Comprehensive Integration Tests for Razorpay Customer Handling
 * 
 * This test suite covers:
 * - Complete customer creation flows with real-world scenarios
 * - Error recovery scenarios with actual Razorpay API responses
 * - API parameter compliance validation in all customer operations
 * - Circuit breaker integration with customer operations
 * 
 * Requirements: 1.1, 1.2, 2.1, 3.3
 */

import { Mock, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
        NETWORK: 'NETWORK',
        VALIDATION: 'VALIDATION'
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

// Mock customer error handling
vi.mock('../../utils/customer-error-handling', () => ({
    CustomerError: class CustomerError extends Error {
        constructor(message: string, errorType: string, recoveryStrategy: string, category: string, severity: string, retryable: boolean, context?: any, originalError?: any) {
            super(message);
            this.name = 'CustomerError';
            this.errorType = errorType;
            this.recoveryStrategy = recoveryStrategy;
        }
    },
    CustomerErrorType: {
        CUSTOMER_CREATION_FAILED: 'CUSTOMER_CREATION_FAILED',
        CUSTOMER_SEARCH_FAILED: 'CUSTOMER_SEARCH_FAILED',
        CUSTOMER_SEARCH_LIMIT_EXCEEDED: 'CUSTOMER_SEARCH_LIMIT_EXCEEDED',
        CUSTOMER_API_PARAMETER_INVALID: 'CUSTOMER_API_PARAMETER_INVALID',
        CUSTOMER_DATA_VALIDATION_FAILED: 'CUSTOMER_DATA_VALIDATION_FAILED',
        CUSTOMER_CIRCUIT_BREAKER_OPEN: 'CUSTOMER_CIRCUIT_BREAKER_OPEN'
    },
    CustomerErrorClassifier: {
        classifyCustomerError: vi.fn().mockReturnValue({
            errorType: 'CUSTOMER_CREATION_FAILED',
            recoveryStrategy: 'SEARCH_AND_LINK',
            category: 'PAYMENT',
            severity: 'MEDIUM',
            retryable: false
        })
    },
    CustomerErrorMonitor: {
        getInstance: vi.fn().mockReturnValue({
            recordCustomerError: vi.fn(),
            getCustomerErrorMetrics: vi.fn().mockReturnValue({
                totalErrors: 0,
                errorsByType: {},
                recoverySuccessRate: 1.0
            })
        })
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

// Mock customer circuit breaker
vi.mock('../../utils/customer-circuit-breaker', () => ({
    customerCircuitBreaker: {
        executeCustomerOperation: vi.fn(),
        getHealthMetrics: vi.fn().mockReturnValue({
            state: 'CLOSED',
            failures: 0,
            successRate: 1.0,
            averageResponseTime: 100,
            cacheHitRate: 0.5
        }),
        validateAndResetCircuitBreaker: vi.fn().mockResolvedValue(true),
        destroy: vi.fn()
    },
    alternativeCustomerLookup: {
        performLookup: vi.fn()
    }
}));

// Mock API validator
vi.mock('../../utils/razorpay-api-validator', () => ({
    RazorpayApiValidator: {
        validateCreateCustomerParams: vi.fn(),
        validateListCustomersParams: vi.fn(),
        validateEditCustomerParams: vi.fn()
    }
}));

describe('Comprehensive Razorpay Customer Integration Tests', () => {
    let razorpayService: RazorpayService;

    beforeEach(async () => {
        vi.clearAllMocks();

        // Setup default API validator responses
        const { RazorpayApiValidator } = await import('../../utils/razorpay-api-validator');
        (RazorpayApiValidator.validateCreateCustomerParams as Mock).mockReturnValue({
            isValid: true,
            errors: [],
            warnings: [],
            correctedParams: {}
        });

        (RazorpayApiValidator.validateListCustomersParams as Mock).mockReturnValue({
            isValid: true,
            errors: [],
            warnings: [],
            correctedParams: {}
        });

        (RazorpayApiValidator.validateEditCustomerParams as Mock).mockReturnValue({
            isValid: true,
            errors: [],
            warnings: [],
            correctedParams: {}
        });

        // Setup default circuit breaker behavior
        const { customerCircuitBreaker } = await import('../../utils/customer-circuit-breaker');
        (customerCircuitBreaker.executeCustomerOperation as Mock).mockImplementation(
            async (operation, context, alternativeLookup) => {
                return await operation();
            }
        );

        razorpayService = new RazorpayService();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('Complete Customer Creation Flows', () => {
        const testCustomerData = {
            name: 'John Doe',
            email: 'john.doe@example.com',
            contact: '+919876543210',
            notes: {
                source: 'integration_test',
                user_id: 'user_123'
            },
            localUserId: 'user_123'
        };

        it('should successfully create a new customer with parameter validation', async () => {
            const mockCustomer = {
                id: 'cust_new_123',
                name: 'John Doe',
                email: 'john.doe@example.com',
                contact: '+919876543210',
                notes: {
                    source: 'integration_test',
                    user_id: 'user_123'
                }
            };

            // Mock successful parameter validation
            const { RazorpayApiValidator } = await import('../../utils/razorpay-api-validator');
            (RazorpayApiValidator.validateCreateCustomerParams as Mock).mockReturnValue({
                isValid: true,
                errors: [],
                warnings: [],
                correctedParams: {
                    name: testCustomerData.name,
                    email: testCustomerData.email,
                    contact: testCustomerData.contact,
                    notes: testCustomerData.notes
                }
            });

            mockRazorpayInstance.customers.create.mockResolvedValue(mockCustomer);

            const result = await razorpayService.createOrFindCustomer(testCustomerData);

            expect(result).toEqual({
                customerId: 'cust_new_123',
                isNew: true,
                source: 'created',
                metadata: {}
            });

            // Verify parameter validation was called
            expect(RazorpayApiValidator.validateCreateCustomerParams).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: testCustomerData.name,
                    email: testCustomerData.email,
                    contact: testCustomerData.contact,
                    notes: testCustomerData.notes
                })
            );

            // Verify customer creation was called with validated parameters
            expect(mockRazorpayInstance.customers.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'John Doe',
                    email: 'john.doe@example.com',
                    contact: '+919876543210'
                })
            );

            // Verify circuit breaker was used
            const { customerCircuitBreaker } = await import('../../utils/customer-circuit-breaker');
            expect(customerCircuitBreaker.executeCustomerOperation).toHaveBeenCalled();
        });

        it('should handle parameter validation errors and correct them', async () => {
            const mockCustomer = {
                id: 'cust_corrected_123',
                name: 'John Doe',
                email: 'john.doe@example.com',
                contact: '+919876543210'
            };

            // Mock parameter validation with corrections
            const { RazorpayApiValidator } = await import('../../utils/razorpay-api-validator');
            (RazorpayApiValidator.validateCreateCustomerParams as Mock).mockReturnValue({
                isValid: true,
                errors: [],
                warnings: ['Contact number format corrected'],
                correctedParams: {
                    name: testCustomerData.name,
                    email: testCustomerData.email,
                    contact: '+919876543210', // Corrected format
                    notes: testCustomerData.notes
                }
            });

            mockRazorpayInstance.customers.create.mockResolvedValue(mockCustomer);

            const result = await razorpayService.createOrFindCustomer({
                ...testCustomerData,
                contact: '9876543210' // Invalid format
            });

            expect(result.customerId).toBe('cust_corrected_123');
            expect(RazorpayApiValidator.validateCreateCustomerParams).toHaveBeenCalled();
            expect(mockRazorpayInstance.customers.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    contact: '+919876543210' // Should use corrected format
                })
            );
        });

        it('should reject invalid parameters that cannot be corrected', async () => {
            // Mock parameter validation failure
            const { RazorpayApiValidator } = await import('../../utils/razorpay-api-validator');
            (RazorpayApiValidator.validateCreateCustomerParams as Mock).mockReturnValue({
                isValid: false,
                errors: ['Email format is invalid and cannot be corrected'],
                warnings: [],
                correctedParams: {}
            });

            await expect(razorpayService.createOrFindCustomer({
                ...testCustomerData,
                email: 'invalid-email'
            })).rejects.toThrow('Invalid createOrFindCustomer parameters');

            expect(mockRazorpayInstance.customers.create).not.toHaveBeenCalled();
        });
    });

    describe('Error Recovery Scenarios with Actual API Responses', () => {
        const testCustomerData = {
            name: 'Jane Smith',
            email: 'jane.smith@example.com',
            contact: '+919876543211',
            notes: { source: 'error_recovery_test' },
            localUserId: 'user_456'
        };

        it('should handle "Customer already exists" error and find existing customer', async () => {
            // Mock the actual Razorpay error response for existing customer
            const razorpayExistsError = {
                error: {
                    code: 'BAD_REQUEST_ERROR',
                    description: 'Customer already exists for the merchant',
                    source: 'business',
                    step: 'payment_initiation',
                    reason: 'input_validation_failed',
                    metadata: {
                        field: 'email',
                        value: 'jane.smith@example.com'
                    }
                }
            };

            const existingCustomer = {
                id: 'cust_existing_456',
                name: 'Jane Smith',
                email: 'jane.smith@example.com',
                contact: '+919876543211',
                notes: { original_source: 'web' }
            };

            mockRazorpayInstance.customers.create.mockRejectedValue(razorpayExistsError);

            // Mock successful customer search with parameter validation
            const { RazorpayApiValidator } = await import('../../utils/razorpay-api-validator');
            (RazorpayApiValidator.validateListCustomersParams as Mock).mockReturnValue({
                isValid: true,
                errors: [],
                warnings: [],
                correctedParams: {
                    count: 100,
                    skip: 0
                }
            });

            mockRazorpayInstance.customers.all.mockResolvedValue({
                entity: 'collection',
                count: 1,
                items: [existingCustomer]
            });

            // Mock successful customer update
            (RazorpayApiValidator.validateEditCustomerParams as Mock).mockReturnValue({
                isValid: true,
                errors: [],
                warnings: [],
                correctedParams: {
                    notes: {
                        original_source: 'web',
                        source: 'error_recovery_test',
                        user_id: 'user_456',
                        reconciled_at: expect.any(String)
                    }
                }
            });

            mockRazorpayInstance.customers.edit.mockResolvedValue({
                ...existingCustomer,
                notes: {
                    original_source: 'web',
                    source: 'error_recovery_test',
                    user_id: 'user_456',
                    reconciled_at: expect.any(String)
                }
            });

            const result = await razorpayService.createOrFindCustomer(testCustomerData);

            expect(result).toEqual({
                customerId: 'cust_existing_456',
                isNew: false,
                source: 'razorpay',
                metadata: {
                    searchAttempts: 1,
                    fallbackUsed: false,
                    reconciled: true
                }
            });

            // Verify the error recovery flow
            expect(mockRazorpayInstance.customers.create).toHaveBeenCalled();
            expect(RazorpayApiValidator.validateListCustomersParams).toHaveBeenCalled();
            expect(mockRazorpayInstance.customers.all).toHaveBeenCalled();
            expect(RazorpayApiValidator.validateEditCustomerParams).toHaveBeenCalled();
            expect(mockRazorpayInstance.customers.edit).toHaveBeenCalled();
        });

        it('should handle API rate limit errors with proper retry', async () => {
            const rateLimitError = {
                error: {
                    code: 'TOO_MANY_REQUESTS',
                    description: 'Too many requests, please try again later',
                    source: 'business',
                    step: 'payment_initiation',
                    reason: 'rate_limit_exceeded'
                }
            };

            const mockCustomer = {
                id: 'cust_retry_success_123',
                name: 'Jane Smith',
                email: 'jane.smith@example.com'
            };

            // First call fails with rate limit, second succeeds
            mockRazorpayInstance.customers.create
                .mockRejectedValueOnce(rateLimitError)
                .mockResolvedValue(mockCustomer);

            const result = await razorpayService.createOrFindCustomer(testCustomerData);

            expect(result.customerId).toBe('cust_retry_success_123');
            expect(mockRazorpayInstance.customers.create).toHaveBeenCalledTimes(2);
        });
    });

    describe('API Parameter Compliance Validation', () => {
        it('should validate and correct count parameter in customer search', async () => {
            const testEmail = 'test@example.com';

            // Mock parameter validation that corrects invalid count
            const { RazorpayApiValidator } = await import('../../utils/razorpay-api-validator');
            (RazorpayApiValidator.validateListCustomersParams as Mock).mockReturnValue({
                isValid: true,
                errors: [],
                warnings: ['Count parameter corrected from 1000 to 100'],
                correctedParams: {
                    count: 100, // Corrected from invalid 1000
                    skip: 0
                }
            });

            mockRazorpayInstance.customers.all.mockResolvedValue({
                entity: 'collection',
                count: 0,
                items: []
            });

            const result = await razorpayService.findCustomerByEmail(testEmail);

            expect(result.found).toBe(false);

            // Verify parameter validation was called
            expect(RazorpayApiValidator.validateListCustomersParams).toHaveBeenCalledWith(
                expect.objectContaining({
                    count: expect.any(Number),
                    skip: expect.any(Number)
                })
            );

            // Verify API was called with corrected parameters
            expect(mockRazorpayInstance.customers.all).toHaveBeenCalledWith(
                expect.objectContaining({
                    count: 100 // Should use corrected value
                })
            );
        });

        it('should reject API calls with invalid parameters that cannot be corrected', async () => {
            const testEmail = 'test@example.com';

            // Mock parameter validation failure
            const { RazorpayApiValidator } = await import('../../utils/razorpay-api-validator');
            (RazorpayApiValidator.validateListCustomersParams as Mock).mockReturnValue({
                isValid: false,
                errors: ['Skip parameter cannot be negative'],
                warnings: [],
                correctedParams: {}
            });

            await expect(razorpayService.findCustomerByEmail(testEmail, {
                maxPages: 5,
                batchSize: 50,
                prioritizeRecent: true,
                fallbackOnLimit: false
            })).rejects.toThrow('Invalid findCustomerByEmail parameters');

            expect(mockRazorpayInstance.customers.all).not.toHaveBeenCalled();
        });
    });

    describe('Circuit Breaker Integration with Customer Operations', () => {
        it('should use circuit breaker for all customer operations', async () => {
            const testCustomerData = {
                name: 'Circuit Test User',
                email: 'circuit@example.com',
                contact: '+919876543212',
                notes: { test: 'circuit_breaker' },
                localUserId: 'user_circuit'
            };

            mockRazorpayInstance.customers.create.mockResolvedValue({
                id: 'cust_circuit_123',
                ...testCustomerData
            });

            await razorpayService.createOrFindCustomer(testCustomerData);

            // Verify circuit breaker was used
            const { customerCircuitBreaker } = await import('../../utils/customer-circuit-breaker');
            expect(customerCircuitBreaker.executeCustomerOperation).toHaveBeenCalledWith(
                expect.any(Function),
                expect.objectContaining({
                    customerEmail: testCustomerData.email,
                    operation: 'createOrFindCustomer',
                    component: 'razorpay-customer-service'
                }),
                expect.any(Function) // Alternative lookup function
            );
        });

        it('should provide circuit breaker health metrics', async () => {
            const metrics = razorpayService.getCustomerCircuitBreakerMetrics();

            expect(metrics).toEqual({
                state: 'CLOSED',
                failures: 0,
                successRate: 1.0,
                averageResponseTime: 100,
                cacheHitRate: 0.5
            });

            const { customerCircuitBreaker } = await import('../../utils/customer-circuit-breaker');
            expect(customerCircuitBreaker.getHealthMetrics).toHaveBeenCalled();
        });

        it('should support circuit breaker recovery validation', async () => {
            const recoveryResult = await razorpayService.validateAndResetCustomerCircuitBreaker();

            expect(recoveryResult).toBe(true);
            const { customerCircuitBreaker } = await import('../../utils/customer-circuit-breaker');
            expect(customerCircuitBreaker.validateAndResetCircuitBreaker).toHaveBeenCalled();
        });
    });

    describe('End-to-End Integration Scenarios', () => {
        it('should handle complete customer lifecycle with all validations', async () => {
            const customerData = {
                name: 'Complete Lifecycle User',
                email: 'lifecycle@example.com',
                contact: '+919876543213',
                notes: { source: 'e2e_test' },
                localUserId: 'user_e2e'
            };

            // Phase 1: Create customer with parameter validation
            const { RazorpayApiValidator } = await import('../../utils/razorpay-api-validator');
            (RazorpayApiValidator.validateCreateCustomerParams as Mock).mockReturnValue({
                isValid: true,
                errors: [],
                warnings: [],
                correctedParams: customerData
            });

            mockRazorpayInstance.customers.create.mockResolvedValue({
                id: 'cust_lifecycle_123',
                ...customerData
            });

            const createResult = await razorpayService.createOrFindCustomer(customerData);
            expect(createResult.isNew).toBe(true);
            expect(createResult.customerId).toBe('cust_lifecycle_123');

            // Phase 2: Search for the customer with parameter validation
            (RazorpayApiValidator.validateListCustomersParams as Mock).mockReturnValue({
                isValid: true,
                errors: [],
                warnings: [],
                correctedParams: { count: 100, skip: 0 }
            });

            mockRazorpayInstance.customers.all.mockResolvedValue({
                entity: 'collection',
                count: 1,
                items: [{
                    id: 'cust_lifecycle_123',
                    ...customerData
                }]
            });

            const searchResult = await razorpayService.findCustomerByEmail(customerData.email);
            expect(searchResult.found).toBe(true);
            expect(searchResult.customer?.id).toBe('cust_lifecycle_123');

            // Verify all validations were performed
            expect(RazorpayApiValidator.validateCreateCustomerParams).toHaveBeenCalled();
            expect(RazorpayApiValidator.validateListCustomersParams).toHaveBeenCalled();
            const { customerCircuitBreaker } = await import('../../utils/customer-circuit-breaker');
            expect(customerCircuitBreaker.executeCustomerOperation).toHaveBeenCalledTimes(2);
        });
    });
});