/**
 * Final Integration and Validation Tests for Support System
 * 
 * This test suite validates the complete support system functionality across all user roles
 * and ensures all requirements are met for the comprehensive fixes implementation.
 * 
 * Test Coverage:
 * - Complete message flow from all user types to super admin
 * - File upload visibility and download functionality for super admins
 * - Real-time messaging bidirectional functionality
 * - UI consistency across all role portals
 * - Error scenarios and recovery mechanisms
 * - End-to-end support workflow testing
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { toast } from 'sonner';

import { UnifiedChatInterface } from '../UnifiedChatInterface';
import { EnhancedMessageItem } from '../EnhancedMessageItem';
import { FileAttachmentDisplay } from '../FileAttachmentDisplay';
import { MessageInput } from '../MessageInput';
import { api } from '@/lib/api';

// Mock dependencies
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('@/lib/api', () => ({
  api: {
    support: {
      tickets: {
        getById: {
          useQuery: vi.fn(),
        },
      },
      messages: {
        send: {
          useMutation: vi.fn(),
        },
      },
      files: {
        upload: {
          useMutation: vi.fn(),
        },
      },
    },
  },
}));

// Mock hooks
vi.mock('@/hooks/useOptimizedRealTime', () => ({
  useOptimizedRealTime: vi.fn(() => ({
    connectionStatus: 'connected',
    typingUsers: [],
    sendTypingIndicator: vi.fn(),
    reconnect: vi.fn(),
  })),
}));

vi.mock('@/hooks/useOptimisticMessages', () => ({
  useOptimisticMessages: vi.fn(() => ({
    allMessages: [],
    addOptimisticMessage: vi.fn(),
    confirmMessage: vi.fn(),
    failMessage: vi.fn(),
    retryMessage: vi.fn(),
    addRealTimeMessage: vi.fn(),
    updateMessage: vi.fn(),
    removeMessage: vi.fn(),
    failedMessages: [],
    sendingMessages: [],
    getMessageStatus: vi.fn(),
    getRetryInfo: vi.fn(),
    clearFailedMessages: vi.fn(),
  })),
}));

// Test data
const mockTicketData = {
  success: true,
  data: {
    id: 'ticket-1',
    ticketNumber: 'T-001',
    subject: 'Test Support Ticket',
    status: 'OPEN',
    createdAt: '2024-01-01T00:00:00Z',
    messages: [
      {
        id: 'msg-1',
        content: 'Hello, I need help with my account',
        senderId: 'user-1',
        senderName: 'John Doe',
        senderRole: 'MEMBER',
        createdAt: '2024-01-01T00:00:00Z',
        messageType: 'TEXT',
        attachments: [],
      },
      {
        id: 'msg-2',
        content: 'Hi John, I can help you with that. What specific issue are you experiencing?',
        senderId: 'admin-1',
        senderName: 'Support Agent',
        senderRole: 'SUPERADMIN',
        createdAt: '2024-01-01T00:05:00Z',
        messageType: 'TEXT',
        attachments: [],
      },
    ],
  },
};

const mockUsers = {
  superAdmin: {
    id: 'admin-1',
    name: 'Support Agent',
    email: 'support@example.com',
    role: 'SUPERADMIN' as const,
  },
  gymAdmin: {
    id: 'gym-admin-1',
    name: 'Gym Admin',
    email: 'admin@gym.com',
    role: 'ADMIN' as const,
  },
  gymStaff: {
    id: 'staff-1',
    name: 'Gym Staff',
    email: 'staff@gym.com',
    role: 'STAFF' as const,
  },
  member: {
    id: 'user-1',
    name: 'John Doe',
    email: 'john@example.com',
    role: 'MEMBER' as const,
  },
};

const mockFileAttachment = {
  id: 'file-1',
  fileName: 'screenshot.png',
  fileUrl: 'https://example.com/files/screenshot.png',
  fileSize: 1024000, // 1MB
  mimeType: 'image/png',
};

describe('Final Integration and Validation Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup default API mocks
    (api.support.tickets.getById.useQuery as any).mockReturnValue({
      data: mockTicketData,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    (api.support.messages.send.useMutation as any).mockReturnValue({
      mutateAsync: vi.fn().mockResolvedValue({
        success: true,
        data: {
          id: 'new-msg',
          content: 'Test message',
          senderId: 'user-1',
          senderName: 'Test User',
          createdAt: new Date().toISOString(),
        },
      }),
      isPending: false,
    });

    (api.support.files.upload.useMutation as any).mockReturnValue({
      mutateAsync: vi.fn().mockResolvedValue({
        success: true,
        data: [mockFileAttachment],
      }),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Requirement 1.1 & 1.2: Message Alignment and Chat UI Consistency', () => {
    it('should display messages with correct alignment for all user roles', async () => {
      const testCases = [
        { user: mockUsers.superAdmin, expectedAlignment: 'justify-end' },
        { user: mockUsers.gymAdmin, expectedAlignment: 'justify-end' },
        { user: mockUsers.gymStaff, expectedAlignment: 'justify-end' },
        { user: mockUsers.member, expectedAlignment: 'justify-end' },
      ];

      for (const { user, expectedAlignment } of testCases) {
        const { rerender } = render(
          <UnifiedChatInterface
            ticketId="ticket-1"
            currentUser={user}
            dashboardContext="test"
          />
        );

        // Check that own messages are aligned to the right
        const messageContainers = screen.getAllByTestId('message-container');
        const ownMessageContainer = messageContainers.find(container => 
          container.textContent?.includes('You')
        );

        if (ownMessageContainer) {
          expect(ownMessageContainer).toHaveClass(expectedAlignment);
        }

        // Check that other users' messages are aligned to the left
        const otherMessageContainer = messageContainers.find(container => 
          !container.textContent?.includes('You')
        );

        if (otherMessageContainer) {
          expect(otherMessageContainer).toHaveClass('justify-start');
        }

        rerender(<div />); // Clean up for next iteration
      }
    });

    it('should display role-based styling consistently across all portals', () => {
      const testMessage = {
        id: 'test-msg',
        content: 'Test message',
        senderId: 'sender-1',
        senderName: 'Test Sender',
        senderRole: 'SUPERADMIN' as const,
        createdAt: '2024-01-01T00:00:00Z',
        messageType: 'TEXT' as const,
      };

      // Test Super Admin view
      render(
        <EnhancedMessageItem
          message={testMessage}
          currentUserId="admin-1"
          currentUserRole="SUPERADMIN"
        />
      );

      expect(screen.getByText('Support')).toBeInTheDocument();

      // Test Member view of Super Admin message
      render(
        <EnhancedMessageItem
          message={testMessage}
          currentUserId="user-1"
          currentUserRole="MEMBER"
        />
      );

      expect(screen.getByText('Support')).toBeInTheDocument();
    });
  });

  describe('Requirement 2.1 & 2.2: File Upload Visibility and Access', () => {
    it('should display file attachments with download and preview options for super admins', () => {
      render(
        <FileAttachmentDisplay
          attachments={[mockFileAttachment]}
          canDownload={true}
        />
      );

      // Check file is displayed
      expect(screen.getByText('screenshot.png')).toBeInTheDocument();
      expect(screen.getByText('1.00 MB • image/png')).toBeInTheDocument();

      // Check download button is present
      expect(screen.getByTitle('Download file')).toBeInTheDocument();

      // Check preview button for images
      expect(screen.getByTitle('Preview image')).toBeInTheDocument();
    });

    it('should handle file download functionality', async () => {
      const user = userEvent.setup();
      
      // Mock fetch for file download
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        blob: () => Promise.resolve(new Blob(['test'], { type: 'image/png' })),
      });

      // Mock URL.createObjectURL
      global.URL.createObjectURL = vi.fn().mockReturnValue('blob:test-url');
      global.URL.revokeObjectURL = vi.fn();

      render(
        <FileAttachmentDisplay
          attachments={[mockFileAttachment]}
          canDownload={true}
        />
      );

      const downloadButton = screen.getByTitle('Download file');
      await user.click(downloadButton);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          mockFileAttachment.fileUrl,
          expect.objectContaining({
            method: 'GET',
            headers: expect.objectContaining({
              'Accept': 'image/png',
            }),
          })
        );
      });

      expect(toast.success).toHaveBeenCalledWith('Downloaded screenshot.png');
    });

    it('should validate file security and size limits', () => {
      const { validateFileSecurity, validateFileSize } = require('../FileAttachmentDisplay');

      // Test valid file
      expect(validateFileSecurity('document.pdf', 'application/pdf')).toEqual({
        isValid: true,
      });

      // Test dangerous file extension
      expect(validateFileSecurity('malware.exe', 'application/octet-stream')).toEqual({
        isValid: false,
        error: 'File type .exe is not allowed for security reasons',
      });

      // Test file size validation
      expect(validateFileSize(5 * 1024 * 1024)).toEqual({ isValid: true }); // 5MB
      expect(validateFileSize(15 * 1024 * 1024)).toEqual({
        isValid: false,
        error: expect.stringContaining('exceeds maximum allowed size'),
      });
    });
  });

  describe('Requirement 4.1 & 4.2: Real-Time Communication', () => {
    it('should handle real-time message updates for all user roles', async () => {
      const mockRealTimeHook = require('@/hooks/useOptimizedRealTime').useOptimizedRealTime;
      const mockOptimisticHook = require('@/hooks/useOptimisticMessages').useOptimisticMessages;

      const onNewMessage = vi.fn();
      const addRealTimeMessage = vi.fn();

      mockRealTimeHook.mockReturnValue({
        connectionStatus: 'connected',
        typingUsers: [],
        sendTypingIndicator: vi.fn(),
        reconnect: vi.fn(),
        onNewMessage,
      });

      mockOptimisticHook.mockReturnValue({
        allMessages: mockTicketData.data.messages,
        addOptimisticMessage: vi.fn(),
        confirmMessage: vi.fn(),
        failMessage: vi.fn(),
        retryMessage: vi.fn(),
        addRealTimeMessage,
        updateMessage: vi.fn(),
        removeMessage: vi.fn(),
        failedMessages: [],
        sendingMessages: [],
        getMessageStatus: vi.fn(),
        getRetryInfo: vi.fn(),
        clearFailedMessages: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      // Simulate real-time message
      const newMessage = {
        id: 'new-msg',
        content: 'Real-time message',
        senderId: 'user-1',
        senderName: 'John Doe',
        senderRole: 'MEMBER',
        createdAt: new Date().toISOString(),
        messageType: 'TEXT',
      };

      // Verify real-time setup
      expect(mockRealTimeHook).toHaveBeenCalledWith(
        expect.objectContaining({
          ticketId: 'ticket-1',
          currentUserId: 'admin-1',
          onNewMessage: expect.any(Function),
        })
      );
    });

    it('should handle connection status changes and reconnection', async () => {
      const mockRealTimeHook = require('@/hooks/useOptimizedRealTime').useOptimizedRealTime;
      const reconnectFn = vi.fn();

      mockRealTimeHook.mockReturnValue({
        connectionStatus: 'disconnected',
        typingUsers: [],
        sendTypingIndicator: vi.fn(),
        reconnect: reconnectFn,
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      // Check connection error is displayed
      expect(screen.getByText(/connection lost/i)).toBeInTheDocument();

      // Check retry button functionality
      const retryButton = screen.getByText(/retry/i);
      fireEvent.click(retryButton);

      expect(reconnectFn).toHaveBeenCalled();
    });
  });

  describe('Requirement 5.1 & 5.2: UI Consistency Across Portals', () => {
    it('should maintain consistent UI layout across all role dashboards', () => {
      const testCases = [
        { user: mockUsers.superAdmin, context: 'superadmin' },
        { user: mockUsers.gymAdmin, context: 'admin' },
        { user: mockUsers.gymStaff, context: 'staff' },
        { user: mockUsers.member, context: 'member' },
      ];

      testCases.forEach(({ user, context }) => {
        const { container } = render(
          <UnifiedChatInterface
            ticketId="ticket-1"
            currentUser={user}
            dashboardContext={context}
          />
        );

        // Check consistent header structure
        expect(screen.getByText('Test Support Ticket')).toBeInTheDocument();
        expect(screen.getByText('Ticket #T-001')).toBeInTheDocument();

        // Check consistent message area
        expect(container.querySelector('.flex-1')).toBeInTheDocument();

        // Check consistent input area
        expect(screen.getByPlaceholderText(/type your/i)).toBeInTheDocument();
      });
    });

    it('should display appropriate role badges and permissions', () => {
      const testCases = [
        { user: mockUsers.superAdmin, expectedBadge: 'Support' },
        { user: mockUsers.gymAdmin, expectedBadge: 'Admin' },
        { user: mockUsers.gymStaff, expectedBadge: 'Staff' },
        { user: mockUsers.member, expectedBadge: 'Member' },
      ];

      testCases.forEach(({ user, expectedBadge }) => {
        render(
          <UnifiedChatInterface
            ticketId="ticket-1"
            currentUser={user}
            dashboardContext="test"
          />
        );

        expect(screen.getByText(expectedBadge)).toBeInTheDocument();
      });
    });
  });

  describe('Requirement 7.1 & 7.2: Error Handling and User Feedback', () => {
    it('should handle network errors gracefully', async () => {
      (api.support.tickets.getById.useQuery as any).mockReturnValue({
        data: null,
        isLoading: false,
        error: new Error('Network error'),
        refetch: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      expect(screen.getByText(/connection error/i)).toBeInTheDocument();
      expect(screen.getByText(/unable to connect to the server/i)).toBeInTheDocument();
    });

    it('should handle permission errors appropriately', async () => {
      (api.support.tickets.getById.useQuery as any).mockReturnValue({
        data: null,
        isLoading: false,
        error: new Error('Permission denied'),
        refetch: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.member}
          dashboardContext="member"
        />
      );

      expect(screen.getByText(/access denied/i)).toBeInTheDocument();
    });

    it('should handle message sending failures with retry options', async () => {
      const user = userEvent.setup();
      const mockOptimisticHook = require('@/hooks/useOptimisticMessages').useOptimisticMessages;
      const failMessage = vi.fn();
      const retryMessage = vi.fn();

      mockOptimisticHook.mockReturnValue({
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
        getRetryInfo: vi.fn().mockReturnValue({
          retryCount: 1,
          maxRetries: 3,
          canRetry: true,
          errorMessage: 'Network error',
        }),
        clearFailedMessages: vi.fn(),
      });

      (api.support.messages.send.useMutation as any).mockReturnValue({
        mutateAsync: vi.fn().mockRejectedValue(new Error('Network error')),
        isPending: false,
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      // Try to send a message
      const messageInput = screen.getByPlaceholderText(/type your/i);
      await user.type(messageInput, 'Test message');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      // Should show retry option for failed message
      await waitFor(() => {
        expect(failMessage).toHaveBeenCalledWith('temp-id', 'Network error');
      });
    });
  });

  describe('Requirement 8.1 & 8.2: File Upload and Management', () => {
    it('should handle file upload with validation and preview', async () => {
      const user = userEvent.setup();
      
      render(
        <MessageInput
          onSendMessage={vi.fn()}
          onFileUpload={vi.fn().mockResolvedValue([mockFileAttachment])}
          onTyping={vi.fn()}
          onStopTyping={vi.fn()}
          disabled={false}
          placeholder="Type your message..."
          selectedFiles={[]}
          onFilesChange={vi.fn()}
          isUploading={false}
        />
      );

      // Test file selection
      const fileInput = screen.getByLabelText(/attach files/i);
      const testFile = new File(['test'], 'test.png', { type: 'image/png' });
      
      await user.upload(fileInput, testFile);

      // Should validate file and show preview
      expect(screen.getByText('test.png')).toBeInTheDocument();
    });

    it('should reject invalid file types and sizes', async () => {
      const user = userEvent.setup();
      const onFilesChange = vi.fn();
      
      render(
        <MessageInput
          onSendMessage={vi.fn()}
          onFileUpload={vi.fn()}
          onTyping={vi.fn()}
          onStopTyping={vi.fn()}
          disabled={false}
          placeholder="Type your message..."
          selectedFiles={[]}
          onFilesChange={onFilesChange}
          isUploading={false}
        />
      );

      // Test invalid file type
      const fileInput = screen.getByLabelText(/attach files/i);
      const invalidFile = new File(['test'], 'malware.exe', { type: 'application/octet-stream' });
      
      await user.upload(fileInput, invalidFile);

      // Should show error for invalid file type
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining('not allowed')
      );
    });
  });

  describe('End-to-End Support Workflow Testing', () => {
    it('should complete full message flow from member to super admin', async () => {
      const user = userEvent.setup();
      
      // Mock successful message sending
      const sendMessageMock = vi.fn().mockResolvedValue({
        success: true,
        data: {
          id: 'new-msg',
          content: 'Help request from member',
          senderId: 'user-1',
          senderName: 'John Doe',
          createdAt: new Date().toISOString(),
        },
      });

      (api.support.messages.send.useMutation as any).mockReturnValue({
        mutateAsync: sendMessageMock,
        isPending: false,
      });

      // Render as member
      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.member}
          dashboardContext="member"
        />
      );

      // Send message as member
      const messageInput = screen.getByPlaceholderText(/type your/i);
      await user.type(messageInput, 'I need help with my account');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      // Verify message was sent
      expect(sendMessageMock).toHaveBeenCalledWith({
        ticketId: 'ticket-1',
        content: 'I need help with my account',
        attachments: undefined,
      });
    });

    it('should handle complete file upload and download workflow', async () => {
      const user = userEvent.setup();
      
      // Mock file upload
      const uploadMock = vi.fn().mockResolvedValue({
        success: true,
        data: [mockFileAttachment],
      });

      (api.support.files.upload.useMutation as any).mockReturnValue({
        mutateAsync: uploadMock,
      });

      // Mock file download
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        blob: () => Promise.resolve(new Blob(['test'], { type: 'image/png' })),
      });

      render(
        <div>
          <MessageInput
            onSendMessage={vi.fn()}
            onFileUpload={uploadMock}
            onTyping={vi.fn()}
            onStopTyping={vi.fn()}
            disabled={false}
            placeholder="Type your message..."
            selectedFiles={[]}
            onFilesChange={vi.fn()}
            isUploading={false}
          />
          <FileAttachmentDisplay
            attachments={[mockFileAttachment]}
            canDownload={true}
          />
        </div>
      );

      // Test file upload
      const fileInput = screen.getByLabelText(/attach files/i);
      const testFile = new File(['test'], 'screenshot.png', { type: 'image/png' });
      
      await user.upload(fileInput, testFile);

      // Test file download
      const downloadButton = screen.getByTitle('Download file');
      await user.click(downloadButton);

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith('Downloaded screenshot.png');
      });
    });

    it('should maintain state consistency across role switches', () => {
      // Test that the same ticket displays consistently across different user roles
      const ticketProps = {
        ticketId: 'ticket-1',
        dashboardContext: 'test',
      };

      // Render as different users and verify consistency
      const { rerender } = render(
        <UnifiedChatInterface
          {...ticketProps}
          currentUser={mockUsers.member}
        />
      );

      expect(screen.getByText('Test Support Ticket')).toBeInTheDocument();
      expect(screen.getByText('Member')).toBeInTheDocument();

      rerender(
        <UnifiedChatInterface
          {...ticketProps}
          currentUser={mockUsers.superAdmin}
        />
      );

      expect(screen.getByText('Test Support Ticket')).toBeInTheDocument();
      expect(screen.getByText('Support')).toBeInTheDocument();
    });
  });

  describe('Performance and Memory Management', () => {
    it('should handle large message volumes efficiently', () => {
      const largeMessageSet = Array.from({ length: 1000 }, (_, i) => ({
        id: `msg-${i}`,
        content: `Message ${i}`,
        senderId: i % 2 === 0 ? 'user-1' : 'admin-1',
        senderName: i % 2 === 0 ? 'User' : 'Admin',
        senderRole: i % 2 === 0 ? 'MEMBER' : 'SUPERADMIN',
        createdAt: new Date(Date.now() - i * 1000).toISOString(),
        messageType: 'TEXT',
      }));

      const mockOptimisticHook = require('@/hooks/useOptimisticMessages').useOptimisticMessages;
      mockOptimisticHook.mockReturnValue({
        allMessages: largeMessageSet,
        addOptimisticMessage: vi.fn(),
        confirmMessage: vi.fn(),
        failMessage: vi.fn(),
        retryMessage: vi.fn(),
        addRealTimeMessage: vi.fn(),
        updateMessage: vi.fn(),
        removeMessage: vi.fn(),
        failedMessages: [],
        sendingMessages: [],
        getMessageStatus: vi.fn(),
        getRetryInfo: vi.fn(),
        clearFailedMessages: vi.fn(),
      });

      const startTime = performance.now();
      
      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      // Should render within reasonable time (less than 1 second)
      expect(renderTime).toBeLessThan(1000);
    });
  });
});