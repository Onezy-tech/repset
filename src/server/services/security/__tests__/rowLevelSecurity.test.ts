/**
 * Tests for Row-Level Security (RLS) utilities
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma as db } from '../../../db';
import {
    RLSContextManager,
    checkUserGymAccess,
    checkUserGymRole,
    checkUserPlatformAdmin,
    clearCurrentUserForRLS,
    createRLSContextManager,
    getRLSEnabledTables,
    setCurrentUserForRLS,
    validateRLSEnabled,
    withRLSContext
} from '../rowLevelSecurity';

// Mock the database
vi.mock('../../../db', () => ({
    prisma: {
        $executeRaw: vi.fn(),
        $queryRaw: vi.fn(),
    }
}));

const mockDb = vi.mocked(db);

describe('Row-Level Security Utilities', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('setCurrentUserForRLS', () => {
        it('should set the current user ID in database session', async () => {
            const userId = 'user123';
            mockDb.$executeRaw.mockResolvedValue(undefined);

            await setCurrentUserForRLS(userId);

            expect(mockDb.$executeRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining("SELECT set_config('app.current_user_id'"),
                    userId,
                    expect.any(Boolean)
                ])
            );
        });

        it('should throw error if database operation fails', async () => {
            const userId = 'user123';
            mockDb.$executeRaw.mockRejectedValue(new Error('Database error'));

            await expect(setCurrentUserForRLS(userId)).rejects.toThrow(
                'Failed to configure database security context'
            );
        });
    });

    describe('clearCurrentUserForRLS', () => {
        it('should clear the current user ID from database session', async () => {
            mockDb.$executeRaw.mockResolvedValue(undefined);

            await clearCurrentUserForRLS();

            expect(mockDb.$executeRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining("SELECT set_config('app.current_user_id'"),
                    '',
                    expect.any(Boolean)
                ])
            );
        });

        it('should not throw error if database operation fails', async () => {
            mockDb.$executeRaw.mockRejectedValue(new Error('Database error'));

            // Should not throw
            await expect(clearCurrentUserForRLS()).resolves.toBeUndefined();
        });
    });

    describe('withRLSContext', () => {
        it('should execute operation with user context and clean up', async () => {
            const userId = 'user123';
            const expectedResult = { data: 'test' };
            const operation = vi.fn().mockResolvedValue(expectedResult);

            mockDb.$executeRaw.mockResolvedValue(undefined);

            const result = await withRLSContext(userId, operation);

            expect(result).toBe(expectedResult);
            expect(mockDb.$executeRaw).toHaveBeenCalledTimes(2); // Set and clear
            expect(operation).toHaveBeenCalledWith(mockDb);
        });

        it('should clean up even if operation throws', async () => {
            const userId = 'user123';
            const operation = vi.fn().mockRejectedValue(new Error('Operation failed'));

            mockDb.$executeRaw.mockResolvedValue(undefined);

            await expect(withRLSContext(userId, operation)).rejects.toThrow('Operation failed');

            expect(mockDb.$executeRaw).toHaveBeenCalledTimes(2); // Set and clear
        });
    });

    describe('validateRLSEnabled', () => {
        it('should return true if RLS is enabled for table', async () => {
            const tableName = 'Gym';
            mockDb.$queryRaw.mockResolvedValue([{ rowsecurity: true }]);

            const result = await validateRLSEnabled(tableName);

            expect(result).toBe(true);
            expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('SELECT rowsecurity'),
                    tableName
                ])
            );
        });

        it('should return false if RLS is not enabled for table', async () => {
            const tableName = 'Gym';
            mockDb.$queryRaw.mockResolvedValue([{ rowsecurity: false }]);

            const result = await validateRLSEnabled(tableName);

            expect(result).toBe(false);
        });

        it('should return false if query fails', async () => {
            const tableName = 'Gym';
            mockDb.$queryRaw.mockRejectedValue(new Error('Query failed'));

            const result = await validateRLSEnabled(tableName);

            expect(result).toBe(false);
        });
    });

    describe('getRLSEnabledTables', () => {
        it('should return list of tables with RLS enabled', async () => {
            const expectedTables = ['Gym', 'UserRole', 'GymPlan'];
            mockDb.$queryRaw.mockResolvedValue(
                expectedTables.map(tablename => ({ tablename }))
            );

            const result = await getRLSEnabledTables();

            expect(result).toEqual(expectedTables);
        });

        it('should return empty array if query fails', async () => {
            mockDb.$queryRaw.mockRejectedValue(new Error('Query failed'));

            const result = await getRLSEnabledTables();

            expect(result).toEqual([]);
        });
    });

    describe('checkUserGymAccess', () => {
        it('should return true if user has gym access', async () => {
            const userId = 'user123';
            const gymId = 'gym456';
            mockDb.$queryRaw.mockResolvedValue([{ has_access: true }]);

            const result = await checkUserGymAccess(userId, gymId);

            expect(result).toBe(true);
            expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('SELECT user_has_gym_access'),
                    userId,
                    gymId
                ])
            );
        });

        it('should return false if user does not have gym access', async () => {
            const userId = 'user123';
            const gymId = 'gym456';
            mockDb.$queryRaw.mockResolvedValue([{ has_access: false }]);

            const result = await checkUserGymAccess(userId, gymId);

            expect(result).toBe(false);
        });

        it('should return false if query fails', async () => {
            const userId = 'user123';
            const gymId = 'gym456';
            mockDb.$queryRaw.mockRejectedValue(new Error('Query failed'));

            const result = await checkUserGymAccess(userId, gymId);

            expect(result).toBe(false);
        });
    });

    describe('checkUserGymRole', () => {
        it('should return true if user has required gym role', async () => {
            const userId = 'user123';
            const gymId = 'gym456';
            const role = 'ADMIN';
            mockDb.$queryRaw.mockResolvedValue([{ has_role: true }]);

            const result = await checkUserGymRole(userId, gymId, role);

            expect(result).toBe(true);
            expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('SELECT user_has_gym_role'),
                    userId,
                    gymId,
                    role
                ])
            );
        });

        it('should return false if user does not have required gym role', async () => {
            const userId = 'user123';
            const gymId = 'gym456';
            const role = 'ADMIN';
            mockDb.$queryRaw.mockResolvedValue([{ has_role: false }]);

            const result = await checkUserGymRole(userId, gymId, role);

            expect(result).toBe(false);
        });
    });

    describe('checkUserPlatformAdmin', () => {
        it('should return true if user is platform admin', async () => {
            const userId = 'user123';
            mockDb.$queryRaw.mockResolvedValue([{ is_admin: true }]);

            const result = await checkUserPlatformAdmin(userId);

            expect(result).toBe(true);
            expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('SELECT user_is_platform_admin'),
                    userId
                ])
            );
        });

        it('should return false if user is not platform admin', async () => {
            const userId = 'user123';
            mockDb.$queryRaw.mockResolvedValue([{ is_admin: false }]);

            const result = await checkUserPlatformAdmin(userId);

            expect(result).toBe(false);
        });
    });

    describe('RLSContextManager', () => {
        let contextManager: RLSContextManager;

        beforeEach(() => {
            contextManager = createRLSContextManager(mockDb);
        });

        describe('setUser', () => {
            it('should set user context', async () => {
                const userId = 'user123';
                mockDb.$executeRaw.mockResolvedValue(undefined);

                await contextManager.setUser(userId);

                expect(contextManager.getCurrentUserId()).toBe(userId);
                expect(mockDb.$executeRaw).toHaveBeenCalledWith(
                    expect.arrayContaining([
                        expect.stringContaining("SELECT set_config('app.current_user_id'"),
                        userId
                    ])
                );
            });
        });

        describe('clearUser', () => {
            it('should clear user context', async () => {
                const userId = 'user123';
                mockDb.$executeRaw.mockResolvedValue(undefined);

                await contextManager.setUser(userId);
                await contextManager.clearUser();

                expect(contextManager.getCurrentUserId()).toBeNull();
            });
        });

        describe('execute', () => {
            it('should execute operation with current user context', async () => {
                const userId = 'user123';
                const expectedResult = { data: 'test' };
                const operation = vi.fn().mockResolvedValue(expectedResult);

                mockDb.$executeRaw.mockResolvedValue(undefined);

                await contextManager.setUser(userId);
                const result = await contextManager.execute(operation);

                expect(result).toBe(expectedResult);
                expect(operation).toHaveBeenCalledWith(mockDb);
            });

            it('should throw error if no user context is set', async () => {
                const operation = vi.fn();

                await expect(contextManager.execute(operation)).rejects.toThrow(
                    'No user context set for RLS operations'
                );
            });
        });

        describe('executeAs', () => {
            it('should execute operation with temporary user context', async () => {
                const originalUserId = 'user123';
                const tempUserId = 'user456';
                const expectedResult = { data: 'test' };
                const operation = vi.fn().mockResolvedValue(expectedResult);

                mockDb.$executeRaw.mockResolvedValue(undefined);

                await contextManager.setUser(originalUserId);
                const result = await contextManager.executeAs(tempUserId, operation);

                expect(result).toBe(expectedResult);
                expect(contextManager.getCurrentUserId()).toBe(originalUserId);
                expect(operation).toHaveBeenCalledWith(mockDb);
            });

            it('should restore original context even if operation fails', async () => {
                const originalUserId = 'user123';
                const tempUserId = 'user456';
                const operation = vi.fn().mockRejectedValue(new Error('Operation failed'));

                mockDb.$executeRaw.mockResolvedValue(undefined);

                await contextManager.setUser(originalUserId);

                await expect(contextManager.executeAs(tempUserId, operation)).rejects.toThrow(
                    'Operation failed'
                );

                expect(contextManager.getCurrentUserId()).toBe(originalUserId);
            });

            it('should clear context if no original user was set', async () => {
                const tempUserId = 'user456';
                const expectedResult = { data: 'test' };
                const operation = vi.fn().mockResolvedValue(expectedResult);

                mockDb.$executeRaw.mockResolvedValue(undefined);

                const result = await contextManager.executeAs(tempUserId, operation);

                expect(result).toBe(expectedResult);
                expect(contextManager.getCurrentUserId()).toBeNull();
            });
        });
    });

    describe('createRLSContextManager', () => {
        it('should create a new RLS context manager instance', () => {
            const manager = createRLSContextManager();

            expect(manager).toBeInstanceOf(RLSContextManager);
            expect(manager.getCurrentUserId()).toBeNull();
        });

        it('should use provided prisma client', () => {
            const customPrisma = { ...mockDb };
            const manager = createRLSContextManager(customPrisma);

            expect(manager).toBeInstanceOf(RLSContextManager);
        });
    });
});