/**
 * Tests for monitoring graceful degradation functionality
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    checkMonitoringDependencies,
    createConsoleFallbacks,
    createNoOpFallbacks,
    createSafeMonitoringWrapper,
    initializeMonitoringWithFallback,
    performMonitoringHealthCheck,
} from '../fallbacks';

describe('Monitoring Graceful Degradation', () => {
    let originalConsole: typeof console;
    let mockConsole: any;

    beforeEach(() => {
        originalConsole = console;
        mockConsole = {
            debug: vi.fn(),
            warn: vi.fn(),
            error: vi.fn(),
            log: vi.fn(),
        };
        global.console = mockConsole;
    });

    afterEach(() => {
        global.console = originalConsole;
        vi.clearAllMocks();
    });

    describe('createNoOpFallbacks', () => {
        it('should create functions that do nothing', () => {
            const fallbacks = createNoOpFallbacks();

            // Should not throw when called
            expect(() => {
                fallbacks.trackUserAction('test');
                fallbacks.trackPageLoad('test', 100);
                fallbacks.trackUserInteraction('test');
                fallbacks.trackExerciseInteraction('1', 'test', 'view');
                fallbacks.trackFilter('muscle', 'chest');
                fallbacks.trackSearch('test', 5);
            }).not.toThrow();
        });
    });

    describe('createConsoleFallbacks', () => {
        it('should log to console in development', () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'development';

            const fallbacks = createConsoleFallbacks();

            fallbacks.trackUserAction('test_action', { key: 'value' });

            expect(mockConsole.debug).toHaveBeenCalledWith(
                '[Monitoring Fallback] User Action:',
                { action: 'test_action', metadata: { key: 'value' } }
            );

            process.env.NODE_ENV = originalEnv;
        });

        it('should not log in production', () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'production';

            const fallbacks = createConsoleFallbacks();

            fallbacks.trackUserAction('test_action');

            expect(mockConsole.debug).not.toHaveBeenCalled();

            process.env.NODE_ENV = originalEnv;
        });
    });

    describe('createSafeMonitoringWrapper', () => {
        it('should call original function when it works', () => {
            const mockFn = vi.fn();
            const monitoringFunctions = {
                trackUserAction: mockFn,
                trackPageLoad: vi.fn(),
                trackUserInteraction: vi.fn(),
                trackExerciseInteraction: vi.fn(),
                trackFilter: vi.fn(),
                trackSearch: vi.fn(),
            };

            const safeWrapper = createSafeMonitoringWrapper(monitoringFunctions);

            safeWrapper.trackUserAction('test');

            expect(mockFn).toHaveBeenCalledWith('test');
        });

        it('should fall back when original function throws', () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'development';

            const throwingFn = vi.fn(() => {
                throw new Error('Test error');
            });

            const fallbackFn = vi.fn();

            const monitoringFunctions = {
                trackUserAction: throwingFn,
                trackPageLoad: vi.fn(),
                trackUserInteraction: vi.fn(),
                trackExerciseInteraction: vi.fn(),
                trackFilter: vi.fn(),
                trackSearch: vi.fn(),
            };

            const fallbackFunctions = {
                trackUserAction: fallbackFn,
                trackPageLoad: vi.fn(),
                trackUserInteraction: vi.fn(),
                trackExerciseInteraction: vi.fn(),
                trackFilter: vi.fn(),
                trackSearch: vi.fn(),
            };

            const safeWrapper = createSafeMonitoringWrapper(monitoringFunctions, fallbackFunctions);

            expect(() => safeWrapper.trackUserAction('test')).not.toThrow();
            expect(throwingFn).toHaveBeenCalled();
            expect(fallbackFn).toHaveBeenCalledWith('test');
            expect(mockConsole.warn).toHaveBeenCalledWith(
                '[Monitoring] Failed to execute trackUserAction:',
                expect.any(Error)
            );

            process.env.NODE_ENV = originalEnv;
        });
    });

    describe('checkMonitoringDependencies', () => {
        it('should detect available dependencies', () => {
            const result = checkMonitoringDependencies();

            expect(result.available).toBe(true);
            expect(result.missing).toHaveLength(0);
        });

        it('should detect missing performance API', () => {
            const originalPerformance = global.performance;
            // @ts-ignore
            delete global.performance;

            const result = checkMonitoringDependencies();

            expect(result.available).toBe(false);
            expect(result.missing).toContain('Performance API');

            global.performance = originalPerformance;
        });
    });

    describe('performMonitoringHealthCheck', () => {
        it('should return healthy status when everything works', () => {
            const result = performMonitoringHealthCheck();

            expect(result.healthy).toBe(true);
            expect(result.issues).toHaveLength(0);
            expect(result.timestamp).toBeGreaterThan(0);
        });

        it('should detect issues when performance API is broken', () => {
            const originalPerformance = global.performance;
            global.performance = {
                // @ts-ignore
                now: () => -1, // Invalid performance timing
            };

            const result = performMonitoringHealthCheck();

            expect(result.healthy).toBe(false);
            expect(result.issues.length).toBeGreaterThan(0);

            global.performance = originalPerformance;
        });
    });

    describe('initializeMonitoringWithFallback', () => {
        it('should return result when initializer succeeds', async () => {
            const mockResult = { success: true };
            const initializer = vi.fn().mockResolvedValue(mockResult);
            const fallback = { success: false };

            const result = await initializeMonitoringWithFallback(initializer, fallback);

            expect(result).toBe(mockResult);
            expect(initializer).toHaveBeenCalled();
        });

        it('should return fallback when initializer fails', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'development';

            const initializer = vi.fn().mockRejectedValue(new Error('Init failed'));
            const fallback = { success: false };

            const result = await initializeMonitoringWithFallback(initializer, fallback, 'TestComponent');

            expect(result).toBe(fallback);
            expect(mockConsole.warn).toHaveBeenCalledWith(
                '[Monitoring] Failed to initialize monitoring for TestComponent:',
                expect.any(Error)
            );

            process.env.NODE_ENV = originalEnv;
        });

        it('should return fallback when initializer returns invalid result', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'development';

            const initializer = vi.fn().mockResolvedValue(null);
            const fallback = { success: false };

            const result = await initializeMonitoringWithFallback(initializer, fallback);

            expect(result).toBe(fallback);
            expect(mockConsole.warn).toHaveBeenCalled();

            process.env.NODE_ENV = originalEnv;
        });
    });
});