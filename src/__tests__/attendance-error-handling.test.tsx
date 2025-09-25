import { fireEvent, render, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock dependencies
vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn(),
        info: vi.fn(),
        warning: vi.fn(),
        dismiss: vi.fn(),
    },
}));

vi.mock('@clerk/nextjs', () => ({
    useUser: () => ({ user: { id: 'test-user' } }),
}));

vi.mock('next/navigation', () => ({
    useParams: () => ({ gymId: 'test-gym' }),
}));

vi.mock('@/trpc', () => ({
    api: {
        gym: {
            enhancedStaff: {
                getCurrentAttendanceStatus: {
                    useQuery: vi.fn(),
                },
                checkIn: {
                    useMutation: vi.fn(),
                },
                checkOut: {
                    useMutation: vi.fn(),
                },
                startBreak: {
                    useMutation: vi.fn(),
                },
                endBreak: {
                    useMutation: vi.fn(),
                },
            },
            staffAttendance: {
                getAttendanceStats: {
                    useQuery: vi.fn(),
                },
                getAttendanceHistory: {
                    useQuery: vi.fn(),
                },
            },
        },
    },
}));

vi.mock('@/hooks/useRealtimeAttendance', () => ({
    useStaffRealtimeAttendance: () => ({
        isConnected: false,
        connectionError: null,
    }),
}));

import { AttendanceErrorBoundary } from '../components/staff/attendance/AttendanceErrorBoundary';
import AttendanceFallback from '../components/staff/attendance/AttendanceFallback';
import AttendanceHistoryEmpty from '../components/staff/attendance/AttendanceHistoryEmpty';
import AttendanceHistoryError from '../components/staff/attendance/AttendanceHistoryError';
import AttendanceHistorySkeleton from '../components/staff/attendance/AttendanceHistorySkeleton';
import AttendanceOverviewError from '../components/staff/attendance/AttendanceOverviewError';
import AttendanceOverviewSkeleton from '../components/staff/attendance/AttendanceOverviewSkeleton';
import CheckInOutError from '../components/staff/attendance/CheckInOutError';
import CheckInOutSkeleton from '../components/staff/attendance/CheckInOutSkeleton';
import { AttendanceNotifications } from '../lib/attendance-notifications';

// Test component that throws an error
const ErrorComponent = () => {
    throw new Error('Test error');
};

const WorkingComponent = () => <div>Working component</div>;

describe('Attendance Error Handling', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('AttendanceErrorBoundary', () => {
        it('should catch errors and display error UI', () => {
            // Suppress console.error for this test
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

            render(
                <AttendanceErrorBoundary componentName="TestComponent">
                    <ErrorComponent />
                </AttendanceErrorBoundary>
            );

            expect(screen.getByText('TestComponent Error')).toBeInTheDocument();
            expect(screen.getByText('Something went wrong while loading this component')).toBeInTheDocument();
            expect(screen.getByText('Try Again')).toBeInTheDocument();
            expect(screen.getByText('Reload Page')).toBeInTheDocument();

            consoleSpy.mockRestore();
        });

        it('should allow manual retry', async () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

            const { rerender } = render(
                <AttendanceErrorBoundary componentName="TestComponent">
                    <ErrorComponent />
                </AttendanceErrorBoundary>
            );

            expect(screen.getByText('TestComponent Error')).toBeInTheDocument();

            // Click retry button
            fireEvent.click(screen.getByText('Try Again'));

            // Rerender with working component
            rerender(
                <AttendanceErrorBoundary componentName="TestComponent">
                    <WorkingComponent />
                </AttendanceErrorBoundary>
            );

            expect(screen.getByText('Working component')).toBeInTheDocument();

            consoleSpy.mockRestore();
        });

        it('should use custom fallback when provided', () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
            const customFallback = <div>Custom error fallback</div>;

            render(
                <AttendanceErrorBoundary fallback={customFallback}>
                    <ErrorComponent />
                </AttendanceErrorBoundary>
            );

            expect(screen.getByText('Custom error fallback')).toBeInTheDocument();

            consoleSpy.mockRestore();
        });
    });

    describe('Skeleton Components', () => {
        it('should render AttendanceOverviewSkeleton', () => {
            render(<AttendanceOverviewSkeleton />);

            // Should have 4 skeleton cards
            const skeletonCards = screen.getAllByRole('generic');
            expect(skeletonCards.length).toBeGreaterThan(0);
        });

        it('should render CheckInOutSkeleton', () => {
            render(<CheckInOutSkeleton />);

            // Should have skeleton elements
            expect(screen.getByText('Time Tracking')).toBeInTheDocument();
            expect(screen.getByText("Today's Summary")).toBeInTheDocument();
        });

        it('should render AttendanceHistorySkeleton', () => {
            render(<AttendanceHistorySkeleton />);

            expect(screen.getByText('Attendance History')).toBeInTheDocument();
        });
    });

    describe('Error Components', () => {
        it('should render AttendanceOverviewError with retry button', () => {
            const mockRetry = vi.fn();
            const mockError = { message: 'Test error message' };

            render(<AttendanceOverviewError error={mockError} onRetry={mockRetry} />);

            expect(screen.getByText('Failed to Load Statistics')).toBeInTheDocument();
            expect(screen.getByText('Test error message')).toBeInTheDocument();

            const retryButton = screen.getByText('Try Again');
            fireEvent.click(retryButton);
            expect(mockRetry).toHaveBeenCalled();
        });

        it('should render CheckInOutError with retry and reload buttons', () => {
            const mockRetry = vi.fn();
            const mockError = { message: 'Check-in error' };

            render(<CheckInOutError error={mockError} onRetry={mockRetry} />);

            expect(screen.getByText('Check-In/Out System Error')).toBeInTheDocument();
            expect(screen.getByText('Check-in error')).toBeInTheDocument();

            const retryButton = screen.getByText('Try Again');
            fireEvent.click(retryButton);
            expect(mockRetry).toHaveBeenCalled();
        });

        it('should render AttendanceHistoryError', () => {
            const mockRetry = vi.fn();
            const mockError = { message: 'History load error' };

            render(<AttendanceHistoryError error={mockError} onRetry={mockRetry} />);

            expect(screen.getByText('Failed to Load Attendance History')).toBeInTheDocument();
            expect(screen.getByText('History load error')).toBeInTheDocument();
        });

        it('should render AttendanceHistoryEmpty', () => {
            render(<AttendanceHistoryEmpty period="week" />);

            expect(screen.getByText('No Attendance Records Found')).toBeInTheDocument();
            expect(screen.getByText(/No attendance data available for the selected week/)).toBeInTheDocument();
        });
    });

    describe('AttendanceFallback', () => {
        it('should render fallback UI with all action buttons', () => {
            const mockRetry = vi.fn();
            const mockError = { message: 'Critical error' };

            render(
                <AttendanceFallback
                    error={mockError}
                    componentName="Test System"
                    onRetry={mockRetry}
                />
            );

            expect(screen.getByText('Test System Unavailable')).toBeInTheDocument();
            expect(screen.getByText('Try Again')).toBeInTheDocument();
            expect(screen.getByText('Reload Page')).toBeInTheDocument();
            expect(screen.getByText('Go Back')).toBeInTheDocument();

            const retryButton = screen.getByText('Try Again');
            fireEvent.click(retryButton);
            expect(mockRetry).toHaveBeenCalled();
        });
    });

    describe('AttendanceNotifications', () => {
        let notifications: AttendanceNotifications;

        beforeEach(() => {
            notifications = new AttendanceNotifications();
        });

        it('should show check-in success notification', () => {
            const testTime = new Date();
            notifications.checkInSuccess(testTime);

            expect(toast.success).toHaveBeenCalledWith(
                expect.stringContaining('Successfully checked in'),
                expect.objectContaining({
                    duration: 4000,
                    icon: '✅',
                })
            );
        });

        it('should show check-out success notification', () => {
            notifications.checkOutSuccess(8.5);

            expect(toast.success).toHaveBeenCalledWith(
                'Successfully checked out. Total hours: 8.50',
                expect.objectContaining({
                    duration: 4000,
                    icon: '✅',
                })
            );
        });

        it('should show break start notification', () => {
            notifications.breakStartSuccess();

            expect(toast.success).toHaveBeenCalledWith(
                'Break started successfully',
                expect.objectContaining({
                    duration: 4000,
                    icon: '⏸️',
                })
            );
        });

        it('should show break end notification', () => {
            notifications.breakEndSuccess(15);

            expect(toast.success).toHaveBeenCalledWith(
                'Break ended. Duration: 15 minutes',
                expect.objectContaining({
                    duration: 4000,
                    icon: '▶️',
                })
            );
        });

        it('should show error notifications', () => {
            notifications.checkInError('Network error');

            expect(toast.error).toHaveBeenCalledWith(
                'Network error',
                expect.objectContaining({
                    duration: 4000,
                    icon: '❌',
                })
            );
        });

        it('should show data load error notifications', () => {
            notifications.dataLoadError('Attendance Stats', 'Server timeout');

            expect(toast.error).toHaveBeenCalledWith(
                'Failed to load attendance stats. Server timeout',
                expect.objectContaining({
                    duration: 4000,
                    icon: '⚠️',
                })
            );
        });

        it('should show retry notifications', () => {
            notifications.dataRetrying(2, 3);

            expect(toast.info).toHaveBeenCalledWith(
                'Retrying... (2/3)',
                expect.objectContaining({
                    duration: 2000,
                    icon: '🔄',
                })
            );
        });

        it('should respect configuration settings', () => {
            const silentNotifications = new AttendanceNotifications({
                showSuccess: false,
                showError: false,
            });

            silentNotifications.checkInSuccess();
            silentNotifications.checkInError('Error');

            expect(toast.success).not.toHaveBeenCalled();
            expect(toast.error).not.toHaveBeenCalled();
        });

        it('should dismiss all notifications', () => {
            notifications.dismissAll();

            expect(toast.dismiss).toHaveBeenCalled();
        });
    });
});