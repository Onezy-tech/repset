import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SubscriptionManagementModal from '../SubscriptionManagementModal';

// Mock the tRPC API
vi.mock('@/trpc', () => ({
    api: {
        gym: {
            members: {
                getMemberById: {
                    useQuery: vi.fn(() => ({
                        data: null,
                        isLoading: false
                    }))
                }
            },
            plans: {
                getAll: {
                    useQuery: vi.fn(() => ({
                        data: { plans: [] },
                        isLoading: false
                    }))
                }
            },
            subscriptionManagement: {
                getGymSubscriptions: {
                    useQuery: vi.fn(() => ({
                        data: null,
                        isLoading: false,
                        refetch: vi.fn()
                    }))
                },
                getSubscriptionHistory: {
                    useQuery: vi.fn(() => ({
                        data: null,
                        isLoading: false,
                        refetch: vi.fn()
                    }))
                },
                createSubscription: {
                    useMutation: vi.fn(() => ({
                        mutateAsync: vi.fn(),
                        isLoading: false
                    }))
                },
                updateSubscriptionStatus: {
                    useMutation: vi.fn(() => ({
                        mutateAsync: vi.fn(),
                        isLoading: false
                    }))
                },
                extendSubscription: {
                    useMutation: vi.fn(() => ({
                        mutateAsync: vi.fn(),
                        isLoading: false
                    }))
                },
                cancelSubscription: {
                    useMutation: vi.fn(() => ({
                        mutateAsync: vi.fn(),
                        isLoading: false
                    }))
                }
            }
        }
    }
}));

// Mock next/navigation
vi.mock('next/navigation', () => ({
    useParams: vi.fn(() => ({ gymId: 'test-gym-id' }))
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>
    },
    AnimatePresence: ({ children }: any) => <>{children}</>
}));

// Mock sonner
vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn()
    }
}));

describe('SubscriptionManagementModal', () => {
    const defaultProps = {
        isOpen: true,
        memberId: 'test-member-id',
        onClose: vi.fn(),
        onSuccess: vi.fn()
    };

    it('renders when open', () => {
        render(<SubscriptionManagementModal {...defaultProps} />);

        expect(screen.getByText('Subscription Management')).toBeInTheDocument();
    });

    it('does not render when closed', () => {
        render(<SubscriptionManagementModal {...defaultProps} isOpen={false} />);

        expect(screen.queryByText('Subscription Management')).not.toBeInTheDocument();
    });

    it('shows loading state when member data is loading', () => {
        // Mock loading state
        const mockUseQuery = vi.fn(() => ({
            data: null,
            isLoading: true
        }));

        vi.mocked(require('@/trpc').api.gym.members.getMemberById.useQuery).mockImplementation(mockUseQuery);

        render(<SubscriptionManagementModal {...defaultProps} />);

        expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    it('shows view subscriptions mode by default', () => {
        render(<SubscriptionManagementModal {...defaultProps} />);

        expect(screen.getByText('View Subscriptions')).toBeInTheDocument();
    });

    it('shows create subscription option when no active subscription exists', () => {
        render(<SubscriptionManagementModal {...defaultProps} />);

        expect(screen.getByText('Create Subscription')).toBeInTheDocument();
    });
});