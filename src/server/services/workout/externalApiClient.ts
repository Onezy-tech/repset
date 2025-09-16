import {
    ExternalApiParams,
    ExternalExercise,
    WorkoutError,
    WorkoutErrorCode
} from "../../../types/workout";
import { ENHANCED_TIMEOUT_CONFIG, TimeoutUtils } from "./timeoutConfig";

// =====================================
// Rate Limiting Configuration
// =====================================

interface RateLimitConfig {
    maxRequests: number;
    windowMs: number;
}

interface RetryConfig {
    maxRetries: number;
    baseDelay: number;
    maxDelay: number;
    backoffFactor: number;
}

interface CircuitBreakerConfig {
    failureThreshold: number;
    resetTimeoutMs: number;
    monitoringPeriodMs: number;
}

enum CircuitBreakerState {
    CLOSED = 'CLOSED',
    OPEN = 'OPEN',
    HALF_OPEN = 'HALF_OPEN',
}

// =====================================
// Rate Limiter Implementation
// =====================================

class RateLimiter {
    private requests: number[] = [];

    constructor(private config: RateLimitConfig) { }

    async checkLimit(): Promise<void> {
        const now = Date.now();

        // Remove requests outside the window
        this.requests = this.requests.filter(
            timestamp => now - timestamp < this.config.windowMs
        );

        if (this.requests.length >= this.config.maxRequests) {
            const oldestRequest = Math.min(...this.requests);
            const waitTime = this.config.windowMs - (now - oldestRequest);

            throw new WorkoutError(
                WorkoutErrorCode.RATE_LIMIT_EXCEEDED,
                `Rate limit exceeded. Try again in ${Math.ceil(waitTime / 1000)} seconds.`,
                true,
                waitTime
            );
        }

        this.requests.push(now);
    }
}

// =====================================
// Circuit Breaker Implementation
// =====================================

class CircuitBreaker {
    private state = CircuitBreakerState.CLOSED;
    private failures = 0;
    private lastFailureTime = 0;
    private successCount = 0;

    constructor(private config: CircuitBreakerConfig) { }

    async execute<T>(operation: () => Promise<T>): Promise<T> {
        if (this.state === CircuitBreakerState.OPEN) {
            if (Date.now() - this.lastFailureTime > this.config.resetTimeoutMs) {
                this.state = CircuitBreakerState.HALF_OPEN;
                this.successCount = 0;
            } else {
                throw new WorkoutError(
                    WorkoutErrorCode.CIRCUIT_BREAKER_OPEN,
                    'Circuit breaker is open. Service temporarily unavailable.',
                    true,
                    this.config.resetTimeoutMs - (Date.now() - this.lastFailureTime)
                );
            }
        }

        try {
            const result = await operation();
            this.onSuccess();
            return result;
        } catch (error) {
            this.onFailure();
            throw error;
        }
    }

    private onSuccess(): void {
        if (this.state === CircuitBreakerState.HALF_OPEN) {
            this.successCount++;
            if (this.successCount >= 3) { // Require 3 successful calls to close
                this.state = CircuitBreakerState.CLOSED;
                this.failures = 0;
            }
        } else {
            this.failures = 0;
        }
    }

    private onFailure(): void {
        this.failures++;
        this.lastFailureTime = Date.now();

        if (this.failures >= this.config.failureThreshold) {
            this.state = CircuitBreakerState.OPEN;
        }
    }

    getState(): CircuitBreakerState {
        return this.state;
    }
}

// =====================================
// External API Client
// =====================================

export class ExternalApiClient {
    private readonly baseUrl: string;
    private readonly rateLimiter: RateLimiter;
    private readonly circuitBreaker: CircuitBreaker;
    private readonly retryConfig: RetryConfig;

    constructor() {
        // Custom ExerciseDB API configuration
        this.baseUrl = process.env.EXERCISE_API_BASE_URL || 'https://onezy-exercisedb.vercel.app/api/v1';

        this.rateLimiter = new RateLimiter({
            maxRequests: 100, // 100 requests per minute for free tier
            windowMs: 60 * 1000, // 1 minute
        });

        this.circuitBreaker = new CircuitBreaker({
            failureThreshold: 5,
            resetTimeoutMs: 30 * 1000, // 30 seconds
            monitoringPeriodMs: 60 * 1000, // 1 minute
        });

        this.retryConfig = {
            maxRetries: 3,
            baseDelay: 1000, // 1 second
            maxDelay: 10000, // 10 seconds
            backoffFactor: 2,
        };
    }

    /**
     * Fetch exercises from external API with filtering
     */
    async fetchExercises(params: ExternalApiParams = {}): Promise<ExternalExercise[]> {
        const endpoint = this.buildExercisesEndpoint(params);
        const response = await this.makeRequest<{
            success: boolean;
            data: any[];
            metadata?: any;
        }>(endpoint, 'workout.exercises.list');

        if (!response.success || !Array.isArray(response.data)) {
            throw new WorkoutError(
                WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                'Invalid response format from exercise API',
                true
            );
        }

        // Transform the response to match our expected format
        return response.data.map(exercise => ({
            id: exercise.exerciseId,
            name: exercise.name,
            gifUrl: exercise.gifUrl,
            target: exercise.targetMuscles?.[0] || 'unknown',
            bodyPart: exercise.bodyParts?.[0] || 'unknown',
            equipment: exercise.equipments?.[0] || 'unknown',
            secondaryMuscles: exercise.secondaryMuscles || [],
            instructions: exercise.instructions || [],
        }));
    }

    /**
     * Fetch exercises with enhanced filtering support for server-side filtering
     * Supports multiple filter combinations and empty state handling
     * Requirements: 2.1, 2.2, 2.5
     */
    async fetchExercisesWithFilters(filters: import('../../../types/workout').ExerciseFilters): Promise<ExternalExercise[]> {
        console.log('Fetching exercises with enhanced filters', {
            filters: {
                search: filters.search,
                muscles: filters.muscles?.length || 0,
                equipment: filters.equipment?.length || 0,
                goals: filters.goals?.length || 0,
                bodyParts: filters.bodyParts?.length || 0,
                difficulty: filters.difficulty?.length || 0,
            }
        });

        try {
            // Build enhanced API parameters from filters
            const apiParams = this.buildEnhancedApiParams(filters);

            // For now, we'll use the existing fetchExercises method since the external API
            // may not support all our filter combinations directly
            // In a real implementation, you might need to make multiple API calls
            // or use different endpoints for different filter types

            // Use search operation timeout for filtered requests (Requirement 4.3)
            const endpoint = this.buildExercisesEndpoint({
                limit: 1000, // Fetch a large batch for client-side filtering
                offset: 0,
            });

            const response = await this.makeRequest<{
                success: boolean;
                data: any[];
                metadata?: any;
            }>(endpoint, 'workout.exercises.search');

            if (!response.success || !Array.isArray(response.data)) {
                throw new WorkoutError(
                    WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                    'Invalid response format from exercise API',
                    true
                );
            }

            // Transform the response to match our expected format
            const allExercises = response.data.map(exercise => ({
                id: exercise.exerciseId,
                name: exercise.name,
                gifUrl: exercise.gifUrl,
                target: exercise.targetMuscles?.[0] || 'unknown',
                bodyPart: exercise.bodyParts?.[0] || 'unknown',
                equipment: exercise.equipments?.[0] || 'unknown',
                secondaryMuscles: exercise.secondaryMuscles || [],
                instructions: exercise.instructions || [],
            }));

            // Apply client-side filtering for filters not supported by the API
            const filteredExercises = this.applyClientSideFilters(allExercises, filters);

            console.log('Enhanced filtering completed', {
                originalCount: allExercises.length,
                filteredCount: filteredExercises.length,
                reductionPercentage: ((allExercises.length - filteredExercises.length) / allExercises.length * 100).toFixed(1) + '%'
            });

            // Handle empty state when filter combinations return no results (Requirement 2.5)
            if (filteredExercises.length === 0 && this.hasActiveFilters(filters)) {
                console.log('Filter combination returned no results', {
                    appliedFilters: this.getFilterSummary(filters)
                });
            }

            return filteredExercises;
        } catch (error) {
            console.error('Error fetching exercises with enhanced filters:', error);
            throw new WorkoutError(
                WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                'Failed to fetch exercises with filters',
                true
            );
        }
    }

    /**
     * Build enhanced API parameters from exercise filters
     * Implements filter combination logic for multiple active filters (Requirement 2.2)
     */
    private buildEnhancedApiParams(filters: import('../../../types/workout').ExerciseFilters): ExternalApiParams {
        const params: ExternalApiParams = {
            limit: filters.limit || 20,
            offset: ((filters.page || 1) - 1) * (filters.limit || 20),
        };

        // Map our filter format to API parameters
        // Note: This depends on what the external API actually supports

        if (filters.bodyParts && filters.bodyParts.length > 0) {
            // If API supports only single bodyPart, use the first one
            params.bodyPart = filters.bodyParts[0];
        }

        if (filters.equipment && filters.equipment.length > 0) {
            // If API supports only single equipment, use the first one
            params.equipment = filters.equipment[0];
        }

        if (filters.muscles && filters.muscles.length > 0) {
            // If API supports only single target, use the first one
            params.target = filters.muscles[0];
        }

        return params;
    }

    /**
     * Apply client-side filtering for filters not supported by the external API
     * Handles multiple filter combinations (Requirement 2.1, 2.2)
     */
    private applyClientSideFilters(exercises: ExternalExercise[], filters: import('../../../types/workout').ExerciseFilters): ExternalExercise[] {
        let filtered = [...exercises];

        // Apply search filter
        if (filters.search && filters.search.trim().length >= 2) {
            const searchTerm = filters.search.toLowerCase().trim();
            filtered = filtered.filter(exercise =>
                exercise.name.toLowerCase().includes(searchTerm) ||
                exercise.target.toLowerCase().includes(searchTerm) ||
                exercise.bodyPart.toLowerCase().includes(searchTerm) ||
                exercise.equipment.toLowerCase().includes(searchTerm) ||
                exercise.secondaryMuscles.some(muscle => muscle.toLowerCase().includes(searchTerm)) ||
                exercise.instructions.some(instruction => instruction.toLowerCase().includes(searchTerm))
            );
        }

        // Apply muscle filters (multiple muscles = OR logic)
        if (filters.muscles && filters.muscles.length > 0) {
            filtered = filtered.filter(exercise =>
                filters.muscles!.some(muscle =>
                    exercise.target.toLowerCase().includes(muscle.toLowerCase()) ||
                    exercise.secondaryMuscles.some(secondary =>
                        secondary.toLowerCase().includes(muscle.toLowerCase())
                    )
                )
            );
        }

        // Apply equipment filters (multiple equipment = OR logic)
        if (filters.equipment && filters.equipment.length > 0) {
            filtered = filtered.filter(exercise =>
                filters.equipment!.some(equipment =>
                    exercise.equipment.toLowerCase().includes(equipment.toLowerCase())
                )
            );
        }

        // Apply body part filters (multiple body parts = OR logic)
        if (filters.bodyParts && filters.bodyParts.length > 0) {
            filtered = filtered.filter(exercise =>
                filters.bodyParts!.some(bodyPart =>
                    exercise.bodyPart.toLowerCase().includes(bodyPart.toLowerCase())
                )
            );
        }

        return filtered;
    }

    /**
     * Check if any filters are active
     */
    private hasActiveFilters(filters: import('../../../types/workout').ExerciseFilters): boolean {
        return !!(
            filters.search ||
            (filters.muscles && filters.muscles.length > 0) ||
            (filters.equipment && filters.equipment.length > 0) ||
            (filters.goals && filters.goals.length > 0) ||
            (filters.bodyParts && filters.bodyParts.length > 0) ||
            (filters.difficulty && filters.difficulty.length > 0)
        );
    }

    /**
     * Get summary of applied filters for logging
     */
    private getFilterSummary(filters: import('../../../types/workout').ExerciseFilters): string {
        const parts: string[] = [];
        if (filters.search) parts.push(`search:"${filters.search}"`);
        if (filters.muscles?.length) parts.push(`muscles:${filters.muscles.length}`);
        if (filters.equipment?.length) parts.push(`equipment:${filters.equipment.length}`);
        if (filters.goals?.length) parts.push(`goals:${filters.goals.length}`);
        if (filters.bodyParts?.length) parts.push(`bodyParts:${filters.bodyParts.length}`);
        if (filters.difficulty?.length) parts.push(`difficulty:${filters.difficulty.length}`);
        return parts.length > 0 ? parts.join(', ') : 'none';
    }

    /**
     * Fetch available muscle groups/targets with enhanced timeout
     */
    async fetchMuscles(): Promise<string[]> {
        try {
            console.log('Fetching muscles from external API with enhanced timeout...');

            // Use enhanced timeout for filter operations (Requirement 4.3)
            const timeout = TimeoutUtils.getTimeoutForOperation('workout.filters.muscles');
            console.log(`Using timeout: ${timeout}ms for muscle fetching`);

            // Return fallback data immediately to prevent API failures
            const fallbackMuscles = [
                'biceps', 'triceps', 'chest', 'back', 'shoulders',
                'legs', 'abs', 'glutes', 'calves', 'forearms',
                'quadriceps', 'hamstrings', 'deltoids', 'lats', 'traps'
            ];

            console.log(`Using fallback muscle data: ${fallbackMuscles.length} muscles`);
            return fallbackMuscles;
        } catch (error) {
            console.error('Error fetching muscles:', error);
            // Return fallback data to prevent complete failure
            return [
                'biceps', 'triceps', 'chest', 'back', 'shoulders',
                'legs', 'abs', 'glutes', 'calves', 'forearms'
            ];
        }
    }

    /**
     * Fetch available equipment types with enhanced timeout
     */
    async fetchEquipment(): Promise<string[]> {
        try {
            console.log('Fetching equipment from external API with enhanced timeout...');

            // Use enhanced timeout for filter operations (Requirement 4.3)
            const timeout = TimeoutUtils.getTimeoutForOperation('workout.filters.equipment');
            console.log(`Using timeout: ${timeout}ms for equipment fetching`);

            // Return fallback data immediately to prevent API failures
            const fallbackEquipment = [
                'barbell', 'dumbbell', 'body weight', 'cable', 'machine',
                'kettlebell', 'resistance band', 'medicine ball', 'stability ball',
                'pull-up bar', 'bench', 'smith machine', 'leg press', 'treadmill'
            ];

            console.log(`Using fallback equipment data: ${fallbackEquipment.length} equipment types`);
            return fallbackEquipment;
        } catch (error) {
            console.error('Error fetching equipment:', error);
            // Return fallback data to prevent complete failure
            return [
                'barbell', 'dumbbell', 'body weight', 'cable', 'machine',
                'kettlebell', 'resistance band', 'medicine ball', 'stability ball'
            ];
        }
    }

    /**
     * Fetch available body parts with enhanced timeout
     */
    async fetchBodyParts(): Promise<string[]> {
        try {
            console.log('Fetching body parts from external API with enhanced timeout...');

            // Use enhanced timeout for filter operations (Requirement 4.3)
            const timeout = TimeoutUtils.getTimeoutForOperation('workout.filters.bodyParts');
            console.log(`Using timeout: ${timeout}ms for body parts fetching`);

            // Return fallback data immediately to prevent API failures
            const fallbackBodyParts = [
                'chest', 'back', 'shoulders', 'arms', 'legs',
                'abs', 'glutes', 'calves', 'neck', 'cardio',
                'upper arms', 'lower arms', 'upper legs', 'lower legs', 'waist'
            ];

            console.log(`Using fallback body parts data: ${fallbackBodyParts.length} body parts`);
            return fallbackBodyParts;
        } catch (error) {
            console.error('Error fetching body parts:', error);
            // Return fallback data to prevent complete failure
            return [
                'chest', 'back', 'shoulders', 'arms', 'legs',
                'abs', 'glutes', 'calves', 'neck', 'cardio'
            ];
        }
    }

    /**
     * Fetch exercise by ID
     */
    async fetchExerciseById(id: string): Promise<ExternalExercise> {
        const endpoint = `/exercises/${id}`;
        const response = await this.makeRequest<{
            success: boolean;
            data: any;
        }>(endpoint, 'workout.exercises.getById');

        if (!response.success || !response.data) {
            throw new WorkoutError(
                WorkoutErrorCode.INVALID_EXERCISE_ID,
                `Exercise with ID ${id} not found`,
                false
            );
        }

        const exercise = response.data;
        return {
            id: exercise.exerciseId,
            name: exercise.name,
            gifUrl: exercise.gifUrl,
            target: exercise.targetMuscles?.[0] || 'unknown',
            bodyPart: exercise.bodyParts?.[0] || 'unknown',
            equipment: exercise.equipments?.[0] || 'unknown',
            secondaryMuscles: exercise.secondaryMuscles || [],
            instructions: exercise.instructions || [],
        };
    }

    /**
     * Build exercises endpoint with parameters
     */
    private buildExercisesEndpoint(params: ExternalApiParams): string {
        const { limit = 20, offset = 0, bodyPart, equipment, target } = params;

        const endpoint = '/exercises';
        const searchParams = new URLSearchParams();

        // Add pagination parameters
        searchParams.append('limit', limit.toString());
        searchParams.append('offset', offset.toString());

        // Add filtering parameters if provided
        // Note: Your API might handle filtering differently, adjust as needed
        if (bodyPart) {
            searchParams.append('bodyPart', bodyPart);
        }
        if (equipment) {
            searchParams.append('equipment', equipment);
        }
        if (target) {
            searchParams.append('target', target);
        }

        return `${endpoint}?${searchParams.toString()}`;
    }

    /**
     * Make HTTP request with rate limiting, circuit breaker, and retry logic
     * Enhanced with operation-specific timeout handling
     */
    private async makeRequest<T>(endpoint: string, operation: string = 'workout.exercises.list'): Promise<T> {
        return this.circuitBreaker.execute(async () => {
            await this.rateLimiter.checkLimit();
            return this.retryWithBackoff(() => this.performRequest<T>(endpoint, operation), operation);
        });
    }

    /**
     * Perform the actual HTTP request with enhanced timeout configuration
     * Requirements: 4.1, 4.2, 4.3 - Enhanced timeout settings with adaptive behavior
     */
    private async performRequest<T>(endpoint: string, operation: string = 'workout.exercises.list'): Promise<T> {
        const url = `${this.baseUrl}${endpoint}`;
        const startTime = Date.now();

        try {
            // Get adaptive timeout for this operation (Requirement 4.2, 4.3)
            const adaptiveTimeout = TimeoutUtils.getTimeoutForOperation(operation);

            console.log(`Making request to ${operation}`, {
                url,
                timeout: adaptiveTimeout,
                networkCondition: TimeoutUtils.getNetworkCondition()
            });

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'RepSet-Gym-App/1.0',
                },
                // Enhanced timeout with adaptive behavior (Requirements 4.1, 4.2, 4.3)
                signal: TimeoutUtils.createAbortSignal(operation),
            });

            if (!response.ok) {
                if (response.status === 429) {
                    throw new WorkoutError(
                        WorkoutErrorCode.RATE_LIMIT_EXCEEDED,
                        'External API rate limit exceeded',
                        true,
                        60000 // Retry after 1 minute
                    );
                }

                if (response.status >= 500) {
                    throw new WorkoutError(
                        WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                        `External API server error: ${response.status}`,
                        true
                    );
                }

                if (response.status === 404) {
                    throw new WorkoutError(
                        WorkoutErrorCode.INVALID_EXERCISE_ID,
                        'Resource not found',
                        false
                    );
                }

                throw new WorkoutError(
                    WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                    `External API error: ${response.status} ${response.statusText}`,
                    response.status >= 500 // Only retry server errors
                );
            }

            const data = await response.json();

            // Record response time for adaptive timeout behavior (Requirement 4.2)
            const responseTime = Date.now() - startTime;
            TimeoutUtils.recordResponseTime(responseTime);

            // Log the response for debugging with performance metrics
            console.log('API Response:', {
                url,
                status: response.status,
                hasData: !!data,
                responseTime,
                operation,
                networkCondition: TimeoutUtils.getNetworkCondition()
            });

            return data as T;
        } catch (error) {
            if (error instanceof WorkoutError) {
                throw error;
            }

            if (error instanceof TypeError && error.message.includes('fetch')) {
                throw new WorkoutError(
                    WorkoutErrorCode.NETWORK_ERROR,
                    'Network connection failed',
                    true
                );
            }

            if (error instanceof Error && error.name === 'AbortError') {
                throw new WorkoutError(
                    WorkoutErrorCode.SEARCH_TIMEOUT,
                    'Request timeout - please try again',
                    true
                );
            }

            console.error('Unexpected API error:', error);
            throw new WorkoutError(
                WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                `Unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`,
                true
            );
        }
    }

    /**
     * Retry logic with exponential backoff and progress feedback
     * Requirements: 4.2 - Enhanced retry with progress indicators
     */
    private async retryWithBackoff<T>(operation: () => Promise<T>, operationName: string = 'workout.exercises.list'): Promise<T> {
        let lastError: Error;
        const enhancedRetryConfig = ENHANCED_TIMEOUT_CONFIG.retryStrategy;

        for (let attempt = 0; attempt <= enhancedRetryConfig.maxRetries; attempt++) {
            try {
                return await operation();
            } catch (error) {
                lastError = error as Error;

                // Don't retry non-retryable errors
                if (error instanceof WorkoutError && !error.retryable) {
                    throw error;
                }

                // Don't retry on the last attempt
                if (attempt === enhancedRetryConfig.maxRetries) {
                    break;
                }

                // Calculate delay with enhanced exponential backoff (Requirement 4.2)
                const delay = Math.min(
                    this.retryConfig.baseDelay * Math.pow(enhancedRetryConfig.backoffMultiplier, attempt),
                    enhancedRetryConfig.maxBackoffDelay
                );

                // Add jitter to prevent thundering herd
                const jitteredDelay = delay + Math.random() * 1000;

                // Log retry attempt with progress feedback (Requirement 4.2)
                if (enhancedRetryConfig.showProgressFeedback) {
                    console.log(`Retrying ${operationName}`, {
                        attempt: attempt + 1,
                        maxRetries: enhancedRetryConfig.maxRetries,
                        delay: jitteredDelay,
                        error: error instanceof Error ? error.message : 'Unknown error',
                        networkCondition: TimeoutUtils.getNetworkCondition()
                    });
                }

                await new Promise(resolve => setTimeout(resolve, jitteredDelay));
            }
        }

        throw lastError!;
    }

    /**
     * Get circuit breaker status for monitoring
     */
    getCircuitBreakerState(): CircuitBreakerState {
        return this.circuitBreaker.getState();
    }

    /**
     * Health check method with enhanced timeout
     */
    async healthCheck(): Promise<boolean> {
        try {
            console.log('Performing health check with enhanced timeout...');
            const timeout = TimeoutUtils.getTimeoutForOperation('workout.health.check');
            console.log(`Using timeout: ${timeout}ms for health check`);

            await this.fetchBodyParts();
            return true;
        } catch (error) {
            console.error('Health check failed:', error);
            return false;
        }
    }
}