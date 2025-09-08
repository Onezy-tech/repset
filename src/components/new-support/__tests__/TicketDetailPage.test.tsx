import { SimpleSupportPriority, SimpleSupportStatus, SupportTicket } from '@/types/simple-support';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, it } from 'node:test';
import { vi } from 'vitest';
import TicketDetailPage from '../TicketDetailPage';

// Mock the SimpleChat component and capture all props
const mockSimpleChat = vi.fn();
vi.mock('@/components/simple-support/SimpleChat', () => ({
    default: (props: any) => {
        mockSimpleChat(props);
        return (
            <div data-testid="simple-chat">
                <div>Ticket ID: {props.ticketId}</div>
                <div>Current User: {props.currentUserName}</div>
                <div>Is Support User: {props.isSupportUser ? 'Yes' : 'No'}</div>
                <button onClick={() => props.onSendMessage({ ticketId: props.ticketId, content: 'test' })}>
                    Send Message
                </button>
            </div>
        );
    }
}));

// Mock Next.js Link
vi.mock('next/link', () => ({
    default: ({ children, href }: any) => <a href={href}>{children}</a>
}));

// Mock date-fns
vi.mock('date-fns', () => ({
    format: vi.fn(() => 'Jan 1, 2024'),
    formatDistanceToNow: vi.fn(() => '2 hours ago')
}));

// Mock sonner
vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn()
    }
}));

const mockTicket: SupportTicket = {
    id: 'ticket-1',
    ticketNumber: 'T-001',
    subject: 'Test Support Ticket',
    description: 'This is a test ticket description',
    status: SimpleSupportStatus.OPEN,
    priority: SimpleSupportPriority.MEDIUM,
    createdByUserId: 'user-1',
    gymId: 'gym-1',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T02:00:00Z',
    createdByUser: {
        id: 'user-1',
        name: 'John Doe',
        email: 'john@example.com',
        imageUrl: null
    },
    gym: {
        id: 'gym-1',
        name: 'Test Gym'
    },
    messages: []
};

const defaultProps = {
    ticket: mockTicket,
    currentUserId: 'user-1',
    currentUserName: 'John Doe',
    currentUserRole: 'MEMBER',
    isSupportUser: false,
    onSendMessage: vi.fn(),
    onUpdateTicketStatus: vi.fn(),
    onRefreshTicket: vi.fn(),
    backUrl: '/support'
};

describe('TicketDetailPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders ticket information correctly', () => {
        render(<TicketDetailPage {...defaultProps} />);

        expect(screen.getByText('Support Ticket #T-001')).toBeInTheDocument();
        expect(screen.getByText('Test Support Ticket')).toBeInTheDocument();
        expect(screen.getByText('This is a test ticket description')).toBeInTheDocument();
        expect(screen.getByText('MEDIUM')).toBeInTheDocument();
        expect(screen.getByText('OPEN')).toBeInTheDocument();
    });

    it('renders user information correctly', () => {
        render(<TicketDetailPage {...defaultProps} />);

        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('john@example.com')).toBeInTheDocument();
    });

    it('renders gym information when available', () => {
        render(<TicketDetailPage {...defaultProps} />);

        expect(screen.getByText('Test Gym')).toBeInTheDocument();
    });

    it('integrates SimpleChat component correctly', () => {
        render(<TicketDetailPage {...defaultProps} />);

        expect(screen.getByTestId('simple-chat')).toBeInTheDocument();
        expect(screen.getByText('Ticket ID: ticket-1')).toBeInTheDocument();
    });

    it('shows status management for support users', () => {
        const supportUserProps = {
            ...defaultProps,
            isSupportUser: true,
            currentUserRole: 'SUPERADMIN'
        };

        render(<TicketDetailPage {...supportUserProps} />);

        expect(screen.getByText('Status Management')).toBeInTheDocument();
    });

    it('hides status management for regular users', () => {
        render(<TicketDetailPage {...defaultProps} />);

        expect(screen.queryByText('Status Management')).not.toBeInTheDocument();
    });

    it('calls onSendMessage when SimpleChat sends a message', () => {
        const onSendMessage = vi.fn();
        render(<TicketDetailPage {...defaultProps} onSendMessage={onSendMessage} />);

        const sendButton = screen.getByText('Send Message');
        sendButton.click();

        expect(onSendMessage).toHaveBeenCalledWith({
            ticketId: 'ticket-1',
            content: 'test'
        });
    });

    it('passes all required props to SimpleChat correctly', () => {
        render(<TicketDetailPage {...defaultProps} />);

        expect(mockSimpleChat).toHaveBeenCalledWith({
            ticketId: 'ticket-1',
            messages: [],
            onSendMessage: defaultProps.onSendMessage,
            currentUserId: 'user-1',
            currentUserName: 'John Doe',
            currentUserRole: 'MEMBER',
            gymId: 'gym-1',
            isSupportUser: false,
            onMessagesUpdate: defaultProps.onRefreshTicket
        });
    });

    it('preserves real-time messaging capabilities through SimpleChat integration', () => {
        render(<TicketDetailPage {...defaultProps} />);

        // Verify SimpleChat is rendered (which includes real-time functionality)
        expect(screen.getByTestId('simple-chat')).toBeInTheDocument();
        expect(screen.getByText('Current User: John Doe')).toBeInTheDocument();
        expect(screen.getByText('Is Support User: No')).toBeInTheDocument();
    });

    it('maintains existing permission checks through SimpleChat', () => {
        const supportUserProps = {
            ...defaultProps,
            isSupportUser: true,
            currentUserRole: 'SUPERADMIN'
        };

        render(<TicketDetailPage {...supportUserProps} />);

        expect(mockSimpleChat).toHaveBeenCalledWith(
            expect.objectContaining({
                isSupportUser: true,
                currentUserRole: 'SUPERADMIN'
            })
        );
    });
});