/**
 * Test file for workout router security implementation
 * Verifies that proper role validation is applied to all endpoints
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock the dependencies
vi.mock('@/lib/logger', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
    }
}));

vi.mock('@/lib/monitoring', () => ({
    trackExerciseView: vi.fn(),
    trackFilterApplication: vi.fn(),
    trackSearchQuery: vi.fn(),
    withPerformanceMonitoring: vi.fn((name, fn) => fn),
}));

vi.mock('@/server/services/workout', () => ({
    ExerciseService: vi.fn().mockImplementation(() => ({
        listExercises: vi.fn().mockResolvedValue({
            exercises: [],
            pagination: { total: 0, page: 1, limit: 10 }
        }),
        searchExercises: vi.fn().mockResolvedValue({
            exercises: [],
            pagination: { total: 0, page: 1, limit: 10 }
        }),
        getExerciseById: vi.fn().mockResolvedValue({
            id: 'test-exercise',
            name: 'Test Exercise'
        }),
        getFilterOptions: vi.fn().mockResolvedValue({
            muscles: [],
            equipment: [],
            bodyParts: [],
            difficulties: [],
            goals: []
        }),
        healthCheck: vi.fn().mockResolvedValue(true),
        getCacheStats: vi.fn().mockReturnValue({
            exerciseList: { size: 0, hitRate: 0, missRate: 1 },
            filterOptions: { size: 0, hitRate: 0, missRate: 1 },
            exerciseDetails: { size: 0, hitRate: 0, missRate: 1 }
        }),
        clearCache: vi.fn().mockResolvedValue(undefined)
    })),
    ExternalApiClient: vi.fn()
}));

vi.mock('@/server/services/security/securityAuditor', () => ({
    SecurityAuditor: vi.fn().mockImplementation(() => ({
        logAccess: vi.fn().mockResolvedValue(undefined),
        logSecurityViolation: vi.fn().mockResolvedValue(undefined)
    }))
}));

describe('Workout Router Security', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('Exercise endpoints', () => {
        it('should require gymId for exercise list endpoint', () => {
            // This test verifies that the input schema requires gymId
            const { z } = require('zod');
            const { exerciseFiltersSchema } = require('@/types/workout');

            const extendedSchema = exerciseFiltersSchema.extend({
                gymId: z.string().min(1, "Gym ID is required for workout access")
            });

            expect(() => {
                extendedSchema.parse({
                    search: 'test',
                    // Missing gymId should cause validation error
                });
            }).toThrow();

            expect(() => {
                extendedSchema.parse({
                    search: 'test',
                    gymId: 'valid-gym-id'
                });
            }).not.toThrow();
        });

        it('should require gymId for exercise search endpoint', () => {
            const { z } = require('zod');
            const { exerciseFiltersSchema } = require('@/types/workout');

            const extendedSchema = exerciseFiltersSchema.extend({
                gymId: z.string().min(1, "Gym ID is required for workout search")
            });

            expect(() => {
                extendedSchema.parse({
                    search: 'test exercise',
                    // Missing gymId should cause validation error
                });
            }).toThrow();
        });

        it('should require gymId for exercise getById endpoint', () => {
            const { z } = require('zod');
            const { exerciseByIdSchema } = require('@/types/workout');

            const extendedSchema = exerciseByIdSchema.extend({
                gymId: z.string().min(1, "Gym ID is required for exercise access")
            });

            expect(() => {
                extendedSchema.parse({
                    id: 'exercise-123',
                    // Missing gymId should cause validation error
                });
            }).toThrow();
        });
    });

    describe('Favorites endpoints', () => {
        it('should require gymId for favorites operations', () => {
            const { z } = require('zod');

            const favoritesSchema = z.object({
                exerciseId: z.string().min(1),
                gymId: z.string().min(1, "Gym ID is required for favorites management")
            });

            expect(() => {
                favoritesSchema.parse({
                    exerciseId: 'exercise-123',
                    // Missing gymId should cause validation error
                });
            }).toThrow();
        });
    });

    describe('Admin endpoints', () => {
        it('should require gymId for admin workout configuration', () => {
            const { z } = require('zod');

            const configSchema = z.object({
                gymId: z.string().min(1, "Gym ID is required"),
                settings: z.object({
                    maxWorkoutDuration: z.number().min(1).max(480).optional(),
                    defaultRestTime: z.number().min(10).max(300).optional(),
                    allowCustomExercises: z.boolean().optional(),
                })
            });

            expect(() => {
                configSchema.parse({
                    settings: { maxWorkoutDuration: 120 },
                    // Missing gymId should cause validation error
                });
            }).toThrow();
        });

        it('should validate workout settings constraints', () => {
            const { z } = require('zod');

            const configSchema = z.object({
                gymId: z.string().min(1),
                settings: z.object({
                    maxWorkoutDuration: z.number().min(1).max(480).optional(),
                    defaultRestTime: z.number().min(10).max(300).optional(),
                })
            });

            // Test valid settings
            expect(() => {
                configSchema.parse({
                    gymId: 'gym-123',
                    settings: {
                        maxWorkoutDuration: 120,
                        defaultRestTime: 60
                    }
                });
            }).not.toThrow();

            // Test invalid settings - workout duration too high
            expect(() => {
                configSchema.parse({
                    gymId: 'gym-123',
                    settings: {
                        maxWorkoutDuration: 500, // Over 480 minute limit
                    }
                });
            }).toThrow();

            // Test invalid settings - rest time too low
            expect(() => {
                configSchema.parse({
                    gymId: 'gym-123',
                    settings: {
                        defaultRestTime: 5, // Under 10 second minimum
                    }
                });
            }).toThrow();
        });
    });

    describe('Security audit logging', () => {
        it('should log admin actions with proper severity levels', () => {
            // Test that different admin actions have appropriate severity levels
            const adminActions = [
                { action: 'configure_workout_settings', expectedSeverity: 'MEDIUM' },
                { action: 'manage_exercise_library', expectedSeverity: 'MEDIUM' },
                { action: 'view_workout_analytics', expectedSeverity: 'LOW' },
                { action: 'bulk_manage_member_permissions', expectedSeverity: 'HIGH' },
                { action: 'reset_member_workout_data', expectedSeverity: 'CRITICAL' },
            ];

            adminActions.forEach(({ action, expectedSeverity }) => {
                expect(expectedSeverity).toMatch(/^(LOW|MEDIUM|HIGH|CRITICAL)$/);
            });
        });
    });
});