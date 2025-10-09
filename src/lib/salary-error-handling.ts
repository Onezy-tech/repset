import { categorizeError, ErrorInfo } from './errorHandling';

export interface SalaryErrorContext {
    operation: 'getSalaryOverview' | 'getPayrollHistory' | 'getBenefits' | 'downloadPayslip' | 'getSalaryStats' | 'triggerSync';
    component?: 'SalaryOverview' | 'PayrollHistory' | 'BenefitsOverview' | 'SalaryHeader';
    gymId?: string;
    staffId?: string;
    payrollId?: string;
}

export interface SalaryErrorInfo extends ErrorInfo {
    context: SalaryErrorContext;
    recoveryActions: RecoveryAction[];
}

export interface RecoveryAction {
    label: string;
    action: () => void;
    primary?: boolean;
    icon?: string;
}

export function categorizeSalaryError(error: any, context: SalaryErrorContext): SalaryErrorInfo {
    const baseError = categorizeError(error);

    // Salary-specific error handling
    const salarySpecificHandling = getSalarySpecificErrorInfo(error, context);

    return {
        ...baseError,
        ...salarySpecificHandling,
        context,
        recoveryActions: getRecoveryActions(error, context, baseError)
    };
}

function getSalarySpecificErrorInfo(error: any, context: SalaryErrorContext): Partial<SalaryErrorInfo> {
    const errorCode = error?.data?.code;
    const operation = context.operation;

    // Handle specific salary operation errors
    switch (operation) {
        case 'getSalaryOverview':
            if (errorCode === 'EMPLOYMENT_DETAILS_MISSING') {
                return {
                    type: 'validation',
                    userMessage: 'Your employment details are not configured yet.',
                    suggestedAction: 'Contact HR to set up your employment profile'
                };
            }
            break;

        case 'getPayrollHistory':
            if (errorCode === 'NO_PAYROLL_RECORDS') {
                return {
                    type: 'validation',
                    userMessage: 'No payroll records found for your account.',
                    suggestedAction: 'Payroll records will appear once they are processed'
                };
            }
            break;

        case 'downloadPayslip':
            if (errorCode === 'PAYSLIP_GENERATION_FAILED') {
                return {
                    type: 'server',
                    userMessage: 'Failed to generate your payslip PDF.',
                    suggestedAction: 'Try again in a few moments or contact support'
                };
            }
            if (errorCode === 'PAYROLL_NOT_FOUND') {
                return {
                    type: 'validation',
                    userMessage: 'The requested payroll record could not be found.',
                    suggestedAction: 'The payroll record may have been removed or archived'
                };
            }
            break;

        case 'getBenefits':
            if (errorCode === 'BENEFITS_NOT_CONFIGURED') {
                return {
                    type: 'validation',
                    userMessage: 'No benefits have been configured for your profile.',
                    suggestedAction: 'Contact HR to set up your benefits package'
                };
            }
            break;

        case 'triggerSync':
            if (errorCode === 'SYNC_IN_PROGRESS') {
                return {
                    type: 'validation',
                    userMessage: 'A sync operation is already in progress.',
                    suggestedAction: 'Please wait for the current sync to complete'
                };
            }
            break;
    }

    // Handle component-specific errors
    if (context.component) {
        switch (context.component) {
            case 'SalaryOverview':
                return {
                    userMessage: 'Unable to load your salary overview.',
                    suggestedAction: 'Check your employment status or contact HR'
                };

            case 'PayrollHistory':
                return {
                    userMessage: 'Unable to load your payroll history.',
                    suggestedAction: 'Try filtering by a different time period'
                };

            case 'BenefitsOverview':
                return {
                    userMessage: 'Unable to load your benefits information.',
                    suggestedAction: 'Contact HR to verify your benefits configuration'
                };
        }
    }

    return {};
}

function getRecoveryActions(error: any, context: SalaryErrorContext, errorInfo: ErrorInfo): RecoveryAction[] {
    const actions: RecoveryAction[] = [];
    const errorCode = error?.data?.code;

    // Add retry action if error is retryable
    if (errorInfo.canRetry) {
        actions.push({
            label: 'Try Again',
            action: () => window.location.reload(),
            primary: true,
            icon: 'ri-refresh-line'
        });
    }

    // Add operation-specific recovery actions
    switch (context.operation) {
        case 'getSalaryOverview':
            if (errorCode === 'EMPLOYMENT_DETAILS_MISSING') {
                actions.push({
                    label: 'Contact HR',
                    action: () => {
                        // Could open a contact form or redirect to HR page
                        window.open('mailto:hr@company.com?subject=Employment Details Setup', '_blank');
                    },
                    icon: 'ri-mail-line'
                });
            }
            break;

        case 'downloadPayslip':
            actions.push({
                label: 'View Payroll History',
                action: () => {
                    // Scroll to or focus on payroll history section
                    const element = document.getElementById('payroll-history');
                    element?.scrollIntoView({ behavior: 'smooth' });
                },
                icon: 'ri-history-line'
            });
            break;

        case 'triggerSync':
            actions.push({
                label: 'Check Connection',
                action: () => {
                    // Could run a connection test
                    navigator.onLine ?
                        alert('Connection is active. Please try again.') :
                        alert('No internet connection detected.');
                },
                icon: 'ri-wifi-line'
            });
            break;
    }

    // Add general recovery actions
    if (errorCode === 'UNAUTHORIZED') {
        actions.push({
            label: 'Login Again',
            action: () => { window.location.href = '/auth/signin'; },
            primary: true,
            icon: 'ri-login-box-line'
        });
    }

    if (errorCode === 'FORBIDDEN') {
        actions.push({
            label: 'Contact Administrator',
            action: () => {
                window.open('mailto:admin@company.com?subject=Access Request - Salary System', '_blank');
            },
            icon: 'ri-admin-line'
        });
    }

    // Always add a refresh action as fallback
    if (!actions.some(action => action.label.includes('Try Again'))) {
        actions.push({
            label: 'Refresh Page',
            action: () => window.location.reload(),
            icon: 'ri-refresh-line'
        });
    }

    return actions;
}

export function logSalaryError(error: any, context: SalaryErrorContext) {
    const salaryError = categorizeSalaryError(error, context);

    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`[SALARY_ERROR] ${context.operation}:`, {
        context,
        error: salaryError,
        originalError: error,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href
    });

    // In production, send to error tracking service
    if (process.env.NODE_ENV === 'production') {
        // Example: Send to Sentry, LogRocket, etc.
        // Sentry.captureException(error, {
        //   tags: {
        //     operation: context.operation,
        //     component: context.component
        //   },
        //   extra: {
        //     context,
        //     salaryError
        //   }
        // });
    }
}

export function createSalaryErrorToast(error: any, context: SalaryErrorContext) {
    const salaryError = categorizeSalaryError(error, context);

    return {
        title: getSalaryErrorTitle(context.operation),
        description: salaryError.userMessage,
        variant: 'destructive' as const,
        action: salaryError.recoveryActions.find(action => action.primary) ? {
            altText: salaryError.recoveryActions.find(action => action.primary)!.label,
            onClick: salaryError.recoveryActions.find(action => action.primary)!.action
        } : undefined
    };
}

function getSalaryErrorTitle(operation: SalaryErrorContext['operation']): string {
    switch (operation) {
        case 'getSalaryOverview':
            return 'Salary Overview Error';
        case 'getPayrollHistory':
            return 'Payroll History Error';
        case 'getBenefits':
            return 'Benefits Error';
        case 'downloadPayslip':
            return 'Payslip Download Error';
        case 'getSalaryStats':
            return 'Salary Statistics Error';
        case 'triggerSync':
            return 'Sync Error';
        default:
            return 'Salary System Error';
    }
}

// Utility function to check if an error is recoverable
export function isSalaryErrorRecoverable(error: any, context: SalaryErrorContext): boolean {
    const salaryError = categorizeSalaryError(error, context);
    return salaryError.canRetry || salaryError.recoveryActions.length > 1;
}

// Utility function to get user-friendly error message
export function getSalaryErrorMessage(error: any, context: SalaryErrorContext): string {
    const salaryError = categorizeSalaryError(error, context);
    return salaryError.userMessage;
}

// Utility function to get suggested actions
export function getSalaryErrorActions(error: any, context: SalaryErrorContext): RecoveryAction[] {
    const salaryError = categorizeSalaryError(error, context);
    return salaryError.recoveryActions;
}