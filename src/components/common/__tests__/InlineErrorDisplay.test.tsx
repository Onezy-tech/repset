import { ErrorSeverity, WorkoutError, WorkoutErrorCode } from '@/types/workout';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ComponentInlineError, InlineErrorDisplay, PageInlineError, WorkoutInlineError } from '../InlineErrorDisplay';

// Mock framer-motion
vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    },
}));

// Mock Lucide icons
vi.mock('lucide-react', () => ({
    AlertTriangle: () => <div data-testid="alert-triangle-icon" />,
    RefreshCw: () => <div data-testid="refresh-icon" />,
    RotateCcw: () => <div data-testid="rotate-icon" />,
    Home: () => <div data-testid="home-icon" />,
}));

// Mock window.location
const mockReload = vi.fn();
const mockAssign = vi.fn();

Object.defineProperty(window, 'location', {
    value: {
        reload: mockReload,
        href: 'http://localhost:3000/gym123/member/me/workouts',
        assign: mockAssign,
    },
    writable: true,
});

describe('InlineErrorDisplay', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('Basic Error Display', () => {
        it('should render error message and retry button', () => {
            const mockRetry = vi.fn();
            const error = new Error('Test error message');

            render(
                <InlineErrorDisplay
                    error={error}
                    onRetry={mockRetry}
                    level="component"
                />
            );

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
            expect(screen.getByText('Test error message')).toBeInTheDocument();
            expect(screen.getByText('Try Again')).toBeInTheDocument();
        });

        it('should call onRetry when retry button is clicked', async () => {
            const mockRetry = vi.fn();
            const error = new Error('Test error');

            render(
                <InlineErrorDisplay
                    error={error}
                    onRetry={mockRetry}
                />
            );

            fireEvent.click(screen.getByText('Try Again'));

            await waitFor(() => {
                expect(mockRetry).toHaveBeenCalledTimes(1);
            });
        });

        it('should show loading state during retry', async () => {
            const mockRetry = vi.fn(() => new Promise(resolve => setTimeout(resolve, 100)));
            const error = new Error('Test error');

            render(
                <InlineErrorDisplay
                    error={error}
                    onRetry={mockRetry}
                />
            );

            fireEvent.click(screen.getByText('Try Again'));

            expect(screen.getByText('Retrying...')).toBeInTheDocument();

            await waitFor(() => {
                expect(screen.getByText('Try Again')).toBeInTheDocument();
            });
        });
    });

    describe('Error Level Handling', () => {
        it('should show page-level error styling and actions', () => {
            const error = new Error('Page error');

            render(
                <InlineErrorDisplay
                    error={error}
                    level="page"
                />
            );

            expect(screen.getByText('Something went wrong')).toBeInTheDocument();
            expect(screen.getByText('Go to Dashboard')).toBeInTheDocument();
        });

        it('should show section-level error styling', () => {
            const error = new Error('Section error');

            render(
                <InlineErrorDisplay
                    error={error}
                    level="section"
                />
            );

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
        });

        it('should show component-level error styling', () => {
            const error = new Error('Component error');

            render(
                <InlineErrorDisplay
                    error={error}
                    level="component"
                />
            );

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
        });
    });

    describe('State Preservation', () => {
        it('should show state preservation notice when enabled', () => {
            const error = new Error('Test error');

            render(
                <InlineErrorDisplay
                    error={error}
                    preserveFilters={true}
                    preservePagination={true}
                />
            );

            expect(screen.getByText(/filters and page position will be preserved/)).toBeInTheDocument();
        });

        it('should show filters preservation notice only', () => {
            const error = new Error('Test error');

            render(
                <InlineErrorDisplay
                    error={error}
                    preserveFilters={true}
                    preservePagination={false}
                />
            );

            expect(screen.getByText(/filters will be preserved/)).toBeInTheDocument();
        });

        it('should show pagination preservation notice only', () => {
            const error = new Error('Test error');

            render(
                <InlineErrorDisplay
                    error={error}
                    preserveFilters={false}
                    preservePagination={true}
                />
            );

            expect(screen.getByText(/page position will be preserved/)).toBeInTheDocument();
        });
    });

    describe('Error Type Detection', () => {
        it('should detect timeout errors', () => {
            const error = new Error('Request timeout occurred');

            render(
                <InlineErrorDisplay
                    error={error}
                    level="page"
                />
            );

            expect(screen.getByText('Connection Timeout')).toBeInTheDocument();
        });

        it('should detect network errors', () => {
            const error = new Error('Network fetch failed');

            render(
                <InlineErrorDisplay
                    error={error}
                    level="page"
                />
            );

            expect(screen.getByText('Network Error')).toBeInTheDocument();
        });
    });

    describe('WorkoutError Handling', () => {
        it('should display WorkoutError details', () => {
            const workoutError = new WorkoutError(
                WorkoutErrorCode.NETWORK_ERROR,
                'Network connection failed',
                true,
                undefined,
                ErrorSeverity.HIGH,
                {
                    operation: 'fetch_exercises',
                    timestamp: new Date(),
                }
            );

            render(
                <InlineErrorDisplay
                    error={workoutError}
                    showDetails={true}
                />
            );

            // Toggle details to show them
            fireEvent.click(screen.getByText(/Show error details/));

            expect(screen.getByText(/Error ID:/)).toBeInTheDocument();
            expect(screen.getByText(/Code:/)).toBeInTheDocument();
            expect(screen.getByText(/Severity:/)).toBeInTheDocument();
        });
    });

    describe('Action Buttons', () => {
        it('should call window.location.reload when reload button is clicked', () => {
            const error = new Error('Test error');

            render(
                <InlineErrorDisplay
                    error={error}
                />
            );

            fireEvent.click(screen.getByText('Reload Page'));

            expect(mockReload).toHaveBeenCalledTimes(1);
        });

        it('should navigate to dashboard when home button is clicked on page level', () => {
            const error = new Error('Test error');

            render(
                <InlineErrorDisplay
                    error={error}
                    level="page"
                />
            );

            fireEvent.click(screen.getByText('Go to Dashboard'));

            expect(mockAssign).toHaveBeenCalledWith('/gym123/member/me/dashboard');
        });

        it('should call onDismiss when dismiss button is clicked', () => {
            const mockDismiss = vi.fn();
            const error = new Error('Test error');

            render(
                <InlineErrorDisplay
                    error={error}
                    onDismiss={mockDismiss}
                />
            );

            fireEvent.click(screen.getByText('Dismiss'));

            expect(mockDismiss).toHaveBeenCalledTimes(1);
        });
    });

    describe('Specialized Components', () => {
        it('should render WorkoutInlineError with section level', () => {
            const error = new Error('Workout error');

            render(
                <WorkoutInlineError
                    error={error}
                />
            );

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
        });

        it('should render PageInlineError with page level', () => {
            const error = new Error('Page error');

            render(
                <PageInlineError
                    error={error}
                />
            );

            expect(screen.getByText('Something went wrong')).toBeInTheDocument();
            expect(screen.getByText('Go to Dashboard')).toBeInTheDocument();
        });

        it('should render ComponentInlineError with component level', () => {
            const error = new Error('Component error');

            render(
                <ComponentInlineError
                    error={error}
                />
            );

            expect(screen.getByText('Error loading content')).toBeInTheDocument();
        });
    });

    describe('Error Details Toggle', () => {
        it('should toggle error details visibility', () => {
            const error = new Error('Test error');

            render(
                <InlineErrorDisplay
                    error={error}
                    showDetails={false}
                />
            );

            // Initially hidden
            expect(screen.queryByText(/Error Type:/)).not.toBeInTheDocument();

            // Click to show
            fireEvent.click(screen.getByText(/Show error details/));
            expect(screen.getByText(/Error Type:/)).toBeInTheDocument();

            // Click to hide
            fireEvent.click(screen.getByText(/Hide error details/));
            expect(screen.queryByText(/Error Type:/)).not.toBeInTheDocument();
        });
    });
});

describe('Critical Requirements Validation', () => {
    it('should NEVER redirect to pending failed pages', () => {
        const error = new Error('Critical error');

        render(
            <InlineErrorDisplay
                error={error}
                level="page"
            />
        );

        // Verify that inline error is shown instead of redirect
        expect(screen.getByText('Something went wrong')).toBeInTheDocument();
        expect(screen.getByText('Critical error')).toBeInTheDocument();

        // Verify no redirect occurred (window.location.href should not change)
        expect(window.location.href).toBe('http://localhost:3000/gym123/member/me/workouts');
    });

    it('should preserve user state during error recovery', () => {
        const mockRetry = vi.fn();
        const error = new Error('Recoverable error');

        render(
            <InlineErrorDisplay
                error={error}
                onRetry={mockRetry}
                preserveFilters={true}
                preservePagination={true}
            />
        );

        // Verify state preservation message is shown
        expect(screen.getByText(/filters and page position will be preserved/)).toBeInTheDocument();

        // Verify retry mechanism exists
        expect(screen.getByText('Try Again')).toBeInTheDocument();
    });

    it('should provide contextual error messages without disrupting user flow', () => {
        const error = new Error('Network timeout occurred');

        render(
            <InlineErrorDisplay
                error={error}
                level="section"
                preserveFilters={true}
            />
        );

        // Verify contextual message is shown
        expect(screen.getByText('Request timed out')).toBeInTheDocument();
        expect(screen.getByText('Network timeout occurred')).toBeInTheDocument();

        // Verify user flow is not disrupted (no redirect, inline display)
        expect(screen.getByText('Try Again')).toBeInTheDocument();
        expect(screen.getByText('Reload Page')).toBeInTheDocument();
    });
});