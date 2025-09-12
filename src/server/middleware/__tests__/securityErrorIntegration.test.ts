import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SecurityErrorMapper } from '../../services/security/securityError';
import { withServiceErrorHandling } from '../../utils/errorHandling';

describe('Security Error Integration', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('withServiceErrorHandling', () => {
        it('should convert SecurityError to TRPCError', async () => {
            const securityError = SecurityErrorMapper.insufficientPermissions(
                'Access denied',
                { requiredRole: 'ADMIN', currentRole: 'USER' }
            );

            const operation = vi.fn().mockRejectedValue(securityError);

            await expect(
                withServiceErrorHandling(operation, {
                    operationName: 'test-operation',
                    userId: 'user-123',
                    requestId: 'req-456',
                })
            ).rejects.toThrow(TRPCError);

            expect(operation).toHaveBeenCalledOnce();
        });

        it('should preserve TRPCError instances', async () => {
            const trpcError = new TRPCError({
                code: 'BAD_REQUEST',
                message: 'Invalid input',
            });

            const operation = vi.fn().mockRejectedValue(trpcError);

            await expect(
                withServiceErrorHandling(operation, {
                    operationName: 'test-operation',
                    userId: 'user-123',
                    requestId: 'req-456',
                })
            ).rejects.toThrow(TRPCError);

            expect(operation).toHaveBeenCalledOnce();
        });

        it('should convert regular errors to TRPCError', async () => {
            const regularError = new Error('Something went wrong');

            const operation = vi.fn().mockRejectedValue(regularError);

            await expect(
                withServiceErrorHandling(operation, {
                    operationName: 'test-operation',
                    userId: 'user-123',
                    requestId: 'req-456',
                })
            ).rejects.toThrow(TRPCError);

            expect(operation).toHaveBeenCalledOnce();
        });

        it('should handle successful operations', async () => {
            const operation = vi.fn().mockResolvedValue('success');

            const result = await withServiceErrorHandling(operation, {
                operationName: 'test-operation',
                userId: 'user-123',
                requestId: 'req-456',
            });

            expect(result).toBe('success');
            expect(operation).toHaveBeenCalledOnce();
        });
    });

    describe('SecurityError conversion', () => {
        it('should convert authentication required error correctly', async () => {
            const securityError = SecurityErrorMapper.authenticationRequired();
            const operation = vi.fn().mockRejectedValue(securityError);

            try {
                await withServiceErrorHandling(operation, {
                    operationName: 'test-operation',
                });
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('UNAUTHORIZED');
            }
        });

        it('should convert insufficient permissions error correctly', async () => {
            const securityError = SecurityErrorMapper.insufficientPermissions();
            const operation = vi.fn().mockRejectedValue(securityError);

            try {
                await withServiceErrorHandling(operation, {
                    operationName: 'test-operation',
                });
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('FORBIDDEN');
            }
        });

        it('should convert gym access denied error correctly', async () => {
            const securityError = SecurityErrorMapper.gymAccessDenied('gym-123');
            const operation = vi.fn().mockRejectedValue(securityError);

            try {
                await withServiceErrorHandling(operation, {
                    operationName: 'test-operation',
                });
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('FORBIDDEN');
            }
        });
    });
});