import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { toast } from 'sonner';

import {
  showSuccessToast,
  showErrorToast,
  showInfoToast,
  showWarningToast,
  SupportNotifications,
  CustomToast,
  useNotifications
} from '../NotificationSystem';

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    custom: vi.fn(),
    dismiss: vi.fn(),
  },
}));

describe('Toast Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('showSuccessToast', () => {
    it('shows success toast with message', () => {
      showSuccessToast('Operation successful');
      
      expect(toast.success).toHaveBeenCalledWith('Operation successful', {
        description: undefined,
        duration: 4000,
        icon: expect.any(Object),
        action: undefined,
      });
    });

    it('shows success toast with options', () => {
      const action = { label: 'Undo', onClick: vi.fn() };
      showSuccessToast('Operation successful', {
        description: 'Details here',
        duration: 5000,
        action
      });
      
      expect(toast.success).toHaveBeenCalledWith('Operation successful', {
        description: 'Details here',
        duration: 5000,
        icon: expect.any(Object),
        action: {
          label: 'Undo',
          onClick: action.onClick,
        },
      });
    });
  });

  describe('showErrorToast', () => {
    it('shows error toast with error object', () => {
      const error = new Error('Something went wrong');
      showErrorToast(error);
      
      expect(toast.error).toHaveBeenCalledWith('Something went wrong', {
        duration: 6000,
        icon: expect.any(Object),
        action: undefined,
      });
    });

    it('shows error toast with fallback message', () => {
      showErrorToast(null, { fallbackMessage: 'Default error' });
      
      expect(toast.error).toHaveBeenCalledWith('Default error', {
        duration: 6000,
        icon: expect.any(Object),
        action: undefined,
      });
    });

    it('shows error toast with retry action', () => {
      const retry = vi.fn();
      const error = new Error('Network error');
      showErrorToast(error, { retry });
      
      expect(toast.error).toHaveBeenCalledWith('Network error', {
        duration: 6000,
        icon: expect.any(Object),
        action: {
          label: 'Retry',
          onClick: retry,
        },
      });
    });
  });

  describe('showInfoToast', () => {
    it('shows info toast with message', () => {
      showInfoToast('Information message');
      
      expect(toast.info).toHaveBeenCalledWith('Information message', {
        description: undefined,
        duration: 4000,
        icon: expect.any(Object),
      });
    });
  });

  describe('showWarningToast', () => {
    it('shows warning toast with message', () => {
      showWarningToast('Warning message');
      
      expect(toast.warning).toHaveBeenCalledWith('Warning message', {
        description: undefined,
        duration: 5000,
        icon: expect.any(Object),
      });
    });
  });
});

describe('SupportNotifications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows message sent notification', () => {
    SupportNotifications.messageSent();
    expect(toast.success).toHaveBeenCalledWith('Message sent successfully', expect.any(Object));
  });

  it('shows message failed notification', () => {
    const retry = vi.fn();
    SupportNotifications.messageFailed(retry);
    expect(toast.error).toHaveBeenCalledWith('Failed to send message', expect.objectContaining({
      action: expect.objectContaining({
        label: 'Retry',
        onClick: retry,
      }),
    }));
  });

  it('shows file upload started notification', () => {
    SupportNotifications.fileUploadStarted('test.pdf');
    expect(toast.info).toHaveBeenCalledWith('Uploading test.pdf...', expect.any(Object));
  });

  it('shows file upload success notification', () => {
    SupportNotifications.fileUploadSuccess('test.pdf');
    expect(toast.success).toHaveBeenCalledWith('test.pdf uploaded successfully', expect.any(Object));
  });

  it('shows file upload failed notification', () => {
    const retry = vi.fn();
    SupportNotifications.fileUploadFailed('test.pdf', retry);
    expect(toast.error).toHaveBeenCalledWith('Failed to upload test.pdf', expect.objectContaining({
      action: expect.objectContaining({
        label: 'Retry',
        onClick: retry,
      }),
    }));
  });

  it('shows file too large notification', () => {
    SupportNotifications.fileUploadTooLarge('large.pdf', '10MB');
    expect(toast.warning).toHaveBeenCalledWith('File "large.pdf" is too large', expect.objectContaining({
      description: 'Maximum file size is 10MB',
    }));
  });

  it('shows file type not allowed notification', () => {
    SupportNotifications.fileTypeNotAllowed('script.exe');
    expect(toast.warning).toHaveBeenCalledWith('File type not allowed for "script.exe"', expect.objectContaining({
      description: 'Please select a supported file type',
    }));
  });

  it('shows connection lost notification', () => {
    SupportNotifications.connectionLost();
    expect(toast.warning).toHaveBeenCalledWith('Connection lost', expect.objectContaining({
      description: 'Messages may not update in real-time',
      duration: 8000,
    }));
  });

  it('shows connection restored notification', () => {
    SupportNotifications.connectionRestored();
    expect(toast.success).toHaveBeenCalledWith('Connection restored', expect.objectContaining({
      description: 'Real-time updates are now working',
    }));
  });

  it('shows ticket created notification', () => {
    SupportNotifications.ticketCreated('12345');
    expect(toast.success).toHaveBeenCalledWith('Support ticket created', expect.objectContaining({
      description: 'Ticket #12345 has been created',
    }));
  });

  it('shows access denied notification', () => {
    SupportNotifications.accessDenied();
    expect(toast.error).toHaveBeenCalledWith('Access denied', expect.any(Object));
  });
});

describe('CustomToast', () => {
  it('renders success toast correctly', () => {
    render(
      <CustomToast
        title="Success Title"
        description="Success description"
        type="success"
      />
    );

    expect(screen.getByText('Success Title')).toBeInTheDocument();
    expect(screen.getByText('Success description')).toBeInTheDocument();
  });

  it('renders error toast correctly', () => {
    render(
      <CustomToast
        title="Error Title"
        description="Error description"
        type="error"
      />
    );

    expect(screen.getByText('Error Title')).toBeInTheDocument();
    expect(screen.getByText('Error description')).toBeInTheDocument();
  });

  it('renders action buttons when provided', () => {
    const action1 = { label: 'Action 1', onClick: vi.fn() };
    const action2 = { label: 'Action 2', onClick: vi.fn() };

    render(
      <CustomToast
        title="Toast with actions"
        type="info"
        actions={[action1, action2]}
      />
    );

    const button1 = screen.getByText('Action 1');
    const button2 = screen.getByText('Action 2');

    expect(button1).toBeInTheDocument();
    expect(button2).toBeInTheDocument();

    fireEvent.click(button1);
    fireEvent.click(button2);

    expect(action1.onClick).toHaveBeenCalled();
    expect(action2.onClick).toHaveBeenCalled();
  });

  it('renders dismiss button when onDismiss is provided', () => {
    const onDismiss = vi.fn();

    render(
      <CustomToast
        title="Dismissible toast"
        type="info"
        onDismiss={onDismiss}
      />
    );

    const dismissButton = screen.getByRole('button');
    fireEvent.click(dismissButton);

    expect(onDismiss).toHaveBeenCalled();
  });

  it('applies correct styling for different types', () => {
    const { rerender } = render(
      <CustomToast title="Success" type="success" />
    );
    expect(screen.getByText('Success').closest('div')).toHaveClass('bg-green-50', 'border-green-200');

    rerender(<CustomToast title="Error" type="error" />);
    expect(screen.getByText('Error').closest('div')).toHaveClass('bg-red-50', 'border-red-200');

    rerender(<CustomToast title="Warning" type="warning" />);
    expect(screen.getByText('Warning').closest('div')).toHaveClass('bg-yellow-50', 'border-yellow-200');

    rerender(<CustomToast title="Info" type="info" />);
    expect(screen.getByText('Info').closest('div')).toHaveClass('bg-blue-50', 'border-blue-200');
  });
});

describe('useNotifications', () => {
  it('provides notification methods', () => {
    const TestComponent = () => {
      const { success, error, info, warning, showNotification } = useNotifications();
      
      return (
        <div>
          <button onClick={() => success('Success message')}>Success</button>
          <button onClick={() => error('Error message')}>Error</button>
          <button onClick={() => info('Info message')}>Info</button>
          <button onClick={() => warning('Warning message')}>Warning</button>
          <button onClick={() => showNotification('success', 'Custom notification')}>Custom</button>
        </div>
      );
    };

    render(<TestComponent />);

    fireEvent.click(screen.getByText('Success'));
    fireEvent.click(screen.getByText('Error'));
    fireEvent.click(screen.getByText('Info'));
    fireEvent.click(screen.getByText('Warning'));
    fireEvent.click(screen.getByText('Custom'));

    expect(toast.custom).toHaveBeenCalledTimes(5);
  });

  it('provides dismiss methods', () => {
    const TestComponent = () => {
      const { dismissAll, dismissNotification } = useNotifications();
      
      return (
        <div>
          <button onClick={() => dismissNotification('test-id')}>Dismiss One</button>
          <button onClick={dismissAll}>Dismiss All</button>
        </div>
      );
    };

    render(<TestComponent />);

    fireEvent.click(screen.getByText('Dismiss One'));
    expect(toast.dismiss).toHaveBeenCalledWith('test-id');

    fireEvent.click(screen.getByText('Dismiss All'));
    expect(toast.dismiss).toHaveBeenCalledWith();
  });
});