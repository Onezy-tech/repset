/**
 * Comprehensive Error Handling Tests
 * Tests for monitoring hook error scenarios, error boundary functionality,
 * and graceful degradation verification
 */

import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    checkMonitoringDependencies,
    createConsoleFallbacks,
    createNoOpFallbacks,
    createSafeMonitoringWrapper,
    initializeMonitoringWithFallback,
    performMonitoringHealthCheck,
} from '../fallbacks';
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

describe('Comprehensive Error Handling Tests', () => {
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

    describe('Monitoring Hook Error Scenarios', () => {
        it('should handle usePerformanceTracking hook failure gracefully', async () => {
            const { usePerformanceTracking } = await import('../metrics');
            const { useClientPerformanceMonitoring } = await import('../performance');

            // Mock successful client monitoring but failing performance tracking
            vi.mocked(usePerformanceTracking).mockImplementation(() => {
                throw new Error('Performance tracking initialization failed');
            });

            vi.mocked(useClientPerformanceMonitoring).mockReturnValue({
                trackPageLoad: vi.fn(),
                trackUserInteraction: vi.fn(),
            });

            process.env.NODE_ENV = 'development';

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // Should not throw and provide fallback functionality
            expect(result.current).toBeDefined();
            expect(result.current.trackUserAction).toBeInstanceOf(Function);
            expect(result.current._monitoringStatus.healthy).toBe(false);

            // Should log warning in development
            expect(mockConsole.warn).toHaveBeenCalledWith(
                expect.stringContaining('[Monitoring] Failed to initialize hooks for TestComponent:'),
                expect.any(Error)
            );
        });

        it('should handle useClientPerformanceMonitoring hook failure gracefully', async () => {
            const { usePerformanceTracking } = await import('../metrics');
            const { useClientPerformanceMonitoring } = await import('../performance');

            // Mock successful performance tracking but failing client monitoring
            vi.mocked(usePerformanceTracking).mockReturnValue({
                trackUserAction: vi.fn(),
            });

            vi.mocked(useClientPerformanceMonitoring).mockImplementation(() => {
                throw new Error('Client performance monitoring initialization failed');
            });

            process.env.NODE_ENV = 'development';

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // Should not throw and provide fallback functionality
            expect(result.current).toBeDefined();
            expect(result.current.trackPageLoad).toBeInstanceOf(Function);
            expect(result.current._monitoringStatus.healthy).toBe(false);

            // Should log warning in development
            expect(mockConsole.warn).toHaveBeenCalledWith(
                expect.stringContaining('[Monitoring] Failed to initialize hooks for TestComponent:'),
                expect.any(Error)
            );
        });

        it('should handle both hooks failing simultaneously', async () => {
            const { usePerformanceTracking } = await import('../metrics');
            const { useClientPerformanceMonitoring } = await import('../performance');

            // Mock both hooks failing
            vi.mocked(usePerformanceTracking).mockImplementation(() => {
                throw new Error('Performance tracking failed');
            });

            vi.mocked(useClientPerformanceMonitoring).mockImplementation(() => {
                throw new Error('Client monitoring failed');
            });

            process.env.NODE_ENV = 'development';

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // Should still provide a working interface
            expect(result.current).toBeDefined();
            expect(result.current.trackUserAction).toBeInstanceOf(Function);
            expect(result.current.trackPageLoad).toBeInstanceOf(Function);
            expect(result.current._monitoringStatus.healthy).toBe(false);
        });

        it('should handle runtime errors in tracking functions', async () => {
            const { usePerformanceTracking } = await import('../metrics');
            const { useClientPerformanceMonitoring } = await import('../performance');

            const mockTrackUserAction = vi.fn().mockImplementation(() => {
                throw new Error('Runtime tracking error');
            });

            // Mock successful initialization but runtime failure
            vi.mocked(usePerformanceTracking).mockReturnValue({
                trackUserAction: mockTrackUserAction,
            });

            vi.mocked(useClientPerformanceMonitoring).mockReturnValue({
                trackPageLoad: vi.fn(),
                trackUserInteraction: vi.fn(),
            });

            process.env.NODE_ENV = 'development';

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // Should not throw when calling the function
            expect(() => {
                result.current.trackUserAction('test_action');
            }).not.toThrow();

            // Should mark monitoring as unhealthy after runtime error
            expect(result.current._monitoringStatus.healthy).toBe(false);

            // Should log the runtime error
            expect(mockConsole.warn).toHaveBeenCalledWith(
                expect.stringContaining('[Monitoring] Failed to track user action for TestComponent:'),
                expect.any(Error)
            );
        });

        it('should handle missing dependencies gracefully', () => {
            // Remove performance API
            // @ts-ignore
            delete global.performance;

            process.env.NODE_ENV = 'development';

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // Should detect missing dependencies and warn
            expect(mockConsole.warn).toHaveBeenCalledWith(
                expect.stringContaining('[Monitoring] Missing dependencies for TestComponent:'),
                expect.arrayContaining(['Performance API'])
            );

            expect(result.current._monitoringStatus.healthy).toBe(false);
        });

        it('should not log warnings in production environment', async () => {
            const { usePerformanceTracking } = await import('../metrics');

            vi.mocked(usePerformanceTracking).mockImplementation(() => {
                throw new Error('Performance tracking failed');
            });

            process.env.NODE_ENV = 'production';

            renderHook(() => useWorkoutMonitoring('TestComponent', 'user123'));

            // Should not log warnings in production
            expect(mockConsole.warn).not.toHaveBeenCalled();
        });
    });

    describe('Graceful Degradation Verification', () => {
        it('should provide no-op fallbacks that never throw', () => {
            const fallbacks = createNoOpFallbacks();

            // Test all fallback functions
            expect(() => {
                fallbacks.trackUserAction('test');
                fallbacks.trackPageLoad('test', 100);
                fallbacks.trackUserInteraction('test');
                fallbacks.trackExerciseInteraction('1', 'test', 'view');
                fallbacks.trackFilter('muscle', 'chest');
                fallbacks.trackSearch('test', 5);
            }).not.toThrow();

            // Functions should be defined
            expect(fallbacks.trackUserAction).toBeInstanceOf(Function);
            expect(fallbacks.trackPageLoad).toBeInstanceOf(Function);
            expect(fallbacks.trackUserInteraction).toBeInstanceOf(Function);
            expect(fallbacks.trackExerciseInteraction).toBeInstanceOf(Function);
            expect(fallbacks.trackFilter).toBeInstanceOf(Function);
            expect(fallbacks.trackSearch).toBeInstanceOf(Function);
        });

        it('should provide console fallbacks in development', () => {
            process.env.NODE_ENV = 'development';
            const fallbacks = createConsoleFallbacks();

            fallbacks.trackUserAction('test_action', { key: 'value' });

            expect(mockConsole.debug).toHaveBeenCalledWith(
                '[Monitoring Fallback] User Action:',
                { action: 'test_action', metadata: { key: 'value' } }
            );
        });

        it('should not log console fallbacks in production', () => {
            process.env.NODE_ENV = 'production';
            const fallbacks = createConsoleFallbacks();

            fallbacks.trackUserAction('test_action');

            expect(mockConsole.debug).not.toHaveBeenCalled();
        });

        it('should wrap functions with safe monitoring wrapper', () => {
            const throwingFunction = vi.fn(() => {
                throw new Error('Function failed');
            });

            const workingFunction = vi.fn();

            const monitoringFunctions = {
                trackUserAction: throwingFunction,
                trackPageLoad: workingFunction,
                trackUserInteraction: vi.fn(),
                trackExerciseInteraction: vi.fn(),
                trackFilter: vi.fn(),
                trackSearch: vi.fn(),
            };

            const fallbackFunctions = createNoOpFallbacks();
            const safeWrapper = createSafeMonitoringWrapper(monitoringFunctions, fallbackFunctions);

            // Should not throw even when original function throws
            expect(() => safeWrapper.trackUserAction('test')).not.toThrow();

            // Should call working functions normally
            safeWrapper.trackPageLoad('test', 100);
            expect(workingFunction).toHaveBeenCalledWith('test', 100);

            // Should have attempted to call the throwing function
            expect(throwingFunction).toHaveBeenCalled();
        });

        it('should handle async initialization failures', async () => {
            const failingInitializer = vi.fn().mockRejectedValue(new Error('Init failed'));
            const fallback = { success: false, message: 'Fallback used' };

            process.env.NODE_ENV = 'development';

            const result = await initializeMonitoringWithFallback(
                failingInitializer,
                fallback,
                'TestComponent'
            );

            expect(result).toBe(fallback);
            expect(mockConsole.warn).toHaveBeenCalledWith(
                '[Monitoring] Failed to initialize monitoring for TestComponent:',
                expect.any(Error)
            );
        });

        it('should handle null/undefined initialization results', async () => {
            const nullInitializer = vi.fn().mockResolvedValue(null);
            const fallback = { success: false };

            process.env.NODE_ENV = 'development';

            const result = await initializeMonitoringWithFallback(nullInitializer, fallback);

            expect(result).toBe(fallback);
            expect(mockConsole.warn).toHaveBeenCalled();
        });
    });

    describe('Monitoring Health Checks', () => {
        it('should detect healthy monitoring environment', () => {
            const result = performMonitoringHealthCheck();

            expect(result.healthy).toBe(true);
            expect(result.issues).toHaveLength(0);
            expect(result.timestamp).toBeGreaterThan(0);
        });

        it('should detect performance API issues', () => {
            // Mock broken performance API
            global.performance = {
                // @ts-ignore - intentionally incomplete mock
                now: () => -1, // Invalid timing
            };

            const result = performMonitoringHealthCheck();

            expect(result.healthy).toBe(false);
            expect(result.issues.length).toBeGreaterThan(0);
            expect(result.issues.some(issue => issue.includes('Performance'))).toBe(true);
        });

        it('should detect missing dependencies', () => {
            // @ts-ignore
            delete global.performance;

            const result = checkMonitoringDependencies();

            expect(result.available).toBe(false);
            expect(result.missing).toContain('Performance API');
        });

        it('should provide warnings for degraded functionality', () => {
            // Mock limited performance API
            global.performance = {
                // @ts-ignore - intentionally incomplete mock
                now: () => Date.now(),
                // Missing other methods
            };

            const result = checkMonitoringDependencies();

            expect(result.warnings.length).toBeGreaterThan(0);
        });
    });

    describe('Integration Error Scenarios', () => {
        it('should handle complete monitoring system failure', async () => {
            // Simulate complete system failure
            const { usePerformanceTracking } = await import('../metrics');
            const { useClientPerformanceMonitoring } = await import('../performance');

            vi.mocked(usePerformanceTracking).mockImplementation(() => {
                throw new Error('System failure');
            });

            vi.mocked(useClientPerformanceMonitoring).mockImplementation(() => {
                throw new Error('System failure');
            });

            // @ts-ignore
            delete global.performance;

            process.env.NODE_ENV = 'production';

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // Should still provide a working interface
            expect(result.current).toBeDefined();
            expect(result.current._monitoringStatus.initialized).toBe(true);
            expect(result.current._monitoringStatus.healthy).toBe(false);

            // All tracking functions should be callable without throwing
            expect(() => {
                result.current.trackUserAction('test');
                result.current.trackPageLoad('test', 100);
                result.current.trackUserInteraction('test');
                result.current.trackExerciseInteraction('1', 'test', 'view');
                result.current.trackFilter('muscle', 'chest');
                result.current.trackSearch('test', 5);
            }).not.toThrow();
        });

        it('should recover from transient errors', async () => {
            const { usePerformanceTracking } = await import('../metrics');
            const { useClientPerformanceMonitoring } = await import('../performance');

            let callCount = 0;
            const intermittentFunction = vi.fn(() => {
                callCount++;
                if (callCount === 1) {
                    throw new Error('Transient error');
                }
                return 'success';
            });

            vi.mocked(usePerformanceTracking).mockReturnValue({
                trackUserAction: intermittentFunction,
            });

            vi.mocked(useClientPerformanceMonitoring).mockReturnValue({
                trackPageLoad: vi.fn(),
                trackUserInteraction: vi.fn(),
            });

            const { result } = renderHook(() =>
                useWorkoutMonitoring('TestComponent', 'user123')
            );

            // First call should fail and mark as unhealthy
            result.current.trackUserAction('test1');
            expect(result.current._monitoringStatus.healthy).toBe(false);

            // Subsequent calls should still work (using fallbacks)
            expect(() => {
                result.current.trackUserAction('test2');
            }).not.toThrow();
        });
    });
});