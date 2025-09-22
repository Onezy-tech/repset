/**
 * MembersDirectory Integration Tests
 * 
 * Integration tests for BulkMessageModal integration with MembersDirectory
 * Requirements: 5.1, 5.2, 5.3, 10.5, 10.6
 */

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import MembersDirectory from '../MembersDirectory';

// Mock dependencies
vi.mock('@/trpc', () => ({
    api: {
        gym: {
            members: {
                getMembers: {
                    useQuery: vi.fn(() => ({
                        data: {
                            data: {
                                members: [
                                    {
                                        id: 'member-1',
                                        user: { name: 'John Doe', email: 'john@example.com', phone: '+919876543210' },
                                        joinDate: '2024-01-01',
                                        plan: { id: 'plan-1', name: 'Premium', price: 5000 },
                                        subscription: { id: 'sub-1', status: 'active', endDate: '2024-12-31' },
                                        status: 'active',
                                        lastCheckIn: '2024-01-15',
                                        monthlyVisits: 15,
                                        totalVisits: 100,
                                    },
                                    {
                                        id: 'member-2',
                                        user: { name: 'Jane Smith', email: 'jane@example.com', phone: '+919876543211' },
                                        joinDate: '2024-01-15',
                                        plan: { id: 'plan-2', name: 'Basic', price: 2000 },
                                        subscription: { id: 'sub-2', status: 'active', endDate: '2024-12-31' },
                                        status: 'active',
                                        lastCheckIn: '2024-01-14',
                                        monthlyVisits: 8,
                                        totalVisits: 50,
                                    },
                                ],
                            },
                        },
                        isLoading: false,
                        error: null,
                    })),
                },
            },
        },
    },
}));

// Mock components
vi.mock('../../whatsapp', () => ({
    BulkMessageModal: ({ isOpen, selectedMembers }: any) =>
        isOpen ? (
            <div data-testid="bulk-message-modal">
                <div data-testid="selected-members-count">{selectedMembers.length}</div>
                {selectedMembers.map((member: any) => (
                    <div key={member.id} data-testid={`selected-member-${member.id}`}>
                        {member.name} - {member.phone || 'No phone'}
                    </div>
                ))}
            </div>
        ) : null,
}));

vi.mock('../MemberCard', () => ({
    default: ({ member, isSelected, onSelect }: any) => (
        <div data-testid={`member-card-${member.id}`}>
            <input
                type="checkbox"
                checked={isSelected}
                onChange={() => onSelect(member.id)}
                data-testid={`member-checkbox-${member.id}`}
            />
            <span>{member.name}</span>
        </div>
    ),
}));

vi.mock('../MemberTableRow', () => ({
    default: ({ member, isSelected, onSelect }: any) => (
        <tr data-testid={`member-row-${member.id}`}>
            <td>
                <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onSelect(member.id)}
                    data-testid={`member-checkbox-${member.id}`}
                />
            </td>
            <td>{member.name}</td>
        </tr>
    ),
}));

// Mock other components
vi.mock('../MembersFilters', () => ({
    default: () => <div data-testid="members-filters" />,
}));

vi.mock('@/components/admin/dashboard/modals/InviteMemberModal', () => ({
    default: () => <div data-testid="invite-member-modal" />,
}));

vi.mock('../SubscriptionManagementModal', () => ({
    default: () => <div data-testid="subscription-modal" />,
}));

vi.mock('../PaymentRecordingModal', () => ({
    default: () => <div data-testid="payment-modal" />,
}));

// Mock next/navigation
vi.mock('next/navigation', () => ({
    useParams: () => ({ gymId: 'test-gym-id' }),
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    },
    AnimatePresence: ({ children }: any) => <>{children}</>,
}));

describe('MembersDirectory BulkMessageModal Integration', () => {
    const mockProps = {
        filters: {},
        onMemberSelect: vi.fn(),
        selectedMemberId: null,
        onClearFilters: vi.fn(),
    };

    it('should show bulk actions when members are selected', () => {
        render(<MembersDirectory {...mockProps} />);

        // Select a member
        const memberCheckbox = screen.getByTestId('member-checkbox-member-1');
        fireEvent.click(memberCheckbox);

        // Should show bulk actions
        expect(screen.getByText(/1 member selected/)).toBeInTheDocument();
        expect(screen.getByText('WhatsApp Message')).toBeInTheDocument();
    });

    it('should open BulkMessageModal when WhatsApp Message button is clicked', () => {
        render(<MembersDirectory {...mockProps} />);

        // Select members
        fireEvent.click(screen.getByTestId('member-checkbox-member-1'));
        fireEvent.click(screen.getByTestId('member-checkbox-member-2'));

        // Click WhatsApp Message button
        const whatsappButton = screen.getByText('WhatsApp Message');
        fireEvent.click(whatsappButton);

        // Should open bulk message modal
        expect(screen.getByTestId('bulk-message-modal')).toBeInTheDocument();
        expect(screen.getByTestId('selected-members-count')).toHaveTextContent('2');
    });

    it('should pass correct member data to BulkMessageModal', () => {
        render(<MembersDirectory {...mockProps} />);

        // Select members
        fireEvent.click(screen.getByTestId('member-checkbox-member-1'));
        fireEvent.click(screen.getByTestId('member-checkbox-member-2'));

        // Click WhatsApp Message button
        fireEvent.click(screen.getByText('WhatsApp Message'));

        // Should pass correct member data
        expect(screen.getByTestId('selected-member-member-1')).toHaveTextContent('John Doe - +919876543210');
        expect(screen.getByTestId('selected-member-member-2')).toHaveTextContent('Jane Smith - +919876543211');
    });

    it('should handle members without phone numbers', () => {
        // Mock API response with member without phone
        vi.mocked(require('@/trpc').api.gym.members.getMembers.useQuery).mockReturnValue({
            data: {
                data: {
                    members: [
                        {
                            id: 'member-3',
                            user: { name: 'Bob Wilson', email: 'bob@example.com' }, // No phone
                            joinDate: '2024-01-01',
                            plan: { id: 'plan-1', name: 'Premium', price: 5000 },
                            subscription: { id: 'sub-3', status: 'active', endDate: '2024-12-31' },
                            status: 'active',
                        },
                    ],
                },
            },
            isLoading: false,
            error: null,
        });

        render(<MembersDirectory {...mockProps} />);

        // Select member without phone
        fireEvent.click(screen.getByTestId('member-checkbox-member-3'));

        // Click WhatsApp Message button
        fireEvent.click(screen.getByText('WhatsApp Message'));

        // Should handle member without phone
        expect(screen.getByTestId('selected-member-member-3')).toHaveTextContent('Bob Wilson - No phone');
    });

    it('should not show WhatsApp button when no members are selected', () => {
        render(<MembersDirectory {...mockProps} />);

        // Should not show bulk actions
        expect(screen.queryByText('WhatsApp Message')).not.toBeInTheDocument();
    });

    it('should clear selection after bulk action', () => {
        render(<MembersDirectory {...mockProps} />);

        // Select members
        fireEvent.click(screen.getByTestId('member-checkbox-member-1'));
        expect(screen.getByText(/1 member selected/)).toBeInTheDocument();

        // Click clear button
        fireEvent.click(screen.getByText('Clear'));

        // Should clear selection
        expect(screen.queryByText(/member selected/)).not.toBeInTheDocument();
    });
});