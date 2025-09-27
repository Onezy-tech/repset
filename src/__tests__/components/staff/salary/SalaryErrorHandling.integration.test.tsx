import { SalaryErrorBoundary } from '@/components/staff/salary/SalaryErrorBoundary';
import { SalaryErrorWrapper } from '@/components/staff/salary/SalaryErrorWrapper';
import { useSalaryErrorHandling } from '@/hooks/useSalaryErrorHandling';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';

// Mock dependencies
jest.mock('sonner', () => ({
    toast: {
        error: jest.fn(),
        success: jest.fn(),
        loading: jest.fn(),
        dismiss: jest.fn()
    }
}));

jest.mock('@/lib/salary-error-handling', () => ({
    categorizeSalaryError: jest.fn((error, context) => ({
        type: 'server',
        message: error.message,
        userMessage: 'A server error occurred',
        canRetry: true,
        suggestedAction: 'Try again later',
        context,
        recoveryActions: [
            {
                label: 'Try Again',
                action: jest.fn(),
                primary: true,
                icon: 'ri-refresh-line'
            },
            {
                label: 'Refresh Page',
                action: jest.fn(),
                icon: 'ri-refresh-line'
            }
        ]
    })),
    logSalaryError: jest.fn()
}));

jest.mock('@/lib/errorHandling', () => ({
    categorizeError: jest.fn((error) => ({
        type: 'server',
        message: error.message,
        userMessage: 'A server error occurred',
        canRetry: true,
        suggestedAction: 'Try again later'
    })),
    shouldRetryError: jest.fn(() => true),
    getRetryDelay: jest.fn(() => 1000),
    logError: jest.fn()
}));

// Test component that uses error handling
const TestComponentWithErrorHandling = ({
    shouldError = false,
    errorType = 'server'
}: {
    shouldError?: boolean;
    errorType?: string;
}) => {
    const errorHandling = useSalaryErrorHandling({
        context: 'test-component'
    });

    const handleClick = () => {
        if (shouldError) {
            const error = errorType === 'network'
                ? new Error('Network error')
                : new Error('Server error');
            errorHandling.handleError(error);
        }
    };

    if (errorHandling.hasError) {
        return (
            <div>
                <div>Error occurred: {errorHandling.error?.message}</div>
                <button onClick={() => errorHandling.retry()}>Retry</button>
                <button onClick={() => errorHandling.reset()}>Reset</button>
            </div>
        );
    }

    return (
        <div>
            <div>Component loaded successfully</div>
            <button onClick={handleClick}>Trigger Error</button>
            {errorHandling.isRetrying && <div>Retrying...</div>}
        </div>
    );
};

// Component that throws an error for error boundary testing
const ErrorThrowingComponent = ({ shouldThrow }: { shouldThrow: boolean }) => {
    if (shouldThrow) {
        throw new Error('Component error');
    }
    return <div>Component rendered successfully</div>;
};

describe('Salary Error Handling Integration', () => {
    let queryClient: QueryClient;

    beforeEach(() => {
        queryClient = new QueryClient({
            defaultOptions: {
                queries: { retry: false },
                mutations: { retry: false }
            }
        });
        jest.clearAllMocks();
        jest.useFakeTimers();
    });

    afterEach(() => {
        queryClient.clear();
        jest.useRealTimers();
    });

    const renderWithProviders = (component: React.ReactElement) => {
        return render(
            <QueryClientProvider client={queryClient}>
                {component}
            </QueryClientProvider>
        );
    };

    describe('SalaryErrorWrapper Integration', () => {
        it('handles loading state correctly', () => {
            renderWithProviders(
                <SalaryErrorWrapper
                    context={{
                        operation: 'getSalaryOverview',
                        component: 'SalaryOverview'
                    }}
                    isLoading={true}
                >
                    <div>Content</div>
                </SalaryErrorWrapper>
            );

            expect(screen.getByText('Loading...')).toBeInTheDocument();
            expect(screen.queryByText('Content')).not.toBeInTheDocument();
        });

        it('handles error state correctly', () => {
            const mockError = new Error('Test error');

            renderWithProviders(
                <SalaryErrorWrapper
                    context={{
                        operation: 'getSalaryOverview',
                        component: 'SalaryOverview'
                    }}
                    error={mockError}
                >
                    <div>Content</div>
                </SalaryErrorWrapper>
            );

            expect(screen.getByText('Failed to Load salary overview')).toBeInTheDocument();
            expect(screen.queryByText('Content')).not.toBeInTheDocument();
        });

        it('handles empty state correctly', () => {
            renderWithProviders(
                <SalaryErrorWrapper
                    context={{
                        operation: 'getSalaryOverview',
                        component: 'SalaryOverview'
                    }}
                    isEmpty={true}
                    emptyState={{
                        title: 'No Data',
                        description: 'No salary data available'
                    }}
                >
                    <div>Content</div>
                </SalaryErrorWrapper>
            );

            expect(screen.getByText('No Data')).toBeInTheDocument();
            expect(screen.getByText('No salary data available')).toBeInTheDocument();
            expect(screen.queryByText('Content')).not.toBeInTheDocument();
        });

        it('renders content when no error, loading, or empty state', () => {
            renderWithProviders(
                <SalaryErrorWrapper
                    context={{
                        operation: 'getSalaryOverview',
                        component: 'SalaryOverview'
                    }}
                >
                    <div>Content loaded successfully</div>
                </SalaryErrorWrapper>
            );

            expect(screen.getByText('Content loaded successfully')).toBeInTheDocument();
        });

        it('shows toast notification for errors', () => {
            const mockError = new Error('Test error');

            renderWithProviders(
                <SalaryErrorWrapper
                    context={{
                        operation: 'getSalaryOverview',
                        component: 'SalaryOverview'
                    }}
                    error={mockError}
                >
                    <div>Content</div>
                </SalaryErrorWrapper>
            );

            expect(toast.error).toHaveBeenCalledWith(
                'A server error occurred',
                expect.objectContaining({
                    description: 'Try again later',
                    duration: 10000
                })
            );
        });
    });

    describe('Error Boundary Integration', () => {
        beforeEach(() => {
            // Suppress console.error for cleaner test output
            jest.spyOn(console, 'error').mockImplementation(() => { });
        });

        afterEach(() => {
            jest.restoreAllMocks();
        });

        it('catches and displays component errors', () => {
            renderWithProviders(
                <SalaryErrorBoundary context="test-boundary">
                    <ErrorThrowingComponent shouldThrow={true} />
                </SalaryErrorBoundary>
            );

            expect(screen.getByText('Something went wrong')).toBeInTheDocument();
            expect(screen.getByText('A server error occurred')).toBeInTheDocument();
        });

        it('allows retry after error boundary catch', () => {
            const { rerender } = renderWithProviders(
                <SalaryErrorBoundary context="test-boundary">
                    <ErrorThrowingComponent shouldThrow={true} />
                </SalaryErrorBoundary>
            );

            expect(screen.getByText('Something went wrong')).toBeInTheDocument();

            const retryButton = screen.getByText(/Try Again/);
            fireEvent.click(retryButton);

            // Rerender with non-throwing component
            rerender(
                <SalaryErrorBoundary context="test-boundary">
                    <ErrorThrowingComponent shouldThrow={false} />
                </SalaryErrorBoundary>
            );

            expect(screen.getByText('Component rendered successfully')).toBeInTheDocument();
        });

        it('integrates with SalaryErrorWrapper', () => {
            renderWithProviders(
                <SalaryErrorWrapper
                    context={{
                        operation: 'getSalaryOverview',
                        component: 'SalaryOverview'
                    }}
                >
                    <ErrorThrowingComponent shouldThrow={true} />
                </SalaryErrorWrapper>
            );

            expect(screen.getByText('Something went wrong')).toBeInTheDocument();
        });
    });

    describe('Hook Integration', () => {
        it('handles error and retry flow', async () => {
            renderWithProviders(<TestComponentWithErrorHandling />);

            expect(screen.getByText('Component loaded successfully')).toBeInTheDocument();

            // Trigger error
            const errorButton = screen.getByText('Trigger Error');
            fireEvent.click(errorButton);

            expect(screen.getByText('Error occurred: Server error')).toBeInTheDocument();
            expect(toast.error).toHaveBeenCalled();

            // Test retry
            const retryButton = screen.getByText('Retry');
            fireEvent.click(retryButton);

            expect(screen.getByText('Retrying...')).toBeInTheDocument();

            // Fast-forward timers to complete retry
            jest.advanceTimersByTime(1000);

            await waitFor(() => {
                expect(screen.queryByText('Retrying...')).not.toBeInTheDocument();
            });
        });

        it('handles reset functionality', () => {
            renderWithProviders(<TestComponentWithErrorHandling shouldError={true} />);

            // Trigger error immediately
            const errorButton = screen.getByText('Trigger Error');
            fireEvent.click(errorButton);

            expect(screen.getByText('Error occurred: Server error')).toBeInTheDocument();

            // Reset error
            const resetButton = screen.getByText('Reset');
            fireEvent.click(resetButton);

            expect(screen.getByText('Component loaded successfully')).toBeInTheDocument();
        });
    });

    describe('Network Error Handling', () => {
        it('handles network errors specifically', () => {
            const networkError = new Error('Network error');
            networkError.name = 'NetworkError';

            renderWithProviders(
                <SalaryErrorWrapper
                    context={{
                        operation: 'getSalaryOverview',
                        component: 'SalaryOverview'
                    }}
                    error={networkError}
                >
                    <div>Content</div>
                </SalaryErrorWrapper>
            );

            // Should show network-specific error UI
            expect(screen.getByText('Failed to Load salary overview')).toBeInTheDocument();
        });
    });

    describe('Permission Error Handling', () => {
        it('handles permission errors specifically', () => {
            const permissionError = {
                message: 'Forbidden',
                data: { code: 'FORBIDDEN' }
            };

            renderWithProviders(
                <SalaryErrorWrapper
                    context={{
                        operation: 'getSalaryOverview',
                        component: 'SalaryOverview'
                    }}
                    error={permissionError as any}
                >
                    <div>Content</div>
                </SalaryErrorWrapper>
            );

            expect(screen.getByText('Access Denied')).toBeInTheDocument();
        });
    });

    describe('Error Recovery Actions', () => {
        it('executes recovery actions correctly', () => {
            const mockOnRetry = jest.fn();
            const mockError = new Error('Test error');

            renderWithProviders(
                <SalaryErrorWrapper
                    context={{
                        operation: 'getSalaryOverview',
                        component: 'SalaryOverview'
                    }}
                    error={mockError}
                    onRetry={mockOnRetry}
                >
                    <div>Content</div>
                </SalaryErrorWrapper>
            );

            const retryButton = screen.getByText('Try Again');
            fireEvent.click(retryButton);

            expect(mockOnRetry).toHaveBeenCalled();
        });

        it('executes reset actions correctly', () => {
            const mockOnReset = jest.fn();
            const mockError = new Error('Test error');

            renderWithProviders(
                <SalaryErrorWrapper
                    context={{
                        operation: 'getSalaryOverview',
                        component: 'SalaryOverview'
                    }}
                    error={mockError}
                    onReset={mockOnReset}
                >
                    <div>Content</div>
                </SalaryErrorWrapper>
            );

            const resetButton = screen.getByText('Reset');
            fireEvent.click(resetButton);

            expect(mockOnReset).toHaveBeenCalled();
        });
    });
});