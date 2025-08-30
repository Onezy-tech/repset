import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ConnectionStatus } from '../ConnectionStatus';

describe('ConnectionStatus', () => {
  const mockOnReconnect = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders connected status correctly', () => {
    render(<ConnectionStatus status="connected" />);
    
    expect(screen.getByText('Connected')).toBeInTheDocument();
    expect(screen.queryByText('Retry')).not.toBeInTheDocument();
  });

  it('renders connecting status with loading spinner', () => {
    render(<ConnectionStatus status="connecting" />);
    
    expect(screen.getByText('Connecting...')).toBeInTheDocument();
    expect(screen.queryByText('Retry')).not.toBeInTheDocument();
  });

  it('renders disconnected status with retry button', () => {
    render(
      <ConnectionStatus 
        status="disconnected" 
        onReconnect={mockOnReconnect} 
      />
    );
    
    expect(screen.getByText('Disconnected')).toBeInTheDocument();
    expect(screen.getByText('Retry')).toBeInTheDocument();
  });

  it('renders error status with retry button', () => {
    render(
      <ConnectionStatus 
        status="error" 
        onReconnect={mockOnReconnect} 
      />
    );
    
    expect(screen.getByText('Connection Error')).toBeInTheDocument();
    expect(screen.getByText('Retry')).toBeInTheDocument();
  });

  it('calls onReconnect when retry button is clicked', () => {
    render(
      <ConnectionStatus 
        status="disconnected" 
        onReconnect={mockOnReconnect} 
      />
    );
    
    const retryButton = screen.getByText('Retry');
    fireEvent.click(retryButton);
    
    expect(mockOnReconnect).toHaveBeenCalledTimes(1);
  });

  it('shows minimal indicator when connected and showLabel is false', () => {
    render(
      <ConnectionStatus 
        status="connected" 
        showLabel={false} 
      />
    );
    
    expect(screen.queryByText('Connected')).not.toBeInTheDocument();
    // Should show a small green dot indicator
    const container = screen.getByRole('generic');
    expect(container).toBeInTheDocument();
  });

  it('does not show retry button when onReconnect is not provided', () => {
    render(<ConnectionStatus status="disconnected" />);
    
    expect(screen.getByText('Disconnected')).toBeInTheDocument();
    expect(screen.queryByText('Retry')).not.toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <ConnectionStatus 
        status="connected" 
        className="custom-class" 
      />
    );
    
    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('handles unknown status gracefully', () => {
    render(
      <ConnectionStatus 
        status={'unknown' as any} 
      />
    );
    
    expect(screen.getByText('Unknown')).toBeInTheDocument();
  });

  describe('Status styling', () => {
    it('applies correct styling for connected status', () => {
      render(<ConnectionStatus status="connected" />);
      
      const badge = screen.getByText('Connected').closest('div');
      expect(badge).toHaveClass('bg-green-600', 'text-white', 'border-green-600');
    });

    it('applies correct styling for connecting status', () => {
      render(<ConnectionStatus status="connecting" />);
      
      const badge = screen.getByText('Connecting...').closest('div');
      expect(badge).toHaveClass('bg-yellow-100', 'text-yellow-800', 'border-yellow-300');
    });

    it('applies correct styling for disconnected status', () => {
      render(<ConnectionStatus status="disconnected" />);
      
      const badge = screen.getByText('Disconnected').closest('div');
      expect(badge).toHaveClass('bg-red-100', 'text-red-800', 'border-red-300');
    });

    it('applies correct styling for error status', () => {
      render(<ConnectionStatus status="error" />);
      
      const badge = screen.getByText('Connection Error').closest('div');
      expect(badge).toHaveClass('bg-red-100', 'text-red-800', 'border-red-300');
    });
  });

  describe('Icons', () => {
    it('shows wifi icon for connected status', () => {
      render(<ConnectionStatus status="connected" />);
      
      // Check for wifi icon (we can't easily test the actual icon, but we can check it's rendered)
      const badge = screen.getByText('Connected').closest('div');
      expect(badge?.querySelector('svg')).toBeInTheDocument();
    });

    it('shows loading spinner for connecting status', () => {
      render(<ConnectionStatus status="connecting" />);
      
      const badge = screen.getByText('Connecting...').closest('div');
      const spinner = badge?.querySelector('svg');
      expect(spinner).toBeInTheDocument();
      expect(spinner).toHaveClass('animate-spin');
    });

    it('shows wifi-off icon for disconnected status', () => {
      render(<ConnectionStatus status="disconnected" />);
      
      const badge = screen.getByText('Disconnected').closest('div');
      expect(badge?.querySelector('svg')).toBeInTheDocument();
    });

    it('shows alert icon for error status', () => {
      render(<ConnectionStatus status="error" />);
      
      const badge = screen.getByText('Connection Error').closest('div');
      expect(badge?.querySelector('svg')).toBeInTheDocument();
    });
  });
});