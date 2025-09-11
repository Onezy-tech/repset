import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SecurityErrorMapper } from '../../services/security/securityError';
import { Context } from '../../trpc';
import { SecurityErrorCode } from '../../types/permission';
import { SecurityErrorMiddleware, createSecurityAwareErrorFormatter, getSecurityErrorHttpStatus } from '../securityErrorMiddleware';

// Mock SecurityAuditor
const mockSecurityAuditor = {
    logSecurityViolation: vi.fn(),
    logAccess: vi.fn(),
    getSecurityEvents: vi.fn(),
};

describe('SecurityErrorMiddleware', () => {
    let middleware: SecurityErrorMiddleware;
    let mockContext: Context;

    beforeEach(() => {
        vi.clearAllMocks();
        middleware = new SecurityErrorMiddleware(mockSecurityAuditor);
        mockContext = {
            auth: { userId: 'user-123', sessionId: 'session-456' },
            prisma: {} as any,
            user: {
                id: 'user-123',
                clerkId: 'clerk-123',
                platformRoles: 'USER' as const,
            },
            requestId: 'req-789',
        };
    });

    describe('createMiddleware', () => {
        it('should pass through successful operations', async () => {
            const middlewareFn = middleware.createMiddleware();
            const mockNext = vi.fn().mockResolvedValue('success');

            const result = await middlewareFn({ next: mockNext, ctx: mockContext });

            expect(result).toBe('success');
            expect(mockNext).toHaveBeenCalledOnce();
            expect(mockSecurityAuditor.logSecurityViolation).not.toHaveBeenCalled();
        });

        it('should handle SecurityError and convert to TRPCError', async () => {
            const middlewareFn = middleware.createMiddleware();
            const securityError = SecurityErrorMapper.insufficientPermissions(
                'Access denied',
                { requiredRole: 'ADMIN', currentRole: 'USER' }
            );
            const mockNext = vi.fn().mockRejectedValue(securityError);

            await expect(middlewareFn({ next: mockNext, ctx: mockContext }))
                .rejects.toThrow(TRPCError);

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 'user-123',
                    action: 'ACCESS_DENIED',
                    result: 'DENIED',
                    reason: 'Access denied',
                    severity: 'MEDIUM',
                })
            );
        });

        it('should handle TRPCError with security implications', async () => {
            const middlewareFn = middleware.createMiddleware();
            const trpcError = new TRPCError({
                code: 'FORBIDDEN',
                message: 'Access forbidden',
            });
            const mockNext = vi.fn().mockRejectedValue(trpcError);

            await expect(middlewareFn({ next: mockNext, ctx: mockContext }))
                .rejects.toThrow(TRPCError);

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 'user-123',
                    action: 'ACCESS_DENIED',
                    result: 'DENIED',
                    reason: 'Access forbidden',
                    severity: 'HIGH',
                })
            );
        });

        it('should pass through non-security TRPCErrors without logging', async () => {
            const middlewareFn = middleware.createMiddleware();
            const trpcError = new TRPCError({
                code: 'BAD_REQUEST',
                message: 'Invalid input',
            });
            const mockNext = vi.fn().mockRejectedValue(trpcError);

            await expect(middlewareFn({ next: mockNext, ctx: mockContext }))
                .rejects.toThrow(TRPCError);

            expect(mockSecurityAuditor.logSecurityViolation).not.toHaveBeenCalled();
        });

        it('should handle anonymous users in security violations', async () => {
            const middlewareFn = middleware.createMiddleware();
            const securityError = SecurityErrorMapper.authenticationRequired();
            const mockNext = vi.fn().mockRejectedValue(securityError);
            const anonymousContext = { ...mockContext, auth: { userId: null, sessionId: null } };

            await expect(middlewareFn({ next: mockNext, ctx: anonymousContext }))
                .rejects.toThrow(TRPCError);

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 'anonymous',
                    action: 'ACCESS_DENIED',
                    result: 'DENIED',
                    severity: 'MEDIUM',
                })
            );
        });

        it('should handle audit logging failures gracefully', async () => {
            const middlewareFn = middleware.createMiddleware();
            const securityError = SecurityErrorMapper.insufficientPermissions();
            const mockNext = vi.fn().mockRejectedValue(securityError);

            // Mock audit logging to fail
            mockSecurityAuditor.logSecurityViolation.mockRejectedValue(new Error('Audit failed'));

            // Should still throw the original security error, not the audit error
            await expect(middlewareFn({ next: mockNext, ctx: mockContext }))
                .rejects.toThrow(TRPCError);

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalled();
        });
    });

    describe('severity mapping', () => {
        it('should map SecurityErrorCode to correct severity levels', async () => {
            const middlewareFn = middleware.createMiddleware();

            const testCases = [
                { error: SecurityErrorMapper.authenticationRequired(), expectedSeverity: 'MEDIUM' },
                { error: SecurityErrorMapper.insufficientPermissions(), expectedSeverity: 'MEDIUM' },
                { error: SecurityErrorMapper.gymAccessDenied('gym-123'), expectedSeverity: 'HIGH' },
                { error: SecurityErrorMapper.resourceAccessDenied('resource-456'), expectedSeverity: 'HIGH' },
                { error: SecurityErrorMapper.accountSuspended(), expectedSeverity: 'CRITICAL' },
            ];

            for (const testCase of testCases) {
                vi.clearAllMocks();
                const mockNext = vi.fn().mockRejectedValue(testCase.error);

                await expect(middlewareFn({ next: mockNext, ctx: mockContext }))
                    .rejects.toThrow(TRPCError);

                expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalledWith(
                    expect.objectContaining({
                        severity: testCase.expectedSeverity,
                    })
                );
            }
        });
    });
});

describe('createSecurityAwareErrorFormatter', () => {
    it('should format SecurityError with detailed information', () => {
        const formatter = createSecurityAwareErrorFormatter(mockSecurityAuditor);
        const securityError = SecurityErrorMapper.gymAccessDenied(
            'gym-123',
            'Access denied to gym',
            { requiredRole: 'MEMBER', currentRole: 'GUEST' }
        );
        const trpcError = securityError.toTRPCError();

        const mockShape = {
            data: { code: 'FORBIDDEN' },
            message: 'Access denied to gym',
        };

        const result = formatter({
            shape: mockShape,
            error: trpcError,
            ctx: mockContext,
        });

        expect(result.data.securityError).toEqual({
            code: SecurityErrorCode.GYM_ACCESS_DENIED,
            message: 'Access denied to gym',
            requiredRole: 'MEMBER',
            currentRole: 'GUEST',
            gymContext: 'gym-123',
            resourceContext: undefined,
            requiredPermissions: undefined,
            currentPermissions: undefined,
        });
        expect(result.data.requestId).toBe('req-789');
    });

    it('should return original shape for non-security errors', () => {
        const formatter = createSecurityAwareErrorFormatter(mockSecurityAuditor);
        const regularError = new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Invalid input',
        });

        const mockShape = {
            data: { code: 'BAD_REQUEST' },
            message: 'Invalid input',
        };

        const result = formatter({
            shape: mockShape,
            error: regularError,
            ctx: mockContext,
        });

        expect(result).toBe(mockShape);
    });
});

describe('getSecurityErrorHttpStatus', () => {
    it('should return correct HTTP status codes for security errors', () => {
        const testCases = [
            { error: SecurityErrorMapper.authenticationRequired(), expectedStatus: 401 },
            { error: SecurityErrorMapper.insufficientPermissions(), expectedStatus: 403 },
            { error: SecurityErrorMapper.invalidRole(), expectedStatus: 403 },
            { error: SecurityErrorMapper.gymAccessDenied('gym-123'), expectedStatus: 403 },
            { error: SecurityErrorMapper.resourceAccessDenied('resource-456'), expectedStatus: 403 },
            { error: SecurityErrorMapper.roleExpired(), expectedStatus: 403 },
            { error: SecurityErrorMapper.accountSuspended(), expectedStatus: 403 },
        ];

        for (const testCase of testCases) {
            const status = getSecurityErrorHttpStatus(testCase.error);
            expect(status).toBe(testCase.expectedStatus);
        }
    });
});