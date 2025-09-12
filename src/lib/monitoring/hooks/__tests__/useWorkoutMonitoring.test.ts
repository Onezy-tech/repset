import { renderHook } from '@testing-library/react';
import { useWorkoutMonitoring } from '../useWorkoutMonitoring';

// Mock the monitoring modules
jest.mock('../metrics', () => ({
    usePerformanceTracking: jest.fn(() => ({
        trackUserAction: jest.fn(),
    })),
}));

jest.mock('../performance', () => ({
    useClientPerformanceMonitoring: jest.fn(() => ({
        trackPageLoad: jest.fn(),
        trackUserInteraction: jest.fn(),
    })),
}));

jest.mock('../userActivity', () => ({
    trackExerciseView: jest.fn(),
    trackExerciseFavorite: jest.fn(),
    trackFilterApplication: jest.fn(),
    trackSearchQuery: jest.fn(),
}));

jest.mock('../fallbacks', () => ({
    checkMonitoringDependencies: jest.fn(() => ({
        available: true,
        missing: [],
        warnings: [],
    })),
    createConsoleFallbacks: jest.fn(() => ({
        trackUserAction: jest.fn(),
        trackPageLoad: jest.fn(),
        trackUserInteraction: jest.fn(),
        trackExerciseInteraction: jest.fn(),
        trackFilter: jest.fn(),
        trackSearch: jest.fn(),
    })),
    createNoOpFallbacks: jest.fn(() => ({
        trackUserAction: jest.fn(),
        trackPageLoad: jest.fn(),
        trackUserInteraction: jest.fn(),
        trackExerciseInteraction: jest.fn(),
        trackFilter: jest.fn(),
        trackSearch: jest.fn(),
    })),
    createSafeMonitoringWrapper: jest.fn((functions) => functions),
}));

describe('useWorkoutMonitoring', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('should initialize successfully with valid dependencies', () => {
        const { result } = renderHook(() =>
            useWorkoutMonitoring('TestComponent', 'user123')
        );

        expect(result.current).toBeDefined();
        expect(result.current.trackUserAction).toBeDefined();
        expect(result.current.trackPageLoad).toBeDefined();
        expect(result.current.trackUserInteraction).toBeDefined();
        expect(result.current.trackExerciseInteraction).toBeDefined();
        expect(result.current.trackFilter).toBeDefined();
        expect(result.current.trackSearch).toBeDefined();
        expect(result.current._monitoringStatus).toBeDefined();
    });

    it('should provide monitoring status information', () => {
        const { result } = renderHook(() =>
            useWorkoutMonitoring('TestComponent', 'user123')
        );

        expect(result.current._monitoringStatus.componentName).toBe('TestComponent');
        expect(result.current._monitoringStatus.userId).toBe('user123');
        expect(typeof result.current._monitoringStatus.initialized).toBe('boolean');
        expect(typeof result.current._monitoringStatus.healthy).toBe('boolean');
    });

    it('should handle missing dependencies gracefully', () => {
        const { checkMonitoringDependencies } = require('../fallbacks');
        checkMonitoringDependencies.mockReturnValue({
            available: false,
            missing: ['Performance API'],
            warnings: [],
        });

        const { result } = renderHook(() =>
            useWorkoutMonitoring('TestComponent', 'user123')
        );

        // Should still provide all required functions
        expect(result.current.trackUserAction).toBeDefined();
        expect(result.current.trackPageLoad).toBeDefined();
        expect(result.current.trackUserInteraction).toBeDefined();
        expect(result.current.trackExerciseInteraction).toBeDefined();
        expect(result.current.trackFilter).toBeDefined();
        expect(result.current.trackSearch).toBeDefined();
    });

    it('should handle hook initialization errors gracefully', () => {
        const { usePerformanceTracking } = require('../metrics');
        usePerformanceTracking.mockImplementation(() => {
            throw new Error('Hook initialization failed');
        });

        const { result } = renderHook(() =>
            useWorkoutMonitoring('TestComponent', 'user123')
        );

        // Should still provide all required functions as fallbacks
        expect(result.current.trackUserAction).toBeDefined();
        expect(result.current.trackPageLoad).toBeDefined();
        expect(result.current.trackUserInteraction).toBeDefined();
        expect(result.current.trackExerciseInteraction).toBeDefined();
        expect(result.current.trackFilter).toBeDefined();
        expect(result.current.trackSearch).toBeDefined();

        // Should indicate unhealthy status
        expect(result.current._monitoringStatus.healthy).toBe(false);
    });

    it('should call tracking functions without errors', () => {
        const { result } = renderHook(() =>
            useWorkoutMonitoring('TestComponent', 'user123')
        );

        // These should not throw errors
        expect(() => {
            result.current.trackUserAction('test_action', { test: 'data' });
            result.current.trackPageLoad('test_page', 1000);
            result.current.trackUserInteraction('click', 100);
            result.current.trackExerciseInteraction('ex1', 'Push Up', 'view');
            result.current.trackFilter('muscle', 'chest', 10);
            result.current.trackSearch('push up', 5, 200);
        }).not.toThrow();
    });
});