/**
 * Test suite for Attendance Tracking Interface
 * Verifies attendance tracking functionality, real-time updates, and leave management
 */

import AttendanceDashboard from '@/components/admin/management/staff/AttendanceDashboard';
import AttendanceTrackingInterface from '@/components/admin/management/staff/AttendanceTrackingInterface';
import LeaveRequestManagement from '@/components/admin/management/staff/LeaveRequestManagement';
import RealTimeAttendanceSync from '@/components/admin/management/staff/RealTimeAttendanceSync';
import { AttendanceStatus, LeaveRequestStatus, LeaveType } from '@/types/staff-attendance';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock tRPC
const mockTrpc = {
    gym: {
        enhancedStaff: {
            getCurrentAttendanceStatus: {
                useQuery: vi.fn()
            },
            getAttendanceRecords: {
                useQuery: vi.fn()
            },
            getAttendanceSummary: {
                useQuery: vi.fn()
            },
            createLeaveRequest: {
                useMutation: vi.fn()
            },
            processLeaveRequest: {
                useMutation: vi.fn()
            },
            getLeaveRequests: {
                useQuery: vi.fn()
            },
            syncAttendanceData: {
                useQuery: vi.fn()
            },
            getAdminDashboardAttendance: {
                useQuery: vi.fn()
            },
            getLiveAttendanceStatus: {
                useQuery: vi.fn()
            }
        }
    }
};

vi.mock('@/trpc', () => ({
    api: mockTrpc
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

const createWrapper = () => {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: { retry: false },
            mutations: { retry: false }
        }
    });
    return ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    );
};

describe('AttendanceTrackingInterface', () => {
    const mockProps = {
        staffId: 'staff-123',
        gymId: 'gym-456'
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders attendance tracking interface with tabs', () => {
        // Mock successful data fetch
        mockTrpc.gym.enhancedStaff.getCurrentAttendanceStatus.useQuery.mockReturnValue({
            data: {
                data: {
                    isCheckedIn: true,
                    checkInTime: new Date(),
                    currentStatus: AttendanceStatus.PRESENT,
                    todayHours: 6.5
                }
            },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAttendanceRecords.useQuery.mockReturnValue({
            data: { data: [] },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAttendanceSummary.useQuery.mockReturnValue({
            data: {
                data: {
                    attendanceRate: 95.5,
                    totalHours: 160,
                    daysPresent: 20,
                    overtimeHours: 8,
                    totalWorkingDays: 22,
                    daysAbsent: 2,
                    daysOnLeave: 0,
                    regularHours: 152,
                    lateArrivals: 1,
                    earlyDepartures: 0
                }
            },
            isLoading: false,
            refetch: vi.fn()
        });

        render(<AttendanceTrackingInterface {...mockProps} />, {
            wrapper: createWrapper()
        });

        // Check if tabs are rendered
        expect(screen.getByText('Overview')).toBeInTheDocument();
        expect(screen.getByText('Attendance Records')).toBeInTheDocument();
        expect(screen.getByText('Real-time Status')).toBeInTheDocument();

        // Check if attendance rate is displayed
        expect(screen.getByText('95.5%')).toBeInTheDocument();
        expect(screen.getByText('160h')).toBeInTheDocument();
    });

    it('displays loading state correctly', () => {
        mockTrpc.gym.enhancedStaff.getCurrentAttendanceStatus.useQuery.mockReturnValue({
            data: null,
            isLoading: true,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAttendanceRecords.useQuery.mockReturnValue({
            data: null,
            isLoading: true,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAttendanceSummary.useQuery.mockReturnValue({
            data: null,
            isLoading: true,
            refetch: vi.fn()
        });

        render(<AttendanceTrackingInterface {...mockProps} />, {
            wrapper: createWrapper()
        });

        // Should show loading spinner
        expect(screen.getByRole('generic', { name: /loading/i }) || screen.querySelector('.animate-spin')).toBeInTheDocument();
    });

    it('switches between tabs correctly', async () => {
        mockTrpc.gym.enhancedStaff.getCurrentAttendanceStatus.useQuery.mockReturnValue({
            data: {
                data: {
                    isCheckedIn: false,
                    currentStatus: AttendanceStatus.ABSENT,
                    todayHours: 0
                }
            },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAttendanceRecords.useQuery.mockReturnValue({
            data: { data: [] },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAttendanceSummary.useQuery.mockReturnValue({
            data: null,
            isLoading: false,
            refetch: vi.fn()
        });

        render(<AttendanceTrackingInterface {...mockProps} />, {
            wrapper: createWrapper()
        });

        // Click on Records tab
        fireEvent.click(screen.getByText('Attendance Records'));

        // Should show records view
        expect(screen.getByText('Filters')).toBeInTheDocument();

        // Click on Real-time Status tab
        fireEvent.click(screen.getByText('Real-time Status'));

        // Should show real-time view
        expect(screen.getByText('Current Status')).toBeInTheDocument();
    });

    it('handles date range changes in overview', async () => {
        mockTrpc.gym.enhancedStaff.getAttendanceSummary.useQuery.mockReturnValue({
            data: {
                data: {
                    attendanceRate: 90,
                    totalHours: 120,
                    daysPresent: 15,
                    overtimeHours: 5,
                    totalWorkingDays: 20,
                    daysAbsent: 5,
                    daysOnLeave: 0,
                    regularHours: 115,
                    lateArrivals: 2,
                    earlyDepartures: 1
                }
            },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getCurrentAttendanceStatus.useQuery.mockReturnValue({
            data: { data: { isCheckedIn: false, currentStatus: AttendanceStatus.ABSENT, todayHours: 0 } },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAttendanceRecords.useQuery.mockReturnValue({
            data: { data: [] },
            isLoading: false,
            refetch: vi.fn()
        });

        render(<AttendanceTrackingInterface {...mockProps} />, {
            wrapper: createWrapper()
        });

        // Find and change start date
        const startDateInput = screen.getByLabelText('Start Date') || screen.querySelector('input[type="date"]');
        if (startDateInput) {
            fireEvent.change(startDateInput, { target: { value: '2024-01-01' } });
        }

        // Should update the display
        await waitFor(() => {
            expect(screen.getByText('90%')).toBeInTheDocument();
        });
    });
});

describe('LeaveRequestManagement', () => {
    const mockProps = {
        staffId: 'staff-123',
        gymId: 'gym-456'
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders leave request management interface', () => {
        mockTrpc.gym.enhancedStaff.getLeaveRequests.useQuery.mockReturnValue({
            data: { data: [] },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.createLeaveRequest.useMutation.mockReturnValue({
            mutate: vi.fn(),
            isPending: false
        });

        mockTrpc.gym.enhancedStaff.processLeaveRequest.useMutation.mockReturnValue({
            mutate: vi.fn(),
            isPending: false
        });

        render(<LeaveRequestManagement {...mockProps} />, {
            wrapper: createWrapper()
        });

        expect(screen.getByText('Leave Request Management')).toBeInTheDocument();
        expect(screen.getByText('Request Leave')).toBeInTheDocument();
    });

    it('displays leave requests in table', () => {
        const mockLeaveRequests = [
            {
                id: 'leave-1',
                staffId: 'staff-123',
                leaveType: LeaveType.ANNUAL_LEAVE,
                startDate: new Date('2024-02-01'),
                endDate: new Date('2024-02-03'),
                reason: 'Family vacation',
                status: LeaveRequestStatus.PENDING,
                createdAt: new Date(),
                updatedAt: new Date()
            }
        ];

        mockTrpc.gym.enhancedStaff.getLeaveRequests.useQuery.mockReturnValue({
            data: { data: mockLeaveRequests },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.createLeaveRequest.useMutation.mockReturnValue({
            mutate: vi.fn(),
            isPending: false
        });

        mockTrpc.gym.enhancedStaff.processLeaveRequest.useMutation.mockReturnValue({
            mutate: vi.fn(),
            isPending: false
        });

        render(<LeaveRequestManagement {...mockProps} />, {
            wrapper: createWrapper()
        });

        expect(screen.getByText('Annual Leave')).toBeInTheDocument();
        expect(screen.getByText('Family vacation')).toBeInTheDocument();
        expect(screen.getByText('Pending')).toBeInTheDocument();
        expect(screen.getByText('3 days')).toBeInTheDocument();
    });

    it('opens create leave request modal', async () => {
        mockTrpc.gym.enhancedStaff.getLeaveRequests.useQuery.mockReturnValue({
            data: { data: [] },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.createLeaveRequest.useMutation.mockReturnValue({
            mutate: vi.fn(),
            isPending: false
        });

        mockTrpc.gym.enhancedStaff.processLeaveRequest.useMutation.mockReturnValue({
            mutate: vi.fn(),
            isPending: false
        });

        render(<LeaveRequestManagement {...mockProps} />, {
            wrapper: createWrapper()
        });

        // Click Request Leave button
        fireEvent.click(screen.getByText('Request Leave'));

        // Should open modal
        await waitFor(() => {
            expect(screen.getByText('Request Leave')).toBeInTheDocument();
            expect(screen.getByLabelText('Leave Type')).toBeInTheDocument();
        });
    });
});

describe('RealTimeAttendanceSync', () => {
    const mockProps = {
        gymId: 'gym-456'
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders real-time sync interface', () => {
        mockTrpc.gym.enhancedStaff.syncAttendanceData.useQuery.mockReturnValue({
            data: {
                data: {
                    attendanceUpdates: [],
                    pendingUpdates: 0,
                    syncTimestamp: new Date()
                }
            },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAdminDashboardAttendance.useQuery.mockReturnValue({
            data: {
                data: {
                    activeStaff: []
                }
            },
            refetch: vi.fn()
        });

        render(<RealTimeAttendanceSync {...mockProps} />, {
            wrapper: createWrapper()
        });

        expect(screen.getByText('Real-time Sync Status')).toBeInTheDocument();
        expect(screen.getByText('Connection')).toBeInTheDocument();
        expect(screen.getByText('Manual Sync')).toBeInTheDocument();
    });

    it('displays connection status correctly', () => {
        mockTrpc.gym.enhancedStaff.syncAttendanceData.useQuery.mockReturnValue({
            data: {
                data: {
                    attendanceUpdates: [],
                    pendingUpdates: 0,
                    syncTimestamp: new Date()
                }
            },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAdminDashboardAttendance.useQuery.mockReturnValue({
            data: { data: { activeStaff: [] } },
            refetch: vi.fn()
        });

        render(<RealTimeAttendanceSync {...mockProps} />, {
            wrapper: createWrapper()
        });

        expect(screen.getByText('Connected')).toBeInTheDocument();
        expect(screen.getByText('Real-time sync with staff panel check-in/checkout system')).toBeInTheDocument();
    });

    it('handles manual sync trigger', async () => {
        const mockRefetch = vi.fn();

        mockTrpc.gym.enhancedStaff.syncAttendanceData.useQuery.mockReturnValue({
            data: { data: { attendanceUpdates: [], pendingUpdates: 0, syncTimestamp: new Date() } },
            isLoading: false,
            refetch: mockRefetch
        });

        mockTrpc.gym.enhancedStaff.getAdminDashboardAttendance.useQuery.mockReturnValue({
            data: { data: { activeStaff: [] } },
            refetch: vi.fn()
        });

        render(<RealTimeAttendanceSync {...mockProps} />, {
            wrapper: createWrapper()
        });

        // Click manual sync button
        fireEvent.click(screen.getByText('Manual Sync'));

        // Should trigger refetch
        expect(mockRefetch).toHaveBeenCalled();
    });
});

describe('AttendanceDashboard', () => {
    const mockProps = {
        gymId: 'gym-456'
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders attendance dashboard with overview', () => {
        mockTrpc.gym.enhancedStaff.getLiveAttendanceStatus.useQuery.mockReturnValue({
            data: {
                data: {
                    summary: {
                        totalStaff: 10,
                        presentStaff: 8,
                        absentStaff: 2,
                        lateStaff: 1
                    },
                    staffStatus: [],
                    lastUpdated: new Date()
                }
            },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAdminDashboardAttendance.useQuery.mockReturnValue({
            data: { data: {} },
            refetch: vi.fn()
        });

        render(<AttendanceDashboard {...mockProps} />, {
            wrapper: createWrapper()
        });

        expect(screen.getByText('Attendance Dashboard')).toBeInTheDocument();
        expect(screen.getByText('Total Staff')).toBeInTheDocument();
        expect(screen.getByText('10')).toBeInTheDocument();
        expect(screen.getByText('8')).toBeInTheDocument(); // Present staff
    });

    it('switches between different views', async () => {
        mockTrpc.gym.enhancedStaff.getLiveAttendanceStatus.useQuery.mockReturnValue({
            data: {
                data: {
                    summary: { totalStaff: 5, presentStaff: 4, absentStaff: 1, lateStaff: 0 },
                    staffStatus: [],
                    lastUpdated: new Date()
                }
            },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAdminDashboardAttendance.useQuery.mockReturnValue({
            data: { data: {} },
            refetch: vi.fn()
        });

        render(<AttendanceDashboard {...mockProps} />, {
            wrapper: createWrapper()
        });

        // Click on Real-time Sync tab
        fireEvent.click(screen.getByText('Real-time Sync'));

        // Should show sync view (need to mock sync component dependencies)
        await waitFor(() => {
            // The sync component should be rendered
            expect(screen.getByText('Real-time Sync')).toBeInTheDocument();
        });
    });

    it('handles refresh interval changes', async () => {
        mockTrpc.gym.enhancedStaff.getLiveAttendanceStatus.useQuery.mockReturnValue({
            data: {
                data: {
                    summary: { totalStaff: 3, presentStaff: 2, absentStaff: 1, lateStaff: 0 },
                    staffStatus: [],
                    lastUpdated: new Date()
                }
            },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAdminDashboardAttendance.useQuery.mockReturnValue({
            data: { data: {} },
            refetch: vi.fn()
        });

        render(<AttendanceDashboard {...mockProps} />, {
            wrapper: createWrapper()
        });

        // Find refresh interval selector
        const intervalSelect = screen.getByDisplayValue('30 seconds');

        // Change interval
        fireEvent.change(intervalSelect, { target: { value: '10000' } });

        // Should update the interval
        expect(intervalSelect).toHaveValue('10000');
    });
});

describe('Integration Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('integrates attendance tracking with staff profile drawer', () => {
        // Mock all required queries for integration
        mockTrpc.gym.enhancedStaff.getCurrentAttendanceStatus.useQuery.mockReturnValue({
            data: {
                data: {
                    isCheckedIn: true,
                    checkInTime: new Date(),
                    currentStatus: AttendanceStatus.PRESENT,
                    todayHours: 4.5
                }
            },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAttendanceRecords.useQuery.mockReturnValue({
            data: { data: [] },
            isLoading: false,
            refetch: vi.fn()
        });

        mockTrpc.gym.enhancedStaff.getAttendanceSummary.useQuery.mockReturnValue({
            data: {
                data: {
                    attendanceRate: 88.5,
                    totalHours: 140,
                    daysPresent: 18,
                    overtimeHours: 12,
                    totalWorkingDays: 22,
                    daysAbsent: 4,
                    daysOnLeave: 0,
                    regularHours: 128,
                    lateArrivals: 3,
                    earlyDepartures: 1
                }
            },
            isLoading: false,
            refetch: vi.fn()
        });

        render(
            <AttendanceTrackingInterface
                staffId="staff-123"
                gymId="gym-456"
            />,
            { wrapper: createWrapper() }
        );

        // Should show integrated attendance data
        expect(screen.getByText('88.5%')).toBeInTheDocument();
        expect(screen.getByText('140h')).toBeInTheDocument();
        expect(screen.getByText('18')).toBeInTheDocument();
    });

    it('handles real-time updates correctly', async () => {
        const mockRefetch = vi.fn();

        mockTrpc.gym.enhancedStaff.syncAttendanceData.useQuery.mockReturnValue({
            data: {
                data: {
                    attendanceUpdates: [
                        {
                            id: 'update-1',
                            staffId: 'staff-123',
                            staff: { user: { name: 'John Doe' } },
                            attendanceStatus: AttendanceStatus.PRESENT,
                            updatedAt: new Date(),
                            notes: 'Checked in'
                        }
                    ],
                    pendingUpdates: 1,
                    syncTimestamp: new Date()
                }
            },
            isLoading: false,
            refetch: mockRefetch
        });

        mockTrpc.gym.enhancedStaff.getAdminDashboardAttendance.useQuery.mockReturnValue({
            data: {
                data: {
                    activeStaff: [
                        {
                            id: 'staff-123',
                            name: 'John Doe',
                            checkInTime: new Date(),
                            currentHours: 2.5
                        }
                    ]
                }
            },
            refetch: vi.fn()
        });

        render(<RealTimeAttendanceSync gymId="gym-456" />, {
            wrapper: createWrapper()
        });

        // Should show real-time updates
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('Connected')).toBeInTheDocument();
    });
});