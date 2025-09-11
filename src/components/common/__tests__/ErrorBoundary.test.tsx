/**
 * Comprehensive Error Boundary Tests
 * Tests error boundary functionality, fallback UI, and recovery mechanisms
 */

import { ErrorSeverity, WorkoutError, WorkoutErrorCode } from '@/types/workout';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    ErrorBoundary,
    WorkoutComponentErrorBoundary,
    WorkoutPageErrorBoundary,
    WorkoutSectionErrorBoundary,
    withErrorBoundary,
} from '../ErrorBoundary';

// Mock the logger
vi.mock('@/lib/monitoring/logger', () => ({
    logger: {
        error: vi.fn(),
        warn: vi.fn(),
    },
}));

// Mock error reporting
vi.mock('../../../lib/errorHandling', () => ({
    reportBoundaryError: vi.fn(),
}));

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
    },
    AnimatePresence: ({ children }: any) => children,
}));

// Test components that throw errors
const ThrowingComponent = ({ shouldThrow = true, errorMessage = 'Test error' }) => {
    if (shouldThrow) {
        throw new Error(errorMessage);
    }
    return <div>Working component</div>;
};

const WorkingComponent = () => <div>Working component</div>;

describe('Error Boundary Components', () => {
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

    describe('Basic Error Boundary Functionality', () => {
        it('should render children when no error occurs', () => {
            render(
                <ErrorBoundary>
                    <WorkingComponent />
                </ErrorBoundary>
            );

            expect(screen.getByText('Working component')).toBeInTheDocument();
        });

        it('should catch and display error when child component throws', () => {
            render(
                <ErrorBoundary>
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
            expect(screen.getByText(/Something unexpected happened/)).toBeInTheDocument();
        });

        it('should display custom error message for WorkoutError', () => {
            const CustomThrowingComponent = () => {
                throw new WorkoutError(
                    WorkoutErrorCode.NETWORK_ERROR,
                    'Custom network error',
                    true,
                    undefined,
                    ErrorSeverity.HIGH
                );
            };

            render(
                <ErrorBoundary>
                    <CustomThrowingComponent />
                </ErrorBoundary>
            );

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
        });

        it('should call onError callback when error occurs', () => {
            const onErrorMock = vi.fn();

            render(
                <ErrorBoundary onError={onErrorMock}>
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            expect(onErrorMock).toHaveBeenCalledWith(
                expect.any(WorkoutError),
                expect.objectContaining({
                    componentStack: expect.any(String),
                })
            );
        });

        it('should reset error state when retry is clicked', async () => {
            const { rerender } = render(
                <ErrorBoundary>
                    <ThrowingComponent shouldThrow={true} />
                </ErrorBoundary>
            );

            // Error should be displayed
            expect(screen.getByText('Error loading content')).toBeInTheDocument();

            // Click retry button
            const retryButton = screen.getByText('Try again');
            fireEvent.click(retryButton);

            // Rerender with non-throwing component
            rerender(
                <ErrorBoundary>
                    <ThrowingComponent shouldThrow={false} />
                </ErrorBoundary>
            );

            await waitFor(() => {
                expect(screen.getByText('Working component')).toBeInTheDocument();
            });
        });
    });

    describe('Error Boundary Levels', () => {
        it('should render page-level error boundary with appropriate styling', () => {
            render(
                <ErrorBoundary level="page">
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            expect(screen.getByText('Something went wrong')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
        });

        it('should render section-level error boundary', () => {
            render(
                <ErrorBoundary level="section">
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
        });

        it('should render component-level error boundary', () => {
            render(
                <ErrorBoundary level="component">
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
        });
    });

    describe('Specialized Error Boundaries', () => {
        it('should render WorkoutPageErrorBoundary correctly', () => {
            render(
                <WorkoutPageErrorBoundary>
                    <ThrowingComponent />
                </WorkoutPageErrorBoundary>
            );

            expect(screen.getByText('Something went wrong')).toBeInTheDocument();
        });

        it('should render WorkoutSectionErrorBoundary correctly', () => {
            render(
                <WorkoutSectionErrorBoundary>
                    <ThrowingComponent />
                </WorkoutSectionErrorBoundary>
            );

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
        });

        it('should render WorkoutComponentErrorBoundary correctly', () => {
            render(
                <WorkoutComponentErrorBoundary>
                    <ThrowingComponent />
                </WorkoutComponentErrorBoundary>
            );

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
        });
    });

    describe('Error Recovery Actions', () => {
        it('should display retry action for recoverable errors', () => {
            const RecoverableThrowingComponent = () => {
                throw new WorkoutError(
                    WorkoutErrorCode.NETWORK_ERROR,
                    'Network error',
                    true, // recoverable
                    undefined,
                    ErrorSeverity.MEDIUM
                );
            };

            render(
                <ErrorBoundary>
                    <RecoverableThrowingComponent />
                </ErrorBoundary>
            );

            expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
        });

        it('should show error details when toggle is clicked', async () => {
            render(
                <ErrorBoundary>
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            // Click show details button
            const detailsButton = screen.getByText(/show error details/i);
            fireEvent.click(detailsButton);

            await waitFor(() => {
                expect(screen.getByText(/error id:/i)).toBeInTheDocument();
                expect(screen.getByText(/code:/i)).toBeInTheDocument();
                expect(screen.getByText(/severity:/i)).toBeInTheDocument();
            });
        });

        it('should hide error details when toggle is clicked again', async () => {
            render(
                <ErrorBoundary>
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            // Show details
            const detailsButton = screen.getByText(/show error details/i);
            fireEvent.click(detailsButton);

            await waitFor(() => {
                expect(screen.getByText(/error id:/i)).toBeInTheDocument();
            });

            // Hide details
            const hideButton = screen.getByText(/hide error details/i);
            fireEvent.click(hideButton);

            await waitFor(() => {
                expect(screen.queryByText(/error id:/i)).not.toBeInTheDocument();
            });
        });
    });

    describe('Reset Functionality', () => {
        it('should reset when resetKeys change', () => {
            const { rerender } = render(
                <ErrorBoundary resetKeys={['key1']}>
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            // Error should be displayed
            expect(screen.getByText('Error loading content')).toBeInTheDocument();

            // Change reset keys and rerender with working component
            rerender(
                <ErrorBoundary resetKeys={['key2']}>
                    <WorkingComponent />
                </ErrorBoundary>
            );

            expect(screen.getByText('Working component')).toBeInTheDocument();
        });

        it('should reset when resetOnPropsChange is true and children change', () => {
            const { rerender } = render(
                <ErrorBoundary resetOnPropsChange={true}>
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            // Error should be displayed
            expect(screen.getByText('Error loading content')).toBeInTheDocument();

            // Change children
            rerender(
                <ErrorBoundary resetOnPropsChange={true}>
                    <WorkingComponent />
                </ErrorBoundary>
            );

            expect(screen.getByText('Working component')).toBeInTheDocument();
        });
    });

    describe('HOC withErrorBoundary', () => {
        it('should wrap component with error boundary', () => {
            const WrappedComponent = withErrorBoundary(ThrowingComponent, 'component');

            render(<WrappedComponent />);

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
        });

        it('should wrap component with page-level error boundary', () => {
            const WrappedComponent = withErrorBoundary(ThrowingComponent, 'page');

            render(<WrappedComponent />);

            expect(screen.getByText('Something went wrong')).toBeInTheDocument();
        });

        it('should preserve component display name', () => {
            const TestComponent = () => <div>Test</div>;
            TestComponent.displayName = 'TestComponent';

            const WrappedComponent = withErrorBoundary(TestComponent);

            expect(WrappedComponent.displayName).toBe('withErrorBoundary(TestComponent)');
        });
    });

    describe('Error Logging and Reporting', () => {
        it('should log errors to monitoring system', async () => {
            const { logger } = await import('@/lib/monitoring/logger');

            render(
                <ErrorBoundary>
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            expect(logger.error).toHaveBeenCalledWith(
                'React Error Boundary caught error',
                expect.objectContaining({
                    operation: 'error_boundary_catch',
                    metadata: expect.objectContaining({
                        errorId: expect.any(String),
                        error: 'Test error',
                        level: 'component',
                    }),
                })
            );
        });

        it('should report errors to error reporting system', async () => {
            const { reportBoundaryError } = await import('../../../lib/errorHandling');

            render(
                <ErrorBoundary level="section">
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            expect(reportBoundaryError).toHaveBeenCalledWith(
                expect.any(Error),
                expect.objectContaining({
                    componentStack: expect.any(String),
                }),
                'section'
            );
        });
    });

    describe('Error Boundary Edge Cases', () => {
        it('should handle errors during error handling', () => {
            const BadErrorComponent = () => {
                const error = new Error('Test error');
                // Simulate error with circular reference that might break JSON.stringify
                (error as any).circular = error;
                throw error;
            };

            // Should not crash even with problematic error objects
            expect(() => {
                render(
                    <ErrorBoundary>
                        <BadErrorComponent />
                    </ErrorBoundary>
                );
            }).not.toThrow();

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
        });

        it('should handle multiple consecutive errors', () => {
            const { rerender } = render(
                <ErrorBoundary>
                    <ThrowingComponent errorMessage="First error" />
                </ErrorBoundary>
            );

            expect(screen.getByText('Error loading content')).toBeInTheDocument();

            // Trigger another error
            rerender(
                <ErrorBoundary>
                    <ThrowingComponent errorMessage="Second error" />
                </ErrorBoundary>
            );

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
        });

        it('should handle async errors in useEffect', async () => {
            const AsyncErrorComponent = () => {
                React.useEffect(() => {
                    // Simulate async error that might not be caught by error boundary
                    setTimeout(() => {
                        throw new Error('Async error');
                    }, 0);
                }, []);

                return <div>Async component</div>;
            };

            // Note: Error boundaries don't catch async errors, but component should still render
            render(
                <ErrorBoundary>
                    <AsyncErrorComponent />
                </ErrorBoundary>
            );

            expect(screen.getByText('Async component')).toBeInTheDocument();
        });
    });

    describe('Accessibility and UX', () => {
        it('should have accessible retry button', () => {
            render(
                <ErrorBoundary>
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            const retryButton = screen.getByRole('button', { name: /try again/i });
            expect(retryButton).toBeInTheDocument();
            expect(retryButton).not.toBeDisabled();
        });

        it('should show loading state when retrying', async () => {
            render(
                <ErrorBoundary>
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            const retryButton = screen.getByRole('button', { name: /try again/i });
            fireEvent.click(retryButton);

            // Should show loading state briefly
            await waitFor(() => {
                expect(retryButton).toBeDisabled();
            });
        });

        it('should have proper ARIA labels and roles', () => {
            render(
                <ErrorBoundary>
                    <ThrowingComponent />
                </ErrorBoundary>
            );

            // Check for proper semantic structure
            expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /show error details/i })).toBeInTheDocument();
        });
    });
});