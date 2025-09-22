/**
 * Razorpay Service Customer Error Handling Integration Tests
 * Tests for enhanced customer error handling in the Razorpay service
 * Requirements: 3.1, 3.2, 3.4 - Enhanced error handling and logging for customer operations
 */

import {
    CustomerError,
    CustomerErrorMonitor,
    CustomerErrorType
} from '../../utils/customer-error-handling';
import {
    ErrorCategory,
    ErrorSeverity
} from '../../utils/errorHandling';
import { RazorpayService } from '../razorpay';

// Mock the Razorpay SDK
jest.mock('razorpay', () => {
    return jest.fn().mockImplementation(() => ({
        customers: {
            create: jest.fn(),
            all: jest.fn(),
            fetch: jest.fn(),
            edit: jest.fn()
        },
        plans: {
            create: jest.fn(),
            fetch: jest.fn()
        },
        subscriptions: {
            create: jest.fn(),
            fetch: jest.fn(),
            cancel: jest.fn(),
            pause: jest.fn(),
            resume: jest.fn(),
            update: jest.fn()
        },
        orders: {
            create: jest.fn()
        }
    }));
});

// Mock the logger
jest.mock('../../logger', () => ({
    logger: {
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn(),
        debug: jest.fn()
    }
}));

// Mock the environment config
jest.mock('../../env', () => ({
    razorpayConfig: {
        keyId: 'rzp_test_key',
        keySecret: 'test_secret',
        webhookSecret: 'webhook_secret'
    }
}));

describe('RazorpayService Customer Error Handling', () => {
    let razorpayService: RazorpayService;
    let mockRazorpay: any;

    beforeEach(() => {
        // Clear all mocks
        jest.clearAllMocks();

        // Create new service instance
        razorpayService = new RazorpayService();
        mockRazorpay = (razorpayService as any).razorpay;

        // Clear customer error monitor
        const monitor = CustomerErrorMonitor.getInstance();
        (monitor as any).customerErrorPatterns.clear();
        (monitor as any).recoverySuccessRates.clear();
    });

    describe('createCustomer', () => {
        it('should handle validation errors with customer error classification', async () => {
            const customerData = {
                name: '',
                email: 'invalid-email',
                contact: '123'
            };

            try {
                await razorpayService.createCustomer(customerData);
                fail('Expected validation error to be thrown');
            } catch (error) {
                expect(error).toBeInstanceOf(CustomerError);
                const customerError = error as CustomerError;
                expect(customerError.errorType).toBe(CustomerErrorType.CUSTOMER_DATA_VALIDATION_FAILED);
                expect(customerError.category).toBe(ErrorCategory.VALIDATION);
                expect(customerError.severity).toBe(ErrorSeverity.MEDIUM);
                expect(customerError.retryable).toBe(false);
            }
        });

        it('should create customer successfully with valid data', async () => {
            const customerData = {
                name: 'Test User',
                email: 'test@example.com',
                contact: '9876543210'
            };

            const mockCustomer = {
                id: 'cust_123',
                email: 'test@example.com',
                name: 'Test User'
            };

            mockRazorpay.customers.create.mockResolvedValue(mockCustomer);

            const result = await razorpayService.createCustomer(customerData);

            expect(result).toEqual(mockCustomer);
            expect(mockRazorpay.customers.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'Test User',
                    email: 'test@example.com',
                    contact: '9876543210'
                })
            );
        });

        it('should handle Razorpay API errors with customer error classification', async () => {
            const customerData = {
                name: 'Test User',
                email: 'test@example.com'
            };

            const razorpayError = {
                error: {
                    code: 'BAD_REQUEST_ERROR',
                    description: 'Customer already exists for the merchant'
                }
            };

            mockRazorpay.customers.create.mockRejectedValue(razorpayError);

            try {
                await razorpayService.createCustomer(customerData);
                fail('Expected customer error to be thrown');
            } catch (error) {
                expect(error).toBeInstanceOf(CustomerError);
                const customerError = error as CustomerError;
                expect(customerError.errorType).toBe(CustomerErrorType.CUSTOMER_ALREADY_EXISTS);
                expect(customerError.recoveryStrategy.canRecover).toBe(true);
                expect(customerError.recoveryStrategy.strategy).toBe('search_existing');
            }
        });
    });

    describe('listCustomers', () => {
        it('should handle invalid API parameters with customer error classification', async () => {
            const invalidOptions = { count: 150, skip: -1 };

            try {
                await razorpayService.listCustomers(invalidOptions);
                fail('Expected validation error to be thrown');
            } catch (error) {
                expect(error).toBeInstanceOf(CustomerError);
                const customerError = error as CustomerError;
                expect(customerError.errorType).toBe(CustomerErrorType.CUSTOMER_API_PARAMETER_INVALID);
                expect(customerError.category).toBe(ErrorCategory.VALIDATION);
                expect(customerError.severity).toBe(ErrorSeverity.HIGH);
                expect(customerError.recoveryStrategy.strategy).toBe('retry_with_corrected_params');
            }
        });

        it('should list customers successfully with valid parameters', async () => {
            const options = { count: 50, skip: 0 };
            const mockCustomers = {
                items: [
                    { id: 'cust_1', email: 'user1@example.com' },
                    { id: 'cust_2', email: 'user2@example.com' }
                ]
            };

            mockRazorpay.customers.all.mockResolvedValue(mockCustomers);

            const result = await razorpayService.listCustomers(options);

            expect(result.success).toBe(true);
            expect(result.customers).toEqual(mockCustomers.items);
            expect(mockRazorpay.customers.all).toHaveBeenCalledWith({
                count: 50,
                skip: 0
            });
        });

        it('should correct invalid parameters and log warnings', async () => {
            const invalidOptions = { count: 150 }; // Will be corrected to 100
            const mockCustomers = { items: [] };

            mockRazorpay.customers.all.mockResolvedValue(mockCustomers);

            const result = await razorpayService.listCustomers(invalidOptions);

            expect(result.success).toBe(true);
            expect(mockRazorpay.customers.all).toHaveBeenCalledWith({
                count: 100 // Corrected value
            });
        });
    });

    describe('createOrFindCustomer', () => {
        it('should create new customer when customer does not exist', async () => {
            const customerData = {
                name: 'Test User',
                email: 'test@example.com',
                localUserId: 'user_123'
            };

            const mockCustomer = {
                id: 'cust_123',
                email: 'test@example.com',
                name: 'Test User'
            };

            mockRazorpay.customers.create.mockResolvedValue(mockCustomer);

            const result = await razorpayService.createOrFindCustomer(customerData);

            expect(result.customerId).toBe('cust_123');
            expect(result.isNew).toBe(true);
            expect(result.source).toBe('created');
            expect(mockRazorpay.customers.create).toHaveBeenCalled();
        });

        it('should find existing customer when creation fails due to duplicate', async () => {
            const customerData = {
                name: 'Test User',
                email: 'test@example.com'
            };

            const duplicateError = {
                error: {
                    description: 'Customer already exists for the merchant'
                }
            };

            const existingCustomer = {
                id: 'cust_existing',
                email: 'test@example.com',
                name: 'Test User'
            };

            // Mock create to fail with duplicate error
            mockRazorpay.customers.create.mockRejectedValue(duplicateError);

            // Mock search to find existing customer
            mockRazorpay.customers.all
                .mockResolvedValueOnce({ items: [] }) // First search page empty
                .mockResolvedValueOnce({ items: [existingCustomer] }); // Second search page has customer

            const result = await razorpayService.createOrFindCustomer(customerData);

            expect(result.customerId).toBe('cust_existing');
            expect(result.isNew).toBe(false);
            expect(result.source).toBe('razorpay');
            expect(result.metadata.searchAttempts).toBeGreaterThan(0);
        });

        it('should handle search limit exceeded scenario', async () => {
            const customerData = {
                name: 'Test User',
                email: 'test@example.com'
            };

            const duplicateError = {
                error: {
                    description: 'Customer already exists for the merchant'
                }
            };

            // Mock create to fail with duplicate error
            mockRazorpay.customers.create.mockRejectedValue(duplicateError);

            // Mock search to always return empty results (simulating search limit exceeded)
            mockRazorpay.customers.all.mockResolvedValue({ items: [] });

            try {
                await razorpayService.createOrFindCustomer(customerData);
                fail('Expected search limit exceeded error to be thrown');
            } catch (error) {
                expect(error).toBeInstanceOf(CustomerError);
                const customerError = error as CustomerError;
                expect(customerError.errorType).toBe(CustomerErrorType.CUSTOMER_SEARCH_LIMIT_EXCEEDED);
                expect(customerError.message).toContain('search limits');
            }
        });

        it('should reconcile customer data when finding existing customer', async () => {
            const customerData = {
                name: 'Updated Name',
                email: 'test@example.com',
                contact: '9876543210',
                localUserId: 'user_123'
            };

            const duplicateError = {
                error: {
                    description: 'Customer already exists for the merchant'
                }
            };

            const existingCustomer = {
                id: 'cust_existing',
                email: 'test@example.com',
                name: 'Old Name',
                contact: '1234567890',
                notes: {}
            };

            // Mock create to fail with duplicate error
            mockRazorpay.customers.create.mockRejectedValue(duplicateError);

            // Mock search to find existing customer
            mockRazorpay.customers.all.mockResolvedValue({ items: [existingCustomer] });

            // Mock customer update for reconciliation
            mockRazorpay.customers.edit.mockResolvedValue({
                ...existingCustomer,
                name: 'Updated Name',
                contact: '9876543210'
            });

            const result = await razorpayService.createOrFindCustomer(customerData);

            expect(result.customerId).toBe('cust_existing');
            expect(result.metadata.reconciled).toBe(true);
            expect(mockRazorpay.customers.edit).toHaveBeenCalledWith(
                'cust_existing',
                expect.objectContaining({
                    name: 'Updated Name',
                    contact: '9876543210'
                })
            );
        });
    });

    describe('findCustomerByEmail', () => {
        it('should find customer in primary search', async () => {
            const email = 'test@example.com';
            const mockCustomer = {
                id: 'cust_123',
                email: 'test@example.com',
                name: 'Test User'
            };

            mockRazorpay.customers.all.mockResolvedValue({
                items: [mockCustomer]
            });

            const result = await razorpayService.findCustomerByEmail(email);

            expect(result.found).toBe(true);
            expect(result.customer).toEqual(mockCustomer);
            expect(result.searchStrategy).toBe('recent-first');
            expect(result.metadata.searchAttempts).toBe(1);
        });

        it('should use fallback search when primary search reaches limits', async () => {
            const email = 'test@example.com';
            const mockCustomer = {
                id: 'cust_123',
                email: 'test@example.com',
                name: 'Test User'
            };

            // Mock primary search to return empty results for multiple pages
            mockRazorpay.customers.all
                .mockResolvedValueOnce({ items: Array(100).fill({ id: 'other', email: 'other@example.com' }) })
                .mockResolvedValueOnce({ items: Array(100).fill({ id: 'other', email: 'other@example.com' }) })
                .mockResolvedValueOnce({ items: Array(100).fill({ id: 'other', email: 'other@example.com' }) })
                .mockResolvedValueOnce({ items: Array(100).fill({ id: 'other', email: 'other@example.com' }) })
                .mockResolvedValueOnce({ items: Array(100).fill({ id: 'other', email: 'other@example.com' }) })
                .mockResolvedValueOnce({ items: Array(100).fill({ id: 'other', email: 'other@example.com' }) })
                .mockResolvedValueOnce({ items: Array(100).fill({ id: 'other', email: 'other@example.com' }) })
                .mockResolvedValueOnce({ items: Array(100).fill({ id: 'other', email: 'other@example.com' }) })
                .mockResolvedValueOnce({ items: Array(100).fill({ id: 'other', email: 'other@example.com' }) })
                .mockResolvedValueOnce({ items: Array(100).fill({ id: 'other', email: 'other@example.com' }) })
                // Fallback search finds the customer
                .mockResolvedValueOnce({ items: [mockCustomer] });

            const result = await razorpayService.findCustomerByEmail(email, {
                maxPages: 10,
                batchSize: 100,
                prioritizeRecent: true,
                fallbackOnLimit: true
            });

            expect(result.found).toBe(true);
            expect(result.customer).toEqual(mockCustomer);
            expect(result.searchStrategy).toBe('fallback-chronological');
            expect(result.metadata.fallbackUsed).toBe(true);
        });

        it('should throw search limit exceeded error when customer not found', async () => {
            const email = 'notfound@example.com';

            // Mock search to always return empty results
            mockRazorpay.customers.all.mockResolvedValue({ items: [] });

            try {
                await razorpayService.findCustomerByEmail(email, {
                    maxPages: 15,
                    batchSize: 100
                });
                fail('Expected search limit exceeded error to be thrown');
            } catch (error) {
                expect(error).toBeInstanceOf(CustomerError);
                const customerError = error as CustomerError;
                expect(customerError.errorType).toBe(CustomerErrorType.CUSTOMER_SEARCH_LIMIT_EXCEEDED);
            }
        });
    });

    describe('Error Monitoring and Metrics', () => {
        it('should track customer error metrics', async () => {
            const customerData = {
                name: 'Test User',
                email: 'test@example.com'
            };

            const razorpayError = {
                error: {
                    description: 'Customer already exists for the merchant'
                }
            };

            mockRazorpay.customers.create.mockRejectedValue(razorpayError);

            try {
                await razorpayService.createCustomer(customerData);
            } catch (error) {
                // Error is expected
            }

            const metrics = razorpayService.getCustomerErrorMetrics();

            expect(metrics.errorsByType[CustomerErrorType.CUSTOMER_ALREADY_EXISTS]).toBe(1);
            expect(metrics.topCustomerErrors).toHaveLength(1);
            expect(metrics.topCustomerErrors[0].type).toBe(CustomerErrorType.CUSTOMER_ALREADY_EXISTS);
        });

        it('should assess health status based on error patterns', async () => {
            // Generate multiple API parameter errors
            for (let i = 0; i < 10; i++) {
                try {
                    await razorpayService.listCustomers({ count: 150 });
                } catch (error) {
                    // Errors are expected
                }
            }

            const metrics = razorpayService.getCustomerErrorMetrics();

            expect(metrics.healthStatus.healthy).toBe(false);
            expect(metrics.healthStatus.issues).toContain(
                expect.stringContaining('API parameter validation errors')
            );
            expect(metrics.recommendations).toContain(
                expect.stringContaining('API parameter validation errors')
            );
        });

        it('should provide error context for debugging', () => {
            const context = razorpayService.getCustomerErrorContext('cust_123', 'test@example.com');

            expect(context.suggestedActions).toContain('Check customer cust_123 in Razorpay dashboard');
            expect(context.suggestedActions).toContain('Verify email format and uniqueness');
            expect(context.suggestedActions).toContain('Review recent API parameter validation logs');
        });
    });

    describe('Error Handling Test Suite', () => {
        it('should run comprehensive error handling tests', async () => {
            const testResults = await razorpayService.testCustomerErrorHandling();

            expect(testResults.testResults).toHaveLength(4);
            expect(testResults.testResults[0].test).toBe('API Parameter Validation');
            expect(testResults.testResults[1].test).toBe('Error Classification');
            expect(testResults.testResults[2].test).toBe('Circuit Breaker Health');
            expect(testResults.testResults[3].test).toBe('Service Initialization');

            // API parameter validation test should pass (catches validation error)
            expect(testResults.testResults[0].passed).toBe(true);

            // Error classification test should pass
            expect(testResults.testResults[1].passed).toBe(true);

            // Service initialization should pass
            expect(testResults.testResults[3].passed).toBe(true);
        });
    });
});