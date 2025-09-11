/**
 * Integration tests for graceful degradation in page context
 * Tests that monitoring failures don't crash the application
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkoutMonitoring } from '../hooks/useWorkoutMonitoring';
import { safeInitializeMonitoring } from '../initialization';

// Mock React hooks
vi.mock('react', () => ({
    useEffect: vi.fn((fn) => fn()),
    useState: vi.fn((initial) => [initial, vi.fn()]),
    useCallback: vi.fn((fn) => fn),
}));

describe('Page Integration Graceful Degradation', () => {
    let originalConsole: typeof console;
    let mockConsole: any;
    let originalPerformance: typeof performance;

    beforeEach(() => {
        originalConsole = console;
        mockConsole = {
            debug: vi.fn(),
            warn: vi.fn(),
            error: vi.fn(),
            log: vi.fn(),
            info: vi.fn(),
        };
        global.console = mockConsole;

        originalPerformance = global.performance;
    });

    afterEach(() => {
        global.console = originalConsole;
        global.performance = originalPerformance;
        vi.clearAllMocks();
    });

    describe('safeInitializeMonitoring', () => {
        it('should handle missing performance API gracefully', async () => {
            // @ts-ignore
            delete global.performance;

            const result = await safeInitializeMonitoring('TestPage');

            expect(result.success).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
            expect(result.errors.some(error => error.includes('Performance API'))).toBe(true);
        });

        it('should succeed when all dependencies are available', async () => {
            // Ensure performance API is available
            global.performance = {
                now: vi.fn(() => 123.456),
            } as any;

            const result = await safeInitializeMonitoring('TestPage');

            expect(result.success).toBe(true);
            expect(result.healthy).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should never throw even with completely broken environment', async () => {
            // Break everything
            // @ts-ignore
            delete global.performance;
            // @ts-ignore
            delete global.console;
            // @ts-ignore
            delete global.JSON;

            // Should not throw
            const result = await safeInitializeMonitoring('TestPage');

            expect(result.success).toBe(false);
        });
    });

    describe('useWorkoutMonitoring graceful degradation', () => {
        it('should provide fallback functions when monitoring fails', () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'development';

            // Break performance API
            // @ts-ignore
            delete global.performance;

            const monitoring = useWorkoutMonitoring('TestComponent', 'test_user');

            // Should have all expected functions
            expect(typeof monitoring.trackUserAction).toBe('function');
            expect(typeof monitoring.trackPageLoad).toBe('function');
            expect(typeof monitoring.trackUserInteraction).toBe('function');
            expect(typeof monitoring.trackExerciseInteraction).toBe('function');
            expect(typeof monitoring.trackFilter).toBe('function');
            expect(typeof monitoring.trackSearch).toBe('function');

            // Functions should not throw when called
            expect(() => {
                monitoring.trackUserAction('test');
                monitoring.trackPageLoad('test', 100);
                monitoring.trackUserInteraction('test');
                monitoring.trackExerciseInteraction('1', 'test', 'view');
                monitoring.trackFilter('muscle', 'chest');
                monitoring.trackSearch('test', 5);
            }).not.toThrow();

            process.env.NODE_ENV = originalEnv;
        });

        it('should indicate monitoring status correctly', () => {
            const monitoring = useWorkoutMonitoring('TestComponent', 'test_user');

            expect(monitoring._monitoringStatus).toBeDefined();
            expect(monitoring._monitoringStatus.componentName).toBe('TestComponent');
            expect(monitoring._monitoringStatus.userId).toBe('test_user');
            expect(typeof monitoring._monitoringStatus.initialized).toBe('boolean');
            expect(typeof monitoring._monitoringStatus.healthy).toBe('boolean');
        });
    });

    describe('Page-level error scenarios', () => {
        it('should handle monitoring initialization failure in page context', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'development';

            // Simulate page initialization with broken monitoring
            // @ts-ignore
            delete global.performance;

            let monitoringInitialized = false;
            let pageError = null;

            try {
                const initResult = await safeInitializeMonitoring('ExercisesExplorerPage');

                if (initResult.success) {
                    monitoringInitialized = true;
                } else {
                    // Page should continue without monitoring
                    monitoringInitialized = false;
                }
            } catch (error) {
                pageError = error;
                monitoringInitialized = false;
            }

            // Page should not crash
            expect(pageError).toBeNull();
            expect(monitoringInitialized).toBe(false);

            process.env.NODE_ENV = originalEnv;
        });

        it('should handle exercise interaction tracking failures gracefully', () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'development';

            const monitoring = useWorkoutMonitoring('ExerciseCard', 'test_user');

            // Simulate tracking an exercise interaction that might fail
            let trackingError = null;

            try {
                // This should not throw even if monitoring is broken
                monitoring.trackExerciseInteraction('exercise_1', 'Push Up', 'view');
                monitoring.trackExerciseInteraction('exercise_1', 'Push Up', 'favorite');
                monitoring.trackExerciseInteraction('exercise_1', 'Push Up', 'start');
            } catch (error) {
                trackingError = error;
            }

            expect(trackingError).toBeNull();

            process.env.NODE_ENV = originalEnv;
        });

        it('should handle filter tracking failures gracefully', () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'development';

            const monitoring = useWorkoutMonitoring('WorkoutPage', 'test_user');

            let trackingError = null;

            try {
                // These should not throw even if monitoring is broken
                monitoring.trackFilter('muscle', 'chest', 10);
                monitoring.trackFilter('equipment', 'dumbbell', 5);
                monitoring.trackSearch('push up', 3);
            } catch (error) {
                trackingError = error;
            }

            expect(trackingError).toBeNull();

            process.env.NODE_ENV = originalEnv;
        });
    });

    describe('Production environment behavior', () => {
        it('should be silent in production when monitoring fails', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'production';

            // Break monitoring
            // @ts-ignore
            delete global.performance;

            const result = await safeInitializeMonitoring('ProductionPage');
            const monitoring = useWorkoutMonitoring('ProductionComponent', 'user');

            // Should not log warnings in production
            expect(mockConsole.warn).not.toHaveBeenCalled();
            expect(mockConsole.debug).not.toHaveBeenCalled();

            // But should still work
            expect(result).toBeDefined();
            expect(monitoring).toBeDefined();

            process.env.NODE_ENV = originalEnv;
        });
    });
});