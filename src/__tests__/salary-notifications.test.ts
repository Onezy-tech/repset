import { SalaryNotifications } from '@/lib/salary-notifications';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { toast } from 'sonner';

// Mock sonner toast
jest.mock('sonner', () => ({
    toast: {
        success: jest.fn(),
        error: jest.fn(),
        info: jest.fn(),
        warning: jest.fn(),
        dismiss: jest.fn(),
    },
}));

// Mock window.dispatchEvent
const mockDispatchEvent = jest.fn();
Object.defineProperty(window, 'dispatchEvent', {
    value: mockDispatchEvent,
    writable: true,
});

describe('SalaryNotifications', () => {
    let notifications: SalaryNotifications;
    const mockToast = toast as jest.Mocked<typeof toast>;

    beforeEach(() => {
        notifications = new SalaryNotifications();
        jest.clearAllMocks();
        mockDispatchEvent.mockClear();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('Payroll Calculation Notifications (Requirement 7.1)', () => {
        it('should show payroll calculated notification with amount', () => {
            const payPeriod = 'January 2024';
            const amount = 50000;

            notifications.payrollCalculated(payPeriod, amount);

            expect(mockToast.info).toHaveBeenCalledWith(
                `Your payroll for ${payPeriod} is ready for review (₹${amount.toLocaleString()})`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '📊',
                    action: expect.objectContaining({
                        label: 'View Details'
                    })
                })
            );
        });

        it('should show payroll calculated notification without amount', () => {
            const payPeriod = 'January 2024';

            notifications.payrollCalculated(payPeriod);

            expect(mockToast.info).toHaveBeenCalledWith(
                `Your payroll for ${payPeriod} is ready for review`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '📊'
                })
            );
        });

        it('should dispatch custom event when view details is clicked', () => {
            const payPeriod = 'January 2024';
            notifications.payrollCalculated(payPeriod);

            // Get the action handler and call it
            const call = mockToast.info.mock.calls[0];
            const options = call[1] as any;
            options.action.onClick();

            expect(mockDispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'salary:viewPayroll',
                    detail: { payPeriod }
                })
            );
        });
    });

    describe('Payroll Approval Notifications (Requirement 7.2)', () => {
        it('should show payroll approved notification with payment date', () => {
            const payPeriod = 'January 2024';
            const netAmount = 45000;
            const paymentDate = new Date('2024-02-01');

            notifications.payrollApproved(payPeriod, netAmount, paymentDate);

            expect(mockToast.success).toHaveBeenCalledWith(
                `Payroll approved for ${payPeriod}! Net pay: ₹${netAmount.toLocaleString()}. Payment scheduled for ${paymentDate.toLocaleDateString()}.`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '✅',
                    action: expect.objectContaining({
                        label: 'Download Payslip'
                    })
                })
            );
        });

        it('should show payroll approved notification without payment date', () => {
            const payPeriod = 'January 2024';
            const netAmount = 45000;

            notifications.payrollApproved(payPeriod, netAmount);

            expect(mockToast.success).toHaveBeenCalledWith(
                `Payroll approved for ${payPeriod}! Net pay: ₹${netAmount.toLocaleString()}.`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '✅'
                })
            );
        });

        it('should show payment processing notification', () => {
            const payPeriod = 'January 2024';

            notifications.payrollProcessing(payPeriod);

            expect(mockToast.info).toHaveBeenCalledWith(
                `Payment processing for ${payPeriod}. You will be notified once completed.`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '⏳'
                })
            );
        });

        it('should show payment completed notification', () => {
            const payPeriod = 'January 2024';
            const amount = 45000;

            notifications.paymentCompleted(payPeriod, amount);

            expect(mockToast.success).toHaveBeenCalledWith(
                `Payment completed! ₹${amount.toLocaleString()} for ${payPeriod} has been processed.`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '💰'
                })
            );
        });
    });

    describe('Salary Adjustment Notifications (Requirement 7.3)', () => {
        it('should show salary increase notification', () => {
            const amount = 5000;
            const reason = 'Performance bonus';

            notifications.salaryAdjustment('increase', amount, reason);

            expect(mockToast.info).toHaveBeenCalledWith(
                `Salary increase: +₹${amount.toLocaleString()}. Reason: ${reason}`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '📈'
                })
            );
        });

        it('should show salary decrease notification', () => {
            const amount = 2000;
            const reason = 'Policy adjustment';

            notifications.salaryAdjustment('decrease', amount, reason);

            expect(mockToast.info).toHaveBeenCalledWith(
                `Salary adjustment: -₹${amount.toLocaleString()}. Reason: ${reason}`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '📉'
                })
            );
        });

        it('should show bonus notification', () => {
            const amount = 10000;

            notifications.salaryAdjustment('bonus', amount);

            expect(mockToast.info).toHaveBeenCalledWith(
                `Bonus added: +₹${amount.toLocaleString()}.`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '🎉'
                })
            );
        });

        it('should show deduction notification', () => {
            const amount = 1500;
            const reason = 'Late attendance';

            notifications.salaryAdjustment('deduction', amount, reason);

            expect(mockToast.info).toHaveBeenCalledWith(
                `Deduction applied: -₹${amount.toLocaleString()}. Reason: ${reason}`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '📋'
                })
            );
        });

        it('should show benefits updated notification', () => {
            const changes = ['Health insurance updated', 'Leave policy changed'];

            notifications.benefitsUpdated(changes);

            expect(mockToast.info).toHaveBeenCalledWith(
                `Employment benefits updated: ${changes.length} benefit changes`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '🏥'
                })
            );
        });

        it('should show single benefit change notification', () => {
            const changes = ['Health insurance updated'];

            notifications.benefitsUpdated(changes);

            expect(mockToast.info).toHaveBeenCalledWith(
                `Employment benefits updated: ${changes[0]}`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '🏥'
                })
            );
        });
    });

    describe('Payroll Dispute Notifications (Requirement 7.4)', () => {
        it('should show dispute submitted notification', () => {
            const disputeId = 'DISP-001';

            notifications.disputeSubmitted(disputeId);

            expect(mockToast.info).toHaveBeenCalledWith(
                `Payroll dispute submitted (ID: ${disputeId}). We will review and respond within 2 business days.`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '📝'
                })
            );
        });

        it('should show dispute approved notification', () => {
            const disputeId = 'DISP-001';
            const amount = 3000;

            notifications.disputeResolved(disputeId, 'approved', amount);

            expect(mockToast.success).toHaveBeenCalledWith(
                `Dispute ${disputeId} approved. Adjustment: ₹${amount.toLocaleString()}`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '✅'
                })
            );
        });

        it('should show dispute rejected notification', () => {
            const disputeId = 'DISP-001';

            notifications.disputeResolved(disputeId, 'rejected');

            expect(mockToast.warning).toHaveBeenCalledWith(
                `Dispute ${disputeId} was reviewed and rejected.`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '❌',
                    action: expect.objectContaining({
                        label: 'Contact HR'
                    })
                })
            );
        });
    });

    describe('PDF Generation Notifications', () => {
        it('should show payslip generating notification', () => {
            notifications.payslipGenerating();

            expect(mockToast.info).toHaveBeenCalledWith(
                'Generating payslip PDF...',
                expect.objectContaining({
                    duration: 3000,
                    icon: '📄'
                })
            );
        });

        it('should show payslip generated notification', () => {
            const payPeriod = 'January 2024';

            notifications.payslipGenerated(payPeriod);

            expect(mockToast.success).toHaveBeenCalledWith(
                `Payslip for ${payPeriod} downloaded successfully`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '📄'
                })
            );
        });

        it('should show payslip error notification', () => {
            const error = 'Server timeout';

            notifications.payslipError(error);

            expect(mockToast.error).toHaveBeenCalledWith(
                `Failed to generate payslip. ${error}`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '❌',
                    action: expect.objectContaining({
                        label: 'Retry'
                    })
                })
            );
        });
    });

    describe('Data Sync Notifications', () => {
        it('should show sync success notification', () => {
            notifications.syncSuccess();

            expect(mockToast.success).toHaveBeenCalledWith(
                'Salary data synchronized successfully',
                expect.objectContaining({
                    duration: 3000,
                    icon: '🔄'
                })
            );
        });

        it('should show sync error notification', () => {
            const error = 'Network timeout';

            notifications.syncError(error);

            expect(mockToast.error).toHaveBeenCalledWith(
                `Failed to sync salary data. ${error}`,
                expect.objectContaining({
                    duration: 5000,
                    icon: '⚠️',
                    action: expect.objectContaining({
                        label: 'Retry'
                    })
                })
            );
        });
    });

    describe('Connection Notifications', () => {
        it('should show connection established notification', () => {
            notifications.connectionEstablished();

            expect(mockToast.success).toHaveBeenCalledWith(
                'Real-time salary updates connected',
                expect.objectContaining({
                    duration: 3000,
                    icon: '🔗'
                })
            );
        });

        it('should show connection lost notification', () => {
            notifications.connectionLost();

            expect(mockToast.warning).toHaveBeenCalledWith(
                'Real-time connection lost. Salary data may not be up to date.',
                expect.objectContaining({
                    duration: 5000,
                    icon: '⚠️',
                    action: expect.objectContaining({
                        label: 'Refresh'
                    })
                })
            );
        });

        it('should show connection retrying notification', () => {
            notifications.connectionRetrying();

            expect(mockToast.info).toHaveBeenCalledWith(
                'Reconnecting to salary updates...',
                expect.objectContaining({
                    duration: 3000,
                    icon: '🔄'
                })
            );
        });
    });

    describe('Configuration Options', () => {
        it('should respect configuration settings', () => {
            const silentNotifications = new SalaryNotifications({
                showSuccess: false,
                showError: false,
                showInfo: false,
                showWarning: false,
            });

            silentNotifications.payrollCalculated('January 2024');
            silentNotifications.payslipError('Error');
            silentNotifications.syncSuccess();
            silentNotifications.connectionLost();

            expect(mockToast.success).not.toHaveBeenCalled();
            expect(mockToast.error).not.toHaveBeenCalled();
            expect(mockToast.info).not.toHaveBeenCalled();
            expect(mockToast.warning).not.toHaveBeenCalled();
        });

        it('should use custom duration', () => {
            const customNotifications = new SalaryNotifications({
                duration: 10000,
            });

            customNotifications.payrollCalculated('January 2024');

            expect(mockToast.info).toHaveBeenCalledWith(
                expect.any(String),
                expect.objectContaining({
                    duration: 10000
                })
            );
        });
    });

    describe('Batch Operations', () => {
        it('should show multiple notifications', () => {
            const notificationList = [
                { type: 'success' as const, message: 'Success message', icon: '✅' },
                { type: 'error' as const, message: 'Error message', icon: '❌' },
                { type: 'info' as const, message: 'Info message', icon: 'ℹ️' },
                { type: 'warning' as const, message: 'Warning message', icon: '⚠️' },
            ];

            notifications.showMultiple(notificationList);

            expect(mockToast.success).toHaveBeenCalledWith('Success message', expect.objectContaining({ icon: '✅' }));
            expect(mockToast.error).toHaveBeenCalledWith('Error message', expect.objectContaining({ icon: '❌' }));
            expect(mockToast.info).toHaveBeenCalledWith('Info message', expect.objectContaining({ icon: 'ℹ️' }));
            expect(mockToast.warning).toHaveBeenCalledWith('Warning message', expect.objectContaining({ icon: '⚠️' }));
        });

        it('should dismiss all notifications', () => {
            notifications.dismissAll();

            expect(mockToast.dismiss).toHaveBeenCalled();
        });
    });

    describe('Notification Delivery (Requirement 7.5)', () => {
        it('should ensure notification delivery by using toast system', () => {
            notifications.payrollCalculated('January 2024', 50000);

            // Verify that the toast system is called, ensuring delivery
            expect(mockToast.info).toHaveBeenCalledTimes(1);
        });

        it('should provide action buttons for user interaction', () => {
            notifications.payrollCalculated('January 2024');
            notifications.payrollApproved('January 2024', 45000);
            notifications.disputeResolved('DISP-001', 'rejected');

            // Verify that action buttons are provided for user interaction
            const infoCall = mockToast.info.mock.calls[0][1] as any;
            const successCall = mockToast.success.mock.calls[0][1] as any;
            const warningCall = mockToast.warning.mock.calls[0][1] as any;

            expect(infoCall.action).toBeDefined();
            expect(successCall.action).toBeDefined();
            expect(warningCall.action).toBeDefined();
        });

        it('should dispatch custom events for component integration', () => {
            notifications.payrollCalculated('January 2024');

            // Trigger the action
            const call = mockToast.info.mock.calls[0];
            const options = call[1] as any;
            options.action.onClick();

            // Verify custom event is dispatched for component integration
            expect(mockDispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'salary:viewPayroll'
                })
            );
        });
    });
});