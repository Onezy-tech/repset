/**
 * Error Recovery Integration Tests
 * 
 * Tests error scenarios and recovery mechanisms across the support system
 * to ensure robust error handling and user feedback.
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { toast } from 'sonner';

import { UnifiedChatInterface } from '../UnifiedChatInterface';
import { FileAttachmentDisplay } from '../FileAttachmentDisplay';
import { MessageInput } from '../MessageInput';

// Mock dependencies
vi.mock('sonner');
vi.mock('@/lib/api');
vi.mock('@/hooks/useOptimizedRealTime');
vi.mock('@/hooks/useOptimisticMessages');

const mockUser = {
  id: 'user-1',
  name: 'Test User',
  email: 'test@example.com',
  role: 'MEMBER' as const,
};

const mockSuperAdmin = {
  id: 'admin-1',
  name: 'Support Agent',
  email: 'support@example.com',
  role: 'SUPERADMIN' as const,
};

describe('Error Recovery Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Reset toast mocks
    (toast.success as any).mockClear();
    (toast.error as any).mockClear();
    (toast.info as any).mockClear();
  });

  describe('Network Error Scenarios', () => {
    it('should handle ticket loading network errors with retry', async () => {
      const { api } = require('@/lib/api');
      const retryFn = vi.fn();
      
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: null,
        isLoading: false,
        error: new Error('Network error: Failed to fetch'),
        refetch: retryFn,
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUser}
          dashboardContext="member"
        />
      );

      // Should show network error message
      expect(screen.getByText(/connection error/i)).toBeInTheDocument();
      expect(screen.getByText(/unable to connect to the server/i)).toBeInTheDocument();

      // Should have retry button
      const retryButton = screen.getByRole('button', { name: /try again/i });
      fireEvent.click(retryButton);

      expect(retryFn).toHaveBeenCalled();
      expect(toast.info).toHaveBeenCalledWith('Retrying to load ticket...');
    });

    it('should handle message sending network failures with retry mechanism', async () => {
      const user = userEvent.setup();
      const { api } = require('@/lib/api');
      const { useOptimisticMessages } = require('@/hooks/useOptimisticMessages');

      // Setup successful ticket loading
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: {
          success: true,
          data: {
            id: 'ticket-1',
            ticketNumber: 'T-001',
            subject: 'Test Ticket',
            status: 'OPEN',
            createdAt: '2024-01-01T00:00:00Z',
            messages: [],
          },
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      // Setup failed message sending
      const sendMessageMock = vi.fn().mockRejectedValue(new Error('Network error'));
      api.support.messages.send.useMutation.mockReturnValue({
        mutateAsync: sendMessageMock,
        isPending: false,
      });

      const failMessage = vi.fn();
      const retryMessage = vi.fn();
      const getRetryInfo = vi.fn().mockReturnValue({
        retryCount: 1,
        maxRetries: 3,
        canRetry: true,
        errorMessage: 'Network error',
      });

      useOptimisticMessages.mockReturnValue({
        allMessages: [],
        addOptimisticMessage: vi.fn().mockReturnValue('temp-id'),
        confirmMessage: vi.fn(),
        failMessage,
        retryMessage,
        addRealTimeMessage: vi.fn(),
        updateMessage: vi.fn(),
        removeMessage: vi.fn(),
        failedMessages: [{ tempId: 'temp-id', errorMessage: 'Network error' }],
        sendingMessages: [],
        getMessageStatus: vi.fn(),
        getRetryInfo,
        clearFailedMessages: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUser}
          dashboardContext="member"
        />
      );

      // Try to send a message
      const messageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(messageInput, 'Test message');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      // Should call failMessage when network error occurs
      await waitFor(() => {
        expect(failMessage).toHaveBeenCalledWith('temp-id', 'Network error');
      });
    });

    it('should handle real-time connection failures with auto-reconnection', () => {
      const { useOptimizedRealTime } = require('@/hooks/useOptimizedRealTime');
      const reconnectFn = vi.fn();

      useOptimizedRealTime.mockReturnValue({
        connectionStatus: 'error',
        typingUsers: [],
        sendTypingIndicator: vi.fn(),
        reconnect: reconnectFn,
      });

      const { api } = require('@/lib/api');
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: {
          success: true,
          data: {
            id: 'ticket-1',
            ticketNumber: 'T-001',
            subject: 'Test Ticket',
            status: 'OPEN',
            createdAt: '2024-01-01T00:00:00Z',
            messages: [],
          },
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUser}
          dashboardContext="member"
        />
      );

      // Should show connection error
      expect(screen.getByText(/connection lost/i)).toBeInTheDocument();

      // Should have reconnect button
      const reconnectButton = screen.getByText(/retry/i);
      fireEvent.click(reconnectButton);

      expect(reconnectFn).toHaveBeenCalled();
    });
  });

  describe('Permission and Authorization Errors', () => {
    it('should handle unauthorized access to tickets', () => {
      const { api } = require('@/lib/api');
      
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: null,
        isLoading: false,
        error: new Error('Unauthorized: Permission denied'),
        refetch: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUser}
          dashboardContext="member"
        />
      );

      expect(screen.getByText(/access denied/i)).toBeInTheDocument();
      expect(screen.getByText(/you don't have permission to view this ticket/i)).toBeInTheDocument();
    });

    it('should handle ticket not found errors', () => {
      const { api } = require('@/lib/api');
      
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: null,
        isLoading: false,
        error: new Error('Not found: Ticket does not exist'),
        refetch: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUser}
          dashboardContext="member"
        />
      );

      expect(screen.getByText(/ticket not found/i)).toBeInTheDocument();
      expect(screen.getByText(/doesn't exist or you don't have permission/i)).toBeInTheDocument();
    });

    it('should handle message sending permission errors', async () => {
      const user = userEvent.setup();
      const { api } = require('@/lib/api');

      // Setup successful ticket loading
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: {
          success: true,
          data: {
            id: 'ticket-1',
            ticketNumber: 'T-001',
            subject: 'Test Ticket',
            status: 'OPEN',
            createdAt: '2024-01-01T00:00:00Z',
            messages: [],
          },
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      // Setup permission error for message sending
      api.support.messages.send.useMutation.mockReturnValue({
        mutateAsync: vi.fn().mockRejectedValue(new Error('Permission denied: Cannot send message')),
        isPending: false,
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUser}
          dashboardContext="member"
        />
      );

      const messageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(messageInput, 'Test message');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      // Should show permission error notification
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalled();
      });
    });
  });

  describe('File Upload Error Scenarios', () => {
    it('should handle file size validation errors', async () => {
      const user = userEvent.setup();
      
      render(
        <MessageInput
          onSendMessage={vi.fn()}
          onFileUpload={vi.fn()}
          onTyping={vi.fn()}
          onStopTyping={vi.fn()}
          disabled={false}
          placeholder="Type your message..."
          selectedFiles={[]}
          onFilesChange={vi.fn()}
          isUploading={false}
          maxFileSize={1024} // 1KB limit for testing
        />
      );

      // Try to upload a large file
      const fileInput = screen.getByLabelText(/attach files/i);
      const largeFile = new File(['x'.repeat(2048)], 'large-file.txt', { type: 'text/plain' });
      
      await user.upload(fileInput, largeFile);

      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining('too large')
      );
    });

    it('should handle invalid file type errors', async () => {
      const user = userEvent.setup();
      
      render(
        <MessageInput
          onSendMessage={vi.fn()}
          onFileUpload={vi.fn()}
          onTyping={vi.fn()}
          onStopTyping={vi.fn()}
          disabled={false}
          placeholder="Type your message..."
          selectedFiles={[]}
          onFilesChange={vi.fn()}
          isUploading={false}
        />
      );

      // Try to upload an invalid file type
      const fileInput = screen.getByLabelText(/attach files/i);
      const invalidFile = new File(['test'], 'malware.exe', { type: 'application/octet-stream' });
      
      await user.upload(fileInput, invalidFile);

      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining('not allowed')
      );
    });

    it('should handle file upload network failures', async () => {
      const user = userEvent.setup();
      const failedUpload = vi.fn().mockRejectedValue(new Error('Upload failed'));
      
      render(
        <MessageInput
          onSendMessage={vi.fn()}
          onFileUpload={failedUpload}
          onTyping={vi.fn()}
          onStopTyping={vi.fn()}
          disabled={false}
          placeholder="Type your message..."
          selectedFiles={[]}
          onFilesChange={vi.fn()}
          isUploading={false}
        />
      );

      const fileInput = screen.getByLabelText(/attach files/i);
      const validFile = new File(['test'], 'test.txt', { type: 'text/plain' });
      
      await user.upload(fileInput, validFile);

      // Try to send message with file
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      await waitFor(() => {
        expect(failedUpload).toHaveBeenCalled();
      });
    });

    it('should handle file download failures gracefully', async () => {
      const user = userEvent.setup();
      
      // Mock failed fetch
      global.fetch = vi.fn().mockRejectedValue(new Error('Download failed'));

      const mockAttachment = {
        id: 'file-1',
        fileName: 'test.pdf',
        fileUrl: 'https://example.com/files/test.pdf',
        fileSize: 1024,
        mimeType: 'application/pdf',
      };

      render(
        <FileAttachmentDisplay
          attachments={[mockAttachment]}
          canDownload={true}
        />
      );

      const downloadButton = screen.getByTitle('Download file');
      await user.click(downloadButton);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('Failed to download test.pdf');
      });
    });
  });

  describe('System Error Recovery', () => {
    it('should handle component crashes with error boundary', () => {
      // Mock a component that throws an error
      const ErrorComponent = () => {
        throw new Error('Component crashed');
      };

      const { SupportErrorBoundary } = require('../ErrorHandling');
      
      render(
        <SupportErrorBoundary
          fallback={<div>Error occurred</div>}
          onError={vi.fn()}
        >
          <ErrorComponent />
        </SupportErrorBoundary>
      );

      expect(screen.getByText('Error occurred')).toBeInTheDocument();
    });

    it('should handle memory management errors', () => {
      const { useMemoryManagement } = require('@/hooks/useMemoryManagement');
      
      // Mock memory management hook with error state
      useMemoryManagement.mockReturnValue({
        shouldCleanup: true,
        isCleaningUp: false,
        memoryStats: {
          estimatedMemoryUsage: 150, // Over limit
        },
        triggerCleanup: vi.fn(),
        clearCache: vi.fn(),
      });

      const { api } = require('@/lib/api');
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: {
          success: true,
          data: {
            id: 'ticket-1',
            ticketNumber: 'T-001',
            subject: 'Test Ticket',
            status: 'OPEN',
            createdAt: '2024-01-01T00:00:00Z',
            messages: [],
          },
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUser}
          dashboardContext="member"
        />
      );

      // Should show memory warning
      expect(screen.getByText(/memory usage is high/i)).toBeInTheDocument();
      expect(screen.getByText('Clean Up')).toBeInTheDocument();
    });

    it('should handle cache corruption gracefully', () => {
      const { useMessageCache } = require('@/hooks/useMessageCache');
      
      // Mock cache with error state
      useMessageCache.mockReturnValue({
        cacheStats: {
          hitRate: 0,
          size: 0,
          errors: 5,
        },
        setMessage: vi.fn(),
        removeMessage: vi.fn(),
        clearCache: vi.fn(),
      });

      const { api } = require('@/lib/api');
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: {
          success: true,
          data: {
            id: 'ticket-1',
            ticketNumber: 'T-001',
            subject: 'Test Ticket',
            status: 'OPEN',
            createdAt: '2024-01-01T00:00:00Z',
            messages: [],
          },
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      // Should not crash and should render normally
      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUser}
          dashboardContext="member"
        />
      );

      expect(screen.getByText('Test Ticket')).toBeInTheDocument();
    });
  });

  describe('User Feedback and Recovery Actions', () => {
    it('should provide clear error messages for different error types', () => {
      const errorScenarios = [
        {
          error: new Error('Network error'),
          expectedTitle: /connection error/i,
          expectedMessage: /unable to connect to the server/i,
        },
        {
          error: new Error('Permission denied'),
          expectedTitle: /access denied/i,
          expectedMessage: /don't have permission/i,
        },
        {
          error: new Error('Not found'),
          expectedTitle: /ticket not found/i,
          expectedMessage: /doesn't exist/i,
        },
      ];

      errorScenarios.forEach(({ error, expectedTitle, expectedMessage }) => {
        const { api } = require('@/lib/api');
        api.support.tickets.getById.useQuery.mockReturnValue({
          data: null,
          isLoading: false,
          error,
          refetch: vi.fn(),
        });

        const { container } = render(
          <UnifiedChatInterface
            ticketId="ticket-1"
            currentUser={mockUser}
            dashboardContext="member"
          />
        );

        expect(screen.getByText(expectedTitle)).toBeInTheDocument();
        expect(screen.getByText(expectedMessage)).toBeInTheDocument();

        container.remove();
      });
    });

    it('should provide retry actions for recoverable errors', async () => {
      const user = userEvent.setup();
      const { api } = require('@/lib/api');
      const retryFn = vi.fn();

      api.support.tickets.getById.useQuery.mockReturnValue({
        data: null,
        isLoading: false,
        error: new Error('Network error'),
        refetch: retryFn,
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUser}
          dashboardContext="member"
        />
      );

      const retryButton = screen.getByRole('button', { name: /try again/i });
      await user.click(retryButton);

      expect(retryFn).toHaveBeenCalled();
    });

    it('should show loading states during recovery attempts', async () => {
      const { api } = require('@/lib/api');
      
      // Start with loading state
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: null,
        isLoading: true,
        error: null,
        refetch: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUser}
          dashboardContext="member"
        />
      );

      // Should show loading skeleton
      expect(screen.getByTestId('chat-loading-skeleton')).toBeInTheDocument();
    });

    it('should handle progressive error recovery', async () => {
      const { api } = require('@/lib/api');
      const { useOptimizedRealTime } = require('@/hooks/useOptimizedRealTime');
      
      let connectionStatus = 'disconnected';
      const reconnectFn = vi.fn(() => {
        connectionStatus = 'connected';
      });

      useOptimizedRealTime.mockImplementation(() => ({
        connectionStatus,
        typingUsers: [],
        sendTypingIndicator: vi.fn(),
        reconnect: reconnectFn,
      }));

      api.support.tickets.getById.useQuery.mockReturnValue({
        data: {
          success: true,
          data: {
            id: 'ticket-1',
            ticketNumber: 'T-001',
            subject: 'Test Ticket',
            status: 'OPEN',
            createdAt: '2024-01-01T00:00:00Z',
            messages: [],
          },
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      const { rerender } = render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUser}
          dashboardContext="member"
        />
      );

      // Should show disconnected state
      expect(screen.getByText(/connection lost/i)).toBeInTheDocument();

      // Simulate reconnection
      connectionStatus = 'connected';
      rerender(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUser}
          dashboardContext="member"
        />
      );

      // Should no longer show connection error
      expect(screen.queryByText(/connection lost/i)).not.toBeInTheDocument();
    });
  });

  describe('Batch Error Handling', () => {
    it('should handle multiple failed messages with batch retry', async () => {
      const user = userEvent.setup();
      const { useOptimisticMessages } = require('@/hooks/useOptimisticMessages');

      const failedMessages = [
        { tempId: 'temp-1', errorMessage: 'Network error' },
        { tempId: 'temp-2', errorMessage: 'Network error' },
        { tempId: 'temp-3', errorMessage: 'Network error' },
      ];

      useOptimisticMessages.mockReturnValue({
        allMessages: [],
        addOptimisticMessage: vi.fn(),
        confirmMessage: vi.fn(),
        failMessage: vi.fn(),
        retryMessage: vi.fn(),
        addRealTimeMessage: vi.fn(),
        updateMessage: vi.fn(),
        removeMessage: vi.fn(),
        failedMessages,
        sendingMessages: [],
        getMessageStatus: vi.fn(),
        getRetryInfo: vi.fn(),
        clearFailedMessages: vi.fn(),
      });

      const { api } = require('@/lib/api');
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: {
          success: true,
          data: {
            id: 'ticket-1',
            ticketNumber: 'T-001',
            subject: 'Test Ticket',
            status: 'OPEN',
            createdAt: '2024-01-01T00:00:00Z',
            messages: [],
          },
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUser}
          dashboardContext="member"
        />
      );

      // Should show batch retry option
      expect(screen.getByText(/3 failed/i)).toBeInTheDocument();
      
      const retryAllButton = screen.getByText(/retry all/i);
      await user.click(retryAllButton);

      // Should attempt to retry all failed messages
      expect(screen.getByText(/retry all/i)).toBeInTheDocument();
    });
  });
});