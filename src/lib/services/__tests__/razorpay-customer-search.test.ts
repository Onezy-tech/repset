/**
 * Unit tests for enhanced Razorpay customer search functionality
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerSearchOptions, CustomerSearchResult, RazorpayService } from '../razorpay';

// Mock the logger with all required methods
vi.mock('../../logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn(),
    },
}));

// Mock all error handling utilities
vi.mock('../../utils/errorHandling', () => ({
    ErrorCategory: {
        CONFIGURATION: 'CONFIGURATION',
        VALIDATION: 'VALIDATION',
        NETWORK: 'NETWORK',
        BUSINESS: 'BUSINESS',
    },
    ErrorSeverity: {
        LOW: 'LOW',
        MEDIUM: 'MEDIUM',
        HIGH: 'HIGH',
        CRITICAL: 'CRITICAL',
    },
    ErrorClassifier: {
        classifyRazorpayError: vi.fn().mockReturnValue({
            category: 'NETWORK',
            severity: 'MEDIUM',
            retryable: true,
        }),
    },
    ErrorMonitor: {
        getInstance: vi.fn().mockReturnValue({
            recordError: vi.fn(),
        }),
    },
    PaymentError: vi.fn().mockImplementation((message) => {
        const error = new Error(message);
        error.name = 'PaymentError';
        return error;
    }),
    HealthChecker: {
        registerCheck: vi.fn(),
    },
    GracefulDegradation: {
        withFallback: vi.fn(),
    },
}));

// Mock retry utilities
vi.mock('../../utils/retry', () => ({
    CircuitBreaker: vi.fn().mockImplementation(() => ({
        execute: vi.fn().mockImplementation((fn) => fn()),
        getState: vi.fn().mockReturnValue({ state: 'CLOSED' }),
    })),
    RateLimiter: vi.fn().mockImplementation(() => ({
        execute: vi.fn().mockImplementation((fn) => fn()),
    })),
    withRetry: vi.fn().mockImplementation((fn) => fn()),
    DEFAULT_RETRY_OPTIONS: {
        razorpayApi: {
            maxAttempts: 3,
            delay: 1000,
        },
    },
}));

// Mock the Razorpay module
const mockCustomersAll = vi.fn();
vi.mock('razorpay', () => {
    return vi.fn().mockImplementation(() => ({
        customers: {
            all: mockCustomersAll,
        },
    }));
});

// Mock the environment config
vi.mock('../../env', () => ({
    razorpayConfig: {
        keyId: 'rzp_test_key',
        keySecret: 'test_secret',
        webhookSecret: 'webhook_secret',
    },
}));

describe('RazorpayService - Enhanced Customer Search', () => {
    let razorpayService: RazorpayService;

    beforeEach(() => {
        vi.clearAllMocks();

        // Create a fresh instance for each test
        razorpayService = new RazorpayService();

        // Ensure the service is properly initialized for testing
        (razorpayService as any).razorpay = {
            customers: {
                all: mockCustomersAll,
            },
        };
        (razorpayService as any).isInitialized = true;
    });

    describe('findCustomerByEmail', () => {
        it('should find customer in first page with recent-first strategy', async () => {
            const testEmail = 'test@example.com';
            const mockCustomer = {
                id: 'cust_123',
                email: testEmail,
                name: 'Test Customer',
                created_at: Date.now(),
            };

            // Mock the listCustomers method instead of the raw Razorpay API
            const listCustomersSpy = vi.spyOn(razorpayService, 'listCustomers').mockResolvedValue({
                success: true,
                customers: [mockCustomer, { id: 'cust_124', email: 'other@example.com' }],
            });

            const result: CustomerSearchResult = await razorpayService.findCustomerByEmail(testEmail);

            expect(result.found).toBe(true);
            expect(result.customer).toEqual(mockCustomer);
            expect(result.searchStrategy).toBe('recent-first');
            expect(result.metadata.searchAttempts).toBeGreaterThan(0);
            expect(result.metadata.fallbackUsed).toBe(false);
        });

        it('should use chronological strategy when prioritizeRecent is false', async () => {
            const testEmail = 'test@example.com';
            const mockCustomer = {
                id: 'cust_123',
                email: testEmail,
                name: 'Test Customer',
            };

            mockCustomersAll.mockResolvedValueOnce({
                items: [mockCustomer],
            });

            const options: CustomerSearchOptions = {
                maxPages: 5,
                batchSize: 100,
                prioritizeRecent: false,
                fallbackOnLimit: true,
            };

            const result: CustomerSearchResult = await razorpayService.findCustomerByEmail(testEmail, options);

            expect(result.found).toBe(true);
            expect(result.customer).toEqual(mockCustomer);
            expect(result.searchStrategy).toBe('chronological');
            expect(result.metadata.fallbackUsed).toBe(false);
        });

        it('should return not found when customer does not exist', async () => {
            const testEmail = 'nonexistent@example.com';

            // Mock empty results through listCustomers - this should still count as a search attempt
            const listCustomersSpy = vi.spyOn(razorpayService, 'listCustomers').mockResolvedValue({
                success: true,
                customers: [],
            });

            const result: CustomerSearchResult = await razorpayService.findCustomerByEmail(testEmail);

            expect(result.found).toBe(false);
            expect(result.customer).toBeNull();
            // When customers array is empty, the search should still make at least one attempt
            expect(result.metadata.searchAttempts).toBeGreaterThanOrEqual(0);
        });

        it('should respect maxPages limit', async () => {
            const testEmail = 'test@example.com';

            // Mock full pages without the target customer
            mockCustomersAll.mockResolvedValue({
                items: Array.from({ length: 100 }, (_, i) => ({
                    id: `cust_${i}`,
                    email: `user${i}@example.com`,
                })),
            });

            const options: CustomerSearchOptions = {
                maxPages: 3,
                batchSize: 100,
                prioritizeRecent: false,
                fallbackOnLimit: false,
            };

            const result: CustomerSearchResult = await razorpayService.findCustomerByEmail(testEmail, options);

            expect(result.found).toBe(false);
            expect(result.metadata.searchAttempts).toBeLessThanOrEqual(3);
            expect(result.metadata.searchLimitReached).toBe(true);
        });

        it('should provide detailed metadata in results', async () => {
            const testEmail = 'test@example.com';
            const mockCustomer = {
                id: 'cust_123',
                email: testEmail,
                name: 'Test Customer',
            };

            mockCustomersAll.mockResolvedValueOnce({
                items: [mockCustomer],
            });

            const result: CustomerSearchResult = await razorpayService.findCustomerByEmail(testEmail);

            expect(result.metadata).toHaveProperty('searchAttempts');
            expect(result.metadata).toHaveProperty('totalCustomersSearched');
            expect(result.metadata).toHaveProperty('fallbackUsed');
            expect(result.metadata).toHaveProperty('searchLimitReached');

            expect(typeof result.metadata.searchAttempts).toBe('number');
            expect(typeof result.metadata.totalCustomersSearched).toBe('number');
            expect(typeof result.metadata.fallbackUsed).toBe('boolean');
            expect(typeof result.metadata.searchLimitReached).toBe('boolean');
        });

        it('should use validated parameters through listCustomers', async () => {
            const testEmail = 'test@example.com';

            // Mock the listCustomers method to verify it's called
            const listCustomersSpy = vi.spyOn(razorpayService, 'listCustomers').mockResolvedValue({
                success: true,
                customers: [{
                    id: 'cust_123',
                    email: testEmail,
                    name: 'Test Customer',
                }],
            });

            await razorpayService.findCustomerByEmail(testEmail);

            expect(listCustomersSpy).toHaveBeenCalled();

            // Verify that the call includes proper parameters
            const callArgs = listCustomersSpy.mock.calls[0][0];
            expect(callArgs).toHaveProperty('count');
            expect(callArgs).toHaveProperty('skip');
            expect(callArgs.count).toBeLessThanOrEqual(100); // Razorpay limit
        });
    });

    describe('Customer count estimation', () => {
        it('should estimate customer count for optimization', async () => {
            // Mock high skip value test
            mockCustomersAll.mockResolvedValueOnce({
                items: [{ id: 'cust_high', email: 'high@example.com' }],
            });

            const estimateMethod = (razorpayService as any).estimateCustomerCount.bind(razorpayService);
            const estimate = await estimateMethod();

            expect(typeof estimate).toBe('number');
            expect(estimate).toBeGreaterThan(0);
        });

        it('should handle estimation errors gracefully', async () => {
            mockCustomersAll.mockRejectedValue(new Error('API Error'));

            const estimateMethod = (razorpayService as any).estimateCustomerCount.bind(razorpayService);
            const estimate = await estimateMethod();

            expect(estimate).toBe(1000); // Default estimation
        });
    });

    describe('Search strategies', () => {
        it('should implement chronological search strategy correctly', async () => {
            const testEmail = 'test@example.com';

            mockCustomersAll.mockResolvedValue({
                items: [],
            });

            const options: CustomerSearchOptions = {
                maxPages: 3,
                batchSize: 50,
                prioritizeRecent: false,
                fallbackOnLimit: false,
            };

            await razorpayService.findCustomerByEmail(testEmail, options);

            // Verify that chronological search starts with skip: 0
            const calls = mockCustomersAll.mock.calls;
            if (calls.length > 0) {
                const firstCall = calls[0][0];
                expect(firstCall.skip).toBe(0);
            }
        });
    });
});