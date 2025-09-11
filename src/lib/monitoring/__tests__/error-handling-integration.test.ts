/**
 * Error Handling Integration Tests
 * Tests the complete error handling system working together
 */

import { render, renderHook, screen } from '@testing-library/react';
import { error } from 'console';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkoutMonitoring } from '../hooks/useWorkoutMonitoring';

// Mock all monitoring modules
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

// Mock error boundary components
vi.mock('../../components/common/ErrorBoundary', () => ({
    ErrorBoundary: ({ children, fallback }: any) => {
        try {
            return children;
        } catch (error) {
            const FallbackComponent = fallback || (() => <div>Error occurred</div>);
            return <FallbackComponent error={ error } retry = {() => { }
        } />;
    }
},
    WorkoutSectionErrorBoundary: ({ children }: any) => {
        try {
            return children;
        } catch (error) {
            return <div>Section Error: { (error as Error).message } </div>;
        }
    },
}));

describe('Error Handling Integration Tests', () => {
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
        vi.clearAllMocks();
    });

    afterEach(() => {
        global.console = originalConsole;
        vi.clearAllMocks();
    });

    describe('Complete System Integration', () => {
        it('should handle complete monitoring failure with error boundary protection', async () => {
            const { usePerformanceTracking } = await import('../metrics');
            const { useClientPerformanceMonitoring } = await import('../performance');

            // Simulate complete monitoring system failure
            vi.mocked(usePerformanceTracking).mockImplementation(() => {
                throw new Error('Complete system failure');
            });

            vi.mocked(useClientPerformanceMonitoring).mockImplementation(() => {
                throw new Error('Complete system failure');
            });

            // Component that uses monitoring and might throw
            const MonitoredComponent = () => {
                const monitoring = useWorkoutMonitoring('IntegrationTest', 'user123');

                // Try to use monitoring - should not crash
                React.useEffect(() => {
                    monitoring.trackPageLoad('integration-test', 1000);
                    monitoring.trackUserAction('component_mount');
                }, [monitoring]);

                return <div>Monitored Component Loaded < /div>;
            };

            // Wrap with error boundary
            const { WorkoutSectionErrorBoundary } = await import('../../components/common/ErrorBoundary');

            // Should render successfully even with monitoring failures
            render(
                <WorkoutSectionErrorBoundary>
                <MonitoredComponent />
                < /WorkoutSectionErrorBoundary>
            );

            expect(screen.getByText('Monitored Component Loaded')).toBeInTheDocument();
        });

        it('should provide layered error protection with multiple boundaries', async () => {
            const { usePerformanceTracking } = await import('../metrics');

            // Mock partial failure
            vi.mocked(usePerformanceTracking).mockReturnValue({
                trackUserAction: vi.fn(() => {
                    throw new Error('Tracking failed');
                }),
            });

            const InnerComponent = () => {
                const monitoring = useWorkoutMonitoring('InnerComponent', 'user123');

                React.useEffect(() => {
                    // This should fail but be handled gracefully
                    monitoring.trackUserAction('inner_action');
                }, [monitoring]);

                return <div>Inner Component < /div>;
            };

            const OuterComponent = () => {
                const monitoring = useWorkoutMonitoring('OuterComponent', 'user123');

                React.useEffect(() => {
                    // This should also fail but be handled gracefully
                    monitoring.trackUserAction('outer_action');
                }, [monitoring]);

                return (
                    <div>
                    <div>Outer Component < /div>
                        < InnerComponent />
                        </div>
                );
    };

    const { WorkoutSectionErrorBoundary } = await import('../../components/common/ErrorBoundary');

    render(
        <WorkoutSectionErrorBoundary>
        <OuterComponent />
        < /WorkoutSectionErrorBoundary>
    );

    expect(screen.getByText('Outer Component')).toBeInTheDocument();
    expect(screen.getByText('Inner Component')).toBeInTheDocument();
});

it('should maintain application functionality during monitoring degradation', async () => {
    const { usePerformanceTracking } = await import('../metrics');
    const { useClientPerformanceMonitoring } = await import('../performance');

    let monitoringCallCount = 0;
    const degradingFunction = vi.fn(() => {
        monitoringCallCount++;
        if (monitoringCallCount > 2) {
            throw new Error('Monitoring degraded');
        }
        return 'success';
    });

    vi.mocked(usePerformanceTracking).mockReturnValue({
        trackUserAction: degradingFunction,
    });

    vi.mocked(useClientPerformanceMonitoring).mockReturnValue({
        trackPageLoad: vi.fn(),
        trackUserInteraction: vi.fn(),
    });

    const { result } = renderHook(() =>
        useWorkoutMonitoring('DegradationTest', 'user123')
    );

    // First few calls should work
    expect(() => {
        result.current.trackUserAction('action1');
        result.current.trackUserAction('action2');
    }).not.toThrow();

    // Subsequent calls should fail but not crash
    expect(() => {
        result.current.trackUserAction('action3');
        result.current.trackUserAction('action4');
    }).not.toThrow();

    // Should indicate degraded state
    expect(result.current._monitoringStatus.healthy).toBe(false);
});
    });

describe('Error Recovery Integration', () => {
    it('should recover from transient errors and restore monitoring', async () => {
        const { usePerformanceTracking } = await import('../metrics');

        let shouldFail = true;
        const recoveringFunction = vi.fn(() => {
            if (shouldFail) {
                shouldFail = false;
                throw new Error('Transient error');
            }
            return 'recovered';
        });

        vi.mocked(usePerformanceTracking).mockReturnValue({
            trackUserAction: recoveringFunction,
        });

        const { result } = renderHook(() =>
            useWorkoutMonitoring('RecoveryTest', 'user123')
        );

        // First call should fail
        result.current.trackUserAction('failing_action');
        expect(result.current._monitoringStatus.healthy).toBe(false);

        // Subsequent calls should work (using fallbacks)
        expect(() => {
            result.current.trackUserAction('recovery_action');
        }).not.toThrow();
    });

    it('should handle error boundary reset and monitoring restoration', () => {
        let hasError = false;

        const ErrorProneComponent = ({ shouldError }: { shouldError: boolean }) => {
            if (shouldError && !hasError) {
                hasError = true;
                throw new Error('Component error');
            }

            const monitoring = useWorkoutMonitoring('ErrorProneComponent', 'user123');

            React.useEffect(() => {
                monitoring.trackUserAction('component_render');
            }, [monitoring]);

            return <div>Component Rendered < /div>;
        };

        const TestWrapper = () => {
            const [shouldError, setShouldError] = React.useState(true);
            const [key, setKey] = React.useState(0);

            const handleRetry = () => {
                setShouldError(false);
                setKey(prev => prev + 1);
                hasError = false;
            };

            return (
                <div>
                <button onClick= { handleRetry } > Retry < /button>
                < div key = { key } >
                    <ErrorProneComponent shouldError={ shouldError } />
                        < /div>
                        < /div>
            );
};

render(<TestWrapper />);

            // Should show component after recovery
            expect(screen.getByText('Component Rendered')).toBeInTheDocument();
        });
    });

describe('Performance and Resource Management', () => {
    it('should not leak memory during repeated error scenarios', async () => {
        const { usePerformanceTracking } = await import('../metrics');

        const throwingFunction = vi.fn(() => {
            throw new Error('Memory test error');
        });

        vi.mocked(usePerformanceTracking).mockReturnValue({
            trackUserAction: throwingFunction,
        });

        // Create and destroy multiple monitoring instances
        for (let i = 0; i < 10; i++) {
            const { result, unmount } = renderHook(() =>
                useWorkoutMonitoring(`MemoryTest${i}`, 'user123')
            );

            // Trigger errors
            result.current.trackUserAction('memory_test');

            // Cleanup
            unmount();
        }

        // Should not accumulate errors or memory leaks
        expect(throwingFunction).toHaveBeenCalledTimes(10);
    });

    it('should maintain performance during high error frequency', async () => {
        const { usePerformanceTracking } = await import('../metrics');

        const highFrequencyError = vi.fn(() => {
            throw new Error('High frequency error');
        });

        vi.mocked(usePerformanceTracking).mockReturnValue({
            trackUserAction: highFrequencyError,
        });

        const { result } = renderHook(() =>
            useWorkoutMonitoring('PerformanceTest', 'user123')
        );

        const startTime = performance.now();

        // Generate many errors quickly
        for (let i = 0; i < 100; i++) {
            result.current.trackUserAction(`high_freq_${i}`);
        }

        const endTime = performance.now();
        const duration = endTime - startTime;

        // Should complete quickly even with many errors
        expect(duration).toBeLessThan(50); // Should complete in less than 50ms
        expect(result.current._monitoringStatus.initialized).toBe(true);
    });
});

describe('Environment-Specific Integration', () => {
    it('should integrate properly in development environment', async () => {
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';

        const { usePerformanceTracking } = await import('../metrics');

        vi.mocked(usePerformanceTracking).mockImplementation(() => {
            throw new Error('Development integration error');
        });

        const { result } = renderHook(() =>
            useWorkoutMonitoring('DevIntegrationTest', 'user123')
        );

        // Should provide detailed logging in development
        expect(mockConsole.warn).toHaveBeenCalledWith(
            expect.stringContaining('[Monitoring] Failed to initialize hooks for DevIntegrationTest:'),
            expect.any(Error)
        );

        expect(result.current._monitoringStatus.initialized).toBe(true);

        process.env.NODE_ENV = originalEnv;
    });

    it('should integrate properly in production environment', async () => {
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'production';

        const { usePerformanceTracking } = await import('../metrics');

        vi.mocked(usePerformanceTracking).mockImplementation(() => {
            throw new Error('Production integration error');
        });

        const { result } = renderHook(() =>
            useWorkoutMonitoring('ProdIntegrationTest', 'user123')
        );

        // Should not log in production
        expect(mockConsole.warn).not.toHaveBeenCalled();
        expect(result.current._monitoringStatus.initialized).toBe(true);

        process.env.NODE_ENV = originalEnv;
    });
});

describe('Accessibility Integration', () => {
    it('should maintain accessibility during error states', () => {
        const AccessibleErrorComponent = () => {
            throw new Error('Accessibility test error');
        };

        const AccessibleFallback = ({ error }: { error: Error }) => (
            <div role= "alert" aria-live="polite" >
                <h2>Something went wrong < /h2>
                    < p > Error: { error.message } </p>
                        < button aria - label="Retry loading content" > Retry < /button>
                            < /div>
        );

    const TestErrorBoundary = ({ children }: { children: React.ReactNode }) => {
        try {
            return <>{ children } < />;
        } catch (error) {
            return <AccessibleFallback error={ error as Error } />;
        }
    };

    render(
        <TestErrorBoundary>
        <AccessibleErrorComponent />
        < /TestErrorBoundary>
    );

    // Should have proper accessibility attributes
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry loading content/i })).toBeInTheDocument();
});
    });
});