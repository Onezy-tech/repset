import { z } from "zod";

// =====================================
// External API Types
// =====================================

/**
 * External exercise data from third-party APIs
 */
export interface ExternalExercise {
    id: string;
    name: string;
    bodyPart: string;
    equipment: string;
    gifUrl: string;
    target: string;
    secondaryMuscles: string[];
    instructions: string[];
}

/**
 * External API response structure
 */
export interface ExternalApiResponse<T> {
    data: T[];
    total?: number;
    page?: number;
    limit?: number;
}

/**
 * External API request parameters
 */
export interface ExternalApiParams {
    limit?: number;
    offset?: number;
    bodyPart?: string;
    equipment?: string;
    target?: string;
}

// =====================================
// Workout Goals and Filters
// =====================================

export enum WorkoutGoal {
    WEIGHT_LOSS = "WEIGHT_LOSS",
    MUSCLE_GAIN = "MUSCLE_GAIN",
    STRENGTH = "STRENGTH",
    ENDURANCE = "ENDURANCE",
    FLEXIBILITY = "FLEXIBILITY",
    GENERAL_FITNESS = "GENERAL_FITNESS",
}

export enum DifficultyLevel {
    BEGINNER = "BEGINNER",
    INTERMEDIATE = "INTERMEDIATE",
    ADVANCED = "ADVANCED",
}

// =====================================
// Filter and Search Types
// =====================================

export interface ExerciseFilters {
    search?: string;
    muscles?: string[];
    equipment?: string[];
    difficulty?: DifficultyLevel[];
    goals?: WorkoutGoal[];
    bodyParts?: string[];

    // Pagination
    page: number;
    limit: number;

    // Sorting
    sortBy?: 'name' | 'difficulty' | 'popularity';
    sortOrder?: 'asc' | 'desc';
}

export interface ExerciseListResponse {
    exercises: ExternalExercise[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        hasNext: boolean;
        hasPrevious: boolean;
    };
    filters: AppliedFilters;
}

export interface AppliedFilters {
    search?: string;
    muscles: string[];
    equipment: string[];
    difficulty: DifficultyLevel[];
    goals: WorkoutGoal[];
    bodyParts: string[];
}

export interface FilterOptionsResponse {
    muscles: string[];
    equipment: string[];
    bodyParts: string[];
    difficulties: DifficultyLevel[];
    goals: WorkoutGoal[];
}

// =====================================
// Error Types
// =====================================

export enum WorkoutErrorCode {
    EXTERNAL_API_UNAVAILABLE = 'EXTERNAL_API_UNAVAILABLE',
    RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
    INVALID_EXERCISE_ID = 'INVALID_EXERCISE_ID',
    CACHE_ERROR = 'CACHE_ERROR',
    SEARCH_TIMEOUT = 'SEARCH_TIMEOUT',
    CIRCUIT_BREAKER_OPEN = 'CIRCUIT_BREAKER_OPEN',
    NETWORK_ERROR = 'NETWORK_ERROR',
    VALIDATION_ERROR = 'VALIDATION_ERROR',
    SERVICE_DEGRADED = 'SERVICE_DEGRADED',
    FALLBACK_ACTIVATED = 'FALLBACK_ACTIVATED',
    RETRY_EXHAUSTED = 'RETRY_EXHAUSTED',
    PARTIAL_FAILURE = 'PARTIAL_FAILURE',
    GENERIC_ERROR = 'GENERIC_ERROR',
}

export enum ErrorSeverity {
    LOW = 'LOW',
    MEDIUM = 'MEDIUM',
    HIGH = 'HIGH',
    CRITICAL = 'CRITICAL',
}

export interface ErrorContext {
    userId?: string;
    requestId?: string;
    operation?: string;
    filters?: Record<string, any>;
    timestamp?: Date;
    userAgent?: string;
    sessionId?: string;
}

export interface RecoveryAction {
    type: 'retry' | 'fallback' | 'cache' | 'redirect' | 'manual';
    label: string;
    action: () => void | Promise<void>;
    priority: number;
}

export class WorkoutError extends Error {
    public readonly timestamp: Date;
    public readonly errorId: string;

    constructor(
        public code: WorkoutErrorCode,
        message: string,
        public retryable: boolean = false,
        public retryAfter?: number,
        public severity: ErrorSeverity = ErrorSeverity.MEDIUM,
        public context?: ErrorContext,
        public recoveryActions?: RecoveryAction[]
    ) {
        super(message);
        this.name = 'WorkoutError';
        this.timestamp = new Date();
        this.errorId = `${code}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    }

    /**
     * Create user-friendly error message
     */
    getUserMessage(): string {
        switch (this.code) {
            case WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE:
                return 'Exercise data is temporarily unavailable. Please try again in a few minutes.';
            case WorkoutErrorCode.RATE_LIMIT_EXCEEDED:
                return 'Too many requests. Please wait a moment before trying again.';
            case WorkoutErrorCode.NETWORK_ERROR:
                return 'Connection issue detected. Please check your internet connection.';
            case WorkoutErrorCode.SEARCH_TIMEOUT:
                return 'Search is taking longer than expected. Try a more specific search term.';
            case WorkoutErrorCode.CIRCUIT_BREAKER_OPEN:
                return 'Service is temporarily unavailable. We\'re working to restore it.';
            case WorkoutErrorCode.INVALID_EXERCISE_ID:
                return 'The requested exercise could not be found.';
            case WorkoutErrorCode.CACHE_ERROR:
                return 'Data loading issue. Refreshing may help.';
            case WorkoutErrorCode.SERVICE_DEGRADED:
                return 'Service is running with limited functionality.';
            case WorkoutErrorCode.FALLBACK_ACTIVATED:
                return 'Using cached data due to service issues.';
            default:
                return 'An unexpected error occurred. Please try again.';
        }
    }

    /**
     * Get suggested recovery actions
     */
    getRecoveryActions(): RecoveryAction[] {
        return this.recoveryActions || this.getDefaultRecoveryActions();
    }

    private getDefaultRecoveryActions(): RecoveryAction[] {
        const actions: RecoveryAction[] = [];

        if (this.retryable) {
            actions.push({
                type: 'retry',
                label: 'Try Again',
                action: () => window.location.reload(),
                priority: 1,
            });
        }

        switch (this.code) {
            case WorkoutErrorCode.NETWORK_ERROR:
                actions.push({
                    type: 'manual',
                    label: 'Check Connection',
                    action: () => {
                        if (navigator.onLine) {
                            window.location.reload();
                        } else {
                            alert('Please check your internet connection and try again.');
                        }
                    },
                    priority: 1,
                });
                break;

            case WorkoutErrorCode.SEARCH_TIMEOUT:
                actions.push({
                    type: 'fallback',
                    label: 'Browse All Exercises',
                    action: () => {
                        const url = new URL(window.location.href);
                        url.searchParams.delete('search');
                        window.location.href = url.toString();
                    },
                    priority: 2,
                });
                break;

            case WorkoutErrorCode.CACHE_ERROR:
                actions.push({
                    type: 'cache',
                    label: 'Clear Cache',
                    action: () => {
                        localStorage.clear();
                        sessionStorage.clear();
                        window.location.reload();
                    },
                    priority: 2,
                });
                break;
        }

        return actions.sort((a, b) => a.priority - b.priority);
    }
}

// =====================================
// Zod Validation Schemas
// =====================================

export const exerciseFiltersSchema = z.object({
    search: z.string().optional(),
    muscles: z.array(z.string()).optional().default([]),
    equipment: z.array(z.string()).optional().default([]),
    difficulty: z.array(z.nativeEnum(DifficultyLevel)).optional().default([]),
    goals: z.array(z.nativeEnum(WorkoutGoal)).optional().default([]),
    bodyParts: z.array(z.string()).optional().default([]),
    page: z.number().min(1).default(1),
    limit: z.number().min(1).max(100).default(20),
    sortBy: z.enum(['name', 'difficulty', 'popularity']).optional().default('name'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('asc'),
});

export const exerciseByIdSchema = z.object({
    id: z.string().min(1),
});

export const externalExerciseSchema = z.object({
    id: z.string(),
    name: z.string(),
    bodyPart: z.string(),
    equipment: z.string(),
    gifUrl: z.string().url(),
    target: z.string(),
    secondaryMuscles: z.array(z.string()),
    instructions: z.array(z.string()),
});

export const externalApiResponseSchema = z.object({
    data: z.array(externalExerciseSchema),
    total: z.number().optional(),
    page: z.number().optional(),
    limit: z.number().optional(),
});

// =====================================
// Type Inference
// =====================================

export type ExerciseFiltersInput = z.infer<typeof exerciseFiltersSchema>;
export type ExerciseByIdInput = z.infer<typeof exerciseByIdSchema>;
export type ExternalExerciseValidated = z.infer<typeof externalExerciseSchema>;
export type ExternalApiResponseValidated = z.infer<typeof externalApiResponseSchema>;
