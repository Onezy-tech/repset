import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MessageStatusIndicator, BatchMessageStatus } from '../MessageStatusIndicator';

describe('MessageStatusIndicator', () => {
  it('should render sending status with clock icon', () => {
    render(<MessageStatusIndicator status="sending" />);
    
    const clockIcon = screen.getByRole('button');
    expect(clockIcon).toBeInTheDocument();
    
    // Check for tooltip
    fireEvent.mouseOver(clockIcon);
    expect(screen.getByText('Message is being sent')).toBeInTheDocument();
  });

  it('should render sent status with check icon', () => {
    render(<MessageStatusIndicator status="sent" />);
    
    const checkIcon = screen.getByRole('button');
    expect(checkIcon).toBeInTheDocument();
    
    fireEvent.mouseOver(checkIcon);
    expect(screen.getByText('Message sent successfully')).toBeInTheDocument();
  });

  it('should render failed status with alert icon and retry button', () => {
    const onRetry = jest.fn();
    render(
      <MessageStatusIndicator 
        status="failed" 
        onRetry={onRetry}
        retryCount={1}
        maxRetries={3}
        errorMessage="Network error"
      />
    );
    
    // Should show alert icon
    const alertIcon = screen.getAllByRole('button')[0];
    expect(alertIcon).toBeInTheDocument();
    
    // Should show retry button
    const retryButton = screen.getAllByRole('button')[1];
    expect(retryButton).toBeInTheDocument();
    
    // Check tooltip shows error message and retry count
    fireEvent.mouseOver(alertIcon);
    expect(screen.getByText('Network error')).toBeInTheDocument();
    expect(screen.getByText('Retry attempts: 1/3')).toBeInTheDocument();
    
    // Test retry functionality
    fireEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('should not show retry button when max retries exceeded', () => {
    render(
      <MessageStatusIndicator 
        status="failed" 
        retryCount={3}
        maxRetries={3}
      />
    );
    
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(1); // Only the status icon, no retry button
  });

  it('should not show retry button when no onRetry provided', () => {
    render(<MessageStatusIndicator status="failed" />);
    
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(1); // Only the status icon
  });

  it('should render delivered status with double check icon', () => {
    render(<MessageStatusIndicator status="delivered" />);
    
    const deliveredIcon = screen.getByRole('button');
    expect(deliveredIcon).toBeInTheDocument();
    
    fireEvent.mouseOver(deliveredIcon);
    expect(screen.getByText('Message delivered')).toBeInTheDocument();
  });

  it('should render read status with green double check icon', () => {
    render(<MessageStatusIndicator status="read" />);
    
    const readIcon = screen.getByRole('button');
    expect(readIcon).toBeInTheDocument();
    
    fireEvent.mouseOver(readIcon);
    expect(screen.getByText('Message read')).toBeInTheDocument();
  });

  it('should show text when showText is true', () => {
    render(<MessageStatusIndicator status="sending" showText={true} />);
    
    expect(screen.getByText('Sending...')).toBeInTheDocument();
  });

  it('should apply custom className', () => {
    const { container } = render(
      <MessageStatusIndicator status="sent" className="custom-class" />
    );
    
    expect(container.firstChild).toHaveClass('custom-class');
  });
});

describe('BatchMessageStatus', () => {
  it('should not render when no sending or failed messages', () => {
    const { container } = render(
      <BatchMessageStatus sendingCount={0} failedCount={0} />
    );
    
    expect(container.firstChild).toBeNull();
  });

  it('should show sending count', () => {
    render(<BatchMessageStatus sendingCount={2} failedCount={0} />);
    
    expect(screen.getByText('Sending 2 messages')).toBeInTheDocument();
  });

  it('should show singular sending message', () => {
    render(<BatchMessageStatus sendingCount={1} failedCount={0} />);
    
    expect(screen.getByText('Sending 1 message')).toBeInTheDocument();
  });

  it('should show failed count', () => {
    render(<BatchMessageStatus sendingCount={0} failedCount={3} />);
    
    expect(screen.getByText('3 messages failed')).toBeInTheDocument();
  });

  it('should show singular failed message', () => {
    render(<BatchMessageStatus sendingCount={0} failedCount={1} />);
    
    expect(screen.getByText('1 message failed')).toBeInTheDocument();
  });

  it('should show both sending and failed counts', () => {
    render(<BatchMessageStatus sendingCount={2} failedCount={1} />);
    
    expect(screen.getByText('Sending 2 messages')).toBeInTheDocument();
    expect(screen.getByText('1 message failed')).toBeInTheDocument();
  });

  it('should show retry all button when there are failed messages', () => {
    const onRetryAll = jest.fn();
    render(
      <BatchMessageStatus 
        sendingCount={0} 
        failedCount={2} 
        onRetryAll={onRetryAll}
      />
    );
    
    const retryButton = screen.getByText('Retry All');
    expect(retryButton).toBeInTheDocument();
    
    fireEvent.click(retryButton);
    expect(onRetryAll).toHaveBeenCalledTimes(1);
  });

  it('should not show retry all button when no onRetryAll provided', () => {
    render(<BatchMessageStatus sendingCount={0} failedCount={2} />);
    
    expect(screen.queryByText('Retry All')).not.toBeInTheDocument();
  });

  it('should apply custom className', () => {
    const { container } = render(
      <BatchMessageStatus 
        sendingCount={1} 
        failedCount={0} 
        className="custom-batch-class" 
      />
    );
    
    expect(container.firstChild).toHaveClass('custom-batch-class');
  });
});