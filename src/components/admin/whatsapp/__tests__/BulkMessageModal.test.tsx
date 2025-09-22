/**
 * BulkMessageModal Component Tests
 * 
 * Tests for bulk WhatsApp message modal functionality
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 10.5, 10.6
 */

import { api } from '@/trpc';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import BulkMessageModal from '../BulkMessageModal';

// Mock dependencies
vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn(),
    },
}));

vi.mock('@/trpc', () => ({
    api: {
        admin: {
            whatsapp: {
                isReady: {
                    useQuery: vi.fn(),
                },
                sendBulkMessage: {
                    useMutation: vi.fn(),
                },
            },
        },
    },
}));

// Mock UI components
vi.mock('@/components/ui/dialog', () => ({
    Dialog: ({ children, open }: any) => open ? <div data-testid="dialog">{children}</div> : null,
    DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
    DialogHeader: ({ children }: any) => <div data-testid="dialog-header">{children}</div>,
    DialogTitle: ({ children }: any) => <h2 data-testid="dialog-title">{children}</h2>,
    DialogDescription: ({ children }: any) => <p data-testid="dialog-description">{children}</p>,
}));

vi.mock('@/components/ui/button', () => ({
    Button: ({ children, onClick, disabled, type, ...props }: any) => (
        <button
            onClick={onClick}
            disabled={disabled}
            type={type}
            data-testid={props['data-testid'] || 'button'}
            {...props}
        >
            {children}
        </button>
    ),
}));

vi.mock('@/components/ui/textarea', () => ({
    Textarea: ({ onChange, value, ...props }: any) => (
        <textarea
            onChange={onChange}
            value={value}
            data-testid="message-textarea"
            {...props}
        />
    ),
}));

vi.mock('@/components/ui/label', () => ({
    Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));

vi.mock('@/components/ui/progress', () => ({
    Progress: ({ value, ...props }: any) => (
        <div data-testid="progress" data-value={value} {...props} />
    ),
}));

vi.mock('@/components/ui/scroll-area', () => ({
    ScrollArea: ({ children, ...props }: any) => (
        <div data-testid="scroll-area" {...props}>{children}</div>
    ),
}));

describe('BulkMessageModal', () => {
    const mockProps = {
        isOpen: true,
        onClose: vi.fn(),
        gymId: 'gym-123',
        selectedMembers: [
            { id: 'member-1', name: 'John Doe', phone: '+919876543210' },
            { id: 'member-2', name: 'Jane Smith', phone: '+919876543211' },
            { id: 'member-3', name: 'Bob Wilson', phone: undefined }, // Member without phone
        ],
    };

    const mockIsReadyQuery = {
        data: { success: true, data: { isReady: true } },
        refetch: vi.fn(),
    };

    const mockSendBulkMessageMutation = {
        mutateAsync: vi.fn(),
    };

    beforeEach(() => {
        vi.clearAllMocks();

        (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue(mockIsReadyQuery);
        (api.admin.whatsapp.sendBulkMessage.useMutation as any).mockReturnValue(mockSendBulkMessageMutation);
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    describe('Component Rendering', () => {
        it('should render modal when open', () => {
            render(<BulkMessageModal {...mockProps} />);

            expect(screen.getByTestId('dialog')).toBeInTheDocument();
            expect(screen.getByTestId('dialog-title')).toHaveTextContent('Send Bulk WhatsApp Message');
            expect(screen.getByTestId('dialog-description')).toHaveTextContent('Send a WhatsApp message to multiple gym members at once');
        });

        it('should not render modal when closed', () => {
            render(<BulkMessageModal {...mockProps} isOpen={false} />);

            expect(screen.queryByTestId('dialog')).not.toBeInTheDocument();
        });

        it('should display selected members summary', () => {
            render(<BulkMessageModal {...mockProps} />);

            expect(screen.getByText('3 Members Selected')).toBeInTheDocument();
            expect(screen.getByText('2 with phone numbers, 1 without')).toBeInTheDocument();
        });

        it('should show warning for members without phone numbers', () => {
            render(<BulkMessageModal {...mockProps} />);

            expect(screen.getByText('1 member without phone numbers')).toBeInTheDocument();
            expect(screen.getByText(/These members will be skipped: Bob Wilson/)).toBeInTheDocument();
        });

        it('should display all selected members in the list', () => {
            render(<BulkMessageModal {...mockProps} />);

            expect(screen.getByText('John Doe')).toBeInTheDocument();
            expect(screen.getByText('Jane Smith')).toBeInTheDocument();
            expect(screen.getByText('Bob Wilson')).toBeInTheDocument();
        });
    });

    describe('WhatsApp Connection Status', () => {
        it('should show connection warning when WhatsApp is not ready', () => {
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: { success: false },
                refetch: vi.fn(),
            });

            render(<BulkMessageModal {...mockProps} />);

            expect(screen.getByText('WhatsApp Not Connected')).toBeInTheDocument();
            expect(screen.getByText('Please set up and connect WhatsApp before sending messages.')).toBeInTheDocument();
        });

        it('should not show connection warning when WhatsApp is ready', () => {
            render(<BulkMessageModal {...mockProps} />);

            expect(screen.queryByText('WhatsApp Not Connected')).not.toBeInTheDocument();
        });

        it('should refetch connection status when modal opens', () => {
            const refetchMock = vi.fn();
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                ...mockIsReadyQuery,
                refetch: refetchMock,
            });

            render(<BulkMessageModal {...mockProps} />);

            expect(refetchMock).toHaveBeenCalled();
        });
    });

    describe('Message Form Validation', () => {
        it('should show error for empty message', async () => {
            const user = userEvent.setup();
            render(<BulkMessageModal {...mockProps} />);

            const sendButton = screen.getByRole('button', { name: /Send to 2 Member/ });
            await user.click(sendButton);

            expect(screen.getByText('Message cannot be empty')).toBeInTheDocument();
        });

        it('should show error for message exceeding 1000 characters', async () => {
            const user = userEvent.setup();
            render(<BulkMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('message-textarea');
            const longMessage = 'a'.repeat(1001);

            await user.type(textarea, longMessage);

            const sendButton = screen.getByRole('button', { name: /Send to 2 Member/ });
            await user.click(sendButton);

            expect(screen.getByText('Message cannot exceed 1000 characters')).toBeInTheDocument();
        });

        it('should clear validation errors when user starts typing', async () => {
            const user = userEvent.setup();
            render(<BulkMessageModal {...mockProps} />);

            // Trigger validation error
            const sendButton = screen.getByRole('button', { name: /Send to 2 Member/ });
            await user.click(sendButton);
            expect(screen.getByText('Message cannot be empty')).toBeInTheDocument();

            // Start typing to clear error
            const textarea = screen.getByTestId('message-textarea');
            await user.type(textarea, 'Hello');

            expect(screen.queryByText('Message cannot be empty')).not.toBeInTheDocument();
        });

        it('should show character count', async () => {
            const user = userEvent.setup();
            render(<BulkMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('message-textarea');
            await user.type(textarea, 'Hello World');

            expect(screen.getByText('11/1000')).toBeInTheDocument();
        });
    });

    describe('Message Sending', () => {
        it('should send bulk message successfully', async () => {
            const user = userEvent.setup();
            mockSendBulkMessageMutation.mutateAsync.mockResolvedValue({
                success: true,
                data: {
                    totalSent: 2,
                    totalFailed: 1,
                    results: [
                        { memberId: 'member-1', memberName: 'John Doe', phone: '+919876543210', success: true },
                        { memberId: 'member-2', memberName: 'Jane Smith', phone: '+919876543211', success: true },
                        { memberId: 'member-3', memberName: 'Bob Wilson', success: false, error: 'No phone number available' },
                    ],
                },
                message: 'Successfully sent 2 of 3 messages',
            });

            render(<BulkMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('message-textarea');
            await user.type(textarea, 'Hello everyone!');

            const sendButton = screen.getByRole('button', { name: /Send to 2 Member/ });
            await user.click(sendButton);

            await waitFor(() => {
                expect(mockSendBulkMessageMutation.mutateAsync).toHaveBeenCalledWith({
                    gymId: 'gym-123',
                    memberIds: ['member-1', 'member-2', 'member-3'],
                    message: 'Hello everyone!',
                });
            });

            expect(toast.success).toHaveBeenCalledWith('Successfully sent 2 of 3 messages');
        });

        it('should handle bulk message failure', async () => {
            const user = userEvent.setup();
            mockSendBulkMessageMutation.mutateAsync.mockRejectedValue(new Error('Network error'));

            render(<BulkMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('message-textarea');
            await user.type(textarea, 'Hello everyone!');

            const sendButton = screen.getByRole('button', { name: /Send to 2 Member/ });
            await user.click(sendButton);

            await waitFor(() => {
                expect(toast.error).toHaveBeenCalledWith('Network error');
            });
        });

        it('should disable send button when WhatsApp is not ready', () => {
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: { success: false },
                refetch: vi.fn(),
            });

            render(<BulkMessageModal {...mockProps} />);

            const sendButton = screen.getByRole('button', { name: /Send to 2 Member/ });
            expect(sendButton).toBeDisabled();
        });

        it('should disable send button when no members have phone numbers', () => {
            const propsWithoutPhones = {
                ...mockProps,
                selectedMembers: [
                    { id: 'member-1', name: 'John Doe', phone: undefined },
                    { id: 'member-2', name: 'Jane Smith', phone: undefined },
                ],
            };

            render(<BulkMessageModal {...propsWithoutPhones} />);

            const sendButton = screen.getByRole('button', { name: /Send to 0 Member/ });
            expect(sendButton).toBeDisabled();
        });
    });

    describe('Results Display', () => {
        it('should show results after successful bulk send', async () => {
            const user = userEvent.setup();
            mockSendBulkMessageMutation.mutateAsync.mockResolvedValue({
                success: true,
                data: {
                    totalSent: 2,
                    totalFailed: 1,
                    results: [
                        { memberId: 'member-1', memberName: 'John Doe', phone: '+919876543210', success: true },
                        { memberId: 'member-2', memberName: 'Jane Smith', phone: '+919876543211', success: true },
                        { memberId: 'member-3', memberName: 'Bob Wilson', success: false, error: 'No phone number available' },
                    ],
                },
            });

            render(<BulkMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('message-textarea');
            await user.type(textarea, 'Hello everyone!');

            const sendButton = screen.getByRole('button', { name: /Send to 2 Member/ });
            await user.click(sendButton);

            await waitFor(() => {
                expect(screen.getByText('Bulk Message Results')).toBeInTheDocument();
                expect(screen.getByText('2 Successful')).toBeInTheDocument();
                expect(screen.getByText('1 Failed')).toBeInTheDocument();
            });
        });

        it('should show individual member results', async () => {
            const user = userEvent.setup();
            mockSendBulkMessageMutation.mutateAsync.mockResolvedValue({
                success: true,
                data: {
                    totalSent: 1,
                    totalFailed: 1,
                    results: [
                        { memberId: 'member-1', memberName: 'John Doe', phone: '+919876543210', success: true },
                        { memberId: 'member-2', memberName: 'Jane Smith', success: false, error: 'Message failed to send' },
                    ],
                },
            });

            render(<BulkMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('message-textarea');
            await user.type(textarea, 'Hello everyone!');

            const sendButton = screen.getByRole('button', { name: /Send to 2 Member/ });
            await user.click(sendButton);

            await waitFor(() => {
                expect(screen.getByText('John Doe')).toBeInTheDocument();
                expect(screen.getByText('Jane Smith')).toBeInTheDocument();
                expect(screen.getByText('Message failed to send')).toBeInTheDocument();
            });
        });

        it('should allow starting over after viewing results', async () => {
            const user = userEvent.setup();
            mockSendBulkMessageMutation.mutateAsync.mockResolvedValue({
                success: true,
                data: {
                    totalSent: 2,
                    totalFailed: 0,
                    results: [
                        { memberId: 'member-1', memberName: 'John Doe', success: true },
                        { memberId: 'member-2', memberName: 'Jane Smith', success: true },
                    ],
                },
            });

            render(<BulkMessageModal {...mockProps} />);

            // Send message
            const textarea = screen.getByTestId('message-textarea');
            await user.type(textarea, 'Hello everyone!');

            const sendButton = screen.getByRole('button', { name: /Send to 2 Member/ });
            await user.click(sendButton);

            // Wait for results
            await waitFor(() => {
                expect(screen.getByText('Bulk Message Results')).toBeInTheDocument();
            });

            // Click "Send Another Message"
            const startOverButton = screen.getByRole('button', { name: 'Send Another Message' });
            await user.click(startOverButton);

            // Should return to form
            expect(screen.getByText('Send Bulk WhatsApp Message')).toBeInTheDocument();
            expect(screen.getByTestId('message-textarea')).toHaveValue('');
        });
    });

    describe('Modal Behavior', () => {
        it('should call onClose when cancel button is clicked', async () => {
            const user = userEvent.setup();
            render(<BulkMessageModal {...mockProps} />);

            const cancelButton = screen.getByRole('button', { name: 'Cancel' });
            await user.click(cancelButton);

            expect(mockProps.onClose).toHaveBeenCalled();
        });

        it('should reset form when modal opens', () => {
            const { rerender } = render(<BulkMessageModal {...mockProps} isOpen={false} />);

            // Open modal
            rerender(<BulkMessageModal {...mockProps} isOpen={true} />);

            const textarea = screen.getByTestId('message-textarea');
            expect(textarea).toHaveValue('');
        });

        it('should prevent closing when sending messages', async () => {
            const user = userEvent.setup();
            mockSendBulkMessageMutation.mutateAsync.mockImplementation(() => new Promise(() => { })); // Never resolves

            render(<BulkMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('message-textarea');
            await user.type(textarea, 'Hello everyone!');

            const sendButton = screen.getByRole('button', { name: /Send to 2 Member/ });
            await user.click(sendButton);

            // Cancel button should be disabled during sending
            const cancelButton = screen.getByRole('button', { name: 'Cancel' });
            expect(cancelButton).toBeDisabled();
        });
    });

    describe('Edge Cases', () => {
        it('should handle empty member list', () => {
            const propsWithNoMembers = {
                ...mockProps,
                selectedMembers: [],
            };

            render(<BulkMessageModal {...propsWithNoMembers} />);

            expect(screen.getByText('No Members Selected')).toBeInTheDocument();
            expect(screen.getByText('Please select members to send bulk messages.')).toBeInTheDocument();
        });

        it('should handle all members without phone numbers', () => {
            const propsWithoutPhones = {
                ...mockProps,
                selectedMembers: [
                    { id: 'member-1', name: 'John Doe', phone: undefined },
                    { id: 'member-2', name: 'Jane Smith', phone: undefined },
                ],
            };

            render(<BulkMessageModal {...propsWithoutPhones} />);

            expect(screen.getByText('2 members without phone numbers')).toBeInTheDocument();
            expect(screen.getByText(/These members will be skipped: John Doe, Jane Smith/)).toBeInTheDocument();
        });

        it('should handle API response without data', async () => {
            const user = userEvent.setup();
            mockSendBulkMessageMutation.mutateAsync.mockResolvedValue({
                success: false,
                message: 'Failed to send messages',
            });

            render(<BulkMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('message-textarea');
            await user.type(textarea, 'Hello everyone!');

            const sendButton = screen.getByRole('button', { name: /Send to 2 Member/ });
            await user.click(sendButton);

            await waitFor(() => {
                expect(toast.error).toHaveBeenCalledWith('Failed to send messages');
            });
        });
    });
});