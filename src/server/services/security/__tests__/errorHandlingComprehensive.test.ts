import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SecurityError, SecurityErrorCode } from '../securityError';

describe('Security Error Handling - Comprehensive Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('SecurityError Class', () => {
        it('should create SecurityError with all properties', () => {
            const error = new SecurityError(
                SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                'Test error message',
                {
                    requiredRole: 'ADMIN',
                    currentRole: 'USER',
                    requiredPermissions: ['read.data', 'write.data'],
                    currentPermissions: ['read.data'],
                    gymId: 'gym-123',
                    resourceId: 'resource-456'
                }
            );

            expect(error.code).toBe(SecurityErrorCode.INSUFFICIENT_PERMISSIONS);
            expect(error.message).toBe('Test error message');
            expect(error.requiredRole).toBe('ADMIN');
            expect(error.currentRole).toBe('USER');
            expect(error.requiredPermissions).toEqual(['read.data', 'write.data']);
            expect(error.currentPermissions).toEqual(['read.data']);
            expect(error.gymId).toBe('gym-123');
            expect(error.resourceId).toBe('resource-456');
        });

        it('should create SecurityError with minimal properties', () => {
            const error = new SecurityError(
                SecurityErrorCode.AUTHENTICATION_REQUIRED,
                'Authentication required'
            );

            expect(error.code).toBe(SecurityErrorCode.AUTHENTICATION_REQUIRED);
            expect(error.message).toBe('Authentication required');
            expect(error.requiredRole).toBeUndefined();
            expect(error.currentRole).toBeUndefined();
        });

        it('should convert to standardized response format', () => {
            const error = new SecurityError(
                SecurityErrorCode.GYM_ACCESS_DENIED,
                'Gym access denied',
                {
                    requiredRole: 'MEMBER',
                    gymId: 'gym-123'
                }
            );

            const response = error.toResponse('request-123');

            expect(response).toEqual({
                error: {
                    code: SecurityErrorCode.GYM_ACCESS_DENIED,
                    message: 'Gym access denied',
                    details: {
                        requiredRole: 'MEMBER',
                        requiredPermissions: undefined,
                        currentRole: undefined,
                        currentPermissions: undefined,
                        gymContext: 'gym-123',
                        resourceContext: undefined,
                    },
                    timestamp: expect.any(String),
                    requestId: 'request-123',
                },
            });
        });

        it('should convert to tRPC error with correct codes', () => {
            const testCases = [
                {
                    securityCode: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    expectedTRPCCode: 'UNAUTHORIZED'
                },
                {
                    securityCode: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    expectedTRPCCode: 'FORBIDDEN'
                },
                {
                    securityCode: SecurityErrorCode.INVALID_ROLE,
                    expectedTRPCCode: 'FORBIDDEN'
                },
                {
                    securityCode: SecurityErrorCode.GYM_ACCESS_DENIED,
                    expectedTRPCCode: 'FORBIDDEN'
                },
                {
                    securityCode: SecurityErrorCode.RESOURCE_ACCESS_DENIED,
                    expectedTRPCCode: 'FORBIDDEN'
                },
            ];

            testCases.forEach(({ securityCode, expectedTRPCCode }) => {
                const error = new SecurityError(securityCode, 'Test message');
                const trpcError = error.toTRPCError();

                expect(trpcError.code).toBe(expectedTRPCCode);
                expect(trpcError.message).toBe('Test message');
                expect(trpcError.cause).toBe(error);
            });
        });
    }); d
    escribe('SecurityErrorMapper', () => {
        it('should create authentication required error', () => {
            const error = SecurityErrorMapper.authenticationRequired();

            expect(error.code).toBe(SecurityErrorCode.AUTHENTICATION_REQUIRED);
            expect(error.message).toBe('Authentication is required to access this resource');
        });

        it('should create authentication required error with custom message', () => {
            const customMessage = 'Custom auth message';
            const error = SecurityErrorMapper.authenticationRequired(customMessage);

            expect(error.code).toBe(SecurityErrorCode.AUTHENTICATION_REQUIRED);
            expect(error.message).toBe(customMessage);
        });

        it('should create insufficient permissions error', () => {
            const error = SecurityErrorMapper.insufficientPermissions(
                'Custom insufficient permissions message',
                {
                    requiredRole: 'ADMIN',
                    currentRole: 'USER',
                    requiredPermissions: ['admin.access'],
                    currentPermissions: ['user.access']
                }
            );

            expect(error.code).toBe(SecurityErrorCode.INSUFFICIENT_PERMISSIONS);
            expect(error.message).toBe('Custom insufficient permissions message');
            expect(error.requiredRole).toBe('ADMIN');
            expect(error.currentRole).toBe('USER');
            expect(error.requiredPermissions).toEqual(['admin.access']);
            expect(error.currentPermissions).toEqual(['user.access']);
        });

        it('should create invalid role error', () => {
            const error = SecurityErrorMapper.invalidRole(
                'Invalid role message',
                {
                    requiredRole: 'STAFF',
                    currentRole: 'MEMBER'
                }
            );

            expect(error.code).toBe(SecurityErrorCode.INVALID_ROLE);
            expect(error.message).toBe('Invalid role message');
            expect(error.requiredRole).toBe('STAFF');
            expect(error.currentRole).toBe('MEMBER');
        });

        it('should create gym access denied error', () => {
            const error = SecurityErrorMapper.gymAccessDenied(
                'gym-123',
                'Gym access denied message',
                {
                    requiredRole: 'MEMBER',
                    currentRole: 'NONE'
                }
            );

            expect(error.code).toBe(SecurityErrorCode.GYM_ACCESS_DENIED);
            expect(error.message).toBe('Gym access denied message');
            expect(error.gymId).toBe('gym-123');
            expect(error.requiredRole).toBe('MEMBER');
            expect(error.currentRole).toBe('NONE');
        });

        it('should create resource access denied error', () => {
            const error = SecurityErrorMapper.resourceAccessDenied(
                'resource-456',
                'Resource access denied message',
                {
                    requiredPermissions: ['resource.read'],
                    currentPermissions: [],
                    gymId: 'gym-123'
                }
            );

            expect(error.code).toBe(SecurityErrorCode.RESOURCE_ACCESS_DENIED);
            expect(error.message).toBe('Resource access denied message');
            expect(error.resourceId).toBe('resource-456');
            expect(error.requiredPermissions).toEqual(['resource.read']);
            expect(error.currentPermissions).toEqual([]);
            expect(error.gymId).toBe('gym-123');
        });

        it('should create role expired error', () => {
            const error = SecurityErrorMapper.roleExpired(
                'Role expired message',
                {
                    gymId: 'gym-123',
                    currentRole: 'MEMBER'
                }
            );

            expect(error.code).toBe(SecurityErrorCode.ROLE_EXPIRED);
            expect(error.message).toBe('Role expired message');
            expect(error.gymId).toBe('gym-123');
            expect(error.currentRole).toBe('MEMBER');
        });

        it('should create account suspended error', () => {
            const error = SecurityErrorMapper.accountSuspended(
                'Account suspended message',
                {
                    gymId: 'gym-123'
                }
            );

            expect(error.code).toBe(SecurityErrorCode.ACCOUNT_SUSPENDED);
            expect(error.message).toBe('Account suspended message');
            expect(error.gymId).toBe('gym-123');
        });

        it('should create error from validation result', () => {
            const validationResult = {
                allowed: false as const,
                reason: 'Validation failed',
                requiredRole: 'ADMIN',
                requiredPermissions: ['admin.access']
            };

            const error = SecurityErrorMapper.fromValidationResult(
                validationResult,
                {
                    currentRole: 'USER',
                    currentPermissions: ['user.access'],
                    gymId: 'gym-123',
                    resourceId: 'resource-456'
                }
            );

            expect(error.code).toBe(SecurityErrorCode.INVALID_ROLE);
            expect(error.message).toBe('Validation failed');
            expect(error.requiredRole).toBe('ADMIN');
            expect(error.currentRole).toBe('USER');
            expect(error.gymId).toBe('gym-123');
            expect(error.resourceId).toBe('resource-456');
        });

        it('should determine correct error code from validation result context', () => {
            // Test authentication required (no current role)
            const authError = SecurityErrorMapper.fromValidationResult(
                { allowed: false, requiredRole: 'ADMIN' },
                {}
            );
            expect(authError.code).toBe(SecurityErrorCode.AUTHENTICATION_REQUIRED);

            // Test gym access denied (gym context)
            const gymError = SecurityErrorMapper.fromValidationResult(
                { allowed: false, reason: 'No gym access' },
                { gymId: 'gym-123' }
            );
            expect(gymError.code).toBe(SecurityErrorCode.GYM_ACCESS_DENIED);

            // Test resource access denied (resource context)
            const resourceError = SecurityErrorMapper.fromValidationResult(
                { allowed: false, reason: 'No resource access' },
                { resourceId: 'resource-456' }
            );
            expect(resourceError.code).toBe(SecurityErrorCode.RESOURCE_ACCESS_DENIED);

            // Test invalid role (has both required and current role)
            const roleError = SecurityErrorMapper.fromValidationResult(
                { allowed: false, requiredRole: 'ADMIN' },
                { currentRole: 'USER' }
            );
            expect(roleError.code).toBe(SecurityErrorCode.INVALID_ROLE);
        });
    });

    describe('Error Code Mappings', () => {
        it('should map security error codes to correct HTTP status codes', () => {
            const testCases = [
                { code: SecurityErrorCode.AUTHENTICATION_REQUIRED, expectedStatus: 401 },
                { code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS, expectedStatus: 403 },
                { code: SecurityErrorCode.INVALID_ROLE, expectedStatus: 403 },
                { code: SecurityErrorCode.GYM_ACCESS_DENIED, expectedStatus: 403 },
                { code: SecurityErrorCode.RESOURCE_ACCESS_DENIED, expectedStatus: 403 },
                { code: SecurityErrorCode.ROLE_EXPIRED, expectedStatus: 403 },
                { code: SecurityErrorCode.ACCOUNT_SUSPENDED, expectedStatus: 403 },
            ];

            testCases.forEach(({ code, expectedStatus }) => {
                const error = new SecurityError(code, 'Test message');
                const trpcError = error.toTRPCError();

                // Verify the tRPC error code maps to correct HTTP status
                if (expectedStatus === 401) {
                    expect(trpcError.code).toBe('UNAUTHORIZED');
                } else if (expectedStatus === 403) {
                    expect(trpcError.code).toBe('FORBIDDEN');
                } else {
                    expect(trpcError.code).toBe('INTERNAL_SERVER_ERROR');
                }
            });
        });
    });

    describe('Edge Cases and Error Scenarios', () => {
        it('should handle empty error messages', () => {
            const error = new SecurityError(SecurityErrorCode.INSUFFICIENT_PERMISSIONS, '');
            expect(error.message).toBe('');
        });

        it('should handle very long error messages', () => {
            const longMessage = 'a'.repeat(10000);
            const error = new SecurityError(SecurityErrorCode.INSUFFICIENT_PERMISSIONS, longMessage);
            expect(error.message).toBe(longMessage);
        });

        it('should handle special characters in error messages', () => {
            const specialMessage = 'Error with special chars: !@#$%^&*()_+{}|:"<>?[]\\;\',./ 中文 🚀';
            const error = new SecurityError(SecurityErrorCode.INSUFFICIENT_PERMISSIONS, specialMessage);
            expect(error.message).toBe(specialMessage);
        });

        it('should handle null/undefined values in options', () => {
            const error = new SecurityError(
                SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                'Test message',
                {
                    requiredRole: undefined,
                    currentRole: null as any,
                    requiredPermissions: undefined,
                    currentPermissions: null as any,
                    gymId: undefined,
                    resourceId: null as any
                }
            );

            expect(error.requiredRole).toBeUndefined();
            expect(error.currentRole).toBeNull();
            expect(error.requiredPermissions).toBeUndefined();
            expect(error.currentPermissions).toBeNull();
            expect(error.gymId).toBeUndefined();
            expect(error.resourceId).toBeNull();
        });

        it('should handle empty arrays in permissions', () => {
            const error = new SecurityError(
                SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                'Test message',
                {
                    requiredPermissions: [],
                    currentPermissions: []
                }
            );

            expect(error.requiredPermissions).toEqual([]);
            expect(error.currentPermissions).toEqual([]);
        });

        it('should maintain proper error inheritance', () => {
            const error = new SecurityError(SecurityErrorCode.INSUFFICIENT_PERMISSIONS, 'Test message');

            expect(error).toBeInstanceOf(Error);
            expect(error).toBeInstanceOf(SecurityError);
            expect(error.name).toBe('SecurityError');
            expect(error.stack).toBeDefined();
        });

        it('should handle error serialization', () => {
            const error = new SecurityError(
                SecurityErrorCode.GYM_ACCESS_DENIED,
                'Gym access denied',
                {
                    requiredRole: 'MEMBER',
                    gymId: 'gym-123'
                }
            );

            const serialized = JSON.stringify(error);
            const parsed = JSON.parse(serialized);

            expect(parsed.message).toBe('Gym access denied');
            expect(parsed.code).toBe(SecurityErrorCode.GYM_ACCESS_DENIED);
        });
    });
});