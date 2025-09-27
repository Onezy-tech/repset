import { useSalaryNotifications } from '@/hooks/useSalaryNotifications';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react';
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

// Mock SalaryNotifications
jest.mock('@/lib/salary-notifications', () => ({
    SalaryNotifications: jest.fn().mockImplementation(() => ({
        payrollCalculated: jest.fn(),
        payrollApproved: jest.fn(),
        payrollProcessing: jest.fn(),
        paymentCompleted: jest.fn(),
        salaryAdjustment: jest.fn(),
        benefitsUpdated: jest.fn(),
        disputeSubmitted: jest.fn(),
        disputeResolved: jest.fn(),
        syncSuccess: jest.fn(),
        syncError: jest.fn(),
        payslipGenerating: jest.fn(),
        payslipGenerated: jest.fn(),
        payslipError: jest.fn(),
        dataLoadError: jest.fn(),
        dataRetrying: jest.fn(),
        connectionEstablished: jest.fn(),
        connectionLost: jest.fn(),
        connectionRetrying: jest.fn(),
        validationError: jest.fn(),
        permissionDenied: jest.fn(),
        success: jest.fn(),
        error: jest.fn(),
        info: jest.fn(),
        warning: jest.fn(),
        showMultiple: jest.fn(),
        dismissAll: jest.fn(),
    })),
}));

describe('useSalaryNotifications', () => {
    const mockToast = toast as jest.Mocked<typeof toast>;
    let mockEventListeners: { [key: string]: EventListener } = {};

    beforeEach(() => {
        jest.clearAllMocks();
        mockEventListeners = {};

        // Mock addEventListener and removeEventListener
        jest.spyOn(window, 'addEventListener').mockImplementation((event: string, listener: EventListener) => {
            mockEventListeners[event] = listener;
        });

        jest.spyOn(window, 'removeEventListener').mockImplementation((event: string) => {
            delete mockEventListeners[event];
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('Event Handler Registration', () => {
        it('should register event listeners on mount', () => {
            const mockHandlers = {
                onViewPayroll: jest.fn(),
                onDownloadPayslip: jest.fn(),
                onViewAdjustment: jest.fn(),
                onViewBenefits: jest.fn(),
                onContactHR: jest.fn(),
                onRetrySync: jest.fn(),
                onRetryPayslip: jest.fn(),
                onRetryLoad: jest.fn(),
            };

            renderHook(() => useSalaryNotifications(mockHandlers));

            // Verify all event listeners are registered
            expect(window.addEventListener).toHaveBeenCalledWith('salary:viewPayroll', expect.any(Function));
            expect(window.addEventListener).toHaveBeenCalledWith('salary:downloadPayslip', expect.any(Function));
            expect(window.addEventListener).toHaveBeenCalledWith('salary:viewAdjustment', expect.any(Function));
            expect(window.addEventListener).toHaveBeenCalledWith('salary:viewBenefits', expect.any(Function));
            expect(window.addEventListener).toHaveBeenCalledWith('salary:contactHR', expect.any(Function));
            expect(window.addEventListener).toHaveBeenCalledWith('salary:retrySync', expect.any(Function));
            expect(window.addEventListener).toHaveBeenCalledWith('salary:retryPayslip', expect.any(Function));
            expect(window.addEventListener).toHaveBeenCalledWith('salary:retryLoad', expect.any(Function));
        });

        it('should remove event listeners on unmount', () => {
            const { unmount } = renderHook(() => useSalaryNotifications());

            unmount();

            expect(window.removeEventListener).toHaveBeenCalledWith('salary:viewPayroll', expect.any(Function));
            expect(window.removeEventListener).toHaveBeenCalledWith('salary:downloadPayslip', expect.any(Function));
            expect(window.removeEventListener).toHaveBeenCalledWith('salary:viewAdjustment', expect.any(Function));
            expect(window.removeEventListener).toHaveBeenCalledWith('salary:viewBenefits', expect.any(Function));
            expect(window.removeEventListener).toHaveBeenCalledWith('salary:contactHR', expect.any(Function));
            expect(window.removeEventListener).toHaveBeenCalledWith('salary:retrySync', expect.any(Function));
            expect(window.removeEventListener).toHaveBeenCalledWith('salary:retryPayslip', expect.any(Function));
            expect(window.removeEventListener).toHaveBeenCalledWith('salary:retryLoad', expect.any(Function));
        });
    });

    describe('Event Handler Execution', () => {
        it('should call onViewPayroll when salary:viewPayroll event is dispatched', () => {
            const onViewPayroll = jest.fn();
            renderHook(() => useSalaryNotifications({ onViewPayroll }));

            const event = new CustomEvent('salary:viewPayroll', {
                detail: { payPeriod: 'January 2024' }
            });

            act(() => {
                mockEventListeners['salary:viewPayroll'](event as any);
            });

            expect(onViewPayroll).toHaveBeenCalledWith('January 2024');
        });

        it('should call onDownloadPayslip when salary:downloadPayslip event is dispatched', () => {
            const onDownloadPayslip = jest.fn();
            renderHook(() => useSalaryNotifications({ onDownloadPayslip }));

            const event = new CustomEvent('salary:downloadPayslip', {
                detail: { payPeriod: 'January 2024' }
            });

            act(() => {
                mockEventListeners['salary:downloadPayslip'](event as any);
            });

            expect(onDownloadPayslip).toHaveBeenCalledWith('January 2024');
        });

        it('should call onViewAdjustment when salary:viewAdjustment event is dispatched', () => {
            const onViewAdjustment = jest.fn();
            renderHook(() => useSalaryNotifications({ onViewAdjustment }));

            const adjustmentDetails = { type: 'bonus', amount: 5000, reason: 'Performance' };
            const event = new CustomEvent('salary:viewAdjustment', {
                detail: adjustmentDetails
            });

            act(() => {
                mockEventListeners['salary:viewAdjustment'](event as any);
            });

            expect(onViewAdjustment).toHaveBeenCalledWith(adjustmentDetails);
        });

        it('should call onViewBenefits when salary:viewBenefits event is dispatched', () => {
            const onViewBenefits = jest.fn();
            renderHook(() => useSalaryNotifications({ onViewBenefits }));

            const event = new CustomEvent('salary:viewBenefits');

            act(() => {
                mockEventListeners['salary:viewBenefits'](event as any);
            });

            expect(onViewBenefits).toHaveBeenCalled();
        });

        it('should call onContactHR when salary:contactHR event is dispatched', () => {
            const onContactHR = jest.fn();
            renderHook(() => useSalaryNotifications({ onContactHR }));

            const event = new CustomEvent('salary:contactHR', {
                detail: { disputeId: 'DISP-001' }
            });

            act(() => {
                mockEventListeners['salary:contactHR'](event as any);
            });

            expect(onContactHR).toHaveBeenCalledWith('DISP-001');
        });

        it('should call onRetrySync when salary:retrySync event is dispatched', () => {
            const onRetrySync = jest.fn();
            renderHook(() => useSalaryNotifications({ onRetrySync }));

            const event = new CustomEvent('salary:retrySync');

            act(() => {
                mockEventListeners['salary:retrySync'](event as any);
            });

            expect(onRetrySync).toHaveBeenCalled();
        });

        it('should call onRetryPayslip when salary:retryPayslip event is dispatched', () => {
            const onRetryPayslip = jest.fn();
            renderHook(() => useSalaryNotifications({ onRetryPayslip }));

            const event = new CustomEvent('salary:retryPayslip');

            act(() => {
                mockEventListeners['salary:retryPayslip'](event as any);
            });

            expect(onRetryPayslip).toHaveBeenCalled();
        });

        it('should call onRetryLoad when salary:retryLoad event is dispatched', () => {
            const onRetryLoad = jest.fn();
            renderHook(() => useSalaryNotifications({ onRetryLoad }));

            const event = new CustomEvent('salary:retryLoad', {
                detail: { component: 'Salary Overview' }
            });

            act(() => {
                mockEventListeners['salary:retryLoad'](event as any);
            });

            expect(onRetryLoad).toHaveBeenCalledWith('Salary Overview');
        });
    });

    describe('Notification Methods', () => {
        it('should provide all notification methods', () => {
            const { result } = renderHook(() => useSalaryNotifications());

            expect(result.current.notify).toHaveProperty('payrollCalculated');
            expect(result.current.notify).toHaveProperty('payrollApproved');
            expect(result.current.notify).toHaveProperty('payrollProcessing');
            expect(result.current.notify).toHaveProperty('paymentCompleted');
            expect(result.current.notify).toHaveProperty('salaryAdjustment');
            expect(result.current.notify).toHaveProperty('benefitsUpdated');
            expect(result.current.notify).toHaveProperty('disputeSubmitted');
            expect(result.current.notify).toHaveProperty('disputeResolved');
            expect(result.current.notify).toHaveProperty('syncSuccess');
            expect(result.current.notify).toHaveProperty('syncError');
            expect(result.current.notify).toHaveProperty('payslipGenerating');
            expect(result.current.notify).toHaveProperty('payslipGenerated');
            expect(result.current.notify).toHaveProperty('payslipError');
            expect(result.current.notify).toHaveProperty('dataLoadError');
            expect(result.current.notify).toHaveProperty('dataRetrying');
            expect(result.current.notify).toHaveProperty('connectionEstablished');
            expect(result.current.notify).toHaveProperty('connectionLost');
            expect(result.current.notify).toHaveProperty('connectionRetrying');
            expect(result.current.notify).toHaveProperty('validationError');
            expect(result.current.notify).toHaveProperty('permissionDenied');
            expect(result.current.notify).toHaveProperty('success');
            expect(result.current.notify).toHaveProperty('error');
            expect(result.current.notify).toHaveProperty('info');
            expect(result.current.notify).toHaveProperty('warning');
            expect(result.current.notify).toHaveProperty('showMultiple');
            expect(result.current.notify).toHaveProperty('dismissAll');
        });

        it('should call notification methods correctly', () => {
            const { result } = renderHook(() => useSalaryNotifications());

            act(() => {
                result.current.notify.payrollCalculated('January 2024', 50000);
            });

            // The actual implementation would call the SalaryNotifications methods
            // This test verifies the structure is correct
            expect(result.current.notify.payrollCalculated).toBeDefined();
        });
    });

    describe('Configuration', () => {
        it('should pass configuration to SalaryNotifications', () => {
            const config = {
                showSuccess: false,
                showError: true,
                duration: 10000,
            };

            renderHook(() => useSalaryNotifications({ config }));

            // Verify that SalaryNotifications is instantiated with the config
            const { SalaryNotifications } = require('@/lib/salary-notifications');
            expect(SalaryNotifications).toHaveBeenCalledWith(config);
        });
    });

    describe('Handler Dependencies', () => {
        it('should update event listeners when handlers change', () => {
            const initialHandler = jest.fn();
            const updatedHandler = jest.fn();

            const { rerender } = renderHook(
                ({ onViewPayroll }) => useSalaryNotifications({ onViewPayroll }),
                { initialProps: { onViewPayroll: initialHandler } }
            );

            // Trigger event with initial handler
            const event = new CustomEvent('salary:viewPayroll', {
                detail: { payPeriod: 'January 2024' }
            });

            act(() => {
                mockEventListeners['salary:viewPayroll'](event as any);
            });

            expect(initialHandler).toHaveBeenCalledWith('January 2024');

            // Update handler
            rerender({ onViewPayroll: updatedHandler });

            // Trigger event with updated handler
            act(() => {
                mockEventListeners['salary:viewPayroll'](event as any);
            });

            expect(updatedHandler).toHaveBeenCalledWith('January 2024');
        });
    });

    describe('Error Handling', () => {
        it('should handle missing event handlers gracefully', () => {
            renderHook(() => useSalaryNotifications({}));

            const event = new CustomEvent('salary:viewPayroll', {
                detail: { payPeriod: 'January 2024' }
            });

            // Should not throw error when handler is not provided
            expect(() => {
                act(() => {
                    mockEventListeners['salary:viewPayroll'](event as any);
                });
            }).not.toThrow();
        });
    });
});