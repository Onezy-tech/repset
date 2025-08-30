/**
 * Cross-Role Integration Tests
 * 
 * Tests the interaction between different user roles in the support system
 * to ensure proper message flow, permissions, and UI consistency.
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';

import { UnifiedChatInterface } from '../UnifiedChatInterface';
import { EnhancedMessageItem } from '../EnhancedMessageItem';

// Mock the API and hooks
vi.mock('@/lib/api');
vi.mock('@/hooks/useOptimizedRealTime');
vi.mock('@/hooks/useOptimisticMessages');

const mockTicket = {
  success: true,
  data: {
    id: 'ticket-1',
    ticketNumber: 'T-001',
    subject: 'Cross-Role Test Ticket',
    status: 'OPEN',
    createdAt: '2024-01-01T00:00:00Z',
    messages: [],
  },
};

const testUsers = {
  superAdmin: {
    id: 'superadmin-1',
    name: 'Super Admin',
    email: 'superadmin@example.com',
    role: 'SUPERADMIN' as const,
  },
  gymAdmin: {
    id: 'gymadmin-1',
    name: 'Gym Admin',
    email: 'gymadmin@example.com',
    role: 'ADMIN' as const,
  },
  gymStaff: {
    id: 'staff-1',
    name: 'Gym Staff',
    email: 'staff@example.com',
    role: 'STAFF' as const,
  },
  member: {
    id: 'member-1',
    name: 'Gym Member',
    email: 'member@example.com',
    role: 'MEMBER' as const,
  },
};

describe('Cross-Role Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup API mocks
    const { api } = require('@/lib/api');
    api.support.tickets.getById.useQuery.mockReturnValue({
      data: mockTicket,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    api.support.messages.send.useMutation.mockReturnValue({
      mutateAsync: vi.fn().mockResolvedValue({
        success: true,
        data: { id: 'new-msg', content: 'Test message' },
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

  describe('Message Flow Between Roles', () => {
    it('should handle member to super admin message flow', async () => {
      const user = userEvent.setup();
      
      // Render as member first
      const { rerender } = render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={testUsers.member}
          dashboardContext="member"
        />
      );

      // Member sends message
      const messageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(messageInput, 'I need help with my membership');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      // Switch to super admin view
      rerender(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={testUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      // Super admin should see member's message and be able to respond
      expect(screen.getByPlaceholderText(/type your response to the customer/i)).toBeInTheDocument();
    });

    it('should handle gym admin to member message flow', async () => {
      const user = userEvent.setup();
      
      // Render as gym admin
      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={testUsers.gymAdmin}
          dashboardContext="admin"
        />
      );

      // Gym admin sends message
      const messageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(messageInput, 'Hello, how can I help you today?');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      // Verify message was sent with correct role
      const { api } = require('@/lib/api');
      expect(api.support.messages.send.useMutation().mutateAsync).toHaveBeenCalledWith({
        ticketId: 'ticket-1',
        content: 'Hello, how can I help you today?',
        attachments: undefined,
      });
    });

    it('should handle staff to super admin escalation', async () => {
      const user = userEvent.setup();
      
      // Render as staff member
      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={testUsers.gymStaff}
          dashboardContext="staff"
        />
      );

      // Staff sends escalation message
      const messageInput = screen.getByPlaceholderText(/type your message/i);
      await user.type(messageInput, 'This issue needs to be escalated to support');
      
      const sendButton = screen.getByRole('button', { name: /send/i });
      await user.click(sendButton);

      // Verify staff can send messages
      expect(screen.getByDisplayValue('This issue needs to be escalated to support')).toBeInTheDocument();
    });
  });

  describe('Role-Based Message Display', () => {
    it('should display messages with correct role styling for each user type', () => {
      const testMessage = {
        id: 'msg-1',
        content: 'Test message from super admin',
        senderId: 'superadmin-1',
        senderName: 'Super Admin',
        senderRole: 'SUPERADMIN' as const,
        createdAt: '2024-01-01T00:00:00Z',
        messageType: 'TEXT' as const,
      };

      // Test how each role sees a super admin message
      const roleViews = [
        { user: testUsers.superAdmin, expectedLabel: 'Support', isOwn: true },
        { user: testUsers.gymAdmin, expectedLabel: 'Support', isOwn: false },
        { user: testUsers.gymStaff, expectedLabel: 'Support', isOwn: false },
        { user: testUsers.member, expectedLabel: 'Support', isOwn: false },
      ];

      roleViews.forEach(({ user, expectedLabel, isOwn }) => {
        const { container } = render(
          <EnhancedMessageItem
            message={testMessage}
            currentUserId={user.id}
            currentUserRole={user.role}
          />
        );

        expect(screen.getByText(expectedLabel)).toBeInTheDocument();
        
        // Check alignment based on ownership
        const messageContainer = container.querySelector('[data-testid="message-container"]');
        if (isOwn) {
          expect(messageContainer).toHaveClass('justify-end');
        } else {
          expect(messageContainer).toHaveClass('justify-start');
        }

        // Clean up for next iteration
        container.remove();
      });
    });

    it('should show correct sender names and roles', () => {
      const messages = [
        {
          id: 'msg-1',
          content: 'Message from super admin',
          senderId: 'superadmin-1',
          senderName: 'Super Admin',
          senderRole: 'SUPERADMIN' as const,
          createdAt: '2024-01-01T00:00:00Z',
          messageType: 'TEXT' as const,
        },
        {
          id: 'msg-2',
          content: 'Message from gym admin',
          senderId: 'gymadmin-1',
          senderName: 'Gym Admin',
          senderRole: 'ADMIN' as const,
          createdAt: '2024-01-01T00:01:00Z',
          messageType: 'TEXT' as const,
        },
        {
          id: 'msg-3',
          content: 'Message from staff',
          senderId: 'staff-1',
          senderName: 'Gym Staff',
          senderRole: 'STAFF' as const,
          createdAt: '2024-01-01T00:02:00Z',
          messageType: 'TEXT' as const,
        },
        {
          id: 'msg-4',
          content: 'Message from member',
          senderId: 'member-1',
          senderName: 'Gym Member',
          senderRole: 'MEMBER' as const,
          createdAt: '2024-01-01T00:03:00Z',
          messageType: 'TEXT' as const,
        },
      ];

      messages.forEach((message) => {
        render(
          <EnhancedMessageItem
            message={message}
            currentUserId="viewer-1"
            currentUserRole="SUPERADMIN"
          />
        );

        expect(screen.getByText(message.senderName)).toBeInTheDocument();
        
        // Check role badge
        const expectedRole = message.senderRole === 'SUPERADMIN' ? 'Support' : message.senderRole;
        expect(screen.getByText(expectedRole)).toBeInTheDocument();
      });
    });
  });

  describe('Permission-Based Access Control', () => {
    it('should allow super admin to send messages to closed tickets', () => {
      const closedTicket = {
        ...mockTicket,
        data: {
          ...mockTicket.data,
          status: 'CLOSED',
        },
      };

      const { api } = require('@/lib/api');
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: closedTicket,
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={testUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      // Super admin should still be able to type (input not disabled)
      const messageInput = screen.getByPlaceholderText(/type your response/i);
      expect(messageInput).not.toBeDisabled();
    });

    it('should prevent non-super admin users from sending messages to closed tickets', () => {
      const closedTicket = {
        ...mockTicket,
        data: {
          ...mockTicket.data,
          status: 'CLOSED',
        },
      };

      const { api } = require('@/lib/api');
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: closedTicket,
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={testUsers.member}
          dashboardContext="member"
        />
      );

      // Member should see disabled input
      const messageInput = screen.getByPlaceholderText(/this ticket is closed/i);
      expect(messageInput).toBeDisabled();
    });

    it('should show appropriate permission messages for each role', () => {
      const closedTicket = {
        ...mockTicket,
        data: {
          ...mockTicket.data,
          status: 'CLOSED',
        },
      };

      const { api } = require('@/lib/api');
      api.support.tickets.getById.useQuery.mockReturnValue({
        data: closedTicket,
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      // Test member view
      const { rerender } = render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={testUsers.member}
          dashboardContext="member"
        />
      );

      expect(screen.getByText(/contact support to reopen it/i)).toBeInTheDocument();

      // Test super admin view
      rerender(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={testUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      // Super admin should see different message or no restriction message
      expect(screen.queryByText(/contact support to reopen it/i)).not.toBeInTheDocument();
    });
  });

  describe('Real-Time Synchronization Across Roles', () => {
    it('should synchronize typing indicators across different user roles', async () => {
      const { useOptimizedRealTime } = require('@/hooks/useOptimizedRealTime');
      const sendTypingIndicator = vi.fn();

      useOptimizedRealTime.mockReturnValue({
        connectionStatus: 'connected',
        typingUsers: ['member-1'],
        sendTypingIndicator,
        reconnect: vi.fn(),
      });

      render(
        <UnifiedChatInterface
          ticketId="ticket-1"
          currentUser={testUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      // Should show typing indicator for member
      expect(screen.getByText(/typing/i)).toBeInTheDocument();
    });

    it('should handle connection status consistently across roles', () => {
      const { useOptimizedRealTime } = require('@/hooks/useOptimizedRealTime');
      
      useOptimizedRealTime.mockReturnValue({
        connectionStatus: 'disconnected',
        typingUsers: [],
        sendTypingIndicator: vi.fn(),
        reconnect: vi.fn(),
      });

      const testRoles = [testUsers.superAdmin, testUsers.gymAdmin, testUsers.gymStaff, testUsers.member];

      testRoles.forEach((user) => {
        render(
          <UnifiedChatInterface
            ticketId="ticket-1"
            currentUser={user}
            dashboardContext="test"
          />
        );

        // All roles should see connection status
        expect(screen.getByText(/connection lost/i)).toBeInTheDocument();
      });
    });
  });

  describe('File Sharing Across Roles', () => {
    it('should allow all roles to upload files', async () => {
      const user = userEvent.setup();
      
      const testRoles = [testUsers.superAdmin, testUsers.gymAdmin, testUsers.gymStaff, testUsers.member];

      for (const testUser of testRoles) {
        render(
          <UnifiedChatInterface
            ticketId="ticket-1"
            currentUser={testUser}
            dashboardContext="test"
          />
        );

        // Check file upload is available
        const fileInput = screen.getByLabelText(/attach files/i);
        expect(fileInput).toBeInTheDocument();
        expect(fileInput).not.toBeDisabled();
      }
    });

    it('should allow super admin to see files uploaded by all roles', () => {
      const fileAttachment = {
        id: 'file-1',
        fileName: 'member-upload.pdf',
        fileUrl: 'https://example.com/files/member-upload.pdf',
        fileSize: 1024000,
        mimeType: 'application/pdf',
      };

      const messageWithFile = {
        id: 'msg-1',
        content: 'Here is the document you requested',
        senderId: 'member-1',
        senderName: 'Gym Member',
        senderRole: 'MEMBER' as const,
        createdAt: '2024-01-01T00:00:00Z',
        messageType: 'ATTACHMENT' as const,
        attachments: [fileAttachment],
      };

      const { useOptimisticMessages } = require('@/hooks/useOptimisticMessages');
      useOptimisticMessages.mockReturnValue({
        allMessages: [messageWithFile],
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
          currentUser={testUsers.superAdmin}
          dashboardContext="superadmin"
        />
      );

      // Super admin should see the file and download option
      expect(screen.getByText('member-upload.pdf')).toBeInTheDocument();
      expect(screen.getByTitle('Download file')).toBeInTheDocument();
    });
  });

  describe('UI Consistency Validation', () => {
    it('should maintain consistent header layout across all roles', () => {
      const testRoles = [
        { user: testUsers.superAdmin, context: 'superadmin' },
        { user: testUsers.gymAdmin, context: 'admin' },
        { user: testUsers.gymStaff, context: 'staff' },
        { user: testUsers.member, context: 'member' },
      ];

      testRoles.forEach(({ user, context }) => {
        const { container } = render(
          <UnifiedChatInterface
            ticketId="ticket-1"
            currentUser={user}
            dashboardContext={context}
          />
        );

        // Check consistent header elements
        expect(screen.getByText('Cross-Role Test Ticket')).toBeInTheDocument();
        expect(screen.getByText('Ticket #T-001')).toBeInTheDocument();
        expect(screen.getByText('OPEN')).toBeInTheDocument();

        // Check role badge is present
        const roleBadges = ['Support', 'Admin', 'Staff', 'Member'];
        const hasRoleBadge = roleBadges.some(badge => screen.queryByText(badge));
        expect(hasRoleBadge).toBe(true);

        container.remove();
      });
    });

    it('should maintain consistent message area layout', () => {
      const testRoles = [testUsers.superAdmin, testUsers.gymAdmin, testUsers.gymStaff, testUsers.member];

      testRoles.forEach((user) => {
        const { container } = render(
          <UnifiedChatInterface
            ticketId="ticket-1"
            currentUser={user}
            dashboardContext="test"
          />
        );

        // Check message area structure
        expect(container.querySelector('.flex-1')).toBeInTheDocument();
        expect(container.querySelector('[class*="scroll"]')).toBeInTheDocument();

        container.remove();
      });
    });

    it('should show consistent empty state across roles', () => {
      const testRoles = [testUsers.superAdmin, testUsers.gymAdmin, testUsers.gymStaff, testUsers.member];

      testRoles.forEach((user) => {
        render(
          <UnifiedChatInterface
            ticketId="ticket-1"
            currentUser={user}
            dashboardContext="test"
          />
        );

        // Should show empty message state consistently
        expect(screen.getByText(/no messages yet/i)).toBeInTheDocument();
        expect(screen.getByText(/start the conversation/i)).toBeInTheDocument();
      });
    });
  });
});