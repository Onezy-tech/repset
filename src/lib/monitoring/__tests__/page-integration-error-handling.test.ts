/**
 * Page Integration Error Handling Tests
 * Tests error handling scenarios specifically for page-level integration,
 * focusing on exercises explorer page requirements
 */

import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkoutMonitoring } from '../hooks/useWorkoutMonitoring';

// Mock the monitoring modules
vi.mock('../metrics', () => ({
    usePerformanceTracking: vi.fn(),
}));

vi.mock('../performance', () => ({
    useClientPerformanceMonitoring: vi.fn(),
}));

vi.mock('../userActivity', () => ({
    trackExerciseView: vi.fn(),
    trackExerciseFavorite: vi.fn(),
    trackFilterApplication: vi.fn(),
    trackSearchQuery: vi.fn(),
}));

// Mock the logger
vi.mock('../logger', () => ({
    logger: {
        error: vi.fn(),
        warn: vi.fn(),
        info: vi.fn(),
    },
}));

describe('Page Integration Error Handling Tests', () => {
    let originalConsole: typeof console;
    let mockConsole: any;
    let originalPerformance: typeof performance;
    let originalEnv: string | undefined;

    beforeEach(() => {
        originalConsole = console;
        originalPerformance = global.performance;
        originalEnv = process.env.NODE_ENV;

        mockConsole = {
            debug: vi.fn(),
            warn: vi.fn(),
            error: vi.fn(),
            log: vi.fn(),
        };
        global.console = mockConsole;

        // Reset all mocks
        vi.clearAllMocks();
    });

    afterEach(() => {
        global.console = originalConsole;
        global.performance = originalPerformance;
        process.env.NODE_ENV = originalEnv;
        vi.clearAllMocks();
    });

    describe('Exercises Explorer Page Integration (Requirement 3)', () => {
        it('should render page without JavaScript errors when monitoring fails', async () => {
            const { usePerformanceTracking } = await import('../metrics');
            const { useClientPerformanceMonitoring } = await import('../performance');

            // Simulate complete monitoring failure
            vi.mocked(usePerformanceTracking).mockImplementation(() => {
                throw new Error('Performance tracking initialization failed');
            });

            vi.mocked(useClientPerformanceMonitoring).mockImplementation(() => {
                throw new Error('Client monitoring initialization failed');
            });

            process.env.NODE_ENV = 'production';

            // This should not throw and should provide fallback functionality
            const { result } = renderHook(() =>
                useWorkoutMonitoring('ExercisesExplorerPage', 'user123')
            );

            // Page should still be functional
            expect(result.current).toBeDefined();
            expect(result.current.trackUserAction).toBeInstanceOf(Function);
            expect(result.current.trackPageLoad).toBeInstanceOf(Function);
            expect(result.current.trackExerciseInteraction).toBeInstanceOf(Function);
            expect(result.current.trackFilter).toBeInstanceOf(Function);
            expect(result.current.trackSearch).toBeInstanceOf(Function);

            // Should indicate monitoring is not healthy but initialized
            expect(result.current._monitoringStatus.initialized).toBe(true);
            expect(result.current._monitoringStatus.healthy).toBe(false);
        });

        it('should initialize performance monitoring successfully when dependencies are available', async () => {
            const { usePerformanceTracking } = await import('../metrics');
            const { useClientPerformanceMonitoring } = await import('../performance');

            const mockTrackUserAction = vi.fn();
            const mockTrackPageLoad = vi.fn();
            const mockTrackUserInteraction = vi.fn();

            // Mock successful initialization
            vi.mocked(usePerformanceTracking).mockReturnValue({
                trackUserAction: mockTrackUserAction,
            });

            vi.mocked(useClientPerformanceMonitoring).mockReturnValue({
                trackPageLoad: mockTrackPageLoad,
                trackUserInteraction: mockTrackUserInteraction,
            });

            const { result } = renderHook(() =>
                useWorkoutMonitoring('ExercisesExplorerPage', 'user123')
            );

            // Should initialize successfully
            expect(result.current._monitoringStatus.initialized).toBe(true);
            expect(result.current._monitoringStatus.healthy).toBe(true);

            // Should be able to track page load
            result.current.trackPageLoad('exercises-explorer', 1500);
            expect(mockTrackPageLoad).toHaveBeenCalledWith('exercises-explorer', 1500);
        });

        it('should track user actions without causing crashes during exercise interactions', async () => {
            const { usePerformanceTracking } = await import('../metrics');
            const { useClientPerformanceMonitoring } = await import('../performance');

            const mockTrackUserAction = vi.fn();
            const mockTrackUserInteraction = vi.fn();

            // Mock successful initialization
            vi.mocked(usePerformanceTracking).mockReturnValue({
                trackUserAction: mockTrackUserAction,
            });

            vi.mocked(useClientPerformanceMonitoring).mockReturnValue({
                trackPageLoad: vi.fn(),
                trackUserInteraction: mockTrackUserInteraction,
            });

            const { result } = renderHook(() =>
                useWorkoutMonitoring('ExercisesExplorerPage', 'user123')
            );

            // Should be able to track various exercise interactions without throwing
            expect(() => {
                result.current.trackExerciseInteraction('ex_123', 'Push Up', 'view');
                result.current.trackExerciseInteraction('ex_456', 'Pull Up', 'favorite');
                result.current.trackFilter('muscle', 'chest', 15);
                result.current.trackSearch('push up variations', 8, 250);
                result.current.trackUserAction('exercise_card_click', { exerciseId: 'ex_123' });
            }).not.toThrow();

            // Verify tracking calls were made
            expect(mockTrackUserAction).toHaveBeenCalledWith('exercise_card_click', { exerciseId: 'ex_123' });
        });

        it('should handle runtime errors during exercise interactions gracefully', async () => {
            const { usePerformanceTracking } = await import('../metrics');
            const { useClientPerformanceMonitoring } = await import('../performance');

            let callCount = 0;
            const intermittentTrackingFunction = vi.fn(() => {
                callCount++;
                if (callCount === 2) {
                    throw new Error('Intermittent tracking failure');
                }
            });

            // Mock successful initialization but runtime failures
            vi.mocked(usePerformanceTracking).mockReturnValue({
                trackUserAction: intermittentTrackingFunction,
            });

            vi.mocked(useClientPerformanceMonitoring).mockReturnValue({
                trackPageLoad: vi.fn(),
                trackUserInteraction: vi.fn(),
            });

            process.env.NODE_ENV = 'development';

            const { result } = renderHook(() =>
                useWorkoutMonitoring('ExercisesExplorerPage', 'user123')
            );

            // First call should work
            expect(() => {
                result.current.trackExerciseInteraction('ex_123', 'Push Up', 'view');
            }).not.toThrow();

            // Second call should fail but not crash the page
            expect(() => {
                result.current.trackExerciseInteraction('ex_456', 'Pull Up', 'view');
            }).not.toThrow();

            // Should mark monitoring as unhealthy after runtime error
            expect(result.current._monitoringStatus.healthy).toBe(false);

            // Should log the error in development
            expect(mockConsole.warn).toHaveBeenCalledWith(
                expect.stringContaining('[Monitoring] Failed to track exercise interaction for ExercisesExplorerPage:'),
                expect.any(Error)
            );

            // Subsequent calls should still work (using fallbacks)
            expect(() => {
                result.current.trackExerciseInteraction('ex_789', 'Squat', 'view');
            }).not.toThrow();
        });
    });

    describe('Module Import/Export Error Handling (Requirement 2)', () => {
        it('should handle missing module exports gracefully', async () => {
            // Simulate module import failure
            vi.doMock('../metrics', () => {
                throw new Error('Module not found');
            });

            process.env.NODE_ENV = 'development';

            // Should not crash when module import fails
            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            expect(result.current).toBeDefined();
            expect(result.current._monitoringStatus.healthy).toBe(false);
            expect(result.current._monitoringStatus.initialized).toBe(true);

            // Should provide fallback functions
            expect(() => {
                result.current.trackUserAction('test');
                result.current.trackPageLoad('test', 100);
            }).not.toThrow();
        });

        it('should handle partial module exports correctly', async () => {
            const { usePerformanceTracking } = await import('../metrics');
            const { useClientPerformanceMonitoring } = await import('../performance');

            // Mock partial success - one hook works, one doesn't
            vi.mocked(usePerformanceTracking).mockReturnValue({
                trackUserAction: vi.fn(),
            });

            vi.mocked(useClientPerformanceMonitoring).mockImplementation(() => {
                throw new Error('Client monitoring not available');
            });

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // Should still provide all required functions
            expect(result.current.trackUserAction).toBeInstanceOf(Function);
            expect(result.current.trackPageLoad).toBeInstanceOf(Function);
            expect(result.current.trackUserInteraction).toBeInstanceOf(Function);

            // Should indicate partial failure
            expect(result.current._monitoringStatus.healthy).toBe(false);
        });

        it('should re-export all functions correctly when modules are available', async () => {
            const { usePerformanceTracking } = await import('../metrics');
            const { useClientPerformanceMonitoring } = await import('../performance');

            const mockFunctions = {
                trackUserAction: vi.fn(),
                trackPageLoad: vi.fn(),
                trackUserInteraction: vi.fn(),
            };

            // Mock successful module loading
            vi.mocked(usePerformanceTracking).mockReturnValue({
                trackUserAction: mockFunctions.trackUserAction,
            });

            vi.mocked(useClientPerformanceMonitoring).mockReturnValue({
                trackPageLoad: mockFunctions.trackPageLoad,
                trackUserInteraction: mockFunctions.trackUserInteraction,
            });

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // All functions should be available and working
            result.current.trackUserAction('test');
            result.current.trackPageLoad('test', 100);
            result.current.trackUserInteraction('test');

            expect(mockFunctions.trackUserAction).toHaveBeenCalledWith('test');
            expect(mockFunctions.trackPageLoad).toHaveBeenCalledWith('test', 100);
            expect(mockFunctions.trackUserInteraction).toHaveBeenCalledWith('test');
        });
    });

    describe('Comprehensive Error Recovery (Requirement 4)', () => {
        it('should provide graceful fallbacks when monitoring functions are unavailable', async () => {
            // Simulate complete system unavailability
            vi.doMock('../metrics', () => ({}));
            vi.doMock('../performance', () => ({}));

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // Should provide no-op fallbacks that don't throw
            expect(() => {
                result.current.trackUserAction('test', { data: 'value' });
                result.current.trackPageLoad('test', 1000);
                result.current.trackUserInteraction('click', 500);
                result.current.trackExerciseInteraction('ex1', 'Exercise', 'view');
                result.current.trackFilter('type', 'strength', 10);
                result.current.trackSearch('query', 5, 200);
            }).not.toThrow();

            expect(result.current._monitoringStatus.healthy).toBe(false);
        });

        it('should log errors but continue functioning when tracking fails', async () => {
            const { usePerformanceTracking } = await import('../metrics');

            const throwingFunction = vi.fn(() => {
                throw new Error('Tracking service unavailable');
            });

            vi.mocked(usePerformanceTracking).mockReturnValue({
                trackUserAction: throwingFunction,
            });

            process.env.NODE_ENV = 'development';

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // Should log error but not crash
            result.current.trackUserAction('test_action');

            expect(mockConsole.warn).toHaveBeenCalledWith(
                expect.stringContaining('[Monitoring] Failed to track user action for TestComponent:'),
                expect.any(Error)
            );

            // Should continue functioning
            expect(result.current._monitoringStatus.initialized).toBe(true);
        });

        it('should display helpful error messages for debugging when dependencies are missing', () => {
            // Remove performance API
            // @ts-ignore
            delete global.performance;

            process.env.NODE_ENV = 'development';

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // Should warn about missing dependencies
            expect(mockConsole.warn).toHaveBeenCalledWith(
                expect.stringContaining('[Monitoring] Missing dependencies for TestComponent:'),
                expect.arrayContaining(['Performance API'])
            );

            // Should still provide functionality
            expect(result.current._monitoringStatus.initialized).toBe(true);
            expect(result.current._monitoringStatus.healthy).toBe(false);
        });

        it('should handle multiple consecutive errors without degrading performance', async () => {
            const { usePerformanceTracking } = await import('../metrics');

            const alwaysThrowingFunction = vi.fn(() => {
                throw new Error('Persistent error');
            });

            vi.mocked(usePerformanceTracking).mockReturnValue({
                trackUserAction: alwaysThrowingFunction,
            });

            process.env.NODE_ENV = 'production'; // No logging in production

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // Multiple calls should not crash or degrade performance
            const startTime = performance.now();

            for (let i = 0; i < 10; i++) {
                expect(() => {
                    result.current.trackUserAction(`action_${i}`);
                }).not.toThrow();
            }

            const endTime = performance.now();
            const duration = endTime - startTime;

            // Should complete quickly even with errors
            expect(duration).toBeLessThan(100); // Should complete in less than 100ms

            // Should not spam console in production
            expect(mockConsole.warn).not.toHaveBeenCalled();
        });
    });

    describe('Environment-Specific Error Handling', () => {
        it('should handle development environment error reporting', async () => {
            const { usePerformanceTracking } = await import('../metrics');

            vi.mocked(usePerformanceTracking).mockImplementation(() => {
                throw new Error('Development error');
            });

            process.env.NODE_ENV = 'development';

            renderHook(() => useWorkoutMonitoring('TestComponent', 'user123'));

            // Should log detailed errors in development
            expect(mockConsole.warn).toHaveBeenCalledWith(
                expect.stringContaining('[Monitoring] Failed to initialize hooks for TestComponent:'),
                expect.any(Error)
            );
        });

        it('should handle production environment error reporting', async () => {
            const { usePerformanceTracking } = await import('../metrics');

            vi.mocked(usePerformanceTracking).mockImplementation(() => {
                throw new Error('Production error');
            });

            process.env.NODE_ENV = 'production';

            renderHook(() => useWorkoutMonitoring('TestComponent', 'user123'));

            // Should not log errors in production
            expect(mockConsole.warn).not.toHaveBeenCalled();
        });

        it('should handle test environment gracefully', async () => {
            const { usePerformanceTracking } = await import('../metrics');

            vi.mocked(usePerformanceTracking).mockImplementation(() => {
                throw new Error('Test error');
            });

            process.env.NODE_ENV = 'test';

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // Should provide fallbacks in test environment
            expect(result.current).toBeDefined();
            expect(result.current._monitoringStatus.initialized).toBe(true);
            expect(result.current._monitoringStatus.healthy).toBe(false);
        });
    });
});