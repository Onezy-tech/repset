/**
 * SingleMessageModal Component Tests
 * 
 * Tests for the WhatsApp single message modal component
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 10.5, 10.6
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SingleMessageModal from '../SingleMessageModal';

// Mock dependencies
vi.mock('@/trpc', () => ({
    api: {
        admin: {
            whatsapp: {
                isReady: {
                    useQuery: vi.fn(),
                },
                sendMessage: {
                    useMutation: vi.fn(),
                },
            },
        },
    },
}));

vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn(),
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

vi.mock('@/components/ui/input', () => ({
    Input: (props: any) => <input data-testid="input" {...props} />,
}));

vi.mock('@/components/ui/label', () => ({
    Label: ({ children, ...props }: any) => <label data-testid="label" {...props}>{children}</label>,
}));

vi.mock('@/components/ui/textarea', () => ({
    Textarea: (props: any) => <textarea data-testid="textarea" {...props} />,
}));

describe('SingleMessageModal', () => {
    const mockProps = {
        isOpen: true,
        onClose: vi.fn(),
        gymId: 'gym-123',
        memberId: 'member-123',
        memberName: 'John Doe',
        memberPhone: '+1234567890',
    };

    const mockIsReadyQuery = vi.fn();
    const mockSendMessageMutation = vi.fn();
    const mockMutateAsync = vi.fn();
    const mockRefetch = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();

        // Setup default mocks
        mockIsReadyQuery.mockReturnValue({
            data: { success: true, data: { isReady: true } },
            refetch: mockRefetch,
        });

        mockSendMessageMutation.mockReturnValue({
            mutateAsync: mockMutateAsync,
        });

        const { api } = require('@/trpc');
        api.admin.whatsapp.isReady.useQuery = mockIsReadyQuery;
        api.admin.whatsapp.sendMessage.useMutation = mockSendMessageMutation;
    });

    afterEach(() => {
        vi.resetAllMocks();
    });

    describe('Rendering', () => {
        it('should render modal when open', () => {
            render(<SingleMessageModal {...mockProps} />);

            expect(screen.getByTestId('dialog')).toBeInTheDocument();
            expect(screen.getByTestId('dialog-title')).toHaveTextContent('Send WhatsApp Message');
            expect(screen.getByTestId('dialog-description')).toHaveTextContent('Send a personal WhatsApp message to a gym member');
        });

        it('should not render modal when closed', () => {
            render(<SingleMessageModal {...mockProps} isOpen={false} />);

            expect(screen.queryByTestId('dialog')).not.toBeInTheDocument();
        });

        it('should display member information when provided', () => {
            render(<SingleMessageModal {...mockProps} />);

            expect(screen.getByText('John Doe')).toBeInTheDocument();
            expect(screen.getByText('+1234567890')).toBeInTheDocument();
        });

        it('should display unknown member when name not provided', () => {
            render(<SingleMessageModal {...mockProps} memberName={undefined} />);

            expect(screen.getByText('Unknown Member')).toBeInTheDocument();
        });

        it('should render message textarea with proper attributes', () => {
            render(<SingleMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('textarea');
            expect(textarea).toBeInTheDocument();
            expect(textarea).toHaveAttribute('placeholder', 'Type your message here...');
            expect(textarea).toHaveAttribute('maxLength', '1000');
            expect(textarea).toHaveAttribute('rows', '4');
        });

        it('should render character counter', () => {
            render(<SingleMessageModal {...mockProps} />);

            expect(screen.getByText('0/1000')).toBeInTheDocument();
        });
    });

    describe('WhatsApp Connection Status', () => {
        it('should show connection warning when WhatsApp not ready', () => {
            mockIsReadyQuery.mockReturnValue({
                data: { success: false, data: { isReady: false } },
                refetch: mockRefetch,
            });

            render(<SingleMessageModal {...mockProps} />);

            expect(screen.getByText('WhatsApp Not Connected')).toBeInTheDocument();
            expect(screen.getByText('Please set up and connect WhatsApp before sending messages.')).toBeInTheDocument();
        });

        it('should not show connection warning when WhatsApp is ready', () => {
            render(<SingleMessageModal {...mockProps} />);

            expect(screen.queryByText('WhatsApp Not Connected')).not.toBeInTheDocument();
        });

        it('should disable send button when WhatsApp not ready', () => {
            mockIsReadyQuery.mockReturnValue({
                data: { success: false, data: { isReady: false } },
                refetch: mockRefetch,
            });

            render(<SingleMessageModal {...mockProps} />);

            const sendButton = screen.getByRole('button', { name: /send message/i });
            expect(sendButton).toBeDisabled();
        });
    });

    describe('Member Validation', () => {
        it('should show error when no member selected', () => {
            render(<SingleMessageModal {...mockProps} memberId={undefined} />);

            expect(screen.getByText('No Member Selected')).toBeInTheDocument();
            expect(screen.getByText('Please select a member to send a message.')).toBeInTheDocument();
        });

        it('should disable send button when no member selected', () => {
            render(<SingleMessageModal {...mockProps} memberId={undefined} />);

            const sendButton = screen.getByRole('button', { name: /send message/i });
            expect(sendButton).toBeDisabled();
        });
    });

    describe('Form Validation', () => {
        it('should disable send button when message is empty', () => {
            render(<SingleMessageModal {...mockProps} />);

            const sendButton = screen.getByRole('button', { name: /send message/i });
            expect(sendButton).toBeDisabled();
        });

        it('should enable send button when message is provided and conditions are met', async () => {
            const user = userEvent.setup();
            render(<SingleMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, 'Hello, this is a test message');

            const sendButton = screen.getByRole('button', { name: /send message/i });
            expect(sendButton).not.toBeDisabled();
        });

        it('should show error for empty message on submit', async () => {
            const user = userEvent.setup();
            render(<SingleMessageModal {...mockProps} />);

            const form = screen.getByRole('form') || screen.getByTestId('textarea').closest('form');
            if (form) {
                fireEvent.submit(form);
            }

            await waitFor(() => {
                expect(screen.getByText('Message cannot be empty')).toBeInTheDocument();
            });
        });

        it('should show error for message exceeding 1000 characters', async () => {
            const user = userEvent.setup();
            render(<SingleMessageModal {...mockProps} />);

            const longMessage = 'a'.repeat(1001);
            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, longMessage);

            const form = screen.getByRole('form') || textarea.closest('form');
            if (form) {
                fireEvent.submit(form);
            }

            await waitFor(() => {
                expect(screen.getByText('Message cannot exceed 1000 characters')).toBeInTheDocument();
            });
        });

        it('should update character counter as user types', async () => {
            const user = userEvent.setup();
            render(<SingleMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, 'Hello');

            expect(screen.getByText('5/1000')).toBeInTheDocument();
        });

        it('should show warning color for character counter near limit', async () => {
            const user = userEvent.setup();
            render(<SingleMessageModal {...mockProps} />);

            const longMessage = 'a'.repeat(950);
            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, longMessage);

            const counter = screen.getByText('950/1000');
            expect(counter).toHaveClass('text-orange-400');
        });
    });

    describe('Message Sending', () => {
        it('should call sendMessage mutation with correct parameters', async () => {
            const user = userEvent.setup();
            mockMutateAsync.mockResolvedValue({
                success: true,
                message: 'Message sent successfully!',
            });

            render(<SingleMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, 'Test message');

            const sendButton = screen.getByRole('button', { name: /send message/i });
            await user.click(sendButton);

            expect(mockMutateAsync).toHaveBeenCalledWith({
                gymId: 'gym-123',
                memberId: 'member-123',
                message: 'Test message',
            });
        });

        it('should show success toast on successful send', async () => {
            const user = userEvent.setup();
            mockMutateAsync.mockResolvedValue({
                success: true,
                message: 'Message sent successfully!',
            });

            render(<SingleMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, 'Test message');

            const sendButton = screen.getByRole('button', { name: /send message/i });
            await user.click(sendButton);

            await waitFor(() => {
                expect(toast.success).toHaveBeenCalledWith('Message sent successfully!');
            });
        });

        it('should close modal on successful send', async () => {
            const user = userEvent.setup();
            mockMutateAsync.mockResolvedValue({
                success: true,
                message: 'Message sent successfully!',
            });

            render(<SingleMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, 'Test message');

            const sendButton = screen.getByRole('button', { name: /send message/i });
            await user.click(sendButton);

            await waitFor(() => {
                expect(mockProps.onClose).toHaveBeenCalled();
            });
        });

        it('should show error toast on failed send', async () => {
            const user = userEvent.setup();
            mockMutateAsync.mockResolvedValue({
                success: false,
                message: 'Failed to send message',
            });

            render(<SingleMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, 'Test message');

            const sendButton = screen.getByRole('button', { name: /send message/i });
            await user.click(sendButton);

            await waitFor(() => {
                expect(toast.error).toHaveBeenCalledWith('Failed to send message');
            });
        });

        it('should handle mutation error', async () => {
            const user = userEvent.setup();
            mockMutateAsync.mockRejectedValue(new Error('Network error'));

            render(<SingleMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, 'Test message');

            const sendButton = screen.getByRole('button', { name: /send message/i });
            await user.click(sendButton);

            await waitFor(() => {
                expect(toast.error).toHaveBeenCalledWith('Network error');
            });
        });

        it('should show loading state during send', async () => {
            const user = userEvent.setup();
            let resolvePromise: (value: any) => void;
            const promise = new Promise((resolve) => {
                resolvePromise = resolve;
            });
            mockMutateAsync.mockReturnValue(promise);

            render(<SingleMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, 'Test message');

            const sendButton = screen.getByRole('button', { name: /send message/i });
            await user.click(sendButton);

            expect(screen.getByText('Sending...')).toBeInTheDocument();
            expect(sendButton).toBeDisabled();

            // Resolve the promise
            resolvePromise!({ success: true, message: 'Sent' });
        });

        it('should trim whitespace from message before sending', async () => {
            const user = userEvent.setup();
            mockMutateAsync.mockResolvedValue({
                success: true,
                message: 'Message sent successfully!',
            });

            render(<SingleMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, '  Test message  ');

            const sendButton = screen.getByRole('button', { name: /send message/i });
            await user.click(sendButton);

            expect(mockMutateAsync).toHaveBeenCalledWith({
                gymId: 'gym-123',
                memberId: 'member-123',
                message: 'Test message',
            });
        });
    });

    describe('Modal Behavior', () => {
        it('should call onClose when cancel button is clicked', async () => {
            const user = userEvent.setup();
            render(<SingleMessageModal {...mockProps} />);

            const cancelButton = screen.getByRole('button', { name: /cancel/i });
            await user.click(cancelButton);

            expect(mockProps.onClose).toHaveBeenCalled();
        });

        it('should reset form when modal opens', () => {
            const { rerender } = render(<SingleMessageModal {...mockProps} isOpen={false} />);

            rerender(<SingleMessageModal {...mockProps} isOpen={true} />);

            const textarea = screen.getByTestId('textarea');
            expect(textarea).toHaveValue('');
        });

        it('should refetch connection status when modal opens', () => {
            const { rerender } = render(<SingleMessageModal {...mockProps} isOpen={false} />);

            rerender(<SingleMessageModal {...mockProps} isOpen={true} />);

            expect(mockRefetch).toHaveBeenCalled();
        });
    });

    describe('Error Handling', () => {
        it('should clear field errors when user starts typing', async () => {
            const user = userEvent.setup();
            render(<SingleMessageModal {...mockProps} />);

            // Trigger validation error
            const form = screen.getByTestId('textarea').closest('form');
            if (form) {
                fireEvent.submit(form);
            }

            await waitFor(() => {
                expect(screen.getByText('Message cannot be empty')).toBeInTheDocument();
            });

            // Start typing to clear error
            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, 'H');

            expect(screen.queryByText('Message cannot be empty')).not.toBeInTheDocument();
        });

        it('should show generic error message for unknown errors', async () => {
            const user = userEvent.setup();
            mockMutateAsync.mockRejectedValue({});

            render(<SingleMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, 'Test message');

            const sendButton = screen.getByRole('button', { name: /send message/i });
            await user.click(sendButton);

            await waitFor(() => {
                expect(toast.error).toHaveBeenCalledWith('Failed to send message. Please try again.');
            });
        });
    });

    describe('Accessibility', () => {
        it('should have proper form labels', () => {
            render(<SingleMessageModal {...mockProps} />);

            expect(screen.getByTestId('label')).toHaveTextContent('Message');
        });

        it('should associate label with textarea', () => {
            render(<SingleMessageModal {...mockProps} />);

            const label = screen.getByTestId('label');
            const textarea = screen.getByTestId('textarea');

            expect(label).toHaveAttribute('for', 'message');
            expect(textarea).toHaveAttribute('id', 'message');
        });

        it('should disable form elements during submission', async () => {
            const user = userEvent.setup();
            let resolvePromise: (value: any) => void;
            const promise = new Promise((resolve) => {
                resolvePromise = resolve;
            });
            mockMutateAsync.mockReturnValue(promise);

            render(<SingleMessageModal {...mockProps} />);

            const textarea = screen.getByTestId('textarea');
            await user.type(textarea, 'Test message');

            const sendButton = screen.getByRole('button', { name: /send message/i });
            await user.click(sendButton);

            expect(textarea).toBeDisabled();
            expect(screen.getByRole('button', { name: /cancel/i })).toBeDisabled();

            // Resolve the promise
            resolvePromise!({ success: true, message: 'Sent' });
        });
    });
});