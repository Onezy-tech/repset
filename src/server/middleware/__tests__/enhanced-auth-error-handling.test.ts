import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SecurityError } from '../../services/security/securityError';
import { Context } from '../../trpc';
import { SecurityErrorCode } from '../../types/permission';
import {
    SecurityErrorMiddleware,
    createAuthErrorResponse,
    createSecurityAwareErrorFormatter,
    getAuthErrorHttpStatus
} from '../securityErrorMiddleware';

// Mock SecurityAuditor
const mockSecurityAuditor = {
    logSecurityViolation: vi.fn().mockResolvedValue(undefined),
};

describe('Enhanced Authentication Error Handling', () => {
    let middleware: SecurityErrorMiddleware;
    let mockContext: Context;

    beforeEach(() => {
        vi.clearAllMocks();
        middleware = new SecurityErrorMiddleware(mockSecurityAuditor);
        mockContext = {
            auth: { userId: 'user-123', sessionId: 'session-456' },
            user: null,
            prisma: {} as any,
            requestId: 'req-789',
        };
    });

    describe('SecurityErrorMiddleware enhanced authentication handling', () => {
        it('should handle UNAUTHORIZED TRPCError and enhance it for JSON response', async () => {
            const unauthorizedError = new TRPCError({
                code: 'UNAUTHORIZED',
                message: 'Authentication required',
            });

            const middlewareFn = middleware.createMiddleware();
            const mockNext = vi.fn().mockRejectedValue(unauthorizedError);

            await expect(middlewareFn({ next: mockNext, ctx: mockContext }))
                .rejects.toThrow('Authentication required');

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 'user-123',
                    action: 'ACCESS_DENIED',
                    result: 'DENIED',
                    reason: 'Authentication required',
                    severity: 'MEDIUM',
                })
            );
        });

        it('should handle FORBIDDEN TRPCError and enhance it for JSON response', async () => {
            const forbiddenError = new TRPCError({
                code: 'FORBIDDEN',
                message: 'Insufficient permissions',
            });

            const middlewareFn = middleware.createMiddleware();
            const mockNext = vi.fn().mockRejectedValue(forbiddenError);

            await expect(middlewareFn({ next: mockNext, ctx: mockContext }))
                .rejects.toThrow('Insufficient permissions');

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 'user-123',
                    action: 'ACCESS_DENIED',
                    result: 'DENIED',
                    reason: 'Insufficient permissions',
                    severity: 'HIGH',
                })
            );
        });

        it('should convert non-TRPCError authentication errors to proper TRPCError', async () => {
            const authError = new Error('Unauthorized access');
            authError.name = 'AuthError';
            (authError as any).status = 401;

            const middlewareFn = middleware.createMiddleware();
            const mockNext = vi.fn().mockRejectedValue(authError);

            await expect(middlewareFn({ next: mockNext, ctx: mockContext }))
                .rejects.toThrow(TRPCError);

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalled();
        });

        it('should handle permission denied errors and convert to FORBIDDEN', async () => {
            const permissionError = new Error('Access denied - insufficient permissions');

            const middlewareFn = middleware.createMiddleware();
            const mockNext = vi.fn().mockRejectedValue(permissionError);

            await expect(middlewareFn({ next: mockNext, ctx: mockContext }))
                .rejects.toThrow(TRPCError);

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalled();
        });
    });

    describe('Enhanced Error Formatter', () => {
        it('should format SecurityError with enhanced JSON structure', () => {
            const formatter = createSecurityAwareErrorFormatter(mockSecurityAuditor);

            const securityError = new SecurityError(
                SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                'Access denied to resource',
                {
                    requiredRole: 'SUPERADMIN',
                    currentRole: 'USER',
                    resourceId: 'resource-123',
                }
            );

            const trpcError = new TRPCError({
                code: 'FORBIDDEN',
                message: 'Access denied',
                cause: securityError,
            });

            const shape = {
                data: { code: 'FORBIDDEN', path: 'test.endpoint' },
                message: 'Access denied',
            };

            const result = formatter({ shape, error: trpcError, ctx: mockContext });

            expect(result.data).toMatchObject({
                code: 'FORBIDDEN',
                path: 'test.endpoint',
                securityError: {
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: 'Access denied to resource',
                    requiredRole: 'SUPERADMIN',
                    currentRole: 'USER',
                    resourceContext: 'resource-123',
                },
                requestId: 'req-789',
                httpStatus: 403,
            });
        });

        it('should format UNAUTHORIZED TRPCError with JSON structure', () => {
            const formatter = createSecurityAwareErrorFormatter(mockSecurityAuditor);

            const trpcError = new TRPCError({
                code: 'UNAUTHORIZED',
                message: 'Authentication required',
            });

            const shape = {
                data: { code: 'UNAUTHORIZED', path: 'test.endpoint' },
                message: 'Authentication required',
            };

            const result = formatter({ shape, error: trpcError, ctx: mockContext });

            expect(result.data).toMatchObject({
                code: 'UNAUTHORIZED',
                path: 'test.endpoint',
                authError: {
                    code: 'UNAUTHORIZED',
                    message: 'Authentication required',
                    type: 'AUTHENTICATION_FAILURE',
                },
                requestId: 'req-789',
                httpStatus: 401,
            });
        });

        it('should format FORBIDDEN TRPCError with JSON structure', () => {
            const formatter = createSecurityAwareErrorFormatter(mockSecurityAuditor);

            const trpcError = new TRPCError({
                code: 'FORBIDDEN',
                message: 'Insufficient permissions',
            });

            const shape = {
                data: { code: 'FORBIDDEN', path: 'test.endpoint' },
                message: 'Insufficient permissions',
            };

            const result = formatter({ shape, error: trpcError, ctx: mockContext });

            expect(result.data).toMatchObject({
                code: 'FORBIDDEN',
                path: 'test.endpoint',
                authError: {
                    code: 'FORBIDDEN',
                    message: 'Insufficient permissions',
                    type: 'AUTHENTICATION_FAILURE',
                },
                requestId: 'req-789',
                httpStatus: 403,
            });
        });

        it('should return original shape for non-authentication errors', () => {
            const formatter = createSecurityAwareErrorFormatter(mockSecurityAuditor);

            const trpcError = new TRPCError({
                code: 'BAD_REQUEST',
                message: 'Invalid input',
            });

            const shape = {
                data: { code: 'BAD_REQUEST', path: 'test.endpoint' },
                message: 'Invalid input',
            };

            const result = formatter({ shape, error: trpcError, ctx: mockContext });

            expect(result).toBe(shape);
        });
    });

    describe('HTTP Status Code Mapping', () => {
        it('should map UNAUTHORIZED to 401', () => {
            expect(getAuthErrorHttpStatus('UNAUTHORIZED')).toBe(401);
        });

        it('should map FORBIDDEN to 403', () => {
            expect(getAuthErrorHttpStatus('FORBIDDEN')).toBe(403);
        });

        it('should map BAD_REQUEST to 400', () => {
            expect(getAuthErrorHttpStatus('BAD_REQUEST')).toBe(400);
        });

        it('should map NOT_FOUND to 404', () => {
            expect(getAuthErrorHttpStatus('NOT_FOUND')).toBe(404);
        });

        it('should map TIMEOUT to 408', () => {
            expect(getAuthErrorHttpStatus('TIMEOUT')).toBe(408);
        });

        it('should map unknown codes to 500', () => {
            expect(getAuthErrorHttpStatus('UNKNOWN_ERROR')).toBe(500);
        });
    });

    describe('Authentication Error Response Creation', () => {
        it('should create standardized auth error response', () => {
            const response = createAuthErrorResponse(
                'UNAUTHORIZED',
                'Authentication required',
                'req-123',
                { endpoint: 'test.endpoint' }
            );

            expect(response).toMatchObject({
                error: {
                    code: 'UNAUTHORIZED',
                    message: 'Authentication required',
                    type: 'AUTHENTICATION_FAILURE',
                    httpStatus: 401,
                    requestId: 'req-123',
                    timestamp: expect.any(String),
                },
                data: {
                    endpoint: 'test.endpoint',
                },
            });
        });

        it('should create auth error response without additional data', () => {
            const response = createAuthErrorResponse(
                'FORBIDDEN',
                'Access denied'
            );

            expect(response).toMatchObject({
                error: {
                    code: 'FORBIDDEN',
                    message: 'Access denied',
                    type: 'AUTHENTICATION_FAILURE',
                    httpStatus: 403,
                    timestamp: expect.any(String),
                },
            });

            expect(response.data).toBeUndefined();
        });
    });
});