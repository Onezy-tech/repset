import { api } from '@/trpc/provider';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import KPICards from '../KPICards';

// Mock the tRPC API
vi.mock('@/trpc/provider', () => ({
    api: {
        gym: {
            adminDashboard: {
                getKPIs: {
                    useQuery: vi.fn(),
                },
            },
        },
    },
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
    },
}));

describe('KPICards', () => {
    const mockGymId = 'test-gym-id';

    it('renders loading skeleton when data is loading', () => {
        (api.gym.adminDashboard.getKPIs.useQuery as any).mockReturnValue({
            data: undefined,
            isLoading: true,
            error: null,
            refetch: vi.fn(),
        });

        render(<KPICards gymId={mockGymId} />);

        // Should render skeleton cards
        expect(screen.getByTestId('kpi-skeleton')).toBeInTheDocument();
    });

    it('renders error state when there is an error', () => {
        const mockError = { message: 'Failed to fetch data' };
        const mockRefetch = vi.fn();

        (api.gym.adminDashboard.getKPIs.useQuery as any).mockReturnValue({
            data: undefined,
            isLoading: false,
            error: mockError,
            refetch: mockRefetch,
        });

        render(<KPICards gymId={mockGymId} />);

        expect(screen.getByText('Failed to Load KPI Data')).toBeInTheDocument();
        expect(screen.getByText('Retry')).toBeInTheDocument();
    });

    it('renders KPI data when loaded successfully', () => {
        const mockData = {
            totalMembers: { value: 150, change: 12.5, changeType: 'positive' as const },
            monthlyRevenue: { value: 50000, change: 8.2, changeType: 'positive' as const },
            activeSubscriptions: { value: 120, change: 5.7, changeType: 'positive' as const },
            todayAttendance: { value: 45, change: -2.1, changeType: 'negative' as const },
        };

        (api.gym.adminDashboard.getKPIs.useQuery as any).mockReturnValue({
            data: mockData,
            isLoading: false,
            error: null,
            refetch: vi.fn(),
        });

        render(<KPICards gymId={mockGymId} />);

        expect(screen.getByText('Total Members')).toBeInTheDocument();
        expect(screen.getByText('150')).toBeInTheDocument();
        expect(screen.getByText('Monthly Revenue')).toBeInTheDocument();
        expect(screen.getByText('$500')).toBeInTheDocument(); // 50000 cents = $500
        expect(screen.getByText('Active Subscriptions')).toBeInTheDocument();
        expect(screen.getByText('120')).toBeInTheDocument();
        expect(screen.getByText("Today's Attendance")).toBeInTheDocument();
        expect(screen.getByText('45')).toBeInTheDocument();
    });
});