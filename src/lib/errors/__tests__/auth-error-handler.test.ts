/**
 * Tests for authentication error handling functionality
 * Validates Requirements 2.2, 2.4 for better authentication error messages
 */

import { TRPCClientError } from '@trpc/client';
import { toast } from 'sonner';
import {
    extractAuthErrorInfo,
    getAuthErrorMessage,
    handleAuthError,
    shouldRetryAuthError,
} from '../auth-error-handler';
import { ErrorCode } from '../error-types';

// Mock sonner toast
jest.mock('sonner', () => ({
    toast: {
        error: jest.fn(),
    },
}));

// Mock error logger
jest.mock('../enhanced-logger', () => ({
    errorLogger: {
        logTRPCError: jest.fn(),
        logError: jest.fn(),
    },
}));

describe('Authentication Error Handler', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('extractAuthErrorInfo', () => {
        it('should handle 401 Unauthorized tRPC errors', () => {
            const error = new TRPCClientError('Unauthorized', {
                data: {
                    code: 'UNAUTHORIZED',
                    httpStatus: 401,
                    userMessage: 'Please sign in to continue',
                    requestId: 'req-123',
                },
            });

            const result = extractAuthErrorInfo(error);

            expect(result).toEqual({
                code: ErrorCode.UNAUTHORIZED,
                message: 'Unauthorized',
                userMessage: 'Please sign in to continue',
                isAuthError: true,
                shouldRedirect: true,
                redirectPath: '/sign-in',
                requestId: 'req-123',
            });
        });

        it('should handle 403 Forbidden tRPC errors with role information', () => {
            const error = new TRPCClientError('Forbidden', {
                data: {
                    code: 'FORBIDDEN',
                    httpStatus: 403,
                    userMessage: 'Super admin access required',
                    requestId: 'req-456',
                    authError: {
                        requiredRole: 'SUPERADMIN',
                        currentRole: 'USER',
                    },
                },
            });

            const result = extractAuthErrorInfo(error);

            expect(result).toEqual({
                code: ErrorCode.FORBIDDEN,
                message: 'Forbidden',
                userMessage: 'Super admin access required',
                isAuthError: true,
                shouldRedirect: false,
                requestId: 'req-456',
                requiredRole: 'SUPERADMIN',
                currentRole: 'USER',
            });
        });

        it('should provide default messages for 403 errors without custom message', () => {
            const error = new TRPCClientError('Forbidden', {
                data: {
                    code: 'FORBIDDEN',
                    httpStatus: 403,
                    authError: {
                        requiredRole: 'SUPERADMIN',
                    },
                },
            });

            const result = extractAuthErrorInfo(error);

            expect(result.userMessage).toBe(
                'This feature requires super admin privileges. Contact your administrator if you believe this is an error.'
            );
        });

        it('should handle network errors', () => {
            const error = new TypeError('fetch failed');

            const result = extractAuthErrorInfo(error);

            expect(result).toEqual({
                code: ErrorCode.CONNECTION_ERROR,
                message: 'fetch failed',
                userMessage: 'Unable to connect to the server. Please check your internet connection and try again.',
                isAuthError: false,
                shouldRedirect: false,
            });
        });

        it('should handle generic errors', () => {
            const error = new Error('Something went wrong');

            const result = extractAuthErrorInfo(error);

            expect(result.code).toBe(ErrorCode.INTERNAL_ERROR);
            expect(result.isAuthError).toBe(false);
            expect(result.shouldRedirect).toBe(false);
        });
    });

    describe('handleAuthError', () => {
        it('should show appropriate toast for 401 errors', () => {
            const error = new TRPCClientError('Unauthorized', {
                data: {
                    code: 'UNAUTHORIZED',
                    httpStatus: 401,
                    userMessage: 'Please sign in',
                },
            });

            const mockOnRedirect = jest.fn();

            handleAuthError(error, {
                operation: 'test.operation',
                onRedirect: mockOnRedirect,
            });

            expect(toast.error).toHaveBeenCalledWith('Authentication Required', {
                description: 'Please sign in',
                duration: 5000,
                action: expect.objectContaining({
                    label: 'Sign In',
                }),
            });
        });

        it('should show appropriate toast for 403 errors', () => {
            const error = new TRPCClientError('Forbidden', {
                data: {
                    code: 'FORBIDDEN',
                    httpStatus: 403,
                    userMessage: 'Access denied',
                },
            });

            handleAuthError(error, {
                operation: 'test.operation',
            });

            expect(toast.error).toHaveBeenCalledWith('Access Denied', {
                description: 'Access denied',
                duration: 6000,
            });
        });

        it('should not show toast when showToast is false', () => {
            const error = new TRPCClientError('Unauthorized', {
                data: {
                    code: 'UNAUTHORIZED',
                    httpStatus: 401,
                },
            });

            handleAuthError(error, {
                showToast: false,
            });

            expect(toast.error).not.toHaveBeenCalled();
        });

        it('should handle redirect for 401 errors', (done) => {
            const error = new TRPCClientError('Unauthorized', {
                data: {
                    code: 'UNAUTHORIZED',
                    httpStatus: 401,
                },
            });

            const mockOnRedirect = jest.fn();

            handleAuthError(error, {
                onRedirect: mockOnRedirect,
            });

            // Check that redirect is called after delay
            setTimeout(() => {
                expect(mockOnRedirect).toHaveBeenCalledWith('/sign-in');
                done();
            }, 1100);
        });
    });

    describe('shouldRetryAuthError', () => {
        it('should not retry 401 errors', () => {
            const error = new TRPCClientError('Unauthorized', {
                data: {
                    code: 'UNAUTHORIZED',
                    httpStatus: 401,
                },
            });

            const result = shouldRetryAuthError(0, error);
            expect(result).toBe(false);
        });

        it('should not retry 403 errors', () => {
            const error = new TRPCClientError('Forbidden', {
                data: {
                    code: 'FORBIDDEN',
                    httpStatus: 403,
                },
            });

            const result = shouldRetryAuthError(0, error);
            expect(result).toBe(false);
        });

        it('should not retry 4xx client errors', () => {
            const error = new TRPCClientError('Bad Request', {
                data: {
                    httpStatus: 400,
                },
            });

            const result = shouldRetryAuthError(0, error);
            expect(result).toBe(false);
        });

        it('should retry server errors within limit', () => {
            const error = new TRPCClientError('Internal Server Error', {
                data: {
                    httpStatus: 500,
                },
            });

            expect(shouldRetryAuthError(0, error)).toBe(true);
            expect(shouldRetryAuthError(1, error)).toBe(true);
            expect(shouldRetryAuthError(2, error)).toBe(false);
        });

        it('should retry network errors within limit', () => {
            const error = new Error('Network error');

            expect(shouldRetryAuthError(0, error)).toBe(true);
            expect(shouldRetryAuthError(1, error)).toBe(true);
            expect(shouldRetryAuthError(2, error)).toBe(false);
        });
    });

    describe('getAuthErrorMessage', () => {
        it('should return user-friendly message for auth errors', () => {
            const error = new TRPCClientError('Unauthorized', {
                data: {
                    code: 'UNAUTHORIZED',
                    userMessage: 'Please sign in to continue',
                },
            });

            const message = getAuthErrorMessage(error);
            expect(message).toBe('Please sign in to continue');
        });

        it('should return default message for errors without userMessage', () => {
            const error = new Error('Generic error');

            const message = getAuthErrorMessage(error);
            expect(message).toBe('An internal error occurred. Please try again later.');
        });
    });
});