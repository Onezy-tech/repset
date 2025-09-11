/**
 * Simple test to verify graceful degradation functionality works
 */

import {
    checkMonitoringDependencies,
    createNoOpFallbacks,
    createSafeMonitoringWrapper,
    performMonitoringHealthCheck
} from '../fallbacks';

describe('Monitoring Graceful Degradation - Simple Tests', () => {
    describe('createNoOpFallbacks', () => {
        it('should create functions that do nothing and do not throw', () => {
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

    describe('createSafeMonitoringWrapper', () => {
        it('should call original function when it works', () => {
            const mockFn = jest.fn();
            const monitoringFunctions = {
                trackUserAction: mockFn,
                trackPageLoad: jest.fn(),
                trackUserInteraction: jest.fn(),
                trackExerciseInteraction: jest.fn(),
                trackFilter: jest.fn(),
                trackSearch: jest.fn(),
            };

            const safeWrapper = createSafeMonitoringWrapper(monitoringFunctions);

            safeWrapper.trackUserAction('test');

            expect(mockFn).toHaveBeenCalledWith('test');
        });

        it('should not throw when original function throws', () => {
            const throwingFn = jest.fn(() => {
                throw new Error('Test error');
            });

            const monitoringFunctions = {
                trackUserAction: throwingFn,
                trackPageLoad: jest.fn(),
                trackUserInteraction: jest.fn(),
                trackExerciseInteraction: jest.fn(),
                trackFilter: jest.fn(),
                trackSearch: jest.fn(),
            };

            const safeWrapper = createSafeMonitoringWrapper(monitoringFunctions);

            expect(() => safeWrapper.trackUserAction('test')).not.toThrow();
            expect(throwingFn).toHaveBeenCalled();
        });
    });

    describe('checkMonitoringDependencies', () => {
        it('should detect available dependencies', () => {
            const result = checkMonitoringDependencies();

            expect(result).toHaveProperty('available');
            expect(result).toHaveProperty('missing');
            expect(result).toHaveProperty('warnings');
            expect(Array.isArray(result.missing)).toBe(true);
            expect(Array.isArray(result.warnings)).toBe(true);
        });
    });

    describe('performMonitoringHealthCheck', () => {
        it('should return health check result', () => {
            const result = performMonitoringHealthCheck();

            expect(result).toHaveProperty('healthy');
            expect(result).toHaveProperty('issues');
            expect(result).toHaveProperty('timestamp');
            expect(typeof result.healthy).toBe('boolean');
            expect(Array.isArray(result.issues)).toBe(true);
            expect(typeof result.timestamp).toBe('number');
        });
    });
});