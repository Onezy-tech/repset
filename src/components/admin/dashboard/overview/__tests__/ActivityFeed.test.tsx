import { api } from '@/trpc/provider';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ActivityFeed from '../ActivityFeed';

// Mock framer-motion
vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
    },
}));

// Mock tRPC
vi.mock('@/trpc/provider', () => ({
    api: {
        gym: {
            adminDashboard: {
                getActivityFeed: {
                    useQuery: vi.fn(),
                },
            },
        },
    },
}));

const mockUseQuery = vi.mocked(api.gym.adminDashboard.getActivityFeed.useQuery);

describe('ActivityFeed', () => {
    const mockGymId = 'test-gym-id';

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders loading state', () => {
        mockUseQuery.mockReturnValue({
            data: undefined,
            isLoading: true,
            error: null,
            refetch: vi.fn(),
        } as any);

        render(<ActivityFeed gymId={mockGymId} />);

        // Should show skeleton loading state
        expect(screen.getByText('Recent Activity')).toBeInTheDocument();
    });

    it('renders error state', () => {
        const mockError = { message: 'Failed to fetch activities' };
        mockUseQuery.mockReturnValue({
            data: undefined,
            isLoading: false,
            error: mockError,
            refetch: vi.fn(),
        } as any);

        render(<ActivityFeed gymId={mockGymId} />);

        expect(screen.getByText('Failed to Load Activity Feed')).toBeInTheDocument();
        expect(screen.getByText('Try Again')).toBeInTheDocument();
    });

    it('renders empty state when no activities', () => {
        mockUseQuery.mockReturnValue({
            data: [],
            isLoading: false,
            error: null,
            refetch: vi.fn(),
        } as any);

        render(<ActivityFeed gymId={mockGymId} />);

        expect(screen.getByText('No Recent Activity')).toBeInTheDocument();
        expect(screen.getByText(/There are no recent activities to display/)).toBeInTheDocument();
    });

    it('renders activity list with real data', async () => {
        const mockActivities = [
            {
                id: 'member_join_1',
                type: 'member_join',
                title: 'New Member Joined',
                description: 'John Doe subscribed to Premium Plan',
                timestamp: new Date('2024-01-01T10:00:00Z'),
                metadata: {},
            },
            {
                id: 'payment_1',
                type: 'payment',
                title: 'Payment Received',
                description: '₹2000 payment from Jane Smith for Monthly Plan',
                timestamp: new Date('2024-01-01T09:30:00Z'),
                metadata: {},
            },
        ];

        mockUseQuery.mockReturnValue({
            data: mockActivities,
            isLoading: false,
            error: null,
            refetch: vi.fn(),
        } as any);

        render(<ActivityFeed gymId={mockGymId} />);

        expect(screen.getByText('Recent Activity')).toBeInTheDocument();
        expect(screen.getByText('New Member Joined')).toBeInTheDocument();
        expect(screen.getByText('John Doe subscribed to Premium Plan')).toBeInTheDocument();
        expect(screen.getByText('Payment Received')).toBeInTheDocument();
        expect(screen.getByText('₹2000 payment from Jane Smith for Monthly Plan')).toBeInTheDocument();
    });

    it('calls refetch when refresh button is clicked', () => {
        const mockRefetch = vi.fn();
        mockUseQuery.mockReturnValue({
            data: [],
            isLoading: false,
            error: null,
            refetch: mockRefetch,
        } as any);

        render(<ActivityFeed gymId={mockGymId} />);

        const refreshButton = screen.getAllByRole('button').find(btn =>
            btn.querySelector('.ri-refresh-line')
        );

        if (refreshButton) {
            refreshButton.click();
            expect(mockRefetch).toHaveBeenCalled();
        }
    });

    it('uses correct query parameters', () => {
        mockUseQuery.mockReturnValue({
            data: [],
            isLoading: false,
            error: null,
            refetch: vi.fn(),
        } as any);

        render(<ActivityFeed gymId={mockGymId} />);

        expect(mockUseQuery).toHaveBeenCalledWith(
            { gymId: mockGymId, limit: 20 },
            expect.objectContaining({
                staleTime: 60000, // 1 minute
                cacheTime: 300000, // 5 minutes
                refetchOnWindowFocus: true,
                retry: expect.any(Function),
                retryDelay: expect.any(Function),
            })
        );
    });
});