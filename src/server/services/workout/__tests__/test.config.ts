/**
 * Test Configuration for Workout API Tests
 * Centralized configuration for all workout-related tests
 */

import { expect, vi } from 'vitest';

export const TEST_CONFIG = {
    // Performance thresholds
    PERFORMANCE: {
        MAX_RESPONSE_TIME: 2000, // 2 seconds
        MAX_SEARCH_TIME: 1000, // 1 second for search
        MAX_CACHE_TIME: 100, // 100ms for cached responses
        CONCURRENT_USERS: 50,
        REQUESTS_PER_USER: 10,
    },

    // Cache configuration
    CACHE: {
        DEFAULT_TTL: 5 * 60 * 1000, // 5 minutes
        FILTER_OPTIONS_TTL: 60 * 60 * 1000, // 1 hour
        EXERCISE_DETAILS_TTL: 24 * 60 * 60 * 1000, // 24 hours
        HIT_RATE_THRESHOLD: 0.7, // 70% cache hit rate expected
    },

    // Load testing
    LOAD: {
        LIGHT_LOAD: 10,
        MEDIUM_LOAD: 50,
        HEAVY_LOAD: 100,
        STRESS_LOAD: 200,
        MAX_TOTAL_TEST_TIME: 30000, // 30 seconds
        SUCCESS_RATE_THRESHOLD: 0.9, // 90% success rate
    },

    // External API simulation
    EXTERNAL_API: {
        BASE_LATENCY: 100, // 100ms base latency
        MAX_LATENCY: 500, // 500ms max latency
        FAILURE_RATE: 0.05, // 5% failure rate
        RATE_LIMIT: 100, // requests per minute
        CIRCUIT_BREAKER_THRESHOLD: 5, // failures before opening
    },

    // Test data
    DATA: {
        MOCK_EXERCISES_COUNT: 100,
        MOCK_MUSCLES: ['pectorals', 'biceps', 'quadriceps', 'triceps', 'glutes', 'hamstrings', 'deltoids', 'lats'],
        MOCK_EQUIPMENT: ['body weight', 'barbell', 'dumbbell', 'cable', 'kettlebell', 'resistance band'],
        MOCK_BODY_PARTS: ['chest', 'back', 'legs', 'shoulders', 'arms', 'core'],
    },

    // Test timeouts
    TIMEOUTS: {
        UNIT_TEST: 5000, // 5 seconds
        INTEGRATION_TEST: 15000, // 15 seconds
        PERFORMANCE_TEST: 60000, // 60 seconds
        LOAD_TEST: 120000, // 2 minutes
    },
};

/**
 * Generate mock exercise data for testing
 */
export function generateMockExercises(count: number = TEST_CONFIG.DATA.MOCK_EXERCISES_COUNT) {
    return Array.from({ length: count }, (_, i) => ({
        id: `${i + 1}`,
        name: `Exercise ${i + 1}`,
        bodyPart: TEST_CONFIG.DATA.MOCK_BODY_PARTS[i % TEST_CONFIG.DATA.MOCK_BODY_PARTS.length]!,
        equipment: TEST_CONFIG.DATA.MOCK_EQUIPMENT[i % TEST_CONFIG.DATA.MOCK_EQUIPMENT.length]!,
        gifUrl: `https://example.com/exercise${i + 1}.gif`,
        target: TEST_CONFIG.DATA.MOCK_MUSCLES[i % TEST_CONFIG.DATA.MOCK_MUSCLES.length]!,
        secondaryMuscles: [
            TEST_CONFIG.DATA.MOCK_MUSCLES[(i + 1) % TEST_CONFIG.DATA.MOCK_MUSCLES.length]!,
            TEST_CONFIG.DATA.MOCK_MUSCLES[(i + 2) % TEST_CONFIG.DATA.MOCK_MUSCLES.length]!,
        ],
        instructions: [
            `Instruction 1 for exercise ${i + 1}`,
            `Instruction 2 for exercise ${i + 1}`,
            `Instruction 3 for exercise ${i + 1}`,
        ],
    }));
}

/**
 * Create mock fetch implementation with configurable behavior
 */
export function createMockFetch(options: {
    latency?: number;
    failureRate?: number;
    exercises?: any[];
    muscles?: string[];
    equipment?: string[];
    bodyParts?: string[];
} = {}) {
    const {
        latency = TEST_CONFIG.EXTERNAL_API.BASE_LATENCY,
        failureRate = 0,
        exercises = generateMockExercises(20),
        muscles = TEST_CONFIG.DATA.MOCK_MUSCLES,
        equipment = TEST_CONFIG.DATA.MOCK_EQUIPMENT,
        bodyParts = TEST_CONFIG.DATA.MOCK_BODY_PARTS,
    } = options;

    return vi.fn().mockImplementation(async (url: string) => {
        // Simulate network latency
        if (latency > 0) {
            await new Promise(resolve => setTimeout(resolve, latency + Math.random() * latency * 0.5));
        }

        // Simulate failures
        if (Math.random() < failureRate) {
            throw new Error('Simulated network failure');
        }

        // Route to appropriate mock data
        if (url.includes('/exercises/targetList')) {
            return {
                ok: true,
                status: 200,
                json: async () => muscles,
            };
        }
        if (url.includes('/exercises/equipmentList')) {
            return {
                ok: true,
                status: 200,
                json: async () => equipment,
            };
        }
        if (url.includes('/exercises/bodyPartList')) {
            return {
                ok: true,
                status: 200,
                json: async () => bodyParts,
            };
        }
        if (url.includes('/exercises/exercise/')) {
            const id = url.split('/').pop();
            const exercise = exercises.find(e => e.id === id);
            return {
                ok: true,
                status: 200,
                json: async () => exercise || exercises[0],
            };
        }

        // Default exercises endpoint with pagination
        const urlObj = new URL(url);
        const limit = parseInt(urlObj.searchParams.get('limit') || '20');
        const offset = parseInt(urlObj.searchParams.get('offset') || '0');

        return {
            ok: true,
            status: 200,
            json: async () => exercises.slice(offset, offset + limit),
        };
    });
}

/**
 * Performance measurement utilities
 */
export class PerformanceMeasurer {
    private measurements: Map<string, number[]> = new Map();

    async measure<T>(name: string, operation: () => Promise<T>): Promise<T> {
        const startTime = Date.now();
        try {
            const result = await operation();
            const duration = Date.now() - startTime;
            this.recordMeasurement(name, duration);
            return result;
        } catch (error) {
            const duration = Date.now() - startTime;
            this.recordMeasurement(`${name}_error`, duration);
            throw error;
        }
    }

    private recordMeasurement(name: string, duration: number) {
        if (!this.measurements.has(name)) {
            this.measurements.set(name, []);
        }
        this.measurements.get(name)!.push(duration);
    }

    getStats(name: string) {
        const measurements = this.measurements.get(name) || [];
        if (measurements.length === 0) {
            return null;
        }

        const sorted = [...measurements].sort((a, b) => a - b);
        return {
            count: measurements.length,
            min: Math.min(...measurements),
            max: Math.max(...measurements),
            avg: measurements.reduce((sum, val) => sum + val, 0) / measurements.length,
            median: sorted[Math.floor(sorted.length / 2)]!,
            p95: sorted[Math.floor(sorted.length * 0.95)]!,
            p99: sorted[Math.floor(sorted.length * 0.99)]!,
        };
    }

    getAllStats() {
        const stats: Record<string, any> = {};
        for (const [name] of this.measurements) {
            stats[name] = this.getStats(name);
        }
        return stats;
    }

    reset() {
        this.measurements.clear();
    }
}

/**
 * Test utilities for common operations
 */
export class TestUtils {
    static async waitFor(condition: () => boolean, timeout: number = 5000, interval: number = 100): Promise<void> {
        const startTime = Date.now();
        while (!condition() && Date.now() - startTime < timeout) {
            await new Promise(resolve => setTimeout(resolve, interval));
        }
        if (!condition()) {
            throw new Error(`Condition not met within ${timeout}ms`);
        }
    }

    static async retry<T>(
        operation: () => Promise<T>,
        maxAttempts: number = 3,
        delay: number = 1000
    ): Promise<T> {
        let lastError: Error;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                return await operation();
            } catch (error) {
                lastError = error as Error;
                if (attempt < maxAttempts) {
                    await new Promise(resolve => setTimeout(resolve, delay * attempt));
                }
            }
        }
        throw lastError!;
    }

    static generateRandomFilters() {
        const muscles = TEST_CONFIG.DATA.MOCK_MUSCLES;
        const equipment = TEST_CONFIG.DATA.MOCK_EQUIPMENT;

        return {
            page: Math.floor(Math.random() * 5) + 1,
            limit: [10, 20, 50][Math.floor(Math.random() * 3)]!,
            muscles: Math.random() > 0.5 ? [muscles[Math.floor(Math.random() * muscles.length)]!] : undefined,
            equipment: Math.random() > 0.5 ? [equipment[Math.floor(Math.random() * equipment.length)]!] : undefined,
        };
    }

    static createLoadTestScenario(userCount: number, requestsPerUser: number) {
        return Array.from({ length: userCount }, (_, userId) => ({
            userId: `load-test-user-${userId}`,
            requests: Array.from({ length: requestsPerUser }, () => this.generateRandomFilters()),
        }));
    }
}

/**
 * Mock setup helpers
 */
export function setupTestEnvironment() {
    // Set test environment variables safely
    Object.assign(process.env, {
        NODE_ENV: 'test',
        RAPIDAPI_KEY: 'test-api-key'
    });

    // Mock AbortSignal.timeout if not available
    if (!AbortSignal.timeout) {
        Object.defineProperty(AbortSignal, 'timeout', {
            value: vi.fn(() => ({
                aborted: false,
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
            })),
            writable: true,
        });
    }
}

/**
 * Assertion helpers for common test patterns
 */
export class TestAssertions {
    static assertPerformance(duration: number, maxDuration: number, operation: string) {
        expect(duration).toBeLessThan(maxDuration);
        if (duration > maxDuration * 0.8) {
            console.warn(`${operation} took ${duration}ms, approaching limit of ${maxDuration}ms`);
        }
    }

    static assertCacheHitRate(hitRate: number, threshold: number = TEST_CONFIG.CACHE.HIT_RATE_THRESHOLD) {
        expect(hitRate).toBeGreaterThan(threshold);
    }

    static assertSuccessRate(successRate: number, threshold: number = TEST_CONFIG.LOAD.SUCCESS_RATE_THRESHOLD) {
        expect(successRate).toBeGreaterThan(threshold);
    }

    static assertExerciseListResponse(response: any) {
        expect(response).toBeDefined();
        expect(response.exercises).toBeDefined();
        expect(Array.isArray(response.exercises)).toBe(true);
        expect(response.pagination).toBeDefined();
        expect(response.pagination.page).toBeGreaterThan(0);
        expect(response.pagination.limit).toBeGreaterThan(0);
        expect(response.pagination.total).toBeGreaterThanOrEqual(0);
        expect(typeof response.pagination.hasNext).toBe('boolean');
        expect(typeof response.pagination.hasPrevious).toBe('boolean');
        expect(response.filters).toBeDefined();
    }

    static assertExercise(exercise: any) {
        expect(exercise).toBeDefined();
        expect(exercise.id).toBeDefined();
        expect(exercise.name).toBeDefined();
        expect(exercise.bodyPart).toBeDefined();
        expect(exercise.equipment).toBeDefined();
        expect(exercise.target).toBeDefined();
        expect(Array.isArray(exercise.secondaryMuscles)).toBe(true);
        expect(Array.isArray(exercise.instructions)).toBe(true);
    }
}

export default TEST_CONFIG;