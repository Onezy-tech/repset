import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { toast } from 'sonner';

import {
  SupportErrorBoundary,
  ChatErrorState,
  TicketNotFoundError,
  ConnectionError,
  PermissionError,
  useErrorHandler,
  useRetry
} from '../ErrorHandling';

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}));

// Mock Next.js Link
vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

// Component that throws an error for testing error boundary
const ThrowError = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) {
    throw new Error('Test error');
  }
  return <div>No error</div>;
};

describe('SupportErrorBoundary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Suppress console.error for these tests
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('renders children when no error occurs', () => {
    render(
      <SupportErrorBoundary>
        <div>Test content</div>
      </SupportErrorBoundary>
    );

    expect(screen.getByText('Test content')).toBeInTheDocument();
  });

  it('renders error UI when error occurs', () => {
    render(
      <SupportErrorBoundary>
        <ThrowError shouldThrow={true} />
      </SupportErrorBoundary>
    );

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByText(/We encountered an error in the support system/)).toBeInTheDocument();
  });

  it('shows retry button and handles retry', () => {
    const { rerender } = render(
      <SupportErrorBoundary>
        <ThrowError shouldThrow={true} />
      </SupportErrorBoundary>
    );

    const retryButton = screen.getByText('Try Again');
    expect(retryButton).toBeInTheDocument();

    fireEvent.click(retryButton);

    // After retry, render without error
    rerender(
      <SupportErrorBoundary>
        <ThrowError shouldThrow={false} />
      </SupportErrorBoundary>
    );

    expect(screen.getByText('No error')).toBeInTheDocument();
  });

  it('calls custom error handler when provided', () => {
    const onError = vi.fn();

    render(
      <SupportErrorBoundary onError={onError}>
        <ThrowError shouldThrow={true} />
      </SupportErrorBoundary>
    );

    expect(onError).toHaveBeenCalledWith(
      expect.any(Error),
      expect.any(Object)
    );
  });

  it('renders custom fallback when provided', () => {
    const customFallback = <div>Custom error message</div>;

    render(
      <SupportErrorBoundary fallback={customFallback}>
        <ThrowError shouldThrow={true} />
      </SupportErrorBoundary>
    );

    expect(screen.getByText('Custom error message')).toBeInTheDocument();
  });
});

describe('ChatErrorState', () => {
  it('renders with default props', () => {
    render(<ChatErrorState />);

    expect(screen.getByText('Unable to load chat')).toBeInTheDocument();
    expect(screen.getByText(/There was a problem loading the chat/)).toBeInTheDocument();
  });

  it('renders with custom title and description', () => {
    render(
      <ChatErrorState
        title="Custom Error"
        description="Custom error description"
      />
    );

    expect(screen.getByText('Custom Error')).toBeInTheDocument();
    expect(screen.getByText('Custom error description')).toBeInTheDocument();
  });

  it('shows retry button when onRetry is provided', () => {
    const onRetry = vi.fn();
    render(<ChatErrorState onRetry={onRetry} />);

    const retryButton = screen.getByText('Try Again');
    expect(retryButton).toBeInTheDocument();

    fireEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalled();
  });

  it('handles different error types correctly', () => {
    const notFoundError = { response: { status: 404 } };
    render(<ChatErrorState error={notFoundError} />);
    expect(screen.getByText('Chat Not Found')).toBeInTheDocument();

    const permissionError = { response: { status: 403 } };
    const { rerender } = render(<ChatErrorState error={permissionError} />);
    expect(screen.getByText('Access Denied')).toBeInTheDocument();

    const networkError = { code: 'NETWORK_ERROR' };
    rerender(<ChatErrorState error={networkError} />);
    expect(screen.getByText('Connection Error')).toBeInTheDocument();
  });
});

describe('TicketNotFoundError', () => {
  it('renders ticket not found message', () => {
    render(<TicketNotFoundError ticketId="12345" />);

    expect(screen.getByText('Ticket Not Found')).toBeInTheDocument();
    expect(screen.getByText(/The ticket "12345" could not be found/)).toBeInTheDocument();
  });

  it('shows retry button when onRetry is provided', () => {
    const onRetry = vi.fn();
    render(<TicketNotFoundError ticketId="12345" onRetry={onRetry} />);

    const retryButton = screen.getByText('Try Again');
    fireEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalled();
  });
});

describe('ConnectionError', () => {
  it('renders connection error message', () => {
    render(<ConnectionError />);

    expect(screen.getByText('Connection Error')).toBeInTheDocument();
    expect(screen.getByText(/Unable to connect to the support system/)).toBeInTheDocument();
  });

  it('shows retry button when onRetry is provided', () => {
    const onRetry = vi.fn();
    render(<ConnectionError onRetry={onRetry} />);

    const retryButton = screen.getByText('Retry Connection');
    fireEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalled();
  });
});

describe('PermissionError', () => {
  it('renders permission error with default message', () => {
    render(<PermissionError />);

    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.getByText(/You don't have permission to access this support feature/)).toBeInTheDocument();
  });

  it('renders custom message when provided', () => {
    render(<PermissionError message="Custom permission message" />);
    expect(screen.getByText('Custom permission message')).toBeInTheDocument();
  });

  it('includes dashboard context in message', () => {
    render(<PermissionError dashboardContext="admin" />);
    expect(screen.getByText(/You don't have permission to access this admin feature/)).toBeInTheDocument();
  });
});

describe('useErrorHandler', () => {
  it('handles errors and shows toast notifications', () => {
    const TestComponent = () => {
      const { handleError } = useErrorHandler();
      
      return (
        <button onClick={() => handleError(new Error('Test error'), 'test context')}>
          Trigger Error
        </button>
      );
    };

    render(<TestComponent />);
    
    fireEvent.click(screen.getByText('Trigger Error'));
    
    expect(toast.error).toHaveBeenCalledWith('Test error');
  });

  it('handles async errors correctly', async () => {
    const TestComponent = () => {
      const { handleAsyncError } = useErrorHandler();
      
      const handleClick = async () => {
        try {
          await handleAsyncError(
            async () => {
              throw new Error('Async error');
            },
            'async context'
          );
        } catch (error) {
          // Expected to throw
        }
      };
      
      return <button onClick={handleClick}>Trigger Async Error</button>;
    };

    render(<TestComponent />);
    
    fireEvent.click(screen.getByText('Trigger Async Error'));
    
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Async error');
    });
  });
});

describe('useRetry', () => {
  it('retries failed operations with exponential backoff', async () => {
    let attemptCount = 0;
    const mockOperation = vi.fn().mockImplementation(() => {
      attemptCount++;
      if (attemptCount < 3) {
        throw new Error('Operation failed');
      }
      return 'success';
    });

    const TestComponent = () => {
      const { retry } = useRetry(3, 100);
      const [result, setResult] = React.useState<string>('');
      
      const handleRetry = async () => {
        try {
          const res = await retry(mockOperation);
          setResult(res || 'failed');
        } catch (error) {
          setResult('error');
        }
      };
      
      return (
        <div>
          <button onClick={handleRetry}>Retry Operation</button>
          <div data-testid="result">{result}</div>
        </div>
      );
    };

    render(<TestComponent />);
    
    fireEvent.click(screen.getByText('Retry Operation'));
    
    await waitFor(() => {
      expect(screen.getByTestId('result')).toHaveTextContent('success');
    }, { timeout: 2000 });
    
    expect(mockOperation).toHaveBeenCalledTimes(3);
  });

  it('gives up after max attempts', async () => {
    const mockOperation = vi.fn().mockRejectedValue(new Error('Always fails'));

    const TestComponent = () => {
      const { retry } = useRetry(2, 50);
      const [result, setResult] = React.useState<string>('');
      
      const handleRetry = async () => {
        try {
          await retry(mockOperation);
          setResult('success');
        } catch (error) {
          setResult('failed');
        }
      };
      
      return (
        <div>
          <button onClick={handleRetry}>Retry Operation</button>
          <div data-testid="result">{result}</div>
        </div>
      );
    };

    render(<TestComponent />);
    
    fireEvent.click(screen.getByText('Retry Operation'));
    
    await waitFor(() => {
      expect(screen.getByTestId('result')).toHaveTextContent('failed');
    }, { timeout: 1000 });
    
    expect(mockOperation).toHaveBeenCalledTimes(2);
  });
});