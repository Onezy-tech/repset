import {
    categorizeSalaryError,
    createSalaryErrorToast,
    getSalaryErrorActions,
    getSalaryErrorMessage,
    isSalaryErrorRecoverable,
    logSalaryError,
    SalaryErrorContext
} from '@/lib/salary-error-handling';

// Mock dependencies
jest.mock('@/lib/errorHandling', () => ({
    categorizeError: jest.fn((error) => ({
        type: 'server',
        message: error.message,
        userMessage: 'A server error occurred',
        canRetry: true,
        suggestedAction: 'Try again later'
    }))
}));

// Mock window and navigator
Object.defineProperty(window, 'location', {
    value: {
        href: 'https://example.com/salary',
        reload: jest.fn()
    },
    writable: true
});

Object.defineProperty(navigator, 'userAgent', {
    value: 'Mozilla/5.0 (Test Browser)',
    writable: true
});

describe('categorizeSalaryError', () => {
    const baseContext: SalaryErrorContext = {
        operation: 'getSalaryOverview',
        component: 'SalaryOverview',
        gymId: 'gym-123',
        staffId: 'staff-456'
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('categorizes employment details missing error', () => {
        const error = {
            data: { code: 'EMPLOYMENT_DETAILS_MISSING' },
            message: 'Employment details not found'
        };

        const result = categorizeSalaryError(error, baseContext);

        expect(result.type).toBe('validation');
        expect(result.userMessage).toBe('Your employment details are not configured yet.');
        expect(result.suggestedAction).toBe('Contact HR to set up your employment profile');
    });

    it('categorizes payslip generation failure', () => {
        const context: SalaryErrorContext = {
            operation: 'downloadPayslip',
            payrollId: 'payroll-789'
        };
        const error = {
            data: { code: 'PAYSLIP_GENERATION_FAILED' },
            message: 'PDF generation failed'
        };

        const result = categorizeSalaryError(error, context);

        expect(result.type).toBe('server');
        expect(result.userMessage).toBe('Failed to generate your payslip PDF.');
        expect(result.suggestedAction).toBe('Try again in a few moments or contact support');
    });

    it('categorizes benefits not configured error', () => {
        const context: SalaryErrorContext = {
            operation: 'getBenefits',
            component: 'BenefitsOverview'
        };
        const error = {
            data: { code: 'BENEFITS_NOT_CONFIGURED' },
            message: 'No benefits found'
        };

        const result = categorizeSalaryError(error, context);

        expect(result.type).toBe('validation');
        expect(result.userMessage).toBe('No benefits have been configured for your profile.');
        expect(result.suggestedAction).toBe('Contact HR to set up your benefits package');
    });

    it('categorizes sync in progress error', () => {
        const context: SalaryErrorContext = {
            operation: 'triggerSync'
        };
        const error = {
            data: { code: 'SYNC_IN_PROGRESS' },
            message: 'Sync already running'
        };

        const result = categorizeSalaryError(error, context);

        expect(result.type).toBe('validation');
        expect(result.userMessage).toBe('A sync operation is already in progress.');
        expect(result.suggestedAction).toBe('Please wait for the current sync to complete');
    });

    it('provides component-specific error messages', () => {
        const context: SalaryErrorContext = {
            operation: 'getSalaryOverview',
            component: 'PayrollHistory'
        };
        const error = new Error('Generic error');

        const result = categorizeSalaryError(error, context);

        expect(result.userMessage).toBe('Unable to load your payroll history.');
        expect(result.suggestedAction).toBe('Try filtering by a different time period');
    });

    it('includes recovery actions', () => {
        const error = new Error('Test error');

        const result = categorizeSalaryError(error, baseContext);

        expect(result.recoveryActions).toBeDefined();
        expect(result.recoveryActions.length).toBeGreaterThan(0);
        expect(result.recoveryActions.some(action => action.label === 'Refresh Page')).toBe(true);
    });

    it('includes context in result', () => {
        const error = new Error('Test error');

        const result = categorizeSalaryError(error, baseContext);

        expect(result.context).toEqual(baseContext);
    });
});

describe('logSalaryError', () => {
    const context: SalaryErrorContext = {
        operation: 'getSalaryOverview',
        component: 'SalaryOverview'
    };

    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, 'error').mockImplementation(() => { });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('logs error with context information', () => {
        const error = new Error('Test error');

        logSalaryError(error, context);

        expect(console.error).toHaveBeenCalledWith(
            '[SALARY_ERROR] getSalaryOverview:',
            expect.objectContaining({
                context,
                error: expect.any(Object),
                originalError: error,
                timestamp: expect.any(String),
                userAgent: 'Mozilla/5.0 (Test Browser)',
                url: 'https://example.com/salary'
            })
        );
    });

    it('includes current timestamp', () => {
        const error = new Error('Test error');
        const beforeTime = new Date().toISOString();

        logSalaryError(error, context);

        const logCall = (console.error as jest.Mock).mock.calls[0][1];
        const loggedTime = logCall.timestamp;
        const afterTime = new Date().toISOString();

        expect(loggedTime).toBeGreaterThanOrEqual(beforeTime);
        expect(loggedTime).toBeLessThanOrEqual(afterTime);
    });
});

describe('createSalaryErrorToast', () => {
    const context: SalaryErrorContext = {
        operation: 'getSalaryOverview'
    };

    it('creates toast configuration with error details', () => {
        const error = new Error('Test error');

        const toast = createSalaryErrorToast(error, context);

        expect(toast.title).toBe('Salary Overview Error');
        expect(toast.description).toBe('A server error occurred');
        expect(toast.variant).toBe('destructive');
    });

    it('includes primary recovery action when available', () => {
        const error = {
            data: { code: 'UNAUTHORIZED' },
            message: 'Unauthorized'
        };

        const toast = createSalaryErrorToast(error, context);

        expect(toast.action).toBeDefined();
        expect(toast.action?.altText).toBe('Login Again');
    });

    it('does not include action when no primary recovery action exists', () => {
        const error = new Error('Test error');

        const toast = createSalaryErrorToast(error, context);

        // Should not have action since no primary recovery action is defined
        expect(toast.action).toBeUndefined();
    });
});

describe('isSalaryErrorRecoverable', () => {
    const context: SalaryErrorContext = {
        operation: 'getSalaryOverview'
    };

    it('returns true for retryable errors', () => {
        const error = new Error('Server error');

        const isRecoverable = isSalaryErrorRecoverable(error, context);

        expect(isRecoverable).toBe(true);
    });

    it('returns true when recovery actions are available', () => {
        const error = {
            data: { code: 'UNAUTHORIZED' },
            message: 'Unauthorized'
        };

        const isRecoverable = isSalaryErrorRecoverable(error, context);

        expect(isRecoverable).toBe(true); // Should have recovery actions
    });
});

describe('getSalaryErrorMessage', () => {
    const context: SalaryErrorContext = {
        operation: 'downloadPayslip'
    };

    it('returns user-friendly error message', () => {
        const error = {
            data: { code: 'PAYSLIP_GENERATION_FAILED' },
            message: 'PDF generation failed'
        };

        const message = getSalaryErrorMessage(error, context);

        expect(message).toBe('Failed to generate your payslip PDF.');
    });

    it('falls back to general error message', () => {
        const error = new Error('Generic error');

        const message = getSalaryErrorMessage(error, context);

        expect(message).toBe('A server error occurred');
    });
});

describe('getSalaryErrorActions', () => {
    const context: SalaryErrorContext = {
        operation: 'getSalaryOverview'
    };

    it('returns recovery actions for error', () => {
        const error = new Error('Test error');

        const actions = getSalaryErrorActions(error, context);

        expect(actions).toBeInstanceOf(Array);
        expect(actions.length).toBeGreaterThan(0);
        expect(actions.some(action => action.label === 'Refresh Page')).toBe(true);
    });

    it('includes operation-specific actions', () => {
        const context: SalaryErrorContext = {
            operation: 'downloadPayslip'
        };
        const error = new Error('Test error');

        const actions = getSalaryErrorActions(error, context);

        expect(actions.some(action => action.label === 'View Payroll History')).toBe(true);
    });

    it('includes auth-specific actions for unauthorized errors', () => {
        const error = {
            data: { code: 'UNAUTHORIZED' },
            message: 'Unauthorized'
        };

        const actions = getSalaryErrorActions(error, context);

        expect(actions.some(action => action.label === 'Login Again')).toBe(true);
    });

    it('includes admin contact for forbidden errors', () => {
        const error = {
            data: { code: 'FORBIDDEN' },
            message: 'Forbidden'
        };

        const actions = getSalaryErrorActions(error, context);

        expect(actions.some(action => action.label === 'Contact Administrator')).toBe(true);
    });
});