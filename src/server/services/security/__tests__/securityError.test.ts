import { TRPCError } from '@trpc/server';
import { describe, expect, it } from 'vitest';
import { SecurityErrorCode } from '../../../types/permission';
import { SecurityError, SecurityErrorMapper, createSecurityErrorResponse, isSecurityError } from '../securityError';

describe('SecurityError', () => {
    describe('constructor', () => {
        it('should create a SecurityError with basic properties', () => {
            const error = new SecurityError(
                SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                'Test error message'
            );

            expect(error.code).toBe(SecurityErrorCode.INSUFFICIENT_PERMISSIONS);
            expect(error.message).toBe('Test error message');
            expect(error.name).toBe('SecurityError');
            expect(error instanceof Error).toBe(true);
        });

        it('should create a SecurityError with all optional properties', () => {
            const options = {
                requiredRole: 'ADMIN',
                requiredPermissions: ['read:users', 'write:users'],
                currentRole: 'USER',
                currentPermissions: ['read:profile'],
                gymId: 'gym-123',
                resourceId: 'resource-456'
            };

            const error = new SecurityError(
                SecurityErrorCode.GYM_ACCESS_DENIED,
                'Access denied',
                options
            );

            expect(error.requiredRole).toBe(options.requiredRole);
            expect(error.requiredPermissions).toEqual(options.requiredPermissions);
            expect(error.currentRole).toBe(options.currentRole);
            expect(error.currentPermissions).toEqual(options.currentPermissions);
            expect(error.gymId).toBe(options.gymId);
            expect(error.resourceId).toBe(options.resourceId);
        });
    });

    describe('toResponse', () => {
        it('should convert SecurityError to standardized response format', () => {
            const error = new SecurityError(
                SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                'Access denied',
                {
                    requiredRole: 'ADMIN',
                    currentRole: 'USER',
                    gymId: 'gym-123'
                }
            );

            const requestId = 'req-123';
            const response = error.toResponse(requestId);

            expect(response.error.code).toBe(SecurityErrorCode.INSUFFICIENT_PERMISSIONS);
            expect(response.error.message).toBe('Access denied');
            expect(response.error.details.requiredRole).toBe('ADMIN');
            expect(response.error.details.currentRole).toBe('USER');
            expect(response.error.details.gymContext).toBe('gym-123');
            expect(response.error.requestId).toBe(requestId);
            expect(response.error.timestamp).toBeDefined();
        });
    });

    describe('toTRPCError', () => {
        it('should convert SecurityError to TRPCError with correct code', () => {
            const error = new SecurityError(
                SecurityErrorCode.AUTHENTICATION_REQUIRED,
                'Authentication required'
            );

            const trpcError = error.toTRPCError();

            expect(trpcError).toBeInstanceOf(TRPCError);
            expect(trpcError.code).toBe('UNAUTHORIZED');
            expect(trpcError.message).toBe('Authentication required');
            expect(trpcError.cause).toBe(error);
        });

        it('should map forbidden errors correctly', () => {
            const error = new SecurityError(
                SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                'Insufficient permissions'
            );

            const trpcError = error.toTRPCError();

            expect(trpcError.code).toBe('FORBIDDEN');
        });
    });
});

describe('SecurityErrorMapper', () => {
    describe('authenticationRequired', () => {
        it('should create authentication required error with default message', () => {
            const error = SecurityErrorMapper.authenticationRequired();

            expect(error.code).toBe(SecurityErrorCode.AUTHENTICATION_REQUIRED);
            expect(error.message).toBe('Authentication is required to access this resource');
        });

        it('should create authentication required error with custom message', () => {
            const customMessage = 'Please log in';
            const error = SecurityErrorMapper.authenticationRequired(customMessage);

            expect(error.message).toBe(customMessage);
        });
    });

    describe('insufficientPermissions', () => {
        it('should create insufficient permissions error', () => {
            const error = SecurityErrorMapper.insufficientPermissions(
                'Not enough permissions',
                {
                    requiredRole: 'ADMIN',
                    currentRole: 'USER'
                }
            );

            expect(error.code).toBe(SecurityErrorCode.INSUFFICIENT_PERMISSIONS);
            expect(error.message).toBe('Not enough permissions');
            expect(error.requiredRole).toBe('ADMIN');
            expect(error.currentRole).toBe('USER');
        });
    });

    describe('gymAccessDenied', () => {
        it('should create gym access denied error', () => {
            const gymId = 'gym-123';
            const error = SecurityErrorMapper.gymAccessDenied(
                gymId,
                'Cannot access gym',
                { requiredRole: 'MEMBER' }
            );

            expect(error.code).toBe(SecurityErrorCode.GYM_ACCESS_DENIED);
            expect(error.message).toBe('Cannot access gym');
            expect(error.gymId).toBe(gymId);
            expect(error.requiredRole).toBe('MEMBER');
        });
    });

    describe('resourceAccessDenied', () => {
        it('should create resource access denied error', () => {
            const resourceId = 'resource-456';
            const error = SecurityErrorMapper.resourceAccessDenied(
                resourceId,
                'Cannot access resource',
                {
                    requiredPermissions: ['read:resource'],
                    gymId: 'gym-123'
                }
            );

            expect(error.code).toBe(SecurityErrorCode.RESOURCE_ACCESS_DENIED);
            expect(error.message).toBe('Cannot access resource');
            expect(error.resourceId).toBe(resourceId);
            expect(error.requiredPermissions).toEqual(['read:resource']);
            expect(error.gymId).toBe('gym-123');
        });
    });

    describe('fromValidationResult', () => {
        it('should create error from validation result with authentication required', () => {
            const result = {
                allowed: false as const,
                reason: 'User not authenticated',
                requiredRole: 'USER'
            };

            const error = SecurityErrorMapper.fromValidationResult(result);

            expect(error.code).toBe(SecurityErrorCode.AUTHENTICATION_REQUIRED);
            expect(error.message).toBe('User not authenticated');
            expect(error.requiredRole).toBe('USER');
        });

        it('should create error from validation result with invalid role', () => {
            const result = {
                allowed: false as const,
                reason: 'Invalid role',
                requiredRole: 'ADMIN'
            };

            const error = SecurityErrorMapper.fromValidationResult(result, {
                currentRole: 'USER'
            });

            expect(error.code).toBe(SecurityErrorCode.INVALID_ROLE);
            expect(error.message).toBe('Invalid role');
            expect(error.requiredRole).toBe('ADMIN');
            expect(error.currentRole).toBe('USER');
        });

        it('should create gym access denied error when gymId is provided', () => {
            const result = {
                allowed: false as const,
                reason: 'No gym access'
            };

            const error = SecurityErrorMapper.fromValidationResult(result, {
                gymId: 'gym-123',
                currentRole: 'USER'
            });

            expect(error.code).toBe(SecurityErrorCode.GYM_ACCESS_DENIED);
            expect(error.gymId).toBe('gym-123');
        });

        it('should create resource access denied error when resourceId is provided', () => {
            const result = {
                allowed: false as const,
                reason: 'No resource access'
            };

            const error = SecurityErrorMapper.fromValidationResult(result, {
                resourceId: 'resource-456',
                currentRole: 'USER'
            });

            expect(error.code).toBe(SecurityErrorCode.RESOURCE_ACCESS_DENIED);
            expect(error.resourceId).toBe('resource-456');
        });
    });
});

describe('isSecurityError', () => {
    it('should return true for SecurityError instances', () => {
        const error = new SecurityError(SecurityErrorCode.INSUFFICIENT_PERMISSIONS, 'Test');
        expect(isSecurityError(error)).toBe(true);
    });

    it('should return false for regular Error instances', () => {
        const error = new Error('Regular error');
        expect(isSecurityError(error)).toBe(false);
    });

    it('should return false for non-error values', () => {
        expect(isSecurityError('string')).toBe(false);
        expect(isSecurityError(null)).toBe(false);
        expect(isSecurityError(undefined)).toBe(false);
        expect(isSecurityError({})).toBe(false);
    });
});

describe('createSecurityErrorResponse', () => {
    it('should create standardized security error response', () => {
        const error = new SecurityError(
            SecurityErrorCode.GYM_ACCESS_DENIED,
            'Access denied',
            { gymId: 'gym-123' }
        );
        const requestId = 'req-456';

        const response = createSecurityErrorResponse(error, requestId);

        expect(response.error.code).toBe(SecurityErrorCode.GYM_ACCESS_DENIED);
        expect(response.error.message).toBe('Access denied');
        expect(response.error.details.gymContext).toBe('gym-123');
        expect(response.error.requestId).toBe(requestId);
        expect(response.error.timestamp).toBeDefined();
    });
});