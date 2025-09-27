import { SalaryErrorBoundary, withSalaryErrorBoundary } from '@/components/staff/salary/SalaryErrorBoundary';
import { fireEvent, render, screen } from '@testing-library/react';

// Mock the error handling utilities
jest.mock('@/lib/errorHandling', () => ({
    categorizeError: jest.fn((error) => ({
        type: 'server',
        message: error.message,
        userMessage: 'A server error occurred',
        canRetry: true,
        suggestedAction: 'Try again in a few moments'
    })),
    logError: jest.fn()
}));

// Component that throws an error for testing
const ThrowError = ({ shouldThrow }: { shouldThrow: boolean }) => {
    if (shouldThrow) {
        throw new Error('Test error');
    }
    return <div>No error</div>;
};

describe('SalaryErrorBoundary', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        // Suppress console.error for cleaner test output
        jest.spyOn(console, 'error').mockImplementation(() => { });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('renders children when there is no error', () => {
        render(
            <SalaryErrorBoundary>
                <ThrowError shouldThrow={false} />
            </SalaryErrorBoundary>
        );

        expect(screen.getByText('No error')).toBeInTheDocument();
    });

    it('renders error UI when child component throws', () => {
        render(
            <SalaryErrorBoundary>
                <ThrowError shouldThrow={true} />
            </SalaryErrorBoundary>
        );

        expect(screen.getByText('Something went wrong')).toBeInTheDocument();
        expect(screen.getByText('A server error occurred')).toBeInTheDocument();
        expect(screen.getByText('Try again in a few moments')).toBeInTheDocument();
    });

    it('shows retry button when error is retryable', () => {
        render(
            <SalaryErrorBoundary>
                <ThrowError shouldThrow={true} />
            </SalaryErrorBoundary>
        );

        const retryButton = screen.getByText(/Try Again/);
        expect(retryButton).toBeInTheDocument();
    });

    it('handles retry functionality', () => {
        const { rerender } = render(
            <SalaryErrorBoundary>
                <ThrowError shouldThrow={true} />
            </SalaryErrorBoundary>
        );

        const retryButton = screen.getByText(/Try Again/);
        fireEvent.click(retryButton);

        // After retry, the error boundary should reset and try to render children again
        rerender(
            <SalaryErrorBoundary>
                <ThrowError shouldThrow={false} />
            </SalaryErrorBoundary>
        );

        expect(screen.getByText('No error')).toBeInTheDocument();
    });

    it('handles reset functionality', () => {
        render(
            <SalaryErrorBoundary>
                <ThrowError shouldThrow={true} />
            </SalaryErrorBoundary>
        );

        const resetButton = screen.getByText('Reset');
        fireEvent.click(resetButton);

        // The error boundary should reset its state
        expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
    });

    it('shows reload page button', () => {
        render(
            <SalaryErrorBoundary>
                <ThrowError shouldThrow={true} />
            </SalaryErrorBoundary>
        );

        expect(screen.getByText('Reload Page')).toBeInTheDocument();
    });

    it('calls onError callback when provided', () => {
        const onError = jest.fn();

        render(
            <SalaryErrorBoundary onError={onError}>
                <ThrowError shouldThrow={true} />
            </SalaryErrorBoundary>
        );

        expect(onError).toHaveBeenCalledWith(
            expect.any(Error),
            expect.objectContaining({
                componentStack: expect.any(String)
            })
        );
    });

    it('uses custom fallback when provided', () => {
        const customFallback = <div>Custom error message</div>;

        render(
            <SalaryErrorBoundary fallback={customFallback}>
                <ThrowError shouldThrow={true} />
            </SalaryErrorBoundary>
        );

        expect(screen.getByText('Custom error message')).toBeInTheDocument();
        expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
    });

    it('includes context in error logging', () => {
        const context = 'Test Context';

        render(
            <SalaryErrorBoundary context={context}>
                <ThrowError shouldThrow={true} />
            </SalaryErrorBoundary>
        );

        const { logError } = require('@/lib/errorHandling');
        expect(logError).toHaveBeenCalledWith(expect.any(Error), context);
    });

    it('decrements retry count on each retry', () => {
        render(
            <SalaryErrorBoundary>
                <ThrowError shouldThrow={true} />
            </SalaryErrorBoundary>
        );

        // Initial state should show 3 retries left
        expect(screen.getByText(/Try Again \(3 left\)/)).toBeInTheDocument();

        // Click retry
        const retryButton = screen.getByText(/Try Again/);
        fireEvent.click(retryButton);

        // Should show 2 retries left
        expect(screen.getByText(/Try Again \(2 left\)/)).toBeInTheDocument();
    });

    it('hides retry button when max retries reached', () => {
        render(
            <SalaryErrorBoundary>
                <ThrowError shouldThrow={true} />
            </SalaryErrorBoundary>
        );

        const retryButton = screen.getByText(/Try Again/);

        // Click retry 3 times to exhaust retries
        fireEvent.click(retryButton);
        fireEvent.click(screen.getByText(/Try Again/));
        fireEvent.click(screen.getByText(/Try Again/));

        // Retry button should no longer be available
        expect(screen.queryByText(/Try Again/)).not.toBeInTheDocument();
    });
});

describe('withSalaryErrorBoundary HOC', () => {
    const TestComponent = ({ message }: { message: string }) => (
        <div>{message}</div>
    );

    it('wraps component with error boundary', () => {
        const WrappedComponent = withSalaryErrorBoundary(TestComponent, 'Test Context');

        render(<WrappedComponent message="Hello World" />);

        expect(screen.getByText('Hello World')).toBeInTheDocument();
    });

    it('sets correct display name', () => {
        const WrappedComponent = withSalaryErrorBoundary(TestComponent, 'Test Context');

        expect(WrappedComponent.displayName).toBe('withSalaryErrorBoundary(TestComponent)');
    });

    it('handles component without display name', () => {
        const AnonymousComponent = () => <div>Anonymous</div>;
        const WrappedComponent = withSalaryErrorBoundary(AnonymousComponent, 'Test Context');

        expect(WrappedComponent.displayName).toBe('withSalaryErrorBoundary(AnonymousComponent)');
    });
});