import {
    EmptyState,
    LoadingState,
    NetworkErrorState,
    PermissionErrorState,
    SalaryErrorState
} from '@/components/staff/salary/SalaryErrorStates';
import { fireEvent, render, screen } from '@testing-library/react';

// Mock the error handling utilities
jest.mock('@/lib/errorHandling', () => ({
    categorizeError: jest.fn((error) => ({
        type: 'server',
        message: error.message,
        userMessage: 'A server error occurred',
        canRetry: true,
        suggestedAction: 'Try again in a few moments'
    }))
}));

describe('SalaryErrorState', () => {
    const mockError = new Error('Test error');
    const mockOnRetry = jest.fn();
    const mockOnReset = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders error message and suggested action', () => {
        render(
            <SalaryErrorState
                error={mockError}
                onRetry={mockOnRetry}
                context="test data"
            />
        );

        expect(screen.getByText('Failed to Load Test Data')).toBeInTheDocument();
        expect(screen.getByText('A server error occurred')).toBeInTheDocument();
        expect(screen.getByText('Try again in a few moments')).toBeInTheDocument();
    });

    it('shows retry button when error is retryable and onRetry is provided', () => {
        render(
            <SalaryErrorState
                error={mockError}
                onRetry={mockOnRetry}
            />
        );

        const retryButton = screen.getByText('Try Again');
        expect(retryButton).toBeInTheDocument();

        fireEvent.click(retryButton);
        expect(mockOnRetry).toHaveBeenCalledTimes(1);
    });

    it('shows reset button when onReset is provided', () => {
        render(
            <SalaryErrorState
                error={mockError}
                onReset={mockOnReset}
            />
        );

        const resetButton = screen.getByText('Reset');
        expect(resetButton).toBeInTheDocument();

        fireEvent.click(resetButton);
        expect(mockOnReset).toHaveBeenCalledTimes(1);
    });

    it('always shows reload page button', () => {
        // Mock window.location.reload
        const mockReload = jest.fn();
        Object.defineProperty(window, 'location', {
            value: { reload: mockReload },
            writable: true
        });

        render(<SalaryErrorState error={mockError} />);

        const reloadButton = screen.getByText('Reload Page');
        expect(reloadButton).toBeInTheDocument();

        fireEvent.click(reloadButton);
        expect(mockReload).toHaveBeenCalledTimes(1);
    });

    it('applies custom className', () => {
        const { container } = render(
            <SalaryErrorState
                error={mockError}
                className="custom-class"
            />
        );

        expect(container.firstChild).toHaveClass('custom-class');
    });
});

describe('NetworkErrorState', () => {
    const mockOnRetry = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders network error message', () => {
        render(<NetworkErrorState onRetry={mockOnRetry} />);

        expect(screen.getByText('Connection Problem')).toBeInTheDocument();
        expect(screen.getByText(/Unable to connect to the server/)).toBeInTheDocument();
    });

    it('shows retry button when onRetry is provided', () => {
        render(<NetworkErrorState onRetry={mockOnRetry} />);

        const retryButton = screen.getByText('Try Again');
        fireEvent.click(retryButton);
        expect(mockOnRetry).toHaveBeenCalledTimes(1);
    });

    it('does not show retry button when onRetry is not provided', () => {
        render(<NetworkErrorState />);

        expect(screen.queryByText('Try Again')).not.toBeInTheDocument();
    });
});

describe('PermissionErrorState', () => {
    it('renders permission denied message with default resource', () => {
        render(<PermissionErrorState />);

        expect(screen.getByText('Access Denied')).toBeInTheDocument();
        expect(screen.getByText(/You don't have permission to access salary information/)).toBeInTheDocument();
    });

    it('renders permission denied message with custom resource', () => {
        render(<PermissionErrorState resource="payroll records" />);

        expect(screen.getByText(/You don't have permission to access payroll records/)).toBeInTheDocument();
    });

    it('shows contact information', () => {
        render(<PermissionErrorState />);

        expect(screen.getByText(/contact your gym administrator or HR department/)).toBeInTheDocument();
    });
});

describe('EmptyState', () => {
    const mockAction = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders title and description', () => {
        render(
            <EmptyState
                title="No Data Found"
                description="There is no data to display"
            />
        );

        expect(screen.getByText('No Data Found')).toBeInTheDocument();
        expect(screen.getByText('There is no data to display')).toBeInTheDocument();
    });

    it('renders custom icon', () => {
        render(
            <EmptyState
                title="No Data"
                description="Empty"
                icon="ri-custom-icon"
            />
        );

        const icon = document.querySelector('.ri-custom-icon');
        expect(icon).toBeInTheDocument();
    });

    it('renders action button when provided', () => {
        render(
            <EmptyState
                title="No Data"
                description="Empty"
                action={{
                    label: 'Add Data',
                    onClick: mockAction
                }}
            />
        );

        const actionButton = screen.getByText('Add Data');
        expect(actionButton).toBeInTheDocument();

        fireEvent.click(actionButton);
        expect(mockAction).toHaveBeenCalledTimes(1);
    });

    it('does not render action button when not provided', () => {
        render(
            <EmptyState
                title="No Data"
                description="Empty"
            />
        );

        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
});

describe('LoadingState', () => {
    it('renders default loading message', () => {
        render(<LoadingState />);

        expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    it('renders custom loading message', () => {
        render(<LoadingState message="Loading salary data..." />);

        expect(screen.getByText('Loading salary data...')).toBeInTheDocument();
    });

    it('renders default number of skeleton rows', () => {
        const { container } = render(<LoadingState />);

        // Should render 3 skeleton rows by default
        const skeletonRows = container.querySelectorAll('.bg-gray-800\\/50');
        expect(skeletonRows).toHaveLength(3);
    });

    it('renders custom number of skeleton rows', () => {
        const { container } = render(<LoadingState rows={5} />);

        // Should render 5 skeleton rows
        const skeletonRows = container.querySelectorAll('.bg-gray-800\\/50');
        expect(skeletonRows).toHaveLength(5);
    });

    it('has animate-pulse class for loading animation', () => {
        const { container } = render(<LoadingState />);

        expect(container.firstChild).toHaveClass('animate-pulse');
    });

    it('applies custom className', () => {
        const { container } = render(<LoadingState className="custom-loading" />);

        expect(container.firstChild).toHaveClass('custom-loading');
    });
});