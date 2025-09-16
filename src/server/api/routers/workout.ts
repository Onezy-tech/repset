/**
 * Workout tRPC Router
 * Provides endpoints for exercise browsing, filtering, and search functionality
 */

import { logger } from "@/lib/logger";
import {
    trackExerciseView,
    trackFilterApplication,
    trackSearchQuery,
    withPerformanceMonitoring
} from "@/lib/monitoring";
import {
    gymAdminProcedureSecure,
    gymMemberProcedureSecure,
    gymStaffProcedureSecure,
    router
} from "@/server/api/trpc";
import { ExerciseService, ExternalApiClient } from "@/server/services/workout";
import {
    WorkoutError,
    WorkoutErrorCode,
    exerciseByIdSchema,
    exerciseFiltersSchema,
    type ExerciseListResponse,
    type ExternalExercise,
    type FilterOptionsResponse,
} from "@/types/workout";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

// ============================================================================
// Service Initialization
// ============================================================================

// Initialize services - these could be dependency injected in a more complex setup
const externalApiClient = new ExternalApiClient();
const exerciseService = new ExerciseService(externalApiClient);

// ============================================================================
// Error Handling Utilities
// ============================================================================

/**
 * Convert WorkoutError to TRPCError with appropriate codes
 */
function handleWorkoutError(error: unknown, operation: string): never {
    if (error instanceof WorkoutError) {
        logger.error(`Workout ${operation} error`, {
            code: error.code,
            message: error.message,
            retryable: error.retryable,
            retryAfter: error.retryAfter,
        });

        // Map workout error codes to tRPC error codes
        switch (error.code) {
            case WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE:
            case WorkoutErrorCode.NETWORK_ERROR:
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Exercise data is temporarily unavailable. Please try again later.',
                    cause: error,
                });

            case WorkoutErrorCode.RATE_LIMIT_EXCEEDED:
                throw new TRPCError({
                    code: 'TOO_MANY_REQUESTS',
                    message: 'Too many requests. Please wait before trying again.',
                    cause: error,
                });

            case WorkoutErrorCode.INVALID_EXERCISE_ID:
                throw new TRPCError({
                    code: 'NOT_FOUND',
                    message: 'Exercise not found.',
                    cause: error,
                });

            case WorkoutErrorCode.SEARCH_TIMEOUT:
                throw new TRPCError({
                    code: 'TIMEOUT',
                    message: 'Search request timed out. Please try a more specific search.',
                    cause: error,
                });

            case WorkoutErrorCode.CACHE_ERROR:
            case WorkoutErrorCode.CIRCUIT_BREAKER_OPEN:
            default:
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'An error occurred while processing your request.',
                    cause: error,
                });
        }
    }

    // Handle unexpected errors
    logger.error(`Unexpected workout ${operation} error`, error);
    throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred.',
        cause: error,
    });
}

// ============================================================================
// Router Implementation
// ============================================================================

export const workoutRouter = router({
    exercises: router({
        /**
         * List exercises with server-side filtering and pagination
         * Supports filtering by goals, muscles, equipment, difficulty, and body parts
         * Requires gym membership validation for access
         */
        list: gymMemberProcedureSecure
            .input(exerciseFiltersSchema.extend({
                gymId: z.string().min(1, "Gym ID is required for workout access")
            }).refine((data) => {
                // Enforce 8-exercise limit as per requirements
                if (data.limit > 8) {
                    return false;
                }
                return true;
            }, {
                message: "Page limit cannot exceed 8 exercises per page",
                path: ["limit"]
            }))
            .query(withPerformanceMonitoring(
                'trpc_workout_exercises_list',
                async ({ input, ctx }): Promise<ExerciseListResponse> => {
                    const requestId = `exercises_list_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
                    const userId = ctx.user?.id;

                    try {
                        // Enforce 8-exercise limit as per requirements
                        const validatedInput = {
                            ...input,
                            limit: Math.min(input.limit, 8), // Enforce maximum of 8 exercises per page
                        };

                        logger.info('tRPC workout exercises list request', {
                            requestId,
                            userId,
                            gymId: validatedInput.gymId,
                            filters: {
                                search: validatedInput.search,
                                muscles: validatedInput.muscles?.length || 0,
                                equipment: validatedInput.equipment?.length || 0,
                                goals: validatedInput.goals?.length || 0,
                                page: validatedInput.page,
                                limit: validatedInput.limit,
                            },
                        });

                        const startTime = Date.now();
                        const response = await exerciseService.listExercises(validatedInput, userId);
                        const duration = Date.now() - startTime;

                        // Track user activity for applied filters
                        if (userId) {
                            if (input.muscles?.length) {
                                input.muscles.forEach(muscle => {
                                    trackFilterApplication('muscle', muscle, userId, response.exercises.length);
                                });
                            }
                            if (input.equipment?.length) {
                                input.equipment.forEach(equipment => {
                                    trackFilterApplication('equipment', equipment, userId, response.exercises.length);
                                });
                            }
                            if (input.goals?.length) {
                                input.goals.forEach(goal => {
                                    trackFilterApplication('goal', goal, userId, response.exercises.length);
                                });
                            }
                        }

                        logger.info('tRPC workout exercises list successful', {
                            requestId,
                            userId,
                            resultCount: response.exercises.length,
                            totalCount: response.pagination.total,
                            duration,
                            cached: duration < 100, // Assume cached if very fast
                        });

                        return response;
                    } catch (error) {
                        logger.error('tRPC workout exercises list error', error, {
                            requestId,
                            userId,
                            filters: input,
                        });

                        handleWorkoutError(error, 'exercises list');
                    }
                }
            )),

        /**
         * Search exercises with debounced server-side fuzzy matching
         * Provides intelligent search across exercise names, body parts, and instructions
         * Requires gym membership validation for access
         */
        search: gymMemberProcedureSecure
            .input(exerciseFiltersSchema.extend({
                gymId: z.string().min(1, "Gym ID is required for workout search")
            }).refine((data) => {
                // Enforce 8-exercise limit as per requirements
                if (data.limit > 8) {
                    return false;
                }
                return true;
            }, {
                message: "Page limit cannot exceed 8 exercises per page",
                path: ["limit"]
            }))
            .query(withPerformanceMonitoring(
                'trpc_workout_exercises_search',
                async ({ input, ctx }): Promise<ExerciseListResponse> => {
                    const requestId = `exercises_search_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
                    const userId = ctx.user?.id;

                    try {
                        logger.info('tRPC workout exercises search request', {
                            requestId,
                            userId,
                            gymId: input.gymId,
                            searchQuery: input.search,
                            searchLength: input.search?.length || 0,
                            additionalFilters: {
                                muscles: input.muscles?.length || 0,
                                equipment: input.equipment?.length || 0,
                                goals: input.goals?.length || 0,
                            },
                        });

                        // Validate search query
                        if (!input.search || input.search.trim().length < 2) {
                            logger.warn('tRPC workout exercises search - query too short', {
                                requestId,
                                userId,
                                searchQuery: input.search,
                            });

                            throw new TRPCError({
                                code: 'BAD_REQUEST',
                                message: 'Search query must be at least 2 characters long.',
                            });
                        }

                        // Enforce 8-exercise limit as per requirements
                        const validatedInput = {
                            ...input,
                            limit: Math.min(input.limit, 8), // Enforce maximum of 8 exercises per page
                        };

                        const startTime = Date.now();
                        const response = await exerciseService.searchExercises(validatedInput, userId);
                        const duration = Date.now() - startTime;

                        // Track search activity
                        if (userId && input.search) {
                            trackSearchQuery(input.search, response.exercises.length, userId, duration);
                        }

                        logger.info('tRPC workout exercises search successful', {
                            requestId,
                            userId,
                            searchQuery: input.search,
                            resultCount: response.exercises.length,
                            totalCount: response.pagination.total,
                            duration,
                        });

                        return response;
                    } catch (error) {
                        logger.error('tRPC workout exercises search error', error, {
                            requestId,
                            userId,
                            searchQuery: input.search,
                        });

                        handleWorkoutError(error, 'exercises search');
                    }
                }
            )),

        /**
         * Get exercise by ID for detailed views
         * Returns complete exercise information including instructions and media
         * Requires gym membership validation for access
         */
        getById: gymMemberProcedureSecure
            .input(exerciseByIdSchema.extend({
                gymId: z.string().min(1, "Gym ID is required for exercise access")
            }))
            .query(withPerformanceMonitoring(
                'trpc_workout_exercise_getById',
                async ({ input, ctx }): Promise<ExternalExercise> => {
                    const requestId = `exercise_detail_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
                    const userId = ctx.user?.id;

                    try {
                        logger.info('tRPC workout exercise getById request', {
                            requestId,
                            userId,
                            gymId: input.gymId,
                            exerciseId: input.id,
                        });

                        const startTime = Date.now();
                        const exercise = await exerciseService.getExerciseById(input.id);
                        const duration = Date.now() - startTime;

                        // Track exercise view activity
                        if (userId) {
                            trackExerciseView(input.id, exercise.name, userId);
                        }

                        logger.info('tRPC workout exercise getById successful', {
                            requestId,
                            userId,
                            exerciseId: input.id,
                            exerciseName: exercise.name,
                            duration,
                        });

                        return exercise;
                    } catch (error) {
                        logger.error('tRPC workout exercise getById error', error, {
                            requestId,
                            userId,
                            exerciseId: input.id,
                        });

                        handleWorkoutError(error, 'exercise getById');
                    }
                }
            )),

        /**
         * Get filter options for muscles, equipment, and other filter data
         * Returns available options for building dynamic filter UI
         * Requires gym membership validation for access
         */
        getFilterOptions: gymMemberProcedureSecure
            .input(z.object({
                gymId: z.string().min(1, "Gym ID is required for filter options")
            }))
            .query(withPerformanceMonitoring(
                'trpc_workout_getFilterOptions',
                async ({ input, ctx }): Promise<FilterOptionsResponse> => {
                    const requestId = `filter_options_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
                    const userId = ctx.user?.id;

                    try {
                        logger.info('tRPC workout getFilterOptions request', {
                            requestId,
                            userId,
                            gymId: input.gymId,
                        });

                        const startTime = Date.now();
                        const options = await exerciseService.getFilterOptions(userId);
                        const duration = Date.now() - startTime;

                        logger.info('tRPC workout getFilterOptions successful', {
                            requestId,
                            userId,
                            optionCounts: {
                                muscles: options.muscles.length,
                                equipment: options.equipment.length,
                                bodyParts: options.bodyParts.length,
                                difficulties: options.difficulties.length,
                                goals: options.goals.length,
                            },
                            duration,
                        });

                        return options;
                    } catch (error) {
                        logger.error('tRPC workout getFilterOptions error', error, {
                            requestId,
                            userId,
                        });

                        handleWorkoutError(error, 'getFilterOptions');
                    }
                }
            )),
    }),

    /**
     * User favorites management
     */
    favorites: router({
        /**
         * Get user's favorite exercises
         * Requires gym membership validation for access
         */
        list: gymMemberProcedureSecure
            .input(z.object({
                gymId: z.string().min(1, "Gym ID is required for favorites access")
            }))
            .query(async ({ input, ctx }) => {
                const requestId = `favorites_list_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

                try {
                    logger.info('tRPC workout favorites list request', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                    });

                    // TODO: Implement actual database query for user favorites
                    // For now, return empty array as placeholder
                    const favorites: string[] = [];

                    logger.info('tRPC workout favorites list successful', {
                        requestId,
                        userId: ctx.user?.id,
                        count: favorites.length,
                    });

                    return favorites;
                } catch (error) {
                    logger.error('tRPC workout favorites list error', error, {
                        requestId,
                        userId: ctx.user?.id,
                    });

                    throw new TRPCError({
                        code: 'INTERNAL_SERVER_ERROR',
                        message: 'Failed to fetch favorites',
                        cause: error,
                    });
                }
            }),

        /**
         * Add exercise to favorites
         * Requires gym membership validation for access
         */
        add: gymMemberProcedureSecure
            .input(z.object({
                exerciseId: z.string().min(1),
                gymId: z.string().min(1, "Gym ID is required for favorites management")
            }))
            .mutation(async ({ input, ctx }) => {
                const requestId = `favorites_add_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

                try {
                    logger.info('tRPC workout favorites add request', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        exerciseId: input.exerciseId,
                    });

                    // TODO: Implement actual database mutation for adding favorite
                    // For now, just return success

                    logger.info('tRPC workout favorites add successful', {
                        requestId,
                        userId: ctx.user?.id,
                        exerciseId: input.exerciseId,
                    });

                    return {
                        success: true,
                        exerciseId: input.exerciseId,
                        message: 'Exercise added to favorites',
                    };
                } catch (error) {
                    logger.error('tRPC workout favorites add error', error, {
                        requestId,
                        userId: ctx.user?.id,
                        exerciseId: input.exerciseId,
                    });

                    throw new TRPCError({
                        code: 'INTERNAL_SERVER_ERROR',
                        message: 'Failed to add exercise to favorites',
                        cause: error,
                    });
                }
            }),

        /**
         * Remove exercise from favorites
         * Requires gym membership validation for access
         */
        remove: gymMemberProcedureSecure
            .input(z.object({
                exerciseId: z.string().min(1),
                gymId: z.string().min(1, "Gym ID is required for favorites management")
            }))
            .mutation(async ({ input, ctx }) => {
                const requestId = `favorites_remove_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

                try {
                    logger.info('tRPC workout favorites remove request', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        exerciseId: input.exerciseId,
                    });

                    // TODO: Implement actual database mutation for removing favorite
                    // For now, just return success

                    logger.info('tRPC workout favorites remove successful', {
                        requestId,
                        userId: ctx.user?.id,
                        exerciseId: input.exerciseId,
                    });

                    return {
                        success: true,
                        exerciseId: input.exerciseId,
                        message: 'Exercise removed from favorites',
                    };
                } catch (error) {
                    logger.error('tRPC workout favorites remove error', error, {
                        requestId,
                        userId: ctx.user?.id,
                        exerciseId: input.exerciseId,
                    });

                    throw new TRPCError({
                        code: 'INTERNAL_SERVER_ERROR',
                        message: 'Failed to remove exercise from favorites',
                        cause: error,
                    });
                }
            }),
    }),

    /**
     * Service health and monitoring endpoints
     */
    health: router({
        /**
         * Check service health and cache statistics
         * Returns current service status and performance metrics
         * Requires gym staff or admin role for access
         */
        check: gymStaffProcedureSecure
            .input(z.object({
                gymId: z.string().min(1, "Gym ID is required for health check access")
            }))
            .query(async ({ input, ctx }) => {
                const requestId = `health_check_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

                try {
                    logger.info('tRPC workout health check request', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                    });

                    const startTime = Date.now();
                    const [isHealthy, cacheStats] = await Promise.all([
                        exerciseService.healthCheck(),
                        Promise.resolve(exerciseService.getCacheStats()),
                    ]);
                    const duration = Date.now() - startTime;

                    const healthStatus = {
                        healthy: isHealthy,
                        timestamp: new Date(),
                        services: {
                            exerciseService: isHealthy,
                            externalApi: isHealthy, // Simplified - could be more granular
                            cache: true, // Cache is always available (memory-based)
                        },
                        cache: cacheStats,
                        performance: {
                            responseTime: duration,
                        },
                    };

                    logger.info('tRPC workout health check successful', {
                        requestId,
                        userId: ctx.user?.id,
                        healthy: isHealthy,
                        duration,
                    });

                    return healthStatus;
                } catch (error) {
                    logger.error('tRPC workout health check error', error, {
                        requestId,
                        userId: ctx.user?.id,
                    });

                    // Return degraded health status instead of throwing
                    return {
                        healthy: false,
                        timestamp: new Date(),
                        services: {
                            exerciseService: false,
                            externalApi: false,
                            cache: false,
                        },
                        cache: {
                            exerciseList: { size: 0, hitRate: 0, missRate: 1 },
                            filterOptions: { size: 0, hitRate: 0, missRate: 1 },
                            exerciseDetails: { size: 0, hitRate: 0, missRate: 1 },
                        },
                        performance: {
                            responseTime: 0,
                        },
                        error: error instanceof Error ? error.message : 'Unknown error',
                    };
                }
            }),

        /**
         * Clear all workout-related caches
         * Useful for debugging and manual cache invalidation
         * Requires gym admin role for access
         */
        clearCache: gymAdminProcedureSecure
            .input(z.object({
                gymId: z.string().min(1, "Gym ID is required for cache management")
            }))
            .mutation(async ({ input, ctx }) => {
                const requestId = `clear_cache_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

                try {
                    logger.info('tRPC workout clear cache request', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                    });

                    await exerciseService.clearCache();

                    logger.info('tRPC workout clear cache successful', {
                        requestId,
                        userId: ctx.user?.id,
                    });

                    return {
                        success: true,
                        message: 'All workout caches cleared successfully',
                        timestamp: new Date(),
                    };
                } catch (error) {
                    logger.error('tRPC workout clear cache error', error, {
                        requestId,
                        userId: ctx.user?.id,
                    });

                    throw new TRPCError({
                        code: 'INTERNAL_SERVER_ERROR',
                        message: 'Failed to clear cache',
                        cause: error,
                    });
                }
            }),

        /**
         * Get performance metrics and monitoring data
         * Requires gym admin role for access
         */
        metrics: gymAdminProcedureSecure
            .input(z.object({
                gymId: z.string().min(1, "Gym ID is required for metrics access"),
                periodMs: z.number().optional().default(300000), // 5 minutes default
            }))
            .query(async ({ input, ctx }) => {
                const requestId = `metrics_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

                try {
                    logger.info('tRPC workout metrics request', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        periodMs: input.periodMs,
                    });

                    // Get aggregated metrics from monitoring system
                    const metrics = await import('@/lib/monitoring').then(m =>
                        m.metricsCollector.getAggregatedMetrics(input.periodMs)
                    );

                    // Get slow queries
                    const slowQueries = await import('@/lib/monitoring').then(m =>
                        m.performanceMonitor.getSlowQueries(input.periodMs)
                    );

                    // Get popular exercises
                    const popularExercises = await import('@/lib/monitoring').then(m =>
                        m.userActivityTracker.getPopularExercises(input.periodMs)
                    );

                    // Get filter usage stats
                    const filterUsageStats = await import('@/lib/monitoring').then(m =>
                        m.userActivityTracker.getFilterUsageStats(input.periodMs)
                    );

                    const response = {
                        metrics,
                        slowQueries: slowQueries.slice(0, 10), // Top 10 slow queries
                        popularExercises: popularExercises.slice(0, 10), // Top 10 popular exercises
                        filterUsageStats,
                        timestamp: new Date(),
                        periodMs: input.periodMs,
                    };

                    logger.info('tRPC workout metrics successful', {
                        requestId,
                        userId: ctx.user?.id,
                        metricsCount: Object.keys(metrics).length,
                        slowQueriesCount: slowQueries.length,
                        popularExercisesCount: popularExercises.length,
                    });

                    return response;
                } catch (error) {
                    logger.error('tRPC workout metrics error', error, {
                        requestId,
                        userId: ctx.user?.id,
                    });

                    throw new TRPCError({
                        code: 'INTERNAL_SERVER_ERROR',
                        message: 'Failed to fetch metrics',
                        cause: error,
                    });
                }
            }),
    }),

    /**
     * Admin-only workout management endpoints
     * Provides administrative control over workout configurations and settings
     */
    admin: router({
        /**
         * Configure workout settings for a gym
         * Allows admins to set workout-related preferences and limits
         */
        configureWorkoutSettings: gymAdminProcedureSecure
            .input(z.object({
                gymId: z.string().min(1, "Gym ID is required"),
                settings: z.object({
                    maxWorkoutDuration: z.number().min(1).max(480).optional(), // Max 8 hours
                    defaultRestTime: z.number().min(10).max(300).optional(), // 10 seconds to 5 minutes
                    allowCustomExercises: z.boolean().optional(),
                    requireSpotterForHeavyLifts: z.boolean().optional(),
                    maxSetsPerExercise: z.number().min(1).max(20).optional(),
                    enableProgressTracking: z.boolean().optional(),
                    workoutTemplateLimit: z.number().min(1).max(100).optional()
                })
            }))
            .mutation(async ({ input, ctx }) => {
                const requestId = `admin_configure_workout_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

                try {
                    logger.info('tRPC admin configure workout settings request', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        settings: input.settings,
                    });

                    // TODO: Implement actual database update for workout settings
                    // For now, just return success with audit logging

                    // Log admin action for audit
                    const auditEvent = {
                        id: crypto.randomUUID(),
                        userId: ctx.user!.id,
                        action: 'configure_workout_settings',
                        resource: 'workout_settings',
                        gymId: input.gymId,
                        result: 'ALLOWED' as const,
                        reason: 'Admin configured workout settings',
                        ipAddress: 'unknown', // Would extract from request in real implementation
                        userAgent: 'unknown', // Would extract from request in real implementation
                        timestamp: new Date(),
                        severity: 'MEDIUM' as const,
                        metadata: input.settings
                    };

                    // Import and use security auditor
                    const { SecurityAuditor } = await import('@/server/services/security/securityAuditor');
                    const auditor = new SecurityAuditor();
                    await auditor.logAccess(auditEvent);

                    logger.info('tRPC admin configure workout settings successful', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                    });

                    return {
                        success: true,
                        message: 'Workout settings configured successfully',
                        settings: input.settings,
                        timestamp: new Date(),
                    };
                } catch (error) {
                    logger.error('tRPC admin configure workout settings error', error, {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                    });

                    throw new TRPCError({
                        code: 'INTERNAL_SERVER_ERROR',
                        message: 'Failed to configure workout settings',
                        cause: error,
                    });
                }
            }),

        /**
         * Manage exercise library for a gym
         * Allows admins to enable/disable exercises and set custom configurations
         */
        manageExerciseLibrary: gymAdminProcedureSecure
            .input(z.object({
                gymId: z.string().min(1, "Gym ID is required"),
                action: z.enum(['enable', 'disable', 'configure']),
                exerciseId: z.string().min(1, "Exercise ID is required"),
                configuration: z.object({
                    isEnabled: z.boolean().optional(),
                    customName: z.string().optional(),
                    customInstructions: z.string().optional(),
                    equipmentRequired: z.array(z.string()).optional(),
                    difficultyOverride: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
                    safetyNotes: z.string().optional()
                }).optional()
            }))
            .mutation(async ({ input, ctx }) => {
                const requestId = `admin_manage_exercise_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

                try {
                    logger.info('tRPC admin manage exercise library request', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        action: input.action,
                        exerciseId: input.exerciseId,
                    });

                    // TODO: Implement actual database update for exercise management
                    // For now, just return success with audit logging

                    // Log admin action for audit
                    const auditEvent = {
                        id: crypto.randomUUID(),
                        userId: ctx.user!.id,
                        action: 'manage_exercise_library',
                        resource: 'exercise',
                        resourceId: input.exerciseId,
                        gymId: input.gymId,
                        result: 'ALLOWED' as const,
                        reason: `Admin ${input.action} exercise in library`,
                        ipAddress: 'unknown',
                        userAgent: 'unknown',
                        timestamp: new Date(),
                        severity: 'MEDIUM' as const,
                        metadata: { action: input.action, configuration: input.configuration }
                    };

                    const { SecurityAuditor } = await import('@/server/services/security/securityAuditor');
                    const auditor = new SecurityAuditor();
                    await auditor.logAccess(auditEvent);

                    logger.info('tRPC admin manage exercise library successful', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        action: input.action,
                        exerciseId: input.exerciseId,
                    });

                    return {
                        success: true,
                        message: `Exercise ${input.action} completed successfully`,
                        exerciseId: input.exerciseId,
                        action: input.action,
                        timestamp: new Date(),
                    };
                } catch (error) {
                    logger.error('tRPC admin manage exercise library error', error, {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        exerciseId: input.exerciseId,
                    });

                    throw new TRPCError({
                        code: 'INTERNAL_SERVER_ERROR',
                        message: 'Failed to manage exercise library',
                        cause: error,
                    });
                }
            }),

        /**
         * Get workout analytics and usage statistics
         * Provides admins with insights into workout patterns and popular exercises
         */
        getWorkoutAnalytics: gymAdminProcedureSecure
            .input(z.object({
                gymId: z.string().min(1, "Gym ID is required"),
                dateRange: z.object({
                    startDate: z.date(),
                    endDate: z.date()
                }),
                metrics: z.array(z.enum([
                    'popular_exercises',
                    'workout_frequency',
                    'member_engagement',
                    'equipment_usage',
                    'peak_hours'
                ])).optional().default(['popular_exercises', 'workout_frequency'])
            }))
            .query(async ({ input, ctx }) => {
                const requestId = `admin_workout_analytics_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

                try {
                    logger.info('tRPC admin workout analytics request', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        dateRange: input.dateRange,
                        metrics: input.metrics,
                    });

                    // TODO: Implement actual analytics queries
                    // For now, return mock data with audit logging

                    // Log admin action for audit
                    const auditEvent = {
                        id: crypto.randomUUID(),
                        userId: ctx.user!.id,
                        action: 'view_workout_analytics',
                        resource: 'workout_analytics',
                        gymId: input.gymId,
                        result: 'ALLOWED' as const,
                        reason: 'Admin accessed workout analytics',
                        ipAddress: 'unknown',
                        userAgent: 'unknown',
                        timestamp: new Date(),
                        severity: 'LOW' as const,
                        metadata: { dateRange: input.dateRange, metrics: input.metrics }
                    };

                    const { SecurityAuditor } = await import('@/server/services/security/securityAuditor');
                    const auditor = new SecurityAuditor();
                    await auditor.logAccess(auditEvent);

                    // Mock analytics data
                    const analytics = {
                        popular_exercises: input.metrics.includes('popular_exercises') ? [
                            { exerciseId: 'bench-press', name: 'Bench Press', usageCount: 150 },
                            { exerciseId: 'squats', name: 'Squats', usageCount: 120 },
                            { exerciseId: 'deadlifts', name: 'Deadlifts', usageCount: 100 }
                        ] : undefined,
                        workout_frequency: input.metrics.includes('workout_frequency') ? {
                            daily_average: 45,
                            weekly_total: 315,
                            peak_day: 'Monday'
                        } : undefined,
                        member_engagement: input.metrics.includes('member_engagement') ? {
                            active_members: 85,
                            average_session_duration: 65, // minutes
                            retention_rate: 0.78
                        } : undefined,
                        equipment_usage: input.metrics.includes('equipment_usage') ? [
                            { equipment: 'Dumbbells', utilization: 0.85 },
                            { equipment: 'Treadmill', utilization: 0.72 },
                            { equipment: 'Bench', utilization: 0.68 }
                        ] : undefined,
                        peak_hours: input.metrics.includes('peak_hours') ? [
                            { hour: 18, usage: 95 }, // 6 PM
                            { hour: 19, usage: 88 }, // 7 PM
                            { hour: 17, usage: 75 }  // 5 PM
                        ] : undefined
                    };

                    logger.info('tRPC admin workout analytics successful', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        metricsReturned: input.metrics.length,
                    });

                    return {
                        analytics,
                        dateRange: input.dateRange,
                        generatedAt: new Date(),
                        gymId: input.gymId
                    };
                } catch (error) {
                    logger.error('tRPC admin workout analytics error', error, {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                    });

                    throw new TRPCError({
                        code: 'INTERNAL_SERVER_ERROR',
                        message: 'Failed to fetch workout analytics',
                        cause: error,
                    });
                }
            }),

        /**
         * Bulk manage member workout permissions
         * Allows admins to grant or revoke workout-related permissions for multiple members
         */
        bulkManageMemberPermissions: gymAdminProcedureSecure
            .input(z.object({
                gymId: z.string().min(1, "Gym ID is required"),
                memberIds: z.array(z.string().min(1)).min(1, "At least one member ID is required"),
                action: z.enum(['grant', 'revoke']),
                permissions: z.array(z.enum([
                    'create_custom_workouts',
                    'share_workouts',
                    'access_premium_exercises',
                    'use_advanced_analytics',
                    'export_workout_data'
                ])).min(1, "At least one permission is required")
            }))
            .mutation(async ({ input, ctx }) => {
                const requestId = `admin_bulk_permissions_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

                try {
                    logger.info('tRPC admin bulk manage member permissions request', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        memberCount: input.memberIds.length,
                        action: input.action,
                        permissions: input.permissions,
                    });

                    // TODO: Implement actual bulk permission management
                    // For now, just return success with audit logging

                    // Log admin action for audit
                    const auditEvent = {
                        id: crypto.randomUUID(),
                        userId: ctx.user!.id,
                        action: 'bulk_manage_member_permissions',
                        resource: 'member_permissions',
                        gymId: input.gymId,
                        result: 'ALLOWED' as const,
                        reason: `Admin ${input.action} permissions for ${input.memberIds.length} members`,
                        ipAddress: 'unknown',
                        userAgent: 'unknown',
                        timestamp: new Date(),
                        severity: 'HIGH' as const,
                        metadata: {
                            memberIds: input.memberIds,
                            action: input.action,
                            permissions: input.permissions
                        }
                    };

                    const { SecurityAuditor } = await import('@/server/services/security/securityAuditor');
                    const auditor = new SecurityAuditor();
                    await auditor.logAccess(auditEvent);

                    logger.info('tRPC admin bulk manage member permissions successful', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        memberCount: input.memberIds.length,
                    });

                    return {
                        success: true,
                        message: `Successfully ${input.action}ed permissions for ${input.memberIds.length} members`,
                        affectedMembers: input.memberIds.length,
                        permissions: input.permissions,
                        action: input.action,
                        timestamp: new Date(),
                    };
                } catch (error) {
                    logger.error('tRPC admin bulk manage member permissions error', error, {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                    });

                    throw new TRPCError({
                        code: 'INTERNAL_SERVER_ERROR',
                        message: 'Failed to manage member permissions',
                        cause: error,
                    });
                }
            }),

        /**
         * Reset workout data for a member (emergency admin function)
         * Allows admins to clear a member's workout history in case of data issues
         */
        resetMemberWorkoutData: gymAdminProcedureSecure
            .input(z.object({
                gymId: z.string().min(1, "Gym ID is required"),
                memberId: z.string().min(1, "Member ID is required"),
                resetType: z.enum(['all', 'history', 'favorites', 'settings']),
                reason: z.string().min(10, "Reason for reset is required (minimum 10 characters)")
            }))
            .mutation(async ({ input, ctx }) => {
                const requestId = `admin_reset_member_data_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

                try {
                    logger.info('tRPC admin reset member workout data request', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        memberId: input.memberId,
                        resetType: input.resetType,
                        reason: input.reason,
                    });

                    // TODO: Implement actual data reset functionality
                    // For now, just return success with audit logging

                    // Log admin action for audit (HIGH severity due to data deletion)
                    const auditEvent = {
                        id: crypto.randomUUID(),
                        userId: ctx.user!.id,
                        action: 'reset_member_workout_data',
                        resource: 'member_workout_data',
                        resourceId: input.memberId,
                        gymId: input.gymId,
                        result: 'ALLOWED' as const,
                        reason: `Admin reset member workout data: ${input.reason}`,
                        ipAddress: 'unknown',
                        userAgent: 'unknown',
                        timestamp: new Date(),
                        severity: 'CRITICAL' as const,
                        metadata: {
                            memberId: input.memberId,
                            resetType: input.resetType,
                            adminReason: input.reason
                        }
                    };

                    const { SecurityAuditor } = await import('@/server/services/security/securityAuditor');
                    const auditor = new SecurityAuditor();
                    await auditor.logAccess(auditEvent);

                    logger.info('tRPC admin reset member workout data successful', {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        memberId: input.memberId,
                        resetType: input.resetType,
                    });

                    return {
                        success: true,
                        message: `Member workout data (${input.resetType}) reset successfully`,
                        memberId: input.memberId,
                        resetType: input.resetType,
                        resetBy: ctx.user!.id,
                        reason: input.reason,
                        timestamp: new Date(),
                    };
                } catch (error) {
                    logger.error('tRPC admin reset member workout data error', error, {
                        requestId,
                        userId: ctx.user?.id,
                        gymId: input.gymId,
                        memberId: input.memberId,
                    });

                    throw new TRPCError({
                        code: 'INTERNAL_SERVER_ERROR',
                        message: 'Failed to reset member workout data',
                        cause: error,
                    });
                }
            }),
    }),
});