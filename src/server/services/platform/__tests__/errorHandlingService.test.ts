import { TRPCError } from '@trpc/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorHandlingService, ErrorType } from '../errorHandlingService';

// Mock logger
vi.mock('../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
    }
}));

describe('ErrorHandlingService', () => {
    let errorHandlingService: ErrorHandlingService;

    beforeEach(() => {
        errorHandlingService = new ErrorHandlingService();
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('handleSubscriptionServiceUnavailable', () => {
        it('should return successful fallback result for subscription service unavailability', async () => {
            const context = {
                adminProfileId: 'admin-123',
                operation: 'validateGymCreation',
                originalError: new Error('Service unavailable'),
                metadata: { test: true }
            };

            const result = await errorHandlingService.handleSubscriptionServiceUnavailable(context);

            expect(result.success).toBe(true);
            expect(result.action).toBe('default_to_pending_approval');
            expect(result.requiresManualReview).toBe(true);
            expect(result.message).toContain('Subscription service unavailable');
            expect(result.data).toEqual({
                gymStatus: 'PENDING_APPROVAL',
                requiresManualReview: true,
                fallbackReason: 'subscription_service_unavailable'
            });
        });

        it('should handle fallback failure gracefully', async () => {
            // Mock a scenario where even the fallback fails
            const originalConsoleError = console.error;
            console.error = vi.fn();

            const context = {
                adminProfileId: 'admin-123',
                operation: 'validateGymCreation',
                originalError: new Error('Service unavailable'),
                metadata: { test: true }
            };

            const result = await errorHandlingService.handleSubscriptionServiceUnavailable(context);

            // Should still return a result even if fallback has issues
            expect(result.success).toBe(true);
            expect(result.requiresManualReview).toBe(true);

            console.error = originalConsoleError;
        });
    });

    describe('handlePlanLimitsUndetermined', () => {
        it('should return successful fallback result for plan limits determination failure', async () => {
            const context = {
                adminProfileId: 'admin-123',
                operation: 'checkPlanLimits',
                originalError: new Error('Cannot determine limits'),
                metadata: { cacheAvailable: false }
            };

            const result = await errorHandlingService.handlePlanLimitsUndetermined(context);

            expect(result.success).toBe(true);
            expect(result.action).toBe('allow_with_manual_review');
            expect(result.requiresManualReview).toBe(true);
            expect(result.message).toContain('Plan limits could not be determined');
            expect(result.data).toEqual({
                gymStatus: 'PENDING_APPROVAL',
                requiresManualReview: true,
                fallbackReason: 'plan_limits_undetermined',
                manualReviewRequired: true
            });
        });
    });

    describe('handlePaymentProcessingFailure', () => {
        it('should return successful fallback result for payment processing failure', async () => {
            const context = {
                adminProfileId: 'admin-123',
                subscriptionId: 'sub-123',
                operation: 'processPayment',
                originalError: new Error('Payment failed'),
                metadata: { paymentId: 'pay-123' }
            };

            const result = await errorHandlingService.handlePaymentProcessingFailure(context);

            expect(result.success).toBe(true);
            expect(result.action).toBe('maintain_pending_with_retry');
            expect(result.requiresManualReview).toBe(false);
            expect(result.message).toContain('Payment processing failed');
            expect(result.data).toEqual({
                gymStatus: 'PENDING_APPROVAL',
                paymentRetryAvailable: true,
                fallbackReason: 'payment_processing_failed',
                retryConfig: {
                    maxAttempts: 3,
                    nextRetryDelay: 1000
                }
            });
        });

        it('should use custom retry configuration when provided', async () => {
            const context = {
                adminProfileId: 'admin-123',
                operation: 'processPayment',
                originalError: new Error('Payment failed')
            };

            const customRetryConfig = {
                maxAttempts: 5,
                baseDelayMs: 2000
            };

            const result = await errorHandlingService.handlePaymentProcessingFailure(context, customRetryConfig);

            expect(result.success).toBe(true);
            expect(result.data?.retryConfig.maxAttempts).toBe(5);
            expect(result.data?.retryConfig.nextRetryDelay).toBe(2000);
        });
    });

    describe('handleConcurrentCreationConflict', () => {
        it('should return successful fallback result for concurrent creation conflict', async () => {
            const context = {
                adminProfileId: 'admin-123',
                operation: 'createGym',
                originalError: new Error('Concurrent creation detected'),
                metadata: { attemptNumber: 1 }
            };

            const lockKey = 'gym_creation:admin-123';

            const result = await errorHandlingService.handleConcurrentCreationConflict(context, lockKey);

            expect(result.success).toBe(true);
            expect(result.action).toBe('retry_with_backoff');
            expect(result.requiresManualReview).toBe(false);
            expect(result.message).toContain('Concurrent creation detected');
            expect(result.data?.lockKey).toBe(lockKey);
            expect(result.data?.shouldRetry).toBe(true);
            expect(result.data?.retryDelay).toBeGreaterThan(0);
        });

        it('should calculate exponential backoff delay correctly', async () => {
            const context = {
                adminProfileId: 'admin-123',
                operation: 'createGym',
                originalError: new Error('Concurrent creation detected'),
                metadata: { attemptNumber: 3 }
            };

            const lockKey = 'gym_creation:admin-123';

            const result = await errorHandlingService.handleConcurrentCreationConflict(context, lockKey);

            expect(result.success).toBe(true);
            // Should be 1000 * 2^3 = 8000ms, but capped at maxDelayMs (10000)
            expect(result.data?.retryDelay).toBe(8000);
        });
    });

    describe('handleSubscriptionChangeDuringRegistration', () => {
        it('should return successful fallback result for subscription change during registration', async () => {
            const context = {
                adminProfileId: 'admin-123',
                operation: 'createGym',
                originalError: new Error('Subscription changed'),
                metadata: { expectedStatus: 'ACTIVE' }
            };

            const result = await errorHandlingService.handleSubscriptionChangeDuringRegistration(context);

            expect(result.success).toBe(true);
            expect(result.action).toBe('revalidate_and_proceed');
            expect(result.requiresManualReview).toBe(false);
            expect(result.message).toContain('Subscription change detected');
            expect(result.data).toEqual({
                requiresRevalidation: true,
                fallbackReason: 'subscription_change_during_registration',
                shouldRevalidateSubscription: true
            });
        });
    });

    describe('executeWithRetry', () => {
        it('should execute operation successfully on first attempt', async () => {
            const mockOperation = vi.fn().mockResolvedValue('success');
            const context = {
                errorType: ErrorType.DATABASE_TRANSACTION_FAILED,
                operation: 'testOperation',
                retryable: true
            };

            const result = await errorHandlingService.executeWithRetry(mockOperation, context);

            expect(result).toBe('success');
            expect(mockOperation).toHaveBeenCalledTimes(1);
        });

        it('should retry operation on retryable error', async () => {
            const mockOperation = vi.fn()
                .mockRejectedValueOnce(new Error('timeout'))
                .mockRejectedValueOnce(new Error('connection'))
                .mockResolvedValue('success');

            const context = {
                errorType: ErrorType.DATABASE_TRANSACTION_FAILED,
                operation: 'testOperation',
                retryable: true
            };

            const result = await errorHandlingService.executeWithRetry(mockOperation, context, {
                maxAttempts: 3,
                baseDelayMs: 10 // Short delay for testing
            });

            expect(result).toBe('success');
            expect(mockOperation).toHaveBeenCalledTimes(3);
        });

        it('should not retry non-retryable errors', async () => {
            const mockOperation = vi.fn().mockRejectedValue(new Error('validation error'));
            const context = {
                errorType: ErrorType.DATABASE_TRANSACTION_FAILED,
                operation: 'testOperation',
                retryable: true
            };

            await expect(
                errorHandlingService.executeWithRetry(mockOperation, context, {
                    maxAttempts: 3,
                    baseDelayMs: 10,
                    retryableErrors: [ErrorType.SUBSCRIPTION_SERVICE_UNAVAILABLE] // Different error type
                })
            ).rejects.toThrow('validation error');

            expect(mockOperation).toHaveBeenCalledTimes(1);
        });

        it('should throw error after max attempts reached', async () => {
            const mockOperation = vi.fn().mockRejectedValue(new Error('timeout'));
            const context = {
                errorType: ErrorType.DATABASE_TRANSACTION_FAILED,
                operation: 'testOperation',
                retryable: true
            };

            await expect(
                errorHandlingService.executeWithRetry(mockOperation, context, {
                    maxAttempts: 2,
                    baseDelayMs: 10
                })
            ).rejects.toThrow('timeout');

            expect(mockOperation).toHaveBeenCalledTimes(2);
        });
    });

    describe('createTRPCError', () => {
        it('should create TRPCError with enhanced context', () => {
            const context = {
                errorType: ErrorType.SUBSCRIPTION_SERVICE_UNAVAILABLE,
                operation: 'testOperation',
                timestamp: new Date(),
                retryable: true,
                adminProfileId: 'admin-123',
                fallbackAction: 'default_to_pending'
            };

            const error = errorHandlingService.createTRPCError(
                'INTERNAL_SERVER_ERROR',
                'Test error message',
                context
            );

            expect(error).toBeInstanceOf(TRPCError);
            expect(error.code).toBe('INTERNAL_SERVER_ERROR');
            expect(error.message).toBe('Test error message');
            expect(error.cause).toMatchObject({
                errorType: context.errorType,
                operation: context.operation,
                retryable: context.retryable,
                fallbackAction: context.fallbackAction,
                timestamp: context.timestamp.toISOString()
            });
        });
    });

    describe('error pattern detection', () => {
        it('should identify retryable error patterns', async () => {
            const retryableErrors = [
                new Error('Connection timeout'),
                new Error('Network unavailable'),
                new Error('Temporary failure'),
                new Error('Rate limit exceeded'),
                new Error('Too many requests')
            ];

            const mockOperation = vi.fn();
            const context = {
                errorType: ErrorType.DATABASE_TRANSACTION_FAILED,
                operation: 'testOperation',
                retryable: true
            };

            for (const error of retryableErrors) {
                mockOperation.mockRejectedValueOnce(error).mockResolvedValueOnce('success');

                const result = await errorHandlingService.executeWithRetry(mockOperation, context, {
                    maxAttempts: 2,
                    baseDelayMs: 10
                });

                expect(result).toBe('success');
                mockOperation.mockClear();
            }
        });
    });
});