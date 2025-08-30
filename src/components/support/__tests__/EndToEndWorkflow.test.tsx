/**
 * End-to-End Support Workflow Tests
 * 
 * Tests complete support workflows from ticket creation to resolution
 * across all user roles and scenarios.
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { toast } from 'sonner';

import { UnifiedChatInterface } from '../UnifiedChatInterface';
import { TicketCreateForm } from '../TicketCreateForm';
import { SupportDashboard } from '../SupportDashboard';

// Mock dependencies
vi.mock('sonner');
vi.mock('@/lib/api');
vi.mock('@/hooks/useOptimizedRealTime');
vi.mock('@/hooks/useOptimisticMessages');

const mockUsers = {
  member: {
    id: 'member-1',
    name: 'John Doe',
    email: 'john@example.com',
    role: 'MEMBER' as const,
  },
  staff: {
    id: 'staff-1',
    name: 'Jane Staff',
    email: 'jane@gym.com',
    role: 'STAFF' as const,
  },
  admin: {
    id: 'admin-1',
    name: 'Admin User',
    email: 'admin@gym.com',
    role: 'ADMIN' as const,
  },
  superAdmin: {
    id: 'superadmin-1',
    name: 'Support Agent',
    email: 'support@platform.com',
    role: 'SUPERADMIN' as const,
  },
};

const mockTicket = {
  id: 'ticket-1',
  ticketNumber: 'T-001',
  subject: 'Account Access Issue',
  description: 'I cannot access my account after password reset',
  status: 'OPEN',
  priority: 'MEDIUM',
  category: 'ACCOUNT',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  createdBy: 'member-1',
  assignedTo: null,
  messages: [],
};

describe('End-to-End Support Workflow Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup default API mocks
    const { api } = require('@/lib/api');
    
    api.support.tickets.getById.useQuery.mockReturnValue({
      data: { success: true, data: mockTicket },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    api.support.tickets.list.useQuery.mockReturnValue({
      data: { success: true, data: [mockTicket] },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    api.support.tickets.create.useMutation.mockReturnValue({
      mutateAsync: vi.fn().mockResolvedValue({
        success: true,
        data: mockTicket,
      }),
      isPending: false,
    });

    api.support.messages.send.useMutation.mockReturnValue({
      mutateAsync: vi.fn().mockResolvedValue({
        success: true,
        data: {
          id: 'msg-1',
          content: 'Test message',
          senderId: 'member-1',
          senderName: 'John Doe',
          createdAt: new Date().toISOString(),
        },
      }),
      isPending: false,
    });

    // Setup hook mocks
    const { useOptimizedRealTime } = require('@/hooks/useOptimizedRealTime');
    useOptimizedRealTime.mockReturnValue({
      connectionStatus: 'connected',
      typingUsers: [],
      sendTypingIndicator: vi.fn(),
      reconnect: vi.fn(),
    });

    const { useOptimisticMessages } = require('@/hooks/useOptimisticMessages');
    useOptimisticMessages.mockReturnValue({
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
    });
  });

  describe('Complete Member Support Journey', () => {
    it('should handle complete member ticket creation and communication flow', async () => {
      const user = userEvent.setup();
      const { api } = require('@/lib/api');

      // Step 1: Member creates a new ticket
      render(
        <TicketCreateForm
          currentUser={mockUsers.member}
          onTicketCreated={vi.fn()}
          gymId="gym-1"
        />
      );

      // Fill out ticket form
      await user.type(screen.getByLabelText(/subject/i), 'Cannot access my account');
      await user.type(screen.getByLabelText(/description/i), 'I forgot my password and the reset email is not working');
      
      // Select category
      const categorySelect = screen.getByLabelText(/category/i);
      await user.selectOptions(categorySelect, 'ACCOUNT');

      // Submit ticket
      const submitButton = screen.getByRole('button', { name: /create ticket/i });
      await user.click(submitButton);

      // Verify ticket creation API call
      expect(api.support.tickets.create.useMutation().mutateAsync).toHaveBeenCalledWith({
        subject: 'Cannot access my account',
        description: 'I forgot my password and the reset email is not working',
        category: 'ACCOUNT',
        priority: 'MEDIUM',
        gymId: 'gym-1',
      });

      // Step 2: Member views and interacts with the ticket
      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.member}
          dashboardContext="member"
        />
      );

      // Verify ticket details are displayed
      expect(screen.getByText('Account Access Issue')).toBeInTheDocument();
      expect(screen.getByText('T-001')).toBeInTheDocument();
      expect(screen.getByText('Member')).toBeInTheDocument();

      // Member sends initial message
      const messageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(messageInput, 'I really need help with this urgently');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      // Verify message sending
      expect(api.support.messages.send.useMutation().mutateAsync).toHaveBeenCalledWith({
        ticketId: 'ticket-1',
        content: 'I really need help with this urgently',
        attachments: undefined,
      });
    });

    it('should handle member file upload in support ticket', async () => {
      const user = userEvent.setup();
      const { api } = require('@/lib/api');

      // Mock file upload
      api.support.files.upload.useMutation.mockReturnValue({
        mutateAsync: vi.fn().mockResolvedValue({
          success: true,
          data: [{
            id: 'file-1',
            fileName: 'screenshot.png',
            fileUrl: 'https://example.com/files/screenshot.png',
            fileSize: 1024000,
            mimeType: 'image/png',
          }],
        }),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.member}
          dashboardContext="member"
        />
      );

      // Upload a file
      const fileInput = screen.getByLabelText(/attach files/i);
      const testFile = new File(['screenshot data'], 'screenshot.png', { type: 'image/png' });
      
      await user.upload(fileInput, testFile);

      // Send message with file
      const messageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(messageInput, 'Here is a screenshot of the error');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      // Verify file upload was called
      expect(api.support.files.upload.useMutation().mutateAsync).toHaveBeenCalled();
    });
  });

  describe('Staff Response and Escalation Workflow', () => {
    it('should handle staff viewing and responding to member tickets', async () => {
      const user = userEvent.setup();
      const { api } = require('@/lib/api');

      // Staff views the ticket
      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.staff}
          dashboardContext="staff"
        />
      );

      // Verify staff can see ticket details
      expect(screen.getByText('Account Access Issue')).toBeInTheDocument();
      expect(screen.getByText('Staff')).toBeInTheDocument();

      // Staff responds to member
      const messageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(messageInput, 'Hi John, I can help you reset your password. Let me check your account.');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      // Verify staff message was sent
      expect(api.support.messages.send.useMutation().mutateAsync).toHaveBeenCalledWith({
        ticketId: 'ticket-1',
        content: 'Hi John, I can help you reset your password. Let me check your account.',
        attachments: undefined,
      });
    });

    it('should handle staff escalation to admin', async () => {
      const user = userEvent.setup();
      const { api } = require('@/lib/api');

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.staff}
          dashboardContext="staff"
        />
      );

      // Staff escalates the issue
      const messageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(messageInput, 'This issue requires admin access to the user management system. @admin please assist.');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      expect(api.support.messages.send.useMutation().mutateAsync).toHaveBeenCalledWith({
        ticketId: 'ticket-1',
        content: 'This issue requires admin access to the user management system. @admin please assist.',
        attachments: undefined,
      });
    });
  });

  describe('Admin Intervention and Resolution', () => {
    it('should handle admin taking over ticket resolution', async () => {
      const user = userEvent.setup();
      const { api } = require('@/lib/api');

      // Mock ticket with existing messages
      const ticketWithMessages = {
        ...mockTicket,
        messages: [
          {
            id: 'msg-1',
            content: 'I really need help with this urgently',
            senderId: 'member-1',
            senderName: 'John Doe',
            senderRole: 'MEMBER',
            createdAt: '2024-01-01T00:01:00Z',
            messageType: 'TEXT',
          },
          {
            id: 'msg-2',
            content: 'Hi John, I can help you reset your password. Let me check your account.',
            senderId: 'staff-1',
            senderName: 'Jane Staff',
            senderRole: 'STAFF',
            createdAt: '2024-01-01T00:02:00Z',
            messageType: 'TEXT',
          },
          {
            id: 'msg-3',
            content: 'This issue requires admin access to the user management system. @admin please assist.',
            senderId: 'staff-1',
            senderName: 'Jane Staff',
            senderRole: 'STAFF',
            createdAt: '2024-01-01T00:03:00Z',
            messageType: 'TEXT',
          },
        ],
      };

      api.support.tickets.getById.useQuery.mockReturnValue({
        data: { success: true, data: ticketWithMessages },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      const { useOptimisticMessages } = require('@/hooks/useOptimisticMessages');
      useOptimisticMessages.mockReturnValue({
        allMessages: ticketWithMessages.messages,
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

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.admin}
          dashboardContext="admin"
        />
      );

      // Admin should see all previous messages
      expect(screen.getByText('I really need help with this urgently')).toBeInTheDocument();
      expect(screen.getByText('Hi John, I can help you reset your password. Let me check your account.')).toBeInTheDocument();
      expect(screen.getByText('This issue requires admin access to the user management system. @admin please assist.')).toBeInTheDocument();

      // Admin responds with solution
      const messageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(messageInput, 'I have reset your password and sent you a new temporary password via email. Please check your inbox.');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      expect(api.support.messages.send.useMutation().mutateAsync).toHaveBeenCalledWith({
        ticketId: 'ticket-1',
        content: 'I have reset your password and sent you a new temporary password via email. Please check your inbox.',
        attachments: undefined,
      });
    });
  });

  describe('Super Admin Support Workflow', () => {
    it('should handle super admin viewing all tickets and providing support', async () => {
      const user = userEvent.setup();
      const { api } = require('@/lib/api');

      // Super admin views ticket
      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      // Verify super admin interface
      expect(screen.getByText('Account Access Issue')).toBeInTheDocument();
      expect(screen.getByText('Support')).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/type your response to the customer/i)).toBeInTheDocument();

      // Super admin provides support
      const messageInput = screen.getByPlaceholderText(/type your response to the customer/i);
      await user.type(messageInput, 'Hello John, I am from the support team. I can see that our gym admin has already reset your password. Please check your email for the temporary password.');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      expect(api.support.messages.send.useMutation().mutateAsync).toHaveBeenCalledWith({
        ticketId: 'ticket-1',
        content: 'Hello John, I am from the support team. I can see that our gym admin has already reset your password. Please check your email for the temporary password.',
        attachments: undefined,
      });
    });

    it('should handle super admin accessing files uploaded by members', async () => {
      const user = userEvent.setup();
      
      // Mock ticket with file attachment
      const ticketWithFile = {
        ...mockTicket,
        messages: [
          {
            id: 'msg-1',
            content: 'Here is a screenshot of the error',
            senderId: 'member-1',
            senderName: 'John Doe',
            senderRole: 'MEMBER',
            createdAt: '2024-01-01T00:01:00Z',
            messageType: 'ATTACHMENT',
            attachments: [
              {
                id: 'file-1',
                fileName: 'error-screenshot.png',
                fileUrl: 'https://example.com/files/error-screenshot.png',
                fileSize: 1024000,
                mimeType: 'image/png',
              },
            ],
          },
        ],
      };

      const { api } = require('@/lib/api');
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: { success: true, data: ticketWithFile },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      const { useOptimisticMessages } = require('@/hooks/useOptimisticMessages');
      useOptimisticMessages.mockReturnValue({
        allMessages: ticketWithFile.messages,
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

      // Mock successful file download
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        blob: () => Promise.resolve(new Blob(['image data'], { type: 'image/png' })),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      // Super admin should see the file
      expect(screen.getByText('error-screenshot.png')).toBeInTheDocument();
      expect(screen.getByTitle('Download file')).toBeInTheDocument();
      expect(screen.getByTitle('Preview image')).toBeInTheDocument();

      // Super admin downloads the file
      const downloadButton = screen.getByTitle('Download file');
      await user.click(downloadButton);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          'https://example.com/files/error-screenshot.png',
          expect.objectContaining({
            method: 'GET',
            headers: expect.objectContaining({
              'Accept': 'image/png',
            }),
          })
        );
      });
    });

    it('should handle super admin sending messages to closed tickets', async () => {
      const user = userEvent.setup();
      const { api } = require('@/lib/api');

      // Mock closed ticket
      const closedTicket = {
        ...mockTicket,
        status: 'CLOSED',
      };

      api.support.tickets.getById.useQuery.mockReturnValue({
        data: { success: true, data: closedTicket },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      // Super admin should still be able to send messages
      const messageInput = screen.getByPlaceholderText(/type your response to the customer/i);
      expect(messageInput).not.toBeDisabled();

      await user.type(messageInput, 'Following up on your closed ticket. Is everything working correctly now?');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      expect(api.support.messages.send.useMutation().mutateAsync).toHaveBeenCalledWith({
        ticketId: 'ticket-1',
        content: 'Following up on your closed ticket. Is everything working correctly now?',
        attachments: undefined,
      });
    });
  });

  describe('Real-Time Communication Across Roles', () => {
    it('should handle real-time message synchronization between member and super admin', async () => {
      const { useOptimizedRealTime } = require('@/hooks/useOptimizedRealTime');
      const { useOptimisticMessages } = require('@/hooks/useOptimisticMessages');

      let onNewMessage: (message: any) => void;
      let addRealTimeMessage: (message: any) => void;

      // Mock real-time hook for member
      useOptimizedRealTime.mockImplementation((config: any) => {
        onNewMessage = config.onNewMessage;
        return {
          connectionStatus: 'connected',
          typingUsers: [],
          sendTypingIndicator: vi.fn(),
          reconnect: vi.fn(),
        };
      });

      // Mock optimistic messages for member
      useOptimisticMessages.mockImplementation(() => {
        addRealTimeMessage = vi.fn((message) => {
          // Simulate adding message to the list
          console.log('Real-time message received:', message);
        });
        
        return {
          allMessages: [],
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
        };
      });

      // Render member view
      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.member}
          dashboardContext="member"
        />
      );

      // Simulate super admin sending a message (real-time update)
      const superAdminMessage = {
        id: 'msg-realtime',
        content: 'Hello John, I can help you with your account issue.',
        senderId: 'superadmin-1',
        senderName: 'Support Agent',
        senderRole: 'SUPERADMIN',
        createdAt: new Date().toISOString(),
        messageType: 'TEXT',
      };

      // Trigger real-time message
      if (onNewMessage) {
        onNewMessage(superAdminMessage);
      }

      // Verify real-time message handling was set up
      expect(useOptimizedRealTime).toHaveBeenCalledWith(
        expect.objectContaining({
          ticketId: 'ticket-1',
          currentUserId: 'member-1',
          onNewMessage: expect.any(Function),
        })
      );
    });

    it('should handle typing indicators across different user roles', async () => {
      const user = userEvent.setup();
      const { useOptimizedRealTime } = require('@/hooks/useOptimizedRealTime');

      const sendTypingIndicator = vi.fn();

      useOptimizedRealTime.mockReturnValue({
        connectionStatus: 'connected',
        typingUsers: ['superadmin-1'],
        sendTypingIndicator,
        reconnect: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.member}
          dashboardContext="member"
        />
      );

      // Should show typing indicator for super admin
      expect(screen.getByText(/typing/i)).toBeInTheDocument();

      // Member starts typing
      const messageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(messageInput, 'T');

      // Should send typing indicator
      expect(sendTypingIndicator).toHaveBeenCalledWith(true);
    });
  });

  describe('Complete Ticket Resolution Workflow', () => {
    it('should handle complete ticket lifecycle from creation to resolution', async () => {
      const user = userEvent.setup();
      const { api } = require('@/lib/api');

      // Mock ticket status updates
      api.support.tickets.updateStatus.useMutation.mockReturnValue({
        mutateAsync: vi.fn().mockResolvedValue({
          success: true,
          data: { ...mockTicket, status: 'RESOLVED' },
        }),
        isPending: false,
      });

      // Step 1: Member creates ticket (already tested above)
      
      // Step 2: Staff/Admin provides initial response
      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.admin}
          dashboardContext="admin"
        />
      );

      const messageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(messageInput, 'I have resolved your password issue. Please try logging in now.');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      // Step 3: Member confirms resolution
      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.member}
          dashboardContext="member"
        />
      );

      const memberMessageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(memberMessageInput, 'Thank you! I can now access my account successfully.');
      
      const memberSendButton = screen.getByRole('button', { name: /send/i });
      await user.click(memberSendButton);

      // Verify all messages were sent
      expect(api.support.messages.send.useMutation().mutateAsync).toHaveBeenCalledTimes(2);
    });

    it('should handle ticket escalation from gym level to platform support', async () => {
      const user = userEvent.setup();
      const { api } = require('@/lib/api');

      // Step 1: Gym admin tries to resolve but needs escalation
      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.admin}
          dashboardContext="admin"
        />
      );

      const adminMessageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(adminMessageInput, 'This appears to be a platform-level issue. Escalating to support team.');
      
      const adminSendButton = screen.getByRole('button', { name: /send/i });
      await user.click(adminSendButton);

      // Step 2: Super admin takes over
      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      const superAdminMessageInput = screen.getByPlaceholderText(/type your response to the customer/i);
      await user.type(superAdminMessageInput, 'Thank you for escalating this. I can see the platform issue and will resolve it immediately.');
      
      const superAdminSendButton = screen.getByRole('button', { name: /send/i });
      await user.click(superAdminSendButton);

      // Verify escalation messages were sent
      expect(api.support.messages.send.useMutation().mutateAsync).toHaveBeenCalledWith({
        ticketId: 'ticket-1',
        content: 'This appears to be a platform-level issue. Escalating to support team.',
        attachments: undefined,
      });

      expect(api.support.messages.send.useMutation().mutateAsync).toHaveBeenCalledWith({
        ticketId: 'ticket-1',
        content: 'Thank you for escalating this. I can see the platform issue and will resolve it immediately.',
        attachments: undefined,
      });
    });
  });

  describe('Performance Under Load', () => {
    it('should handle multiple concurrent users in the same ticket', async () => {
      const { useOptimizedRealTime } = require('@/hooks/useOptimizedRealTime');
      
      // Mock multiple typing users
      useOptimizedRealTime.mockReturnValue({
        connectionStatus: 'connected',
        typingUsers: ['admin-1', 'staff-1', 'superadmin-1'],
        sendTypingIndicator: vi.fn(),
        reconnect: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={mockUsers.member}
          dashboardContext="member"
        />
      );

      // Should handle multiple typing indicators
      expect(screen.getByText(/typing/i)).toBeInTheDocument();
    });

    it('should handle large message history efficiently', () => {
      const { useOptimisticMessages } = require('@/hooks/useOptimisticMessages');
      
      // Create large message set
      const largeMessageSet = Array.from({ length: 500 }, (_, i) => ({
        id: `msg-${i}`,
        content: `Message ${i}`,
        senderId: i % 2 === 0 ? 'member-1' : 'superadmin-1',
        senderName: i % 2 === 0 ? 'John Doe' : 'Support Agent',
        senderRole: i % 2 === 0 ? 'MEMBER' : 'SUPERADMIN',
        createdAt: new Date(Date.now() - i * 1000).toISOString(),
        messageType: 'TEXT',
      }));

      useOptimisticMessages.mockReturnValue({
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
          currentUser={mockUsers.member}
          dashboardContext="member"
        />
      );

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      // Should render efficiently even with many messages
      expect(renderTime).toBeLessThan(2000); // Less than 2 seconds
      expect(screen.getByText('Account Access Issue')).toBeInTheDocument();
    });
  });
});