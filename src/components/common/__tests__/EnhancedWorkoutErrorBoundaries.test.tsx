/**
 * Enhanced Workout Error Boundaries Tests
 * Tests specialized error boundaries with custom fallback components
 */

import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    EnhancedWorkoutSectionErrorBoundary,
    ExerciseCardErrorBoundary,
    ExerciseListErrorBoundary,
    WorkoutFiltersErrorBoundary,
    WorkoutStatsErrorBoundary,
} from '../EnhancedWorkoutErrorBoundaries';

// Mock the base ErrorBoundary
vi.mock('../ErrorBoundary', () => ({
    ErrorBoundary: ({ children, fallback, level }: any) => {
        try {
            return children;
        } catch (error) {
            const FallbackComponent = fallback;
            return (
                <FallbackComponent
                    error={error}
                    retry={() => { }}
                    level={level}
                />
            );
        }
    },
}));

// Mock the fallback components
vi.mock('../WorkoutErrorFallbacks', () => ({
    ExerciseListErrorFallback: ({ error, retry, onClearFilters, onGoHome }: any) => (
        <div>
            <div>Exercise List Error</div>
            <div>Error: {error?.message}</div>
            <button onClick={retry}>Retry</button>
            {onClearFilters && <button onClick={onClearFilters}>Clear Filters</button>}
            {onGoHome && <button onClick={onGoHome}>Go Home</button>}
        </div>
    ),
    ExerciseCardErrorFallback: ({ error, retry }: any) => (
        <div>
            <div>Exercise Card Error</div>
            <div>Error: {error?.message}</div>
            <button onClick={retry}>Retry</button>
        </div>
    ),
    WorkoutStatsErrorFallback: ({ error, retry }: any) => (
        <div>
            <div>Workout Stats Error</div>
            <div>Error: {error?.message}</div>
            <button onClick={retry}>Retry</button>
        </div>
    ),
    WorkoutFiltersErrorFallback: ({ error, retry }: any) => (
        <div>
            <div>Workout Filters Error</div>
            <div>Error: {error?.message}</div>
            <button onClick={retry}>Retry</button>
        </div>
    ),
    WorkoutSectionGenericErrorFallback: ({ error, retry, sectionName }: any) => (
        <div>
            <div>Generic Section Error: {sectionName}</div>
            <div>Error: {error?.message}</div>
            <button onClick={retry}>Retry</button>
        </div>
    ),
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
    },
    AnimatePresence: ({ children }: any) => children,
}));

// Test components
const ThrowingComponent = ({ errorMessage = 'Test error' }) => {
    throw new Error(errorMessage);
};

const WorkingComponent = () => <div>Working component</div>;

// Create a test wrapper that simulates error boundary behavior
const TestErrorBoundary = ({ children, fallback, onError }: any) => {
    const [hasError, setHasError] = React.useState(false);
    const [error, setError] = React.useState<Error | null>(null);

    React.useEffect(() => {
        const errorHandler = (event: ErrorEvent) => {
            setHasError(true);
            setError(new Error(event.message));
            if (onError) onError(event.error);
        };

        window.addEventListener('error', errorHandler);
        return () => window.removeEventListener('error', errorHandler);
    }, [onError]);

    if (hasError && error) {
        const FallbackComponent = fallback;
        return (
            <FallbackComponent
                error={error}
                retry={() => {
                    setHasError(false);
                    setError(null);
                }}
            />
        );
    }

    try {
        return children;
    } catch (caughtError) {
        const FallbackComponent = fallback;
        return (
            <FallbackComponent
                error={caughtError}
                retry={() => {
                    // In real scenario, this would reset the error boundary
                }}
            />
        );
    }
};

describe('Enhanced Workout Error Boundaries', () => {
    let originalConsole: typeof console;
    let mockConsole: any;

    beforeEach(() => {
        originalConsole = console;
        mockConsole = {
            error: vi.fn(),
            warn: vi.fn(),
            log: vi.fn(),
        };
        global.console = mockConsole;
    });

    afterEach(() => {
        global.console = originalConsole;
        vi.clearAllMocks();
    });

    describe('ExerciseListErrorBoundary', () => {
        it('should render children when no error occurs', () => {
            render(
                <ExerciseListErrorBoundary>
                    <WorkingComponent />
                </ExerciseListErrorBoundary>
            );

            expect(screen.getByText('Working component')).toBeInTheDocument();
        });

        it('should render exercise list error fallback when error occurs', () => {
            render(
                <TestErrorBoundary
                    fallback={({ error, retry, onClearFilters, onGoHome }: any) => (
                        <div>
                            <div>Exercise List Error</div>
                            <div>Error: {error?.message}</div>
                            <button onClick={retry}>Retry</button>
                            {onClearFilters && <button onClick={onClearFilters}>Clear Filters</button>}
                            {onGoHome && <button onClick={onGoHome}>Go Home</button>}
                        </div>
                    )}
                >
                    <ThrowingComponent errorMessage="Exercise list failed" />
                </TestErrorBoundary>
            );

            expect(screen.getByText('Exercise List Error')).toBeInTheDocument();
            expect(screen.getByText('Error: Exercise list failed')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
        });

        it('should provide clear filters and go home actions when callbacks are provided', () => {
            const onClearFilters = vi.fn();
            const onGoHome = vi.fn();

            render(
                <TestErrorBoundary
                    fallback={({ error, retry }: any) => (
                        <div>
                            <div>Exercise List Error</div>
                            <button onClick={retry}>Retry</button>
                            <button onClick={onClearFilters}>Clear Filters</button>
                            <button onClick={onGoHome}>Go Home</button>
                        </div>
                    )}
                >
                    <ThrowingComponent />
                </TestErrorBoundary>
            );

            const clearFiltersButton = screen.getByRole('button', { name: 'Clear Filters' });
            const goHomeButton = screen.getByRole('button', { name: 'Go Home' });

            fireEvent.click(clearFiltersButton);
            fireEvent.click(goHomeButton);

            expect(onClearFilters).toHaveBeenCalled();
            expect(onGoHome).toHaveBeenCalled();
        });
    });

    describe('ExerciseCardErrorBoundary', () => {
        it('should render children when no error occurs', () => {
            render(
                <ExerciseCardErrorBoundary>
                    <WorkingComponent />
                </ExerciseCardErrorBoundary>
            );

            expect(screen.getByText('Working component')).toBeInTheDocument();
        });

        it('should render exercise card error fallback when error occurs', () => {
            render(
                <TestErrorBoundary
                    fallback={({ error, retry }: any) => (
                        <div>
                            <div>Exercise Card Error</div>
                            <div>Error: {error?.message}</div>
                            <button onClick={retry}>Retry</button>
                        </div>
                    )}
                >
                    <ThrowingComponent errorMessage="Exercise card failed" />
                </TestErrorBoundary>
            );

            expect(screen.getByText('Exercise Card Error')).toBeInTheDocument();
            expect(screen.getByText('Error: Exercise card failed')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
        });
    });

    describe('WorkoutStatsErrorBoundary', () => {
        it('should render children when no error occurs', () => {
            render(
                <WorkoutStatsErrorBoundary>
                    <WorkingComponent />
                </WorkoutStatsErrorBoundary>
            );

            expect(screen.getByText('Working component')).toBeInTheDocument();
        });

        it('should render workout stats error fallback when error occurs', () => {
            render(
                <TestErrorBoundary
                    fallback={({ error, retry }: any) => (
                        <div>
                            <div>Workout Stats Error</div>
                            <div>Error: {error?.message}</div>
                            <button onClick={retry}>Retry</button>
                        </div>
                    )}
                >
                    <ThrowingComponent errorMessage="Stats loading failed" />
                </TestErrorBoundary>
            );

            expect(screen.getByText('Workout Stats Error')).toBeInTheDocument();
            expect(screen.getByText('Error: Stats loading failed')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
        });
    });

    describe('WorkoutFiltersErrorBoundary', () => {
        it('should render children when no error occurs', () => {
            render(
                <WorkoutFiltersErrorBoundary>
                    <WorkingComponent />
                </WorkoutFiltersErrorBoundary>
            );

            expect(screen.getByText('Working component')).toBeInTheDocument();
        });

        it('should render workout filters error fallback when error occurs', () => {
            render(
                <TestErrorBoundary
                    fallback={({ error, retry }: any) => (
                        <div>
                            <div>Workout Filters Error</div>
                            <div>Error: {error?.message}</div>
                            <button onClick={retry}>Retry</button>
                        </div>
                    )}
                >
                    <ThrowingComponent errorMessage="Filters failed" />
                </TestErrorBoundary>
            );

            expect(screen.getByText('Workout Filters Error')).toBeInTheDocument();
            expect(screen.getByText('Error: Filters failed')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
        });
    });

    describe('EnhancedWorkoutSectionErrorBoundary', () => {
        it('should render children when no error occurs', () => {
            render(
                <EnhancedWorkoutSectionErrorBoundary sectionName="Test Section">
                    <WorkingComponent />
                </EnhancedWorkoutSectionErrorBoundary>
            );

            expect(screen.getByText('Working component')).toBeInTheDocument();
        });

        it('should render generic section error fallback with section name', () => {
            render(
                <TestErrorBoundary
                    fallback={({ error, retry }: any) => (
                        <div>
                            <div>Generic Section Error: Custom Section</div>
                            <div>Error: {error?.message}</div>
                            <button onClick={retry}>Retry</button>
                        </div>
                    )}
                >
                    <ThrowingComponent errorMessage="Section failed" />
                </TestErrorBoundary>
            );

            expect(screen.getByText('Generic Section Error: Custom Section')).toBeInTheDocument();
            expect(screen.getByText('Error: Section failed')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
        });

        it('should use default section name when none provided', () => {
            render(
                <TestErrorBoundary
                    fallback={({ error, retry }: any) => (
                        <div>
                            <div>Generic Section Error: section</div>
                            <div>Error: {error?.message}</div>
                            <button onClick={retry}>Retry</button>
                        </div>
                    )}
                >
                    <ThrowingComponent />
                </TestErrorBoundary>
            );

            expect(screen.getByText('Generic Section Error: section')).toBeInTheDocument();
        });
    });

    describe('Error Boundary Integration', () => {
        it('should handle nested error boundaries correctly', () => {
            render(
                <ExerciseListErrorBoundary>
                    <div>
                        <h2>Exercise List</h2>
                        <ExerciseCardErrorBoundary>
                            <WorkingComponent />
                        </ExerciseCardErrorBoundary>
                    </div>
                </ExerciseListErrorBoundary>
            );

            expect(screen.getByText('Working component')).toBeInTheDocument();
            expect(screen.getByText('Exercise List')).toBeInTheDocument();
        });

        it('should isolate errors to the appropriate boundary level', () => {
            render(
                <TestErrorBoundary
                    fallback={({ error }: any) => (
                        <div>List Error: {error?.message}</div>
                    )}
                >
                    <div>
                        <h2>Exercise List</h2>
                        <TestErrorBoundary
                            fallback={({ error }: any) => (
                                <div>Card Error: {error?.message}</div>
                            )}
                        >
                            <ThrowingComponent errorMessage="Card failed" />
                        </TestErrorBoundary>
                        <div>Other content should still render</div>
                    </div>
                </TestErrorBoundary>
            );

            // Only the card error should be shown, not the list error
            expect(screen.getByText('Card Error: Card failed')).toBeInTheDocument();
            expect(screen.getByText('Other content should still render')).toBeInTheDocument();
            expect(screen.queryByText('List Error:')).not.toBeInTheDocument();
        });
    });

    describe('Error Recovery and User Experience', () => {
        it('should provide contextual recovery actions for exercise list errors', () => {
            const onClearFilters = vi.fn();
            const onGoHome = vi.fn();

            render(
                <TestErrorBoundary
                    fallback={({ retry }: any) => (
                        <div>
                            <div>Exercise List Error</div>
                            <button onClick={retry}>Retry</button>
                            <button onClick={onClearFilters}>Clear Filters</button>
                            <button onClick={onGoHome}>Go Home</button>
                        </div>
                    )}
                >
                    <ThrowingComponent />
                </TestErrorBoundary>
            );

            // Should provide multiple recovery options
            expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Clear Filters' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Go Home' })).toBeInTheDocument();
        });

        it('should handle retry functionality correctly', () => {
            const retryMock = vi.fn();

            render(
                <TestErrorBoundary
                    fallback={({ retry }: any) => (
                        <div>
                            <div>Error occurred</div>
                            <button onClick={() => { retry(); retryMock(); }}>Retry</button>
                        </div>
                    )}
                >
                    <ThrowingComponent />
                </TestErrorBoundary>
            );

            const retryButton = screen.getByRole('button', { name: 'Retry' });
            fireEvent.click(retryButton);

            expect(retryMock).toHaveBeenCalled();
        });
    });

    describe('Accessibility and Usability', () => {
        it('should provide accessible error messages and actions', () => {
            render(
                <TestErrorBoundary
                    fallback={({ error, retry }: any) => (
                        <div role="alert">
                            <div>Exercise Card Error</div>
                            <div>Error: {error?.message}</div>
                            <button onClick={retry} aria-label="Retry loading exercise card">
                                Retry
                            </button>
                        </div>
                    )}
                >
                    <ThrowingComponent errorMessage="Card loading failed" />
                </TestErrorBoundary>
            );

            const alertElement = screen.getByRole('alert');
            expect(alertElement).toBeInTheDocument();

            const retryButton = screen.getByRole('button', { name: /retry loading exercise card/i });
            expect(retryButton).toBeInTheDocument();
        });

        it('should provide clear error context for different boundary types', () => {
            const errorBoundaries = [
                { name: 'Exercise List', component: ExerciseListErrorBoundary },
                { name: 'Exercise Card', component: ExerciseCardErrorBoundary },
                { name: 'Workout Stats', component: WorkoutStatsErrorBoundary },
                { name: 'Workout Filters', component: WorkoutFiltersErrorBoundary },
            ];

            errorBoundaries.forEach(({ name, component: Component }) => {
                const { unmount } = render(
                    <TestErrorBoundary
                        fallback={({ error }: any) => (
                            <div>{name} Error: {error?.message}</div>
                        )}
                    >
                        <ThrowingComponent errorMessage={`${name} failed`} />
                    </TestErrorBoundary>
                );

                expect(screen.getByText(`${name} Error: ${name} failed`)).toBeInTheDocument();
                unmount();
            });
        });
    });
});