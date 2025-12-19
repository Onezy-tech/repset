/**
 * WhatsApp Error User Feedback System
 * Provides user-friendly error messages and feedback for WhatsApp operations
 * Requirements: 8.1, 8.2, 8.3, 8.6, 10.6
 */

import { WhatsAppError, WhatsAppErrorCode } from '@/server/services/whatsapp/types';

// ============================================================================
// Types and Interfaces
// ============================================================================

export interface WhatsAppErrorFeedback {
    title: string;
    message: string;
    type: 'error' | 'warning' | 'info';
    actionable: boolean;
    suggestions?: string[];
    retryable: boolean;
    contactSupport: boolean;
    icon?: string;
    duration?: number; // Auto-dismiss duration in ms
    actionButton?: {
        label: string;
        action: 'retry' | 'setup' | 'reconnect' | 'contact';
    };
}

// ============================================================================
// Error Message Mappings
// ============================================================================

/**
 * User-friendly error messages for WhatsApp errors
 */
const WHATSAPP_ERROR_FEEDBACK: Record<WhatsAppErrorCode, Partial<WhatsAppErrorFeedback>> = {
    [WhatsAppErrorCode.AUTHENTICATION_FAILED]: {
        title: 'WhatsApp Authentication Failed',
        message: 'Your WhatsApp credentials are invalid or have expired.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Click "Setup WhatsApp" to regenerate your credentials',
            'Ensure you have admin permissions',
            'Check if your WhatsApp account is still active'
        ],
        retryable: false,
        contactSupport: false,
        icon: '🔐',
        duration: 8000,
        actionButton: {
            label: 'Setup WhatsApp',
            action: 'setup'
        }
    },

    [WhatsAppErrorCode.CREDENTIALS_NOT_FOUND]: {
        title: 'WhatsApp Not Set Up',
        message: 'WhatsApp integration has not been configured for your account.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Click "Setup WhatsApp" to get started',
            'Follow the setup wizard to connect your WhatsApp account',
            'Ensure you have admin permissions'
        ],
        retryable: false,
        contactSupport: false,
        icon: '⚙️',
        duration: 6000,
        actionButton: {
            label: 'Setup WhatsApp',
            action: 'setup'
        }
    },

    [WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED]: {
        title: 'WhatsApp Not Connected',
        message: 'Your WhatsApp account is not connected to the system.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Scan the QR code with your WhatsApp mobile app',
            'Ensure your phone has internet connection',
            'Try refreshing the connection status'
        ],
        retryable: true,
        contactSupport: false,
        icon: '📱',
        duration: 6000,
        actionButton: {
            label: 'Reconnect',
            action: 'reconnect'
        }
    },

    [WhatsAppErrorCode.CONNECTION_FAILED]: {
        title: 'Connection Failed',
        message: 'Unable to connect to the WhatsApp service.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check your internet connection',
            'Try again in a few moments',
            'Contact support if the problem persists'
        ],
        retryable: true,
        contactSupport: true,
        icon: '🌐',
        duration: 5000,
        actionButton: {
            label: 'Retry',
            action: 'retry'
        }
    },

    [WhatsAppErrorCode.INVALID_PHONE_NUMBER]: {
        title: 'Invalid Phone Number',
        message: 'The phone number format is not valid for WhatsApp messaging.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Ensure the phone number includes country code',
            'Check for typos in the phone number',
            'Update the member\'s profile with a valid number'
        ],
        retryable: false,
        contactSupport: false,
        icon: '📞',
        duration: 5000
    },

    [WhatsAppErrorCode.MESSAGE_SEND_FAILED]: {
        title: 'Message Send Failed',
        message: 'The WhatsApp message could not be delivered.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check if the recipient\'s WhatsApp is active',
            'Verify your WhatsApp connection status',
            'Try sending the message again'
        ],
        retryable: true,
        contactSupport: false,
        icon: '💬',
        duration: 5000,
        actionButton: {
            label: 'Retry',
            action: 'retry'
        }
    },

    [WhatsAppErrorCode.RATE_LIMIT_EXCEEDED]: {
        title: 'Too Many Messages',
        message: 'You have sent too many messages. Please wait before sending more.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Wait a few minutes before sending more messages',
            'Consider sending fewer messages at once',
            'Check WhatsApp\'s messaging limits'
        ],
        retryable: true,
        contactSupport: false,
        icon: '⏱️',
        duration: 8000,
        actionButton: {
            label: 'Retry Later',
            action: 'retry'
        }
    },

    [WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR]: {
        title: 'Service Configuration Error',
        message: 'WhatsApp service is not properly configured.',
        type: 'error',
        actionable: false,
        suggestions: [
            'Contact your system administrator',
            'Report this issue to technical support',
            'Try again later'
        ],
        retryable: false,
        contactSupport: true,
        icon: '⚠️',
        duration: 10000,
        actionButton: {
            label: 'Contact Support',
            action: 'contact'
        }
    }
};

// ============================================================================
// Main Feedback Functions
// ============================================================================

/**
 * Get user-friendly error feedback for WhatsApp errors
 * Requirements: 8.1, 8.2, 8.6
 */
export function getWhatsAppErrorFeedback(error: Error): WhatsAppErrorFeedback {
    const defaultFeedback: WhatsAppErrorFeedback = {
        title: 'WhatsApp Error',
        message: 'An unexpected error occurred with WhatsApp integration.',
        type: 'error',
        actionable: true,
        retryable: true,
        contactSupport: true,
        icon: '📱',
        duration: 5000,
        suggestions: [
            'Try the operation again',
            'Check your internet connection',
            'Contact support if the problem persists'
        ]
    };

    if (error instanceof WhatsAppError) {
        const feedback = WHATSAPP_ERROR_FEEDBACK[error.code];
        return {
            ...defaultFeedback,
            ...feedback
        };
    }

    // Handle generic errors that might occur in WhatsApp operations
    if (error.message?.includes('network') || error.message?.includes('fetch')) {
        return {
            ...defaultFeedback,
            title: 'Network Error',
            message: 'Unable to connect to WhatsApp service. Please check your internet connection.',
            type: 'error',
            icon: '🌐',
            actionButton: {
                label: 'Retry',
                action: 'retry'
            }
        };
    }

    return defaultFeedback;
}

/**
 * Format error feedback for toast notifications
 * Requirements: 8.6, 10.6
 */
export function formatWhatsAppErrorForToast(error: Error): {
    title: string;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
    duration?: number;
} {
    const feedback = getWhatsAppErrorFeedback(error);

    return {
        title: feedback.title,
        message: feedback.message,
        type: feedback.type,
        duration: feedback.duration
    };
}

/**
 * Get contextual error message based on operation type
 * Requirements: 8.1, 8.6
 */
export function getContextualWhatsAppError(
    error: Error,
    operation: 'setup' | 'connect' | 'send_message' | 'send_bulk' | 'status_check'
): WhatsAppErrorFeedback {
    const baseFeedback = getWhatsAppErrorFeedback(error);

    // Customize message based on operation context
    switch (operation) {
        case 'setup':
            return {
                ...baseFeedback,
                title: `WhatsApp Setup ${baseFeedback.title}`,
                suggestions: [
                    'Ensure you have admin permissions',
                    'Check your internet connection',
                    'Try the setup process again',
                    ...(baseFeedback.suggestions || [])
                ]
            };

        case 'connect':
            return {
                ...baseFeedback,
                title: `WhatsApp Connection ${baseFeedback.title}`,
                suggestions: [
                    'Ensure your phone has internet connection',
                    'Keep WhatsApp app open while scanning',
                    'Try generating a new QR code',
                    ...(baseFeedback.suggestions || [])
                ]
            };

        case 'send_message':
            return {
                ...baseFeedback,
                title: `Message Send ${baseFeedback.title}`,
                suggestions: [
                    'Check if the recipient\'s phone number is correct',
                    'Ensure WhatsApp is connected',
                    'Verify the message content is valid',
                    ...(baseFeedback.suggestions || [])
                ]
            };

        case 'send_bulk':
            return {
                ...baseFeedback,
                title: `Bulk Message ${baseFeedback.title}`,
                suggestions: [
                    'Check if all phone numbers are valid',
                    'Consider sending to fewer recipients',
                    'Ensure WhatsApp is connected',
                    ...(baseFeedback.suggestions || [])
                ]
            };

        case 'status_check':
            return {
                ...baseFeedback,
                title: `Status Check ${baseFeedback.title}`,
                suggestions: [
                    'Refresh the page and try again',
                    'Check your internet connection',
                    'Verify WhatsApp setup is complete',
                    ...(baseFeedback.suggestions || [])
                ]
            };

        default:
            return baseFeedback;
    }
}

/**
 * Check if error suggests a specific action
 * Requirements: 8.2, 8.6
 */
export function getErrorAction(error: Error): {
    action: 'retry' | 'setup' | 'reconnect' | 'contact' | null;
    label: string;
    description: string;
} | null {
    const feedback = getWhatsAppErrorFeedback(error);

    if (feedback.actionButton) {
        const actionDescriptions = {
            retry: 'Try the operation again',
            setup: 'Open WhatsApp setup wizard',
            reconnect: 'Reconnect your WhatsApp account',
            contact: 'Contact technical support'
        };

        return {
            action: feedback.actionButton.action,
            label: feedback.actionButton.label,
            description: actionDescriptions[feedback.actionButton.action]
        };
    }

    return null;
}

/**
 * Get error severity level for logging and alerting
 * Requirements: 8.7
 */
export function getWhatsAppErrorSeverity(error: Error): 'low' | 'medium' | 'high' | 'critical' {
    if (error instanceof WhatsAppError) {
        switch (error.code) {
            case WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR:
                return 'critical';

            case WhatsAppErrorCode.AUTHENTICATION_FAILED:
            case WhatsAppErrorCode.CONNECTION_FAILED:
                return 'high';

            case WhatsAppErrorCode.MESSAGE_SEND_FAILED:
            case WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED:
                return 'medium';

            case WhatsAppErrorCode.RATE_LIMIT_EXCEEDED:
            case WhatsAppErrorCode.INVALID_PHONE_NUMBER:
            case WhatsAppErrorCode.CREDENTIALS_NOT_FOUND:
                return 'low';

            default:
                return 'medium';
        }
    }

    return 'medium';
}

/**
 * Create user-friendly bulk operation results
 * Requirements: 8.6, 10.6
 */
export function formatBulkOperationResults(results: {
    totalSent: number;
    totalFailed: number;
    results: Array<{ success: boolean; memberName?: string; error?: string; }>;
}): {
    title: string;
    message: string;
    type: 'success' | 'warning' | 'error';
    details?: string[];
} {
    const { totalSent, totalFailed, results: detailResults } = results;
    const total = totalSent + totalFailed;

    if (totalFailed === 0) {
        return {
            title: 'All Messages Sent Successfully',
            message: `Successfully sent ${totalSent} WhatsApp message${totalSent === 1 ? '' : 's'}.`,
            type: 'success'
        };
    }

    if (totalSent === 0) {
        return {
            title: 'All Messages Failed',
            message: `Failed to send ${totalFailed} WhatsApp message${totalFailed === 1 ? '' : 's'}.`,
            type: 'error',
            details: detailResults
                .filter(r => !r.success)
                .map(r => `${r.memberName || 'Unknown member'}: ${r.error || 'Unknown error'}`)
                .slice(0, 5) // Limit to first 5 errors
        };
    }

    return {
        title: 'Partial Success',
        message: `Sent ${totalSent} of ${total} messages successfully. ${totalFailed} message${totalFailed === 1 ? '' : 's'} failed.`,
        type: 'warning',
        details: detailResults
            .filter(r => !r.success)
            .map(r => `${r.memberName || 'Unknown member'}: ${r.error || 'Unknown error'}`)
            .slice(0, 3) // Limit to first 3 errors for warnings
    };
}
