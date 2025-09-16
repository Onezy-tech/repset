import { ErrorSeverity, WorkoutError, WorkoutErrorCode } from '@/types/workout';
import { fireEvent, render, screen } from '@testing-library/react';
import { ErrorBanner, InlineError, WorkoutInlineError } from '../inline-error';

// Mock lucide-react icons
jest.mock('lucide-react', () => ({
    AlertTriangle: () => <div data-testid="alert-triangle" />,
    RefreshCw: () => <div data-testid="refresh-cw" />,
    Wifi: () => <div data-testid="wifi" />,
    Clock: () => <div data-testid="clock" />,
    Server: () => <div data-testid="server" />,
    Search: () => <div data-testid="search" />,
    AlertCircle: () => <div data-testid="alert-circle" />,
    Info: () => <div data-testid="info" />,
    XCircle: () => <div data-testid="x-circle" />,
}));

describe('InlineError', () => {
    const mockWorkoutError = new WorkoutError(
        WorkoutErrorCode.NETWORK_ERROR,
        'Network connection failed',
        true,
        1000,
        ErrorSeverity.HIGH,
        {
            operation: 'fetch_exercises',
            timestamp: new Date(),
        }
    );

    const mockGenericError = new Error('Generic error message');

    describe('Error Categorization', () => {
        it('should categorize network errors correctly', () => {
            render(<InlineError error={mockWorkoutError} />);

            expect(screen.getByTestId('wifi')).toBeInTheDocument();
            expect(screen.getByText('Connection Issue')).toBeInTheDocument();
            expect(screen.getByText('Network connection failed')).toBeInTheDocument();
        });

        it('should categorize timeout errors correctly', () => {
            const timeoutError = new WorkoutError(
                WorkoutErrorCode.SEARCH_TIMEOUT,
                'Request timed out',
                true,
                2000,
                ErrorSeverity.MEDIUM
            );

            render(<InlineError error={timeoutError} />);

            expect(screen.getByTestId('clock')).toBeInTheDocument();
            expect(screen.getByText('Request Timeout')).toBeInTheDocument();
        });

        it('should categorize API errors correctly', () => {
            const apiError = new WorkoutError(
                WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                'API service unavailable',
                true,
                undefined,
                ErrorSeverity.HIGH
            );

            render(<InlineError error={apiError} />);

            expect(screen.getByTestId('server')).toBeInTheDocument();
            expect(screen.getByText('Service Issue')).toBeInTheDocument();
        });

        it('should handle generic errors', () => {
            render(<InlineError error={mockGenericError} />);

            expect(screen.getByTestId('alert-triangle')).toBeInTheDocument();
            expect(screen.getByText('Error')).toBeInTheDocument();
            expect(screen.getByText('Generic error message')).toBeInTheDocument();
        });
    });

    describe('Severity Indicators', () => {
        it('should show appropriate severity styling for high severity', () => {
            render(<InlineError error={mockWorkoutError} />);

            const container = screen.getByRole('article') || screen.getByText('Connection Issue').closest('div');
            expect(container).toHaveClass('border-orange-200');
        });

        it('should show appropriate severity styling for low severity', () => {
            const lowSeverityError = new WorkoutError(
                WorkoutErrorCode.CACHE_ERROR,
                'Cache error',
                true,
                undefined,
                ErrorSeverity.LOW
            );

            render(<InlineError error={lowSeverityError} />);

            expect(screen.getByTestId('info')).toBeInTheDocument();
        });
    });

    describe('Retry Functionality', () => {
        it('should show retry button for retryable errors', () => {
            const onRetry = jest.fn();
            render(<InlineError error={mockWorkoutError} onRetry={onRetry} />);

            const retryButton = screen.getByText('Try Again');
            expect(retryButton).toBeInTheDocument();

            fireEvent.click(retryButton);
            expect(onRetry).toHaveBeenCalledTimes(1);
        });

        it('should not show retry button for non-retryable errors', () => {
            const nonRetryableError = new WorkoutError(
                WorkoutErrorCode.INVALID_EXERCISE_ID,
                'Invalid exercise ID',
                false,
                undefined,
                ErrorSeverity.LOW
            );

            render(<InlineError error={nonRetryableError} />);

            expect(screen.queryByText('Try Again')).not.toBeInTheDocument();
        });

        it('should show recovery actions', () => {
            const errorWithActions = new WorkoutError(
                WorkoutErrorCode.NETWORK_ERROR,
                'Network error',
                true,
                undefined,
                ErrorSeverity.HIGH,
                undefined,
                [
                    {
                        type: 'retry',
                        label: 'Check Connection',
                        action: jest.fn(),
                        priority: 1,
                    },
                    {
                        type: 'fallback',
                        label: 'Use Cached Data',
                        action: jest.fn(),
                        priority: 2,
                    },
                ]
            );

            render(<InlineError error={errorWithActions} />);

            expect(screen.getByText('Check Connection')).toBeInTheDocument();
            expect(screen.getByText('Use Cached Data')).toBeInTheDocument();
        });
    });

    describe('Compact Mode', () => {
        it('should render in compact mode', () => {
            render(<InlineError error={mockWorkoutError} compact />);

            // Should not show the full card layout
            expect(screen.queryByText('Connection Issue')).not.toBeInTheDocument();
            // But should show the error message
            expect(screen.getByText('Network connection failed')).toBeInTheDocument();
        });

        it('should show compact retry button', () => {
            const onRetry = jest.fn();
            render(<InlineError error={mockWorkoutError} onRetry={onRetry} compact />);

            const retryButton = screen.getByText('Retry');
            expect(retryButton).toBeInTheDocument();

            fireEvent.click(retryButton);
            expect(onRetry).toHaveBeenCalledTimes(1);
        });
    });

    describe('Dismiss Functionality', () => {
        it('should show dismiss button when onDismiss is provided', () => {
            const onDismiss = jest.fn();
            render(<InlineError error={mockWorkoutError} onDismiss={onDismiss} />);

            const dismissButton = screen.getByText('Dismiss');
            expect(dismissButton).toBeInTheDocument();

            fireEvent.click(dismissButton);
            expect(onDismiss).toHaveBeenCalledTimes(1);
        });

        it('should show dismiss button in compact mode', () => {
            const onDismiss = jest.fn();
            render(<InlineError error={mockWorkoutError} onDismiss={onDismiss} compact />);

            const dismissButton = screen.getByTestId('x-circle').closest('button');
            expect(dismissButton).toBeInTheDocument();

            fireEvent.click(dismissButton!);
            expect(onDismiss).toHaveBeenCalledTimes(1);
        });
    });

    describe('Development Mode', () => {
        const originalEnv = process.env.NODE_ENV;

        beforeEach(() => {
            process.env.NODE_ENV = 'development';
        });

        afterEach(() => {
            process.env.NODE_ENV = originalEnv;
        });

        it('should show error details in development mode', () => {
            render(<InlineError error={mockWorkoutError} />);

            expect(screen.getByText('Error Details (Development)')).toBeInTheDocument();
            expect(screen.getByText(`Code: ${WorkoutErrorCode.NETWORK_ERROR}`)).toBeInTheDocument();
            expect(screen.getByText(`ID: ${mockWorkoutError.errorId}`)).toBeInTheDocument();
            expect(screen.getByText('Retryable: Yes')).toBeInTheDocument();
        });
    });
});

describe('WorkoutInlineError', () => {
    const mockError = new WorkoutError(
        WorkoutErrorCode.SEARCH_TIMEOUT,
        'Search timed out',
        true,
        2000,
        ErrorSeverity.MEDIUM
    );

    it('should preserve filters by default', () => {
        // Mock window.location
        Object.defineProperty(window, 'location', {
            value: {
                reload: jest.fn(),
                href: 'http://localhost/gym/workouts?search=test&page=2',
            },
            writable: true,
        });

        render(<WorkoutInlineError error={mockError} />);

        const retryButton = screen.getByText('Try Again');
        fireEvent.click(retryButton);

        expect(window.location.reload).toHaveBeenCalled();
    });

    it('should clear filters when preserveFilters is false', () => {
        // Mock window.location
        const mockHref = jest.fn();
        Object.defineProperty(window, 'location', {
            value: {
                href: 'http://localhost/gym/workouts?search=test&page=2',
                set href(url) { mockHref(url); },
            },
            writable: true,
        });

        render(<WorkoutInlineError error={mockError} preserveFilters={false} />);

        const retryButton = screen.getByText('Try Again');
        fireEvent.click(retryButton);

        expect(mockHref).toHaveBeenCalledWith(
            expect.stringContaining('page=1')
        );
        expect(mockHref).toHaveBeenCalledWith(
            expect.not.stringContaining('search=test')
        );
    });
});

describe('ErrorBanner', () => {
    const mockError = new WorkoutError(
        WorkoutErrorCode.RATE_LIMIT_EXCEEDED,
        'Rate limit exceeded',
        false,
        5000,
        ErrorSeverity.MEDIUM
    );

    it('should render as a banner', () => {
        render(<ErrorBanner error={mockError} />);

        const banner = screen.getByText('Rate limit exceeded').closest('div');
        expect(banner).toHaveClass('border-l-4', 'border-red-400', 'bg-red-50');
    });

    it('should handle banner dismiss', () => {
        const onDismiss = jest.fn();
        render(<ErrorBanner error={mockError} onDismiss={onDismiss} />);

        const dismissButton = screen.getByTestId('x-circle').closest('button');
        fireEvent.click(dismissButton!);

        expect(onDismiss).toHaveBeenCalledTimes(1);
    });
});