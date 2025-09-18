/**
 * Tests for tRPC error handler hook
 * Validates Requirements 2.2, 2.4 for enhanced error handling
 */

import { renderHook } from '@testing-library/react';
import { TRPCClientError } from '@trpc/client';
import { useRouter } from 'next/navigation';
import {
    createAuthAwareMutationConfig,
    createAuthAwareQueryConfig,
    useTRPCErrorHandler,
} from '../useTRPCErrorHandler';

// Mock dependencies
jest.mock('next/navigation', () => ({
    useRouter: jest.fn(),
}));

jest.mock('sonner', () => ({
    toast: {
        error: jest.fn(),
    },
}));

jest.mock('@/lib/errors/auth-error-handler', () => ({
    handleAuthError: jest.fn((error, options) => {
        const mockAuthErrorInfo = {
            code: error.data?.code || 'INTERNAL_ERROR',
            message: error.message,
            userMessage: error.data?.userMessage || 'Default error message',
            isAuthError: error.data?.code === 'UNAUTHORIZED' || error.data?.code === 'FORBIDDEN',
            shouldRedirect: error.data?.code === 'UNAUTHORIZED',
            requestId: error.data?.requestId,
        };

        if (options.onRedirect && mockAuthErrorInfo.shouldRedirect) {
            setTimeout(() => options.onRedirect('/sign-in'), 1000);
        }

        return mockAuthErrorInfo;
    }),
}));

describe('useTRPCErrorHandler', () => {
    const mockPush = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        (useRouter as jest.Mock).mockReturnValue({
            push: mockPush,
        });
    });

    describe('useTRPCErrorHandler hook', () => {
        it('should handle authentication errors', () => {
            const mockOnAuthError = jest.fn();
            const mockOnError = jest.fn();

            const { result } = renderHook(() =>
                useTRPCErrorHandler({
                    operation: 'test.operation',
                    onAuthError: mockOnAuthError,
                    onError: mockOnError,
                })
            );

            const error = new TRPCClientError('Unauthorized', {
                data: {
                    code: 'UNAUTHORIZED',
                    httpStatus: 401,
                    userMessage: 'Please sign in',
                },
            });

            const authErrorInfo = result.current.handleError(error);

            expect(mockOnAuthError).toHaveBeenCalledWith(
                expect.objectContaining({
                    code: 'UNAUTHORIZED',
                    isAuthError: true,
                })
            );
            expect(mockOnError).toHaveBeenCalledWith(error);
            expect(authErrorInfo.isAuthError).toBe(true);
        });

        it('should handle non-authentication errors', () => {
            const mockOnError = jest.fn();

            const { result } = renderHook(() =>
                useTRPCErrorHandler({
                    operation: 'test.operation',
                    onError: mockOnError,
                })
            );

            const error = new TRPCClientError('Server Error', {
                data: {
                    code: 'INTERNAL_SERVER_ERROR',
                    httpStatus: 500,
                },
            });

            const authErrorInfo = result.current.handleError(error);

            expect(mockOnError).toHaveBeenCalledWith(error);
            expect(authErrorInfo.isAuthError).toBe(false);
        });
    });

    describe('createAuthAwareQueryConfig', () => {
        it('should create query config with authentication error handling', () => {
            const mockOnAuthError = jest.fn();
            const mockOnError = jest.fn();

            const config = createAuthAwareQueryConfig('test.query', {
                onAuthError: mockOnAuthError,
                onError: mockOnError,
                enabled: true,
                staleTime: 5000,
            });

            expect(config).toMatchObject({
                enabled: true,
                staleTime: 5000,
                cacheTime: 10 * 60 * 1000,
            });

            expect(typeof config.retry).toBe('function');
            expect(typeof config.onError).toBe('function');
            expect(typeof config.refetchOnWindowFocus).toBe('function');
        });

        it('should not retry authentication errors', () => {
            const config = createAuthAwareQueryConfig('test.query');

            const authError = new TRPCClientError('Unauthorized', {
                data: { code: 'UNAUTHORIZED' },
            });

            const shouldRetry = config.retry!(0, authError);
            expect(shouldRetry).toBe(false);
        });

        it('should retry non-authentication errors', () => {
            const config = createAuthAwareQueryConfig('test.query');

            const serverError = new TRPCClientError('Server Error', {
                data: { code: 'INTERNAL_SERVER_ERROR' },
            });

            expect(config.retry!(0, serverError)).toBe(true);
            expect(config.retry!(1, serverError)).toBe(true);
            expect(config.retry!(2, serverError)).toBe(false);
        });

        it('should prevent refetch on authentication errors', () => {
            const config = createAuthAwareQueryConfig('test.query');

            const mockQuery = {
                state: {
                    error: new TRPCClientError('Unauthorized', {
                        data: { code: 'UNAUTHORIZED' },
                    }),
                },
            };

            const shouldRefetch = config.refetchOnWindowFocus!(mockQuery);
            expect(shouldRefetch).toBe(false);
        });

        it('should allow refetch on non-authentication errors', () => {
            const config = createAuthAwareQueryConfig('test.query');

            const mockQuery = {
                state: {
                    error: new TRPCClientError('Server Error', {
                        data: { code: 'INTERNAL_SERVER_ERROR' },
                    }),
                },
            };

            const shouldRefetch = config.refetchOnWindowFocus!(mockQuery);
            expect(shouldRefetch).toBe(true);
        });
    });

    describe('createAuthAwareMutationConfig', () => {
        it('should create mutation config with authentication error handling', () => {
            const mockOnSuccess = jest.fn();
            const mockOnAuthError = jest.fn();
            const mockOnError = jest.fn();

            const config = createAuthAwareMutationConfig('test.mutation', {
                onSuccess: mockOnSuccess,
                onAuthError: mockOnAuthError,
                onError: mockOnError,
            });

            expect(config.onSuccess).toBe(mockOnSuccess);
            expect(typeof config.onError).toBe('function');
            expect(typeof config.retry).toBe('function');
        });

        it('should not retry authentication errors in mutations', () => {
            const config = createAuthAwareMutationConfig('test.mutation');

            const authError = new TRPCClientError('Forbidden', {
                data: { code: 'FORBIDDEN' },
            });

            const shouldRetry = config.retry!(0, authError);
            expect(shouldRetry).toBe(false);
        });

        it('should retry non-authentication errors once', () => {
            const config = createAuthAwareMutationConfig('test.mutation');

            const serverError = new TRPCClientError('Server Error', {
                data: { code: 'INTERNAL_SERVER_ERROR' },
            });

            expect(config.retry!(0, serverError)).toBe(true);
            expect(config.retry!(1, serverError)).toBe(false);
        });

        it('should handle errors in onError callback', () => {
            const mockOnAuthError = jest.fn();
            const mockOnError = jest.fn();

            const config = createAuthAwareMutationConfig('test.mutation', {
                onAuthError: mockOnAuthError,
                onError: mockOnError,
            });

            const authError = new TRPCClientError('Forbidden', {
                data: {
                    code: 'FORBIDDEN',
                    userMessage: 'Access denied',
                },
            });

            config.onError!(authError);

            expect(mockOnAuthError).toHaveBeenCalledWith(
                expect.objectContaining({
                    code: 'FORBIDDEN',
                    isAuthError: true,
                })
            );
            expect(mockOnError).toHaveBeenCalledWith(authError);
        });
    });
});