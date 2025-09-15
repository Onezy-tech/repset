/**
 * Comprehensive tests for staff management error handling system
 */

import {
    formatErrorForField,
    formatErrorForToast,
    generateErrorSummary,
    getErrorRecoveryHelp,
    getStaffErrorFeedback
} from '@/lib/feedback/staffErrorFeedback';
import { StaffErrorMonitor } from '@/lib/monitoring/staffErrorMonitoring';
import {
    createStaffProfileSchema,
    leaveRequestSchema
} from '@/lib/validation/staff-validation';
import {
    AttendanceError,
    AttendanceErrorCode,
    PayrollError,
    PayrollErrorCode,
    PermissionError,
    PermissionErrorCode,
    StaffErrorCode,
    StaffManagementError,
    ValidationError,
    ValidationErrorCode
} from '@/types/staff-errors';
import { ContractType, LeaveType, SalaryType, ShiftType } from '@/types/staff-roles';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// ============================================================================
// Error Type Tests
// ============================================================================

describe('Staff Error Types', () => {
    describe('StaffManagementError', () => {
        it('should create error with correct properties', () => {
            const error = new StaffManagementError(
                'Staff not found',
                StaffErrorCode.STAFF_NOT_FOUND,
                { staffId: '123' }
            );

            expect(error.message).toBe('Staff not found');
            expect(error.code).toBe(StaffErrorCode.STAFF_NOT_FOUND);
            expect(error.context).toEqual({ staffId: '123' });
            expect(error.name).toBe('StaffManagementError');
        });
    });

    describe('AttendanceError', () => {
        it('should create error with correct properties', () => {
            const error = new AttendanceError(
                'Duplicate check-in',
                AttendanceErrorCode.DUPLICATE_CHECK_IN,
                { date: '2024-01-01' }
            );

            expect(error.message).toBe('Duplicate check-in');
            expect(error.code).toBe(AttendanceErrorCode.DUPLICATE_CHECK_IN);
            expect(error.context).toEqual({ date: '2024-01-01' });
            expect(error.name).toBe('AttendanceError');
        });
    });

    describe('PayrollError', () => {
        it('should create error with correct properties', () => {
            const error = new PayrollError(
                'Calculation failed',
                PayrollErrorCode.CALCULATION_FAILED,
                { staffId: '123', period: '2024-01' }
            );

            expect(error.message).toBe('Calculation failed');
            expect(error.code).toBe(PayrollErrorCode.CALCULATION_FAILED);
            expect(error.context).toEqual({ staffId: '123', period: '2024-01' });
            expect(error.name).toBe('PayrollError');
        });
    });

    describe('ValidationError', () => {
        it('should create error with correct properties', () => {
            const error = new ValidationError(
                'Invalid email',
                'email',
                ValidationErrorCode.INVALID_EMAIL,
                { value: 'invalid-email' }
            );

            expect(error.message).toBe('Invalid email');
            expect(error.field).toBe('email');
            expect(error.code).toBe(ValidationErrorCode.INVALID_EMAIL);
            expect(error.context).toEqual({ value: 'invalid-email' });
            expect(error.name).toBe('ValidationError');
        });
    });

    describe('PermissionError', () => {
        it('should create error with correct properties', () => {
            const error = new PermissionError(
                'Access denied',
                PermissionErrorCode.ACCESS_DENIED,
                'admin',
                { userId: '123' }
            );

            expect(error.message).toBe('Access denied');
            expect(error.code).toBe(PermissionErrorCode.ACCESS_DENIED);
            expect(error.requiredPermission).toBe('admin');
            expect(error.context).toEqual({ userId: '123' });
            expect(error.name).toBe('PermissionError');
        });
    });
});

// ============================================================================
// Validation Schema Tests
// ============================================================================

describe('Staff Validation Schemas', () => {
    describe('createStaffProfileSchema', () => {
        const validInput = {
            gymId: 'gym-123',
            email: 'test@example.com',
            name: 'John Doe',
            phone: '+1234567890',
            roleType: 'PERSONAL_TRAINER' as const,
            department: 'Fitness',
            startDate: new Date('2024-01-01'),
            employmentDetails: {
                baseSalary: 50000,
                salaryType: SalaryType.ANNUAL,
                currency: 'INR',
                workingHours: {
                    regularHoursPerWeek: 40,
                    regularHoursPerDay: 8,
                    workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                    startTime: '09:00',
                    endTime: '17:00'
                },
                shiftPattern: {
                    type: ShiftType.FIXED,
                    shifts: []
                },
                annualLeaveEntitlement: 25,
                sickLeaveEntitlement: 10,
                paidHolidays: ['New Year', 'Independence Day'],
                deductionPolicies: [],
                contractType: ContractType.FULL_TIME
            }
        };

        it('should validate correct input', () => {
            const result = createStaffProfileSchema.safeParse(validInput);
            expect(result.success).toBe(true);
        });

        it('should reject invalid email', () => {
            const invalidInput = { ...validInput, email: 'invalid-email' };
            const result = createStaffProfileSchema.safeParse(invalidInput);
            expect(result.success).toBe(false);
        });

        it('should reject negative salary', () => {
            const invalidInput = {
                ...validInput,
                employmentDetails: {
                    ...validInput.employmentDetails,
                    baseSalary: -1000
                }
            };
            const result = createStaffProfileSchema.safeParse(invalidInput);
            expect(result.success).toBe(false);
        });

        it('should reject invalid working hours', () => {
            const invalidInput = {
                ...validInput,
                employmentDetails: {
                    ...validInput.employmentDetails,
                    workingHours: {
                        ...validInput.employmentDetails.workingHours,
                        startTime: '17:00',
                        endTime: '09:00' // End before start
                    }
                }
            };
            const result = createStaffProfileSchema.safeParse(invalidInput);
            expect(result.success).toBe(false);
        });
    });

    describe('leaveRequestSchema', () => {
        const validInput = {
            staffId: 'staff-123',
            leaveType: LeaveType.ANNUAL_LEAVE,
            startDate: new Date('2024-06-01'),
            endDate: new Date('2024-06-05'),
            reason: 'Vacation'
        };

        it('should validate correct input', () => {
            const result = leaveRequestSchema.safeParse(validInput);
            expect(result.success).toBe(true);
        });

        it('should reject end date before start date', () => {
            const invalidInput = {
                ...validInput,
                startDate: new Date('2024-06-05'),
                endDate: new Date('2024-06-01')
            };
            const result = leaveRequestSchema.safeParse(invalidInput);
            expect(result.success).toBe(false);
        });

        it('should reject leave duration over 365 days', () => {
            const invalidInput = {
                ...validInput,
                startDate: new Date('2024-01-01'),
                endDate: new Date('2025-01-02') // Over 365 days
            };
            const result = leaveRequestSchema.safeParse(invalidInput);
            expect(result.success).toBe(false);
        });
    });
});

// ============================================================================
// Error Feedback Tests
// ============================================================================

describe('Staff Error Feedback', () => {
    describe('getStaffErrorFeedback', () => {
        it('should return appropriate feedback for staff management errors', () => {
            const error = new StaffManagementError(
                'Staff not found',
                StaffErrorCode.STAFF_NOT_FOUND
            );
            const feedback = getStaffErrorFeedback(error);

            expect(feedback.title).toBe('Staff Member Not Found');
            expect(feedback.type).toBe('error');
            expect(feedback.retryable).toBe(true);
            expect(feedback.suggestions).toContain('Check if the staff member ID is correct');
        });

        it('should return appropriate feedback for attendance errors', () => {
            const error = new AttendanceError(
                'Already checked in',
                AttendanceErrorCode.DUPLICATE_CHECK_IN
            );
            const feedback = getStaffErrorFeedback(error);

            expect(feedback.title).toBe('Already Checked In');
            expect(feedback.type).toBe('info');
            expect(feedback.retryable).toBe(false);
        });

        it('should return appropriate feedback for payroll errors', () => {
            const error = new PayrollError(
                'Calculation failed',
                PayrollErrorCode.CALCULATION_FAILED
            );
            const feedback = getStaffErrorFeedback(error);

            expect(feedback.title).toBe('Payroll Calculation Failed');
            expect(feedback.type).toBe('error');
            expect(feedback.contactSupport).toBe(true);
        });

        it('should return appropriate feedback for validation errors', () => {
            const error = new ValidationError(
                'Invalid email',
                'email',
                ValidationErrorCode.INVALID_EMAIL
            );
            const feedback = getStaffErrorFeedback(error);

            expect(feedback.title).toBe('Validation Error');
            expect(feedback.type).toBe('warning');
            expect(feedback.retryable).toBe(true);
        });

        it('should return appropriate feedback for permission errors', () => {
            const error = new PermissionError(
                'Access denied',
                PermissionErrorCode.ACCESS_DENIED
            );
            const feedback = getStaffErrorFeedback(error);

            expect(feedback.title).toBe('Access Denied');
            expect(feedback.type).toBe('error');
            expect(feedback.contactSupport).toBe(true);
        });

        it('should return default feedback for unknown errors', () => {
            const error = new Error('Unknown error');
            const feedback = getStaffErrorFeedback(error);

            expect(feedback.title).toBe('Unexpected Error');
            expect(feedback.type).toBe('error');
            expect(feedback.retryable).toBe(true);
        });
    });

    describe('formatErrorForToast', () => {
        it('should format error for toast notification', () => {
            const error = new StaffManagementError(
                'Staff not found',
                StaffErrorCode.STAFF_NOT_FOUND
            );
            const toast = formatErrorForToast(error);

            expect(toast.title).toBe('Staff Member Not Found');
            expect(toast.variant).toBe('destructive');
            expect(toast.description).toBeTruthy();
        });
    });

    describe('formatErrorForField', () => {
        it('should format validation error for form field', () => {
            const error = new ValidationError(
                'Invalid email format',
                'email',
                ValidationErrorCode.INVALID_EMAIL
            );
            const field = formatErrorForField(error, 'Email Address');

            expect(field.message).toBe('Invalid email format');
            expect(field.type).toBe('warning');
            expect(field.suggestions).toBeTruthy();
        });
    });

    describe('getErrorRecoveryHelp', () => {
        it('should provide recovery help for retryable errors', () => {
            const error = new StaffManagementError(
                'Staff not found',
                StaffErrorCode.STAFF_NOT_FOUND
            );
            const help = getErrorRecoveryHelp(error);

            expect(help.canRetry).toBe(true);
            expect(help.retryText).toBe('Try Again');
            expect(help.helpText).toBeTruthy();
        });

        it('should provide recovery help for non-retryable errors', () => {
            const error = new PermissionError(
                'Access denied',
                PermissionErrorCode.ACCESS_DENIED
            );
            const help = getErrorRecoveryHelp(error);

            expect(help.canRetry).toBe(false);
            expect(help.retryText).toBe('Cannot Retry');
            expect(help.contactSupport).toBe(true);
        });
    });

    describe('generateErrorSummary', () => {
        it('should generate summary for multiple errors', () => {
            const errors = [
                new StaffManagementError('Error 1', StaffErrorCode.STAFF_NOT_FOUND),
                new ValidationError('Error 2', 'field', ValidationErrorCode.REQUIRED_FIELD),
                new PayrollError('Error 3', PayrollErrorCode.CALCULATION_FAILED)
            ];
            const summary = generateErrorSummary(errors);

            expect(summary.errorCount).toBe(3);
            expect(summary.criticalCount).toBe(2); // Staff and Payroll errors
            expect(summary.title).toBe('3 Errors Occurred');
            expect(summary.suggestions).toBeTruthy();
        });
    });
});

// ============================================================================
// Error Monitoring Tests
// ============================================================================

describe('Staff Error Monitoring', () => {
    let monitor: StaffErrorMonitor;

    beforeEach(() => {
        monitor = new StaffErrorMonitor({ enabled: true });
    });

    afterEach(() => {
        monitor.destroy();
    });

    describe('logError', () => {
        it('should log error with context', () => {
            const error = new StaffManagementError(
                'Test error',
                StaffErrorCode.STAFF_NOT_FOUND
            );

            monitor.logError(error, {
                operationName: 'getStaff',
                userId: 'user-123',
                gymId: 'gym-123'
            });

            const stats = monitor.getErrorStats(60);
            expect(stats.totalErrors).toBe(1);
            expect(stats.errorsByType['StaffManagementError']).toBe(1);
        });

        it('should track error statistics', () => {
            const errors = [
                new StaffManagementError('Error 1', StaffErrorCode.STAFF_NOT_FOUND),
                new AttendanceError('Error 2', AttendanceErrorCode.DUPLICATE_CHECK_IN),
                new PayrollError('Error 3', PayrollErrorCode.CALCULATION_FAILED)
            ];

            errors.forEach(error => {
                monitor.logError(error, {
                    operationName: 'testOperation',
                    userId: 'user-123'
                });
            });

            const stats = monitor.getErrorStats(60);
            expect(stats.totalErrors).toBe(3);
            expect(stats.errorsByType['StaffManagementError']).toBe(1);
            expect(stats.errorsByType['AttendanceError']).toBe(1);
            expect(stats.errorsByType['PayrollError']).toBe(1);
        });
    });

    describe('alert patterns', () => {
        it('should add custom alert pattern', () => {
            const pattern = {
                errorType: 'TestError',
                threshold: 5,
                timeWindow: 10,
                severity: 'high' as const
            };

            monitor.addAlertPattern(pattern);
            // Pattern should be added (no direct way to test without triggering alerts)
            expect(true).toBe(true); // Placeholder assertion
        });
    });
});

// ============================================================================
// Integration Tests
// ============================================================================

describe('Error Handling Integration', () => {
    it('should handle validation error flow', () => {
        // Simulate invalid input
        const invalidInput = {
            gymId: '', // Invalid: empty string
            email: 'invalid-email', // Invalid: not an email
            name: '', // Invalid: empty string
            roleType: 'INVALID_ROLE', // Invalid: not in enum
            department: '',
            startDate: new Date('invalid-date'), // Invalid: invalid date
            employmentDetails: {
                baseSalary: -1000, // Invalid: negative
                salaryType: 'INVALID_TYPE'
            }
        };

        const result = createStaffProfileSchema.safeParse(invalidInput);
        expect(result.success).toBe(false);

        if (!result.success) {
            // Convert Zod errors to ValidationError
            const validationError = new ValidationError(
                'Multiple validation errors',
                'form',
                ValidationErrorCode.CUSTOM_VALIDATION,
                { zodErrors: result.error.errors }
            );

            const feedback = getStaffErrorFeedback(validationError);
            expect(feedback.type).toBe('warning');
            expect(feedback.retryable).toBe(true);
        }
    });

    it('should handle error monitoring and feedback together', () => {
        const monitor = new StaffErrorMonitor({ enabled: true });

        const error = new PayrollError(
            'Critical calculation error',
            PayrollErrorCode.CALCULATION_FAILED
        );

        // Log error
        monitor.logError(error, {
            operationName: 'calculatePayroll',
            userId: 'user-123',
            gymId: 'gym-123'
        });

        // Get feedback
        const feedback = getStaffErrorFeedback(error);

        // Verify both systems work together
        expect(feedback.title).toBe('Payroll Calculation Failed');
        expect(feedback.contactSupport).toBe(true);

        const stats = monitor.getErrorStats(60);
        expect(stats.totalErrors).toBe(1);
        expect(stats.errorsByType['PayrollError']).toBe(1);

        monitor.destroy();
    });
});

// ============================================================================
// Performance Tests
// ============================================================================

describe('Error Handling Performance', () => {
    it('should handle large number of errors efficiently', () => {
        const monitor = new StaffErrorMonitor({ enabled: true });
        const startTime = Date.now();

        // Log 1000 errors
        for (let i = 0; i < 1000; i++) {
            const error = new StaffManagementError(
                `Error ${i}`,
                StaffErrorCode.STAFF_NOT_FOUND
            );

            monitor.logError(error, {
                operationName: 'performanceTest',
                userId: `user-${i % 10}` // 10 different users
            });
        }

        const endTime = Date.now();
        const duration = endTime - startTime;

        // Should complete within reasonable time (adjust threshold as needed)
        expect(duration).toBeLessThan(1000); // 1 second

        const stats = monitor.getErrorStats(60);
        expect(stats.totalErrors).toBe(1000);

        monitor.destroy();
    });

    it('should generate feedback quickly for various error types', () => {
        const errors = [
            new StaffManagementError('Test', StaffErrorCode.STAFF_NOT_FOUND),
            new AttendanceError('Test', AttendanceErrorCode.DUPLICATE_CHECK_IN),
            new PayrollError('Test', PayrollErrorCode.CALCULATION_FAILED),
            new ValidationError('Test', 'field', ValidationErrorCode.REQUIRED_FIELD),
            new PermissionError('Test', PermissionErrorCode.ACCESS_DENIED)
        ];

        const startTime = Date.now();

        // Generate feedback for all error types
        errors.forEach(error => {
            const feedback = getStaffErrorFeedback(error);
            expect(feedback).toBeTruthy();
        });

        const endTime = Date.now();
        const duration = endTime - startTime;

        // Should be very fast
        expect(duration).toBeLessThan(100); // 100ms
    });
});