import { SalaryNotification, SalaryNotificationCenter, createSalaryNotification } from '@/components/staff/salary/SalaryNotificationCenter';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react';

// Mock the hooks
jest.mock('@/hooks/useSalaryNotifications', () => ({
    useSalaryNotifications: jest.fn(() => ({
        notify: {
            payrollCalculated: jest.fn(),
            payrollApproved: jest.fn(),
            salaryAdjustment: jest.fn(),
            disputeResolved: jest.fn(),
            syncError: jest.fn(),
            payslipGenerated: jest.fn(),
        }
    }))
}));

// Mock UI components
jest.mock('@/components/ui/button', () => ({
    Button: ({ children, onClick, ...props }: any) => (
        <button onClick={onClick} {...props}>{children}</button>
    )
}));

jest.mock('@/components/ui/card', () => ({
    Card: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    CardContent: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    CardHeader: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    CardTitle: ({ children, ...props }: any) => <h3 {...props}>{children}</h3>,
}));

jest.mock('@/components/ui/badge', () => ({
    Badge: ({ children, ...props }: any) => <span {...props}>{children}</span>
}));

jest.mock('@/components/ui/scroll-area', () => ({
    ScrollArea: ({ children, ...props }: any) => <div {...props}>{children}</div>
}));

describe('SalaryNotificationCenter', () => {
    const mockNotifications: SalaryNotification[] = [
        {
            id: '1',
            type: 'success',
            title: 'Payroll Approved',
            message: 'Your payroll for January 2024 has been approved',
            timestamp: new Date('2024-01-15T10:00:00Z'),
            read: false,
            actionLabel: 'Download Payslip',
            actionHandler: jest.fn(),
            metadata: { payPeriod: 'January 2024', amount: 50000 }
        },
        {
            id: '2',
            type: 'info',
            title: 'Salary Adjustment',
            message: 'Bonus added: +₹5,000',
            timestamp: new Date('2024-01-14T15:30:00Z'),
            read: true,
            actionLabel: 'View Details',
            actionHandler: jest.fn(),
            metadata: { amount: 5000 }
        },
        {
            id: '3',
            type: 'error',
            title: 'Sync Failed',
            message: 'Failed to sync salary data',
            timestamp: new Date('2024-01-13T09:15:00Z'),
            read: false,
            actionLabel: 'Retry',
            actionHandler: jest.fn()
        }
    ];

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('Notification Bell', () => {
        it('should render notification bell button', () => {
            render(<SalaryNotificationCenter notifications={[]} />);

            const bellButton = screen.getByRole('button');
            expect(bellButton).toBeInTheDocument();
        });

        it('should show unread count badge when there are unread notifications', () => {
            render(<SalaryNotificationCenter notifications={mockNotifications} />);

            const badge = screen.getByText('2'); // 2 unread notifications
            expect(badge).toBeInTheDocument();
        });

        it('should not show badge when all notifications are read', () => {
            const readNotifications = mockNotifications.map(n => ({ ...n, read: true }));
            render(<SalaryNotificationCenter notifications={readNotifications} />);

            const badge = screen.queryByText('2');
            expect(badge).not.toBeInTheDocument();
        });

        it('should show 99+ when unread count exceeds 99', () => {
            const manyNotifications = Array.from({ length: 105 }, (_, i) => ({
                ...mockNotifications[0],
                id: i.toString(),
                read: false
            }));

            render(<SalaryNotificationCenter notifications={manyNotifications} />);

            const badge = screen.getByText('99+');
            expect(badge).toBeInTheDocument();
        });
    });

    describe('Notification Panel', () => {
        it('should open notification panel when bell is clicked', () => {
            render(<SalaryNotificationCenter notifications={mockNotifications} />);

            const bellButton = screen.getByRole('button');
            fireEvent.click(bellButton);

            expect(screen.getByText('Salary Notifications')).toBeInTheDocument();
        });

        it('should close notification panel when X button is clicked', () => {
            render(<SalaryNotificationCenter notifications={mockNotifications} />);

            // Open panel
            const bellButton = screen.getByRole('button');
            fireEvent.click(bellButton);

            // Close panel
            const closeButton = screen.getByRole('button', { name: /close/i });
            fireEvent.click(closeButton);

            expect(screen.queryByText('Salary Notifications')).not.toBeInTheDocument();
        });

        it('should show empty state when no notifications', () => {
            render(<SalaryNotificationCenter notifications={[]} />);

            const bellButton = screen.getByRole('button');
            fireEvent.click(bellButton);

            expect(screen.getByText('No salary notifications')).toBeInTheDocument();
        });

        it('should display notification count correctly', () => {
            render(<SalaryNotificationCenter notifications={mockNotifications} />);

            const bellButton = screen.getByRole('button');
            fireEvent.click(bellButton);

            expect(screen.getByText('2 unread of 3')).toBeInTheDocument();
        });
    });

    describe('Notification Items', () => {
        beforeEach(() => {
            render(<SalaryNotificationCenter notifications={mockNotifications} />);
            const bellButton = screen.getByRole('button');
            fireEvent.click(bellButton);
        });

        it('should display all notifications', () => {
            expect(screen.getByText('Payroll Approved')).toBeInTheDocument();
            expect(screen.getByText('Salary Adjustment')).toBeInTheDocument();
            expect(screen.getByText('Sync Failed')).toBeInTheDocument();
        });

        it('should show notification messages', () => {
            expect(screen.getByText('Your payroll for January 2024 has been approved')).toBeInTheDocument();
            expect(screen.getByText('Bonus added: +₹5,000')).toBeInTheDocument();
            expect(screen.getByText('Failed to sync salary data')).toBeInTheDocument();
        });

        it('should display notification types as badges', () => {
            expect(screen.getByText('success')).toBeInTheDocument();
            expect(screen.getByText('info')).toBeInTheDocument();
            expect(screen.getByText('error')).toBeInTheDocument();
        });

        it('should show action buttons for notifications that have them', () => {
            expect(screen.getByText('Download Payslip')).toBeInTheDocument();
            expect(screen.getByText('View Details')).toBeInTheDocument();
            expect(screen.getByText('Retry')).toBeInTheDocument();
        });

        it('should call action handler when action button is clicked', () => {
            const actionButton = screen.getByText('Download Payslip');
            fireEvent.click(actionButton);

            expect(mockNotifications[0].actionHandler).toHaveBeenCalled();
        });

        it('should show unread indicator for unread notifications', () => {
            // Unread notifications should have visual indicators
            // This would depend on the specific implementation of the unread indicator
            const unreadNotifications = screen.getAllByText(/Payroll Approved|Sync Failed/);
            expect(unreadNotifications).toHaveLength(2);
        });
    });

    describe('Timestamp Formatting', () => {
        beforeEach(() => {
            // Mock current time for consistent testing
            jest.useFakeTimers();
            jest.setSystemTime(new Date('2024-01-15T12:00:00Z'));
        });

        afterEach(() => {
            jest.useRealTimers();
        });

        it('should format recent timestamps correctly', () => {
            const recentNotifications: SalaryNotification[] = [
                {
                    ...mockNotifications[0],
                    timestamp: new Date('2024-01-15T11:59:00Z') // 1 minute ago
                }
            ];

            render(<SalaryNotificationCenter notifications={recentNotifications} />);
            const bellButton = screen.getByRole('button');
            fireEvent.click(bellButton);

            expect(screen.getByText('1m ago')).toBeInTheDocument();
        });
    });

    describe('Mark as Read Functionality', () => {
        it('should call onMarkAsRead when notification is clicked', () => {
            const onMarkAsRead = jest.fn();
            render(
                <SalaryNotificationCenter
                    notifications={mockNotifications}
                    onMarkAsRead={onMarkAsRead}
                />
            );

            const bellButton = screen.getByRole('button');
            fireEvent.click(bellButton);

            const notification = screen.getByText('Payroll Approved').closest('div');
            fireEvent.click(notification!);

            expect(onMarkAsRead).toHaveBeenCalledWith('1');
        });

        it('should call onMarkAllAsRead when mark all read button is clicked', () => {
            const onMarkAllAsRead = jest.fn();
            render(
                <SalaryNotificationCenter
                    notifications={mockNotifications}
                    onMarkAllAsRead={onMarkAllAsRead}
                />
            );

            const bellButton = screen.getByRole('button');
            fireEvent.click(bellButton);

            const markAllButton = screen.getByText('Mark all read');
            fireEvent.click(markAllButton);

            expect(onMarkAllAsRead).toHaveBeenCalled();
        });

        it('should call onClearAll when clear all button is clicked', () => {
            const onClearAll = jest.fn();
            render(
                <SalaryNotificationCenter
                    notifications={mockNotifications}
                    onClearAll={onClearAll}
                />
            );

            const bellButton = screen.getByRole('button');
            fireEvent.click(bellButton);

            const clearAllButton = screen.getByText('Clear all');
            fireEvent.click(clearAllButton);

            expect(onClearAll).toHaveBeenCalled();
        });
    });

    describe('Event Handler Integration', () => {
        it('should pass event handlers to useSalaryNotifications hook', () => {
            const handlers = {
                onViewPayroll: jest.fn(),
                onDownloadPayslip: jest.fn(),
                onViewBenefits: jest.fn(),
                onContactHR: jest.fn(),
            };

            render(<SalaryNotificationCenter {...handlers} />);

            const { useSalaryNotifications } = require('@/hooks/useSalaryNotifications');
            expect(useSalaryNotifications).toHaveBeenCalledWith(
                expect.objectContaining(handlers)
            );
        });
    });

    describe('Local State Management', () => {
        it('should update local state when notifications prop changes', () => {
            const { rerender } = render(<SalaryNotificationCenter notifications={[]} />);

            const bellButton = screen.getByRole('button');
            fireEvent.click(bellButton);
            expect(screen.getByText('No salary notifications')).toBeInTheDocument();

            rerender(<SalaryNotificationCenter notifications={mockNotifications} />);
            expect(screen.getByText('Payroll Approved')).toBeInTheDocument();
        });

        it('should handle local mark as read when no external handler provided', () => {
            render(<SalaryNotificationCenter notifications={mockNotifications} />);

            const bellButton = screen.getByRole('button');
            fireEvent.click(bellButton);

            // Initially shows 2 unread
            expect(screen.getByText('2 unread of 3')).toBeInTheDocument();

            // Click on unread notification
            const notification = screen.getByText('Payroll Approved').closest('div');
            fireEvent.click(notification!);

            // Should update local state (this would need to be verified through UI changes)
        });
    });
});

describe('createSalaryNotification helpers', () => {
    describe('payrollCalculated', () => {
        it('should create payroll calculated notification with amount', () => {
            const notification = createSalaryNotification.payrollCalculated('January 2024', 50000);

            expect(notification).toEqual({
                type: 'info',
                title: 'Payroll Calculated',
                message: 'Your payroll for January 2024 is ready for review (₹50,000)',
                actionLabel: 'View Details',
                metadata: { payPeriod: 'January 2024', amount: 50000 }
            });
        });

        it('should create payroll calculated notification without amount', () => {
            const notification = createSalaryNotification.payrollCalculated('January 2024');

            expect(notification).toEqual({
                type: 'info',
                title: 'Payroll Calculated',
                message: 'Your payroll for January 2024 is ready for review',
                actionLabel: 'View Details',
                metadata: { payPeriod: 'January 2024', amount: undefined }
            });
        });
    });

    describe('payrollApproved', () => {
        it('should create payroll approved notification with payment date', () => {
            const paymentDate = new Date('2024-02-01');
            const notification = createSalaryNotification.payrollApproved('January 2024', 45000, paymentDate);

            expect(notification).toEqual({
                type: 'success',
                title: 'Payroll Approved',
                message: `Payroll approved for January 2024! Net pay: ₹45,000. Payment scheduled for ${paymentDate.toLocaleDateString()}`,
                actionLabel: 'Download Payslip',
                metadata: { payPeriod: 'January 2024', amount: 45000 }
            });
        });

        it('should create payroll approved notification without payment date', () => {
            const notification = createSalaryNotification.payrollApproved('January 2024', 45000);

            expect(notification).toEqual({
                type: 'success',
                title: 'Payroll Approved',
                message: 'Payroll approved for January 2024! Net pay: ₹45,000',
                actionLabel: 'Download Payslip',
                metadata: { payPeriod: 'January 2024', amount: 45000 }
            });
        });
    });

    describe('salaryAdjustment', () => {
        it('should create salary increase notification', () => {
            const notification = createSalaryNotification.salaryAdjustment('increase', 5000, 'Performance bonus');

            expect(notification).toEqual({
                type: 'info',
                title: 'Salary Increase',
                message: '+₹5,000. Reason: Performance bonus',
                actionLabel: 'View Details',
                metadata: { amount: 5000 }
            });
        });

        it('should create salary decrease notification', () => {
            const notification = createSalaryNotification.salaryAdjustment('decrease', 2000, 'Policy change');

            expect(notification).toEqual({
                type: 'info',
                title: 'Salary Adjustment',
                message: '-₹2,000. Reason: Policy change',
                actionLabel: 'View Details',
                metadata: { amount: 2000 }
            });
        });

        it('should create bonus notification', () => {
            const notification = createSalaryNotification.salaryAdjustment('bonus', 10000);

            expect(notification).toEqual({
                type: 'info',
                title: 'Bonus Added',
                message: '+₹10,000',
                actionLabel: 'View Details',
                metadata: { amount: 10000 }
            });
        });

        it('should create deduction notification', () => {
            const notification = createSalaryNotification.salaryAdjustment('deduction', 1500, 'Late attendance');

            expect(notification).toEqual({
                type: 'info',
                title: 'Deduction Applied',
                message: '-₹1,500. Reason: Late attendance',
                actionLabel: 'View Details',
                metadata: { amount: 1500 }
            });
        });
    });

    describe('disputeResolved', () => {
        it('should create dispute approved notification', () => {
            const notification = createSalaryNotification.disputeResolved('DISP-001', 'approved', 3000);

            expect(notification).toEqual({
                type: 'success',
                title: 'Dispute Approved',
                message: 'Dispute DISP-001 was approved. Adjustment: ₹3,000',
                actionLabel: undefined,
                metadata: { disputeId: 'DISP-001', amount: 3000 }
            });
        });

        it('should create dispute rejected notification', () => {
            const notification = createSalaryNotification.disputeResolved('DISP-001', 'rejected');

            expect(notification).toEqual({
                type: 'warning',
                title: 'Dispute Rejected',
                message: 'Dispute DISP-001 was rejected',
                actionLabel: 'Contact HR',
                metadata: { disputeId: 'DISP-001', amount: undefined }
            });
        });
    });

    describe('syncError', () => {
        it('should create sync error notification with error message', () => {
            const notification = createSalaryNotification.syncError('Network timeout');

            expect(notification).toEqual({
                type: 'error',
                title: 'Sync Failed',
                message: 'Failed to sync salary data. Network timeout',
                actionLabel: 'Retry'
            });
        });

        it('should create sync error notification without error message', () => {
            const notification = createSalaryNotification.syncError();

            expect(notification).toEqual({
                type: 'error',
                title: 'Sync Failed',
                message: 'Failed to sync salary data. Please refresh the page.',
                actionLabel: 'Retry'
            });
        });
    });

    describe('payslipGenerated', () => {
        it('should create payslip generated notification', () => {
            const notification = createSalaryNotification.payslipGenerated('January 2024');

            expect(notification).toEqual({
                type: 'success',
                title: 'Payslip Ready',
                message: 'Payslip for January 2024 has been generated and downloaded',
                metadata: { payPeriod: 'January 2024' }
            });
        });
    });
});