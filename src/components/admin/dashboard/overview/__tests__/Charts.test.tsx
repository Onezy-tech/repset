import { api } from '@/trpc/provider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, it } from 'node:test';
import Charts from '../Charts';

// Mock the tRPC API
jest.mock('@/trpc/provider', () => ({
    api: {
        gym: {
            adminDashboard: {
                getChartData: {
                    useQuery: jest.fn(),
                },
            },
        },
    },
}));

// Mock framer-motion
jest.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
    },
}));

// Mock recharts
jest.mock('recharts', () => ({
    ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
    AreaChart: ({ children }: any) => <div data-testid="area-chart">{children}</div>,
    BarChart: ({ children }: any) => <div data-testid="bar-chart">{children}</div>,
    LineChart: ({ children }: any) => <div data-testid="line-chart">{children}</div>,
    Area: () => <div data-testid="area" />,
    Bar: () => <div data-testid="bar" />,
    Line: () => <div data-testid="line" />,
    XAxis: () => <div data-testid="x-axis" />,
    YAxis: () => <div data-testid="y-axis" />,
    CartesianGrid: () => <div data-testid="cartesian-grid" />,
    Tooltip: () => <div data-testid="tooltip" />,
}));

const mockUseQuery = api.gym.adminDashboard.getChartData.useQuery as jest.MockedFunction<any>;

const createWrapper = () => {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
            },
        },
    });
    const Wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    Wrapper.displayName = 'TestWrapper';
    return Wrapper;
};

describe('Charts Component', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders loading state initially', () => {
        mockUseQuery.mockReturnValue({
            data: undefined,
            isLoading: true,
            error: null,
            refetch: jest.fn(),
        });

        render(<Charts gymId="test-gym-id" />, { wrapper: createWrapper() });

        expect(screen.getByText('Loading chart data...')).toBeInTheDocument();
    });

    it('renders error state when there is an error', () => {
        const mockRefetch = jest.fn();
        mockUseQuery.mockReturnValue({
            data: undefined,
            isLoading: false,
            error: { message: 'Failed to fetch data' },
            refetch: mockRefetch,
        });

        render(<Charts gymId="test-gym-id" />, { wrapper: createWrapper() });

        expect(screen.getByText('Failed to load chart data')).toBeInTheDocument();
        expect(screen.getByText('Failed to fetch data')).toBeInTheDocument();

        const retryButton = screen.getByText('Retry');
        fireEvent.click(retryButton);
        expect(mockRefetch).toHaveBeenCalled();
    });

    it('renders empty state when no data is available', () => {
        mockUseQuery.mockReturnValue({
            data: {
                chartType: 'revenue',
                data: [],
                metadata: {
                    totalPeriods: 0,
                    dataAvailable: false,
                    lastUpdated: new Date(),
                },
            },
            isLoading: false,
            error: null,
            refetch: jest.fn(),
        });

        render(<Charts gymId="test-gym-id" />, { wrapper: createWrapper() });

        expect(screen.getByText('No data available')).toBeInTheDocument();
        expect(screen.getByText('No data found for the selected time period')).toBeInTheDocument();
    });

    it('renders chart with data successfully', () => {
        mockUseQuery.mockReturnValue({
            data: {
                chartType: 'revenue',
                data: [
                    { period: '2024-01-01', revenue: 100000 },
                    { period: '2024-01-02', revenue: 120000 },
                ],
                metadata: {
                    totalPeriods: 2,
                    dataAvailable: true,
                    lastUpdated: new Date(),
                },
            },
            isLoading: false,
            error: null,
            refetch: jest.fn(),
        });

        render(<Charts gymId="test-gym-id" />, { wrapper: createWrapper() });

        expect(screen.getByText('Analytics Overview')).toBeInTheDocument();
        expect(screen.getByText('Performance metrics and trends')).toBeInTheDocument();
        expect(screen.getByTestId('area-chart')).toBeInTheDocument();
    });

    it('allows switching between chart types', async () => {
        const mockRefetch = jest.fn();
        mockUseQuery.mockReturnValue({
            data: {
                chartType: 'revenue',
                data: [{ period: '2024-01-01', revenue: 100000 }],
                metadata: { totalPeriods: 1, dataAvailable: true, lastUpdated: new Date() },
            },
            isLoading: false,
            error: null,
            refetch: mockRefetch,
        });

        render(<Charts gymId="test-gym-id" />, { wrapper: createWrapper() });

        // Click on Members tab
        const membersTab = screen.getByText('Member Growth');
        fireEvent.click(membersTab);

        // Verify the query was called with the new chart type
        await waitFor(() => {
            expect(mockUseQuery).toHaveBeenCalledWith(
                expect.objectContaining({
                    gymId: 'test-gym-id',
                    chartType: 'members',
                    timeRange: '30d',
                }),
                expect.any(Object)
            );
        });
    });

    it('allows switching between time ranges', async () => {
        const mockRefetch = jest.fn();
        mockUseQuery.mockReturnValue({
            data: {
                chartType: 'revenue',
                data: [{ period: '2024-01-01', revenue: 100000 }],
                metadata: { totalPeriods: 1, dataAvailable: true, lastUpdated: new Date() },
            },
            isLoading: false,
            error: null,
            refetch: mockRefetch,
        });

        render(<Charts gymId="test-gym-id" />, { wrapper: createWrapper() });

        // Click on 7 Days time range
        const sevenDaysButton = screen.getByText('7 Days');
        fireEvent.click(sevenDaysButton);

        // Verify the query was called with the new time range
        await waitFor(() => {
            expect(mockUseQuery).toHaveBeenCalledWith(
                expect.objectContaining({
                    gymId: 'test-gym-id',
                    chartType: 'revenue',
                    timeRange: '7d',
                }),
                expect.any(Object)
            );
        });
    });

    it('calls refetch when refresh button is clicked', () => {
        const mockRefetch = jest.fn();
        mockUseQuery.mockReturnValue({
            data: {
                chartType: 'revenue',
                data: [{ period: '2024-01-01', revenue: 100000 }],
                metadata: { totalPeriods: 1, dataAvailable: true, lastUpdated: new Date() },
            },
            isLoading: false,
            error: null,
            refetch: mockRefetch,
        });

        render(<Charts gymId="test-gym-id" />, { wrapper: createWrapper() });

        const refreshButton = screen.getByText('Refresh');
        fireEvent.click(refreshButton);

        expect(mockRefetch).toHaveBeenCalled();
    });

    it('disables controls when loading', () => {
        mockUseQuery.mockReturnValue({
            data: undefined,
            isLoading: true,
            error: null,
            refetch: jest.fn(),
        });

        render(<Charts gymId="test-gym-id" />, { wrapper: createWrapper() });

        const refreshButton = screen.getByText('Refresh');
        const revenueTab = screen.getByText('Revenue Trends');
        const thirtyDaysButton = screen.getByText('30 Days');

        expect(refreshButton).toBeDisabled();
        expect(revenueTab).toBeDisabled();
        expect(thirtyDaysButton).toBeDisabled();
    });
});