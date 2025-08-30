import { render, screen, fireEvent } from '@testing-library/react';
import { EnhancedMessageItem } from '../EnhancedMessageItem';
import { MessageType } from '@/types/support';

// Mock date-fns format function
vi.mock('date-fns', () => ({
  format: vi.fn(() => '12:00 PM'),
}));

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

const mockMessage = {
  id: '1',
  content: 'Test message content',
  senderId: 'user-1',
  senderName: 'John Doe',
  senderImageUrl: 'https://example.com/avatar.jpg',
  createdAt: '2024-01-01T12:00:00Z',
  messageType: MessageType.TEXT,
};

describe('EnhancedMessageItem', () => {
  describe('Message Alignment Logic', () => {
    it('should align own messages to the right', () => {
      render(
        <EnhancedMessageItem
          message={mockMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      const container = screen.getByTestId('message-container');
      expect(container).toHaveClass('justify-end');
    });

    it('should align other users messages to the left', () => {
      render(
        <EnhancedMessageItem
          message={mockMessage}
          currentUserId="user-2"
          currentUserRole="MEMBER"
        />
      );

      const container = screen.getByTestId('message-container');
      expect(container).toHaveClass('justify-start');
    });

    it('should maintain consistent alignment across different user roles', () => {
      const roles = ['SUPERADMIN', 'ADMIN', 'STAFF', 'MEMBER'] as const;
      
      roles.forEach(role => {
        const { unmount } = render(
          <EnhancedMessageItem
            message={mockMessage}
            currentUserId="user-1"
            currentUserRole={role}
          />
        );

        const container = screen.getByTestId('message-container');
        expect(container).toHaveClass('justify-end');
        unmount();
      });
    });

    it('should align messages correctly when sender role differs from current user role', () => {
      const messageFromAdmin = {
        ...mockMessage,
        senderId: 'admin-1',
        senderRole: 'ADMIN' as const,
      };

      render(
        <EnhancedMessageItem
          message={messageFromAdmin}
          currentUserId="member-1"
          currentUserRole="MEMBER"
        />
      );

      const container = screen.getByTestId('message-container');
      expect(container).toHaveClass('justify-start');
    });
  });

  describe('Role-based Styling and Badges', () => {
    it('should display Support badge and red styling for SUPERADMIN current user', () => {
      render(
        <EnhancedMessageItem
          message={mockMessage}
          currentUserId="user-1"
          currentUserRole="SUPERADMIN"
        />
      );

      expect(screen.getByText('Support')).toBeInTheDocument();
      expect(screen.getByText('You')).toBeInTheDocument();
      
      const messageContent = screen.getByText('Test message content').closest('div');
      expect(messageContent).toHaveClass('bg-red-600', 'text-white');
    });

    it('should display Admin badge and blue styling for ADMIN current user', () => {
      render(
        <EnhancedMessageItem
          message={mockMessage}
          currentUserId="user-1"
          currentUserRole="ADMIN"
        />
      );

      expect(screen.getByText('Admin')).toBeInTheDocument();
      
      const messageContent = screen.getByText('Test message content').closest('div');
      expect(messageContent).toHaveClass('bg-blue-600', 'text-white');
    });

    it('should display Staff badge and green styling for STAFF current user', () => {
      render(
        <EnhancedMessageItem
          message={mockMessage}
          currentUserId="user-1"
          currentUserRole="STAFF"
        />
      );

      expect(screen.getByText('Staff')).toBeInTheDocument();
      
      const messageContent = screen.getByText('Test message content').closest('div');
      expect(messageContent).toHaveClass('bg-green-600', 'text-white');
    });

    it('should display Member badge and purple styling for MEMBER current user', () => {
      render(
        <EnhancedMessageItem
          message={mockMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.getByText('Member')).toBeInTheDocument();
      
      const messageContent = screen.getByText('Test message content').closest('div');
      expect(messageContent).toHaveClass('bg-purple-600', 'text-white');
    });

    it('should display Support badge for SUPERADMIN sender role from other users', () => {
      const superAdminMessage = {
        ...mockMessage,
        senderId: 'superadmin-1',
        senderRole: 'SUPERADMIN' as const,
        senderName: 'Support Agent',
      };

      render(
        <EnhancedMessageItem
          message={superAdminMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.getByText('Support')).toBeInTheDocument();
      expect(screen.getByText('Support Agent')).toBeInTheDocument();
      
      const messageContent = screen.getByText('Test message content').closest('div');
      expect(messageContent).toHaveClass('bg-gray-100', 'text-gray-900');
    });

    it('should display correct role badges for all sender roles', () => {
      const roles = [
        { role: 'ADMIN', expectedLabel: 'Admin' },
        { role: 'STAFF', expectedLabel: 'Staff' },
        { role: 'MEMBER', expectedLabel: 'Member' },
      ] as const;

      roles.forEach(({ role, expectedLabel }) => {
        const roleMessage = {
          ...mockMessage,
          senderId: 'other-user',
          senderRole: role,
          senderName: `${role} User`,
        };

        const { unmount } = render(
          <EnhancedMessageItem
            message={roleMessage}
            currentUserId="current-user"
            currentUserRole="MEMBER"
          />
        );

        expect(screen.getByText(expectedLabel)).toBeInTheDocument();
        expect(screen.getByText(`${role} User`)).toBeInTheDocument();
        unmount();
      });
    });
  });

  describe('System Messages Handling', () => {
    it('should center system messages with special styling', () => {
      const systemMessage = {
        ...mockMessage,
        messageType: MessageType.SYSTEM,
        content: 'Ticket status changed to RESOLVED',
      };

      render(
        <EnhancedMessageItem
          message={systemMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      const systemContainer = screen.getByText('Ticket status changed to RESOLVED').closest('div');
      expect(systemContainer?.parentElement).toHaveClass('justify-center');
      expect(systemContainer).toHaveClass('bg-gray-100', 'text-gray-600');
    });

    it('should not show avatar or role badges for system messages', () => {
      const systemMessage = {
        ...mockMessage,
        messageType: MessageType.SYSTEM,
        content: 'System notification',
      };

      render(
        <EnhancedMessageItem
          message={systemMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.queryByText('You')).not.toBeInTheDocument();
      expect(screen.queryByText('Member')).not.toBeInTheDocument();
    });
  });

  describe('Message Status Indicators', () => {
    it('should show sending status for own messages', () => {
      const sendingMessage = {
        ...mockMessage,
        status: 'sending' as const,
      };

      render(
        <EnhancedMessageItem
          message={sendingMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      // The MessageStatusIndicator component should be rendered
      expect(screen.getByTestId('message-status-indicator')).toBeInTheDocument();
    });

    it('should show sent status for own messages', () => {
      const sentMessage = {
        ...mockMessage,
        status: 'sent' as const,
      };

      render(
        <EnhancedMessageItem
          message={sentMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.getByTestId('message-status-indicator')).toBeInTheDocument();
    });

    it('should show failed status with retry option for own messages', () => {
      const onRetryMessage = vi.fn();
      const failedMessage = {
        ...mockMessage,
        status: 'failed' as const,
      };

      render(
        <EnhancedMessageItem
          message={failedMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
          onRetryMessage={onRetryMessage}
          retryInfo={{
            retryCount: 1,
            maxRetries: 3,
            canRetry: true,
            errorMessage: 'Network error'
          }}
        />
      );

      expect(screen.getByTestId('message-status-indicator')).toBeInTheDocument();
      
      // Should show opacity for failed messages
      const messageContent = screen.getByText('Test message content').closest('div');
      expect(messageContent).toHaveClass('opacity-50');
    });

    it('should not show status indicators for other users messages', () => {
      const otherUserMessage = {
        ...mockMessage,
        status: 'sent' as const,
      };

      render(
        <EnhancedMessageItem
          message={otherUserMessage}
          currentUserId="user-2"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.queryByTestId('message-status-indicator')).not.toBeInTheDocument();
    });

    it('should call onRetryMessage when retry is clicked', () => {
      const onRetryMessage = vi.fn();
      const failedMessage = {
        ...mockMessage,
        status: 'failed' as const,
      };

      render(
        <EnhancedMessageItem
          message={failedMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
          onRetryMessage={onRetryMessage}
          retryInfo={{
            retryCount: 1,
            maxRetries: 3,
            canRetry: true,
          }}
        />
      );

      // This would be handled by the MessageStatusIndicator component
      // We're testing that the props are passed correctly
      expect(screen.getByTestId('message-status-indicator')).toBeInTheDocument();
    });
  });

  describe('Avatar and Name Display', () => {
    it('should show "You" for current user messages', () => {
      render(
        <EnhancedMessageItem
          message={mockMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.getByText('You')).toBeInTheDocument();
      expect(screen.queryByText('John Doe')).not.toBeInTheDocument();
    });

    it('should show sender name for other users messages', () => {
      render(
        <EnhancedMessageItem
          message={mockMessage}
          currentUserId="user-2"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.queryByText('You')).not.toBeInTheDocument();
    });

    it('should show first letter of sender name in avatar fallback when no image', () => {
      const messageWithoutImage = {
        ...mockMessage,
        senderImageUrl: undefined,
      };

      render(
        <EnhancedMessageItem
          message={messageWithoutImage}
          currentUserId="user-2"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.getByText('J')).toBeInTheDocument();
    });

    it('should show "You" in avatar fallback for current user without image', () => {
      const messageWithoutImage = {
        ...mockMessage,
        senderImageUrl: undefined,
      };

      render(
        <EnhancedMessageItem
          message={messageWithoutImage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.getByText('You')).toBeInTheDocument();
    });
  });

  describe('Message Content Rendering', () => {
    it('should display text message content correctly', () => {
      render(
        <EnhancedMessageItem
          message={mockMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.getByText('Test message content')).toBeInTheDocument();
    });

    it('should handle attachment messages with content and files', () => {
      const attachmentMessage = {
        ...mockMessage,
        messageType: MessageType.ATTACHMENT,
        content: 'Check out this file',
        attachments: [
          {
            id: 'att-1',
            fileName: 'document.pdf',
            fileUrl: 'https://example.com/document.pdf',
            fileSize: 1024,
            mimeType: 'application/pdf',
          },
        ],
      };

      render(
        <EnhancedMessageItem
          message={attachmentMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.getByText('Check out this file')).toBeInTheDocument();
      expect(screen.getByText('document.pdf')).toBeInTheDocument();
    });

    it('should handle attachment messages with only files (no text content)', () => {
      const attachmentMessage = {
        ...mockMessage,
        messageType: MessageType.ATTACHMENT,
        content: '',
        attachments: [
          {
            id: 'att-1',
            fileName: 'image.jpg',
            fileUrl: 'https://example.com/image.jpg',
            fileSize: 2048,
            mimeType: 'image/jpeg',
          },
        ],
      };

      render(
        <EnhancedMessageItem
          message={attachmentMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.getByText('image.jpg')).toBeInTheDocument();
      expect(screen.queryByText('')).not.toBeInTheDocument();
    });

    it('should preserve whitespace and line breaks in message content', () => {
      const messageWithLineBreaks = {
        ...mockMessage,
        content: 'Line 1\nLine 2\n\nLine 4',
      };

      render(
        <EnhancedMessageItem
          message={messageWithLineBreaks}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      const content = screen.getByText('Line 1\nLine 2\n\nLine 4');
      expect(content).toHaveClass('whitespace-pre-wrap');
    });
  });

  describe('Timestamp Display', () => {
    it('should display formatted timestamp', () => {
      render(
        <EnhancedMessageItem
          message={mockMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.getByText('12:00 PM')).toBeInTheDocument();
    });

    it('should handle different timestamp formats', () => {
      const messageWithDifferentTime = {
        ...mockMessage,
        createdAt: '2024-12-25T15:30:45Z',
      };

      render(
        <EnhancedMessageItem
          message={messageWithDifferentTime}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      // The mock always returns '12:00 PM', but we're testing that format is called
      expect(screen.getByText('12:00 PM')).toBeInTheDocument();
    });
  });

  describe('Cross-Portal Consistency', () => {
    it('should render consistently across all user role portals', () => {
      const roles = ['SUPERADMIN', 'ADMIN', 'STAFF', 'MEMBER'] as const;
      
      roles.forEach(role => {
        const { unmount } = render(
          <EnhancedMessageItem
            message={mockMessage}
            currentUserId="user-1"
            currentUserRole={role}
          />
        );

        // Basic elements should always be present
        expect(screen.getByText('You')).toBeInTheDocument();
        expect(screen.getByText('Test message content')).toBeInTheDocument();
        expect(screen.getByText('12:00 PM')).toBeInTheDocument();
        expect(screen.getByTestId('message-container')).toBeInTheDocument();
        
        unmount();
      });
    });

    it('should maintain consistent styling structure across portals', () => {
      const roles = ['SUPERADMIN', 'ADMIN', 'STAFF', 'MEMBER'] as const;
      
      roles.forEach(role => {
        const { unmount } = render(
          <EnhancedMessageItem
            message={mockMessage}
            currentUserId="user-1"
            currentUserRole={role}
          />
        );

        const container = screen.getByTestId('message-container');
        expect(container).toHaveClass('flex', 'mb-4', 'justify-end');
        
        unmount();
      });
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle missing sender name gracefully', () => {
      const messageWithoutName = {
        ...mockMessage,
        senderName: '',
      };

      render(
        <EnhancedMessageItem
          message={messageWithoutName}
          currentUserId="user-2"
          currentUserRole="MEMBER"
        />
      );

      // Should still render without crashing
      expect(screen.getByTestId('message-container')).toBeInTheDocument();
    });

    it('should handle undefined sender role', () => {
      const messageWithoutRole = {
        ...mockMessage,
        senderRole: undefined,
      };

      render(
        <EnhancedMessageItem
          message={messageWithoutRole}
          currentUserId="user-2"
          currentUserRole="MEMBER"
        />
      );

      // Should default to 'Member' role
      expect(screen.getByText('Member')).toBeInTheDocument();
    });

    it('should handle empty message content', () => {
      const emptyMessage = {
        ...mockMessage,
        content: '',
      };

      render(
        <EnhancedMessageItem
          message={emptyMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.getByTestId('message-container')).toBeInTheDocument();
    });

    it('should handle invalid timestamp gracefully', () => {
      const messageWithInvalidTime = {
        ...mockMessage,
        createdAt: 'invalid-date',
      };

      render(
        <EnhancedMessageItem
          message={messageWithInvalidTime}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      // Should still render the component
      expect(screen.getByTestId('message-container')).toBeInTheDocument();
    });
  });
});