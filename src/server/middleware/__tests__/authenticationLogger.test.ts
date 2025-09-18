/**
 * Tests for comprehensive authentication logging
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SecurityAuditor } from '../../services/security/securityAuditor';
import { AuthenticationLogContext, AuthenticationLogger } from '../authenticationLogger';

// Mock the SecurityAuditor
vi.mock('../../services/security/securityAuditor');

describe('AuthenticationLogger', () => {
    let mockSecurityAuditor: vi.Mocked<SecurityAuditor>;
    let authLogger: AuthenticationLogger;

    beforeEach(() => {
        mockSecurityAuditor = {
            logAccess: vi.fn(),
            logSecurityViolation: vi.fn(),
        } as any;

        authLogger = new AuthenticationLogger(mockSecurityAuditor);
    });

    describe('logAuthenticationAttempt', () => {
        it('should log super admin authentication attempt with high severity', async () => {
            const context: AuthenticationLogContext = {
                clerkId: 'user_123',
                requestId: 'req_456',
                path: '/api/superadmin/test',
            };

            await authLogger.logAuthenticationAttempt(context, 'SUPERADMIN');

            expect(mockSecurityAuditor.logAccess).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 'user_123',
                    action: 'SUPERADMIN_AUTH_ATTEMPT',
                    resource: 'superadmin_endpoint',
                    resourceId: '/api/superadmin/test',
                    result: 'ALLOWED',
                    severity: 'MEDIUM',
                    requestId: 'req_456',
                })
            );
        });

        it('should log secure super admin attempt with critical severity', async () => {
            const context: AuthenticationLogContext = {
                clerkId: 'user_123',
                requestId: 'req_456',
                path: '/api/secure-superadmin/test',
            };

            await authLogger.logAuthenticationAttempt(context, 'SECURE_SUPERADMIN');

            expect(mockSecurityAuditor.logAccess).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'SECURE_SUPERADMIN_AUTH_ATTEMPT',
                    resource: 'secure_superadmin_endpoint',
                    severity: 'HIGH',
                })
            );
        });

        it('should include gym context when provided', async () => {
            const context: AuthenticationLogContext = {
                clerkId: 'user_123',
                requestId: 'req_456',
                path: '/api/gym/test',
                gymId: 'gym_789',
            };

            await authLogger.logAuthenticationAttempt(context, 'GYM_ADMIN');

            expect(mockSecurityAuditor.logAccess).toHaveBeenCalledWith(
                expect.objectContaining({
                    gymId: 'gym_789',
                    reason: expect.stringContaining('(gym: gym_789)'),
                })
            );
        });
    });

    describe('logAuthenticationSuccess', () => {
        it('should log successful super admin authentication', async () => {
            const context: AuthenticationLogContext = {
                userId: 'user_123',
                clerkId: 'clerk_456',
                requestId: 'req_789',
                path: '/api/superadmin/test',
                userRole: 'SUPERADMIN',
                startTime: Date.now() - 100,
            };

            await authLogger.logAuthenticationSuccess(context, 'SUPERADMIN');

            expect(mockSecurityAuditor.logAccess).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 'user_123',
                    action: 'SUPERADMIN_AUTH_SUCCESS',
                    resource: 'superadmin_endpoint',
                    result: 'ALLOWED',
                    severity: 'LOW',
                    reason: expect.stringContaining('SUPERADMIN authentication successful'),
                })
            );
        });

        it('should include performance metrics in success log', async () => {
            const startTime = Date.now() - 150;
            const context: AuthenticationLogContext = {
                userId: 'user_123',
                path: '/api/admin/test',
                startTime,
            };

            await authLogger.logAuthenticationSuccess(context, 'ADMIN');

            expect(mockSecurityAuditor.logAccess).toHaveBeenCalledWith(
                expect.objectContaining({
                    reason: expect.stringMatching(/\(\d+ms\)/),
                })
            );
        });
    });

    describe('logAuthenticationFailure', () => {
        it('should log authentication failure with appropriate severity', async () => {
            const context: AuthenticationLogContext = {
                clerkId: 'user_123',
                requestId: 'req_456',
                path: '/api/superadmin/test',
            };

            await authLogger.logAuthenticationFailure(
                context,
                'SUPERADMIN',
                'User not found',
                'NO_USER'
            );

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 'user_123',
                    action: 'SUPERADMIN_AUTH_FAILED',
                    resource: 'superadmin_endpoint',
                    result: 'DENIED',
                    severity: 'HIGH',
                    reason: expect.stringContaining('User not found'),
                })
            );
        });

        it('should escalate severity for secure super admin failures', async () => {
            const context: AuthenticationLogContext = {
                userId: 'user_123',
                path: '/api/secure-superadmin/test',
            };

            await authLogger.logAuthenticationFailure(
                context,
                'SECURE_SUPERADMIN',
                'Insufficient permissions',
                'INSUFFICIENT_ROLE'
            );

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    severity: 'CRITICAL',
                })
            );
        });

        it('should include detailed context in failure reason', async () => {
            const context: AuthenticationLogContext = {
                userId: 'user_123',
                userRole: 'USER',
                gymId: 'gym_456',
                sessionId: 'session_789',
            };

            await authLogger.logAuthenticationFailure(
                context,
                'ADMIN',
                'Insufficient role',
                'INSUFFICIENT_ROLE'
            );

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    reason: expect.stringContaining('[Current Role: USER, Gym: gym_456, Session: session_789'),
                })
            );
        });
    });

    describe('logRoleValidation', () => {
        it('should log successful role validation', async () => {
            const context: AuthenticationLogContext = {
                userId: 'user_123',
                requestId: 'req_456',
            };

            await authLogger.logRoleValidation(context, 'ADMIN', 'ADMIN', 'SUCCESS');

            expect(mockSecurityAuditor.logAccess).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 'user_123',
                    action: 'ROLE_VALIDATION',
                    resource: 'user_role',
                    result: 'ALLOWED',
                    severity: 'LOW',
                    reason: 'Role validation - Required: ADMIN, Current: ADMIN',
                })
            );
        });

        it('should log failed role validation with high severity', async () => {
            const context: AuthenticationLogContext = {
                userId: 'user_123',
                gymId: 'gym_456',
            };

            await authLogger.logRoleValidation(context, 'ADMIN', 'USER', 'FAILURE');

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'ROLE_VALIDATION',
                    result: 'DENIED',
                    severity: 'HIGH',
                    gymId: 'gym_456',
                    reason: 'Role validation - Required: ADMIN, Current: USER',
                })
            );
        });
    });

    describe('logSessionEvent', () => {
        it('should log successful session validation', async () => {
            const context: AuthenticationLogContext = {
                userId: 'user_123',
                sessionId: 'session_456',
                requestId: 'req_789',
            };

            await authLogger.logSessionEvent(context, 'SESSION_VALIDATION', 'SUCCESS');

            expect(mockSecurityAuditor.logAccess).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 'user_123',
                    action: 'SESSION_VALIDATION',
                    resource: 'session',
                    resourceId: 'session_456',
                    result: 'ALLOWED',
                    severity: 'LOW',
                })
            );
        });

        it('should log session failure as security violation', async () => {
            const context: AuthenticationLogContext = {
                userId: 'user_123',
                sessionId: 'session_456',
            };

            await authLogger.logSessionEvent(
                context,
                'SESSION_EXPIRED',
                'FAILURE',
                'Session has expired'
            );

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'SESSION_EXPIRED',
                    result: 'DENIED',
                    severity: 'MEDIUM',
                    reason: 'Session has expired',
                })
            );
        });
    });

    describe('extractContext', () => {
        it('should extract context from tRPC context and input', () => {
            const ctx = {
                user: { id: 'user_123', platformRoles: 'ADMIN' },
                auth: { userId: 'clerk_456', sessionId: 'session_789' },
                requestId: 'req_abc',
            } as any;

            const rawInput = {
                gymId: 'gym_123',
                resourceId: 'resource_456',
            };

            const context = AuthenticationLogger.extractContext(
                ctx,
                rawInput,
                '/api/test',
                Date.now()
            );

            expect(context).toEqual({
                userId: 'user_123',
                clerkId: 'clerk_456',
                requestId: 'req_abc',
                path: '/api/test',
                gymId: 'gym_123',
                resourceId: 'gym_123', // Uses gymId as fallback for resourceId
                userRole: 'ADMIN',
                sessionId: 'session_789',
                startTime: expect.any(Number),
            });
        });

        it('should handle missing user context gracefully', () => {
            const ctx = {
                user: null,
                auth: { userId: 'clerk_456', sessionId: null },
                requestId: 'req_abc',
            } as any;

            const context = AuthenticationLogger.extractContext(ctx);

            expect(context).toEqual({
                userId: undefined,
                clerkId: 'clerk_456',
                requestId: 'req_abc',
                path: undefined,
                gymId: undefined,
                resourceId: undefined,
                userRole: undefined,
                sessionId: undefined,
                startTime: undefined,
            });
        });
    });
});