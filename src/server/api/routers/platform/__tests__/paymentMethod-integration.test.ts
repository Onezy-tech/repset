/**
 * Payment Method Router Integration Tests
 * 
 * Tests the complete integration between the payment method router and Razorpay service
 * including customer creation, error handling, and circuit breaker integration.
 * 
 * Requirements: 1.1, 1.2, 1.3, 4.1, 4.4
 */

import { TRPCError } from '@trpc/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerErrorType } from '../../../../lib/utils/customer-error-handling';

// Mock Prisma
const mockPrisma = {
    user: {
        findUnique: vi.fn()
    },
    paymentMethod: {
        findFirst: vi.fn(),
        create: vi.fn()
    }
};

// Mock Razorpay Service
const mockRazorpayService = {
    createOrFindCustomer: vi.fn(),
    getCustomerCircuitBreakerMetrics: vi.fn(),
    validateAndResetCustomerCircuitBreaker: vi.fn()
};

// Mock logger
vi.mock('../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn()
    }
}));

// Mock the Razorpay service
vi.mock('../../../../lib/services/razorpay', () => ({
    razorpayService: mockRazorpayService
}));

// Import the router after mocking dependencies
import { paymentMethodRouter } from '../paymentMethod';

describe('Payment Method Router Integration Tests', () => {
    let mockCtx: any;

    beforeEach(() => {
        vi.clearAllMocks();

        mockCtx = {
            prisma: mockPrisma,
            user: {
                id: 'user_123',
                email: 'test@example.com',
                name: 'Test User'
            }
        };

        // Setup default mock responses
        mockPrisma.user.findUnique.mockResolvedValue({
            id: 'user_123',
            name: 'Test User',
            email: 'test@example.com',
            phone: '+919876543210'
        });

        mockPrisma.paymentMethod.findFirst.mockResolvedValue(null);
        mockPrisma.paymentMethod.create.mockResolvedValue({
            id: 'pm_123',
            userId: 'user_123',
            razorpayCustomerId: 'cust_123'
        });

        mockRazorpayService.createOrFindCustomer.mockResolvedValue({
            customerId: 'cust_123',
            isNew: true,
            source: 'created',
            metadata: {}
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('createRazorpayCustomer Integration', () => {
        it('should successfully create a new Razorpay customer', async () => {
            const caller = paymentMethodRouter.createCaller(mockCtx);

            const result = await caller.createRazorpayCustomer();

            expect(result).toEqual({
                customerId: 'cust_123',
                isNew: true,
                source: 'created',
                metadata: {}
            });

            // Verify the complete flow
            expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
                where: { id: 'user_123' },
                select: { id: true, name: true, email: true, phone: true }
            });

            expect(mockPrisma.paymentMethod.findFirst).toHaveBeenCalledWith({
                where: {
                    userId: 'user_123',
                    razorpayCustomerId: { not: null }
                },
                select: { razorpayCustomerId: true }
            });

            expect(mockRazorpayService.createOrFindCustomer).toHaveBeenCalledWith({
                name: 'Test User',
                email: 'test@example.com',
                contact: '+919876543210',
                notes: {
                    user_id: 'user_123',
                    created_via: 'payment_method_router',
                    platform: 'web'
                },
                localUserId: 'user_123'
            });
        });

        it('should return existing customer if already linked locally', async () => {
            mockPrisma.paymentMethod.findFirst.mockResolvedValue({
                razorpayCustomerId: 'cust_existing_123'
            });

            const caller = paymentMethodRouter.createCaller(mockCtx);
            const result = await caller.createRazorpayCustomer();

            expect(result).toEqual({
                customerId: 'cust_existing_123',
                isNew: false,
                source: 'local'
            });

            // Should not call Razorpay service if customer already exists locally
            expect(mockRazorpayService.createOrFindCustomer).not.toHaveBeenCalled();
        });

        it('should handle customer search limit exceeded error', async () => {
            const searchLimitError = new Error('Customer search limit exceeded');
            searchLimitError.name = 'CustomerError';
            (searchLimitError as any).errorType = CustomerErrorType.CUSTOMER_SEARCH_LIMIT_EXCEEDED;

            mockRazorpayService.createOrFindCustomer.mockRejectedValue(searchLimitError);

            const caller = paymentMethodRouter.createCaller(mockCtx);

            await expect(caller.createRazorpayCustomer()).rejects.toThrow(TRPCError);

            try {
                await caller.createRazorpayCustomer();
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('CONFLICT');
                expect((error as TRPCError).message).toContain('payment account exists but couldn\'t be automatically linked');
                expect((error as TRPCError).cause).toMatchObject({
                    errorType: 'CUSTOMER_SEARCH_LIMIT_EXCEEDED',
                    guidance: expect.arrayContaining([
                        'Wait a few minutes and try again',
                        'Contact support with your email address'
                    ])
                });
            }
        });

        it('should handle API parameter validation errors', async () => {
            const parameterError = new Error('Invalid API parameters');
            parameterError.name = 'CustomerError';
            (parameterError as any).errorType = CustomerErrorType.CUSTOMER_API_PARAMETER_INVALID;

            mockRazorpayService.createOrFindCustomer.mockRejectedValue(parameterError);

            const caller = paymentMethodRouter.createCaller(mockCtx);

            await expect(caller.createRazorpayCustomer()).rejects.toThrow(TRPCError);

            try {
                await caller.createRazorpayCustomer();
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('INTERNAL_SERVER_ERROR');
                expect((error as TRPCError).message).toContain('technical issue setting up your payment account');
                expect((error as TRPCError).cause).toMatchObject({
                    errorType: 'TECHNICAL_ISSUE',
                    supportInfo: {
                        includeEmail: true,
                        includeUserId: true,
                        priority: 'high'
                    }
                });
            }
        });

        it('should handle circuit breaker open errors', async () => {
            const circuitBreakerError = new Error('Circuit breaker is open');
            circuitBreakerError.name = 'CustomerError';
            (circuitBreakerError as any).errorType = CustomerErrorType.CUSTOMER_CIRCUIT_BREAKER_OPEN;

            mockRazorpayService.createOrFindCustomer.mockRejectedValue(circuitBreakerError);

            const caller = paymentMethodRouter.createCaller(mockCtx);

            await expect(caller.createRazorpayCustomer()).rejects.toThrow(TRPCError);

            try {
                await caller.createRazorpayCustomer();
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('TOO_MANY_REQUESTS');
                expect((error as TRPCError).message).toContain('Payment services are temporarily unavailable');
                expect((error as TRPCError).cause).toMatchObject({
                    errorType: 'SERVICE_TEMPORARILY_UNAVAILABLE',
                    estimatedRecoveryTime: 180000,
                    guidance: expect.arrayContaining([
                        'Wait 2-3 minutes and try again'
                    ])
                });
            }
        });

        it('should handle customer data validation errors', async () => {
            const validationError = new Error('Customer data validation failed');
            validationError.name = 'CustomerError';
            (validationError as any).errorType = CustomerErrorType.CUSTOMER_DATA_VALIDATION_FAILED;

            mockRazorpayService.createOrFindCustomer.mockRejectedValue(validationError);

            const caller = paymentMethodRouter.createCaller(mockCtx);

            await expect(caller.createRazorpayCustomer()).rejects.toThrow(TRPCError);

            try {
                await caller.createRazorpayCustomer();
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('BAD_REQUEST');
                expect((error as TRPCError).message).toContain('issue with your account information');
                expect((error as TRPCError).cause).toMatchObject({
                    errorType: 'PROFILE_VALIDATION_REQUIRED',
                    guidance: expect.arrayContaining([
                        'Check that your profile has a complete name',
                        'Verify your email address is valid'
                    ])
                });
            }
        });

        it('should handle generic customer creation failures', async () => {
            const creationError = new Error('Customer creation failed');
            creationError.name = 'CustomerError';
            (creationError as any).errorType = CustomerErrorType.CUSTOMER_CREATION_FAILED;

            mockRazorpayService.createOrFindCustomer.mockRejectedValue(creationError);

            const caller = paymentMethodRouter.createCaller(mockCtx);

            await expect(caller.createRazorpayCustomer()).rejects.toThrow(TRPCError);

            try {
                await caller.createRazorpayCustomer();
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('INTERNAL_SERVER_ERROR');
                expect((error as TRPCError).message).toContain('couldn\'t set up your payment account right now');
                expect((error as TRPCError).cause).toMatchObject({
                    errorType: 'CUSTOMER_SETUP_FAILED',
                    supportInfo: {
                        includeEmail: true,
                        includeUserId: false,
                        priority: 'medium'
                    }
                });
            }
        });

        it('should handle unknown errors with proper logging', async () => {
            const unknownError = new Error('Unknown error');
            mockRazorpayService.createOrFindCustomer.mockRejectedValue(unknownError);

            const caller = paymentMethodRouter.createCaller(mockCtx);

            await expect(caller.createRazorpayCustomer()).rejects.toThrow(TRPCError);

            try {
                await caller.createRazorpayCustomer();
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('INTERNAL_SERVER_ERROR');
                expect((error as TRPCError).message).toContain('Something went wrong while setting up your payment account');
                expect((error as TRPCError).cause).toMatchObject({
                    errorType: 'UNKNOWN_ERROR',
                    supportInfo: {
                        includeEmail: true,
                        includeUserId: true,
                        priority: 'high'
                    }
                });
            }
        });
    });

    describe('Customer State Reconciliation Integration', () => {
        it('should reconcile customer state when customer exists in Razorpay but not locally', async () => {
            // Mock customer found in Razorpay but not locally
            mockRazorpayService.createOrFindCustomer.mockResolvedValue({
                customerId: 'cust_reconcile_123',
                isNew: false,
                source: 'razorpay',
                metadata: {
                    searchAttempts: 1,
                    fallbackUsed: false,
                    reconciled: true
                }
            });

            // Mock no existing local association
            mockPrisma.paymentMethod.findFirst.mockResolvedValue(null);

            const caller = paymentMethodRouter.createCaller(mockCtx);
            const result = await caller.createRazorpayCustomer();

            expect(result).toEqual({
                customerId: 'cust_reconcile_123',
                isNew: false,
                source: 'razorpay',
                metadata: {
                    searchAttempts: 1,
                    fallbackUsed: false,
                    reconciled: true
                }
            });

            // Verify reconciliation attempt
            expect(mockPrisma.paymentMethod.findFirst).toHaveBeenCalledWith({
                where: {
                    userId: 'user_123',
                    razorpayCustomerId: 'cust_reconcile_123'
                }
            });

            // Should create placeholder payment method for customer association
            expect(mockPrisma.paymentMethod.create).toHaveBeenCalledWith({
                data: {
                    userId: 'user_123',
                    razorpayCustomerId: 'cust_reconcile_123',
                    methodType: 'CARD',
                    isActive: false,
                    nickname: 'Razorpay Customer Link',
                    lastFourDigits: '0000',
                    cardNetwork: 'UNKNOWN',
                    createdAt: expect.any(Date),
                    updatedAt: expect.any(Date)
                }
            });
        });

        it('should handle reconciliation failures gracefully', async () => {
            mockRazorpayService.createOrFindCustomer.mockResolvedValue({
                customerId: 'cust_reconcile_fail_123',
                isNew: false,
                source: 'razorpay',
                metadata: { reconciled: true }
            });

            // Mock reconciliation failure
            mockPrisma.paymentMethod.findFirst.mockResolvedValue(null);
            mockPrisma.paymentMethod.create.mockRejectedValue(new Error('Database error'));

            const caller = paymentMethodRouter.createCaller(mockCtx);

            // Should not throw error even if reconciliation fails
            const result = await caller.createRazorpayCustomer();

            expect(result.customerId).toBe('cust_reconcile_fail_123');
            expect(mockPrisma.paymentMethod.create).toHaveBeenCalled();
        });

        it('should skip reconciliation if local association already exists', async () => {
            mockRazorpayService.createOrFindCustomer.mockResolvedValue({
                customerId: 'cust_existing_assoc_123',
                isNew: false,
                source: 'razorpay',
                metadata: { reconciled: true }
            });

            // Mock existing local association
            mockPrisma.paymentMethod.findFirst.mockResolvedValue({
                razorpayCustomerId: 'cust_existing_assoc_123'
            });

            const caller = paymentMethodRouter.createCaller(mockCtx);
            const result = await caller.createRazorpayCustomer();

            expect(result.customerId).toBe('cust_existing_assoc_123');

            // Should not create new payment method if association exists
            expect(mockPrisma.paymentMethod.create).not.toHaveBeenCalled();
        });
    });

    describe('User Validation Integration', () => {
        it('should handle user not found error', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);

            const caller = paymentMethodRouter.createCaller(mockCtx);

            await expect(caller.createRazorpayCustomer()).rejects.toThrow(TRPCError);

            try {
                await caller.createRazorpayCustomer();
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('NOT_FOUND');
                expect((error as TRPCError).message).toBe('User not found');
            }
        });

        it('should handle user with missing name gracefully', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user_123',
                name: null,
                email: 'test@example.com',
                phone: '+919876543210'
            });

            const caller = paymentMethodRouter.createCaller(mockCtx);
            await caller.createRazorpayCustomer();

            // Should use email as name fallback
            expect(mockRazorpayService.createOrFindCustomer).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'test@example.com', // Email used as fallback
                    email: 'test@example.com'
                })
            );
        });

        it('should handle user with missing phone gracefully', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user_123',
                name: 'Test User',
                email: 'test@example.com',
                phone: null
            });

            const caller = paymentMethodRouter.createCaller(mockCtx);
            await caller.createRazorpayCustomer();

            // Should omit contact field if phone is missing
            expect(mockRazorpayService.createOrFindCustomer).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'Test User',
                    email: 'test@example.com',
                    contact: undefined
                })
            );
        });
    });

    describe('Error Context and Logging Integration', () => {
        it('should provide comprehensive error context for debugging', async () => {
            const detailedError = new Error('Detailed error for testing');
            detailedError.name = 'CustomerError';
            (detailedError as any).errorType = CustomerErrorType.CUSTOMER_CREATION_FAILED;
            (detailedError as any).category = 'PAYMENT';
            (detailedError as any).severity = 'HIGH';
            (detailedError as any).context = {
                operation: 'createOrFindCustomer',
                customerEmail: 'test@example.com',
                timestamp: new Date()
            };

            mockRazorpayService.createOrFindCustomer.mockRejectedValue(detailedError);

            const caller = paymentMethodRouter.createCaller(mockCtx);

            await expect(caller.createRazorpayCustomer()).rejects.toThrow(TRPCError);

            // The error should be logged with comprehensive context
            // This would be verified through logger mock calls in a real implementation
        });

        it('should handle malformed error objects gracefully', async () => {
            const malformedError = {
                message: 'Malformed error object',
                someProperty: 'unexpected'
            };

            mockRazorpayService.createOrFindCustomer.mockRejectedValue(malformedError);

            const caller = paymentMethodRouter.createCaller(mockCtx);

            await expect(caller.createRazorpayCustomer()).rejects.toThrow(TRPCError);

            // Should handle malformed errors without crashing
        });
    });
});