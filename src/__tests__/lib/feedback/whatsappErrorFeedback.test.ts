/**
 * Tests for WhatsApp Error Feedback System
 * Requirements: 8.1, 8.2, 8.3, 8.6, 8.7, 10.6
 */

import {
    formatBulkOperationResults,
    formatWhatsAppErrorForToast,
    getContextualWhatsAppError,
    getErrorAction,
    getWhatsAppErrorFeedback,
    getWhatsAppErrorSeverity
} from '@/lib/feedback/whatsappErrorFeedback';
import { WhatsAppError, WhatsAppErrorCode } from '@/server/services/whatsapp/types';

describe('WhatsApp Error Feedback System', () => {
    describe('getWhatsAppErrorFeedback', () => {
        it('should return appropriate feedback for authentication failed error', () => {
            const error = new WhatsAppError(
                'Invalid credentials',
                WhatsAppErrorCode.AUTHENTICATION_FAILED
            );

            const feedback = getWhatsAppErrorFeedback(error);

            expect(feedback.title).toBe('WhatsApp Authentication Failed');
            expect(feedback.type).toBe('error');
            expect(feedback.actionable).toBe(true);
            expect(feedback.retryable).toBe(false);
            expect(feedback.actionButton?.action).toBe('setup');
            expect(feedback.suggestions).toContain('Click "Setup WhatsApp" to regenerate your credentials');
        });

        it('should return appropriate feedback for credentials not found error', () => {
            const error = new WhatsAppError(
                'No credentials found',
                WhatsAppErrorCode.CREDENTIALS_NOT_FOUND
            );

            const feedback = getWhatsAppErrorFeedback(error);

            expect(feedback.title).toBe('WhatsApp Not Set Up');
            expect(feedback.type).toBe('warning');
            expect(feedback.actionButton?.action).toBe('setup');
        });

        it('should return appropriate feedback for connection failed error', () => {
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const feedback = getWhatsAppErrorFeedback(error);

            expect(feedback.title).toBe('Connection Failed');
            expect(feedback.type).toBe('error');
            expect(feedback.retryable).toBe(true);
            expect(feedback.actionButton?.action).toBe('retry');
        });

        it('should return appropriate feedback for WhatsApp not connected error', () => {
            const error = new WhatsAppError(
                'WhatsApp not connected',
                WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED
            );

            const feedback = getWhatsAppErrorFeedback(error);

            expect(feedback.title).toBe('WhatsApp Not Connected');
            expect(feedback.type).toBe('warning');
            expect(feedback.actionButton?.action).toBe('reconnect');
        });

        it('should return appropriate feedback for rate limit exceeded error', () => {
            const error = new WhatsAppError(
                'Rate limit exceeded',
                WhatsAppErrorCode.RATE_LIMIT_EXCEEDED
            );

            const feedback = getWhatsAppErrorFeedback(error);

            expect(feedback.title).toBe('Too Many Messages');
            expect(feedback.type).toBe('warning');
            expect(feedback.retryable).toBe(true);
            expect(feedback.duration).toBe(8000);
        });

        it('should return appropriate feedback for invalid phone number error', () => {
            const error = new WhatsAppError(
                'Invalid phone number',
                WhatsAppErrorCode.INVALID_PHONE_NUMBER
            );

            const feedback = getWhatsAppErrorFeedback(error);

            expect(feedback.title).toBe('Invalid Phone Number');
            expect(feedback.type).toBe('warning');
            expect(feedback.retryable).toBe(false);
            expect(feedback.actionButton).toBeUndefined();
        });

        it('should return appropriate feedback for message send failed error', () => {
            const error = new WhatsAppError(
                'Message send failed',
                WhatsAppErrorCode.MESSAGE_SEND_FAILED
            );

            const feedback = getWhatsAppErrorFeedback(error);

            expect(feedback.title).toBe('Message Send Failed');
            expect(feedback.type).toBe('error');
            expect(feedback.retryable).toBe(true);
            expect(feedback.actionButton?.action).toBe('retry');
        });

        it('should return appropriate feedback for environment config error', () => {
            const error = new WhatsAppError(
                'Environment config error',
                WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR
            );

            const feedback = getWhatsAppErrorFeedback(error);

            expect(feedback.title).toBe('Service Configuration Error');
            expect(feedback.type).toBe('error');
            expect(feedback.contactSupport).toBe(true);
            expect(feedback.actionButton?.action).toBe('contact');
        });

        it('should handle generic errors', () => {
            const error = new Error('Generic network error');

            const feedback = getWhatsAppErrorFeedback(error);

            expect(feedback.title).toBe('WhatsApp Error');
            expect(feedback.type).toBe('error');
            expect(feedback.retryable).toBe(true);
        });

        it('should handle network-related generic errors', () => {
            const error = new Error('Network fetch failed');

            const feedback = getWhatsAppErrorFeedback(error);

            expect(feedback.title).toBe('Network Error');
            expect(feedback.message).toContain('internet connection');
            expect(feedback.actionButton?.action).toBe('retry');
        });
    });

    describe('formatWhatsAppErrorForToast', () => {
        it('should format error for toast notification', () => {
            const error = new WhatsAppError(
                'Authentication failed',
                WhatsAppErrorCode.AUTHENTICATION_FAILED
            );

            const toast = formatWhatsAppErrorForToast(error);

            expect(toast.title).toBe('WhatsApp Authentication Failed');
            expect(toast.type).toBe('error');
            expect(toast.duration).toBe(8000);
        });

        it('should format warning error for toast', () => {
            const error = new WhatsAppError(
                'Rate limit exceeded',
                WhatsAppErrorCode.RATE_LIMIT_EXCEEDED
            );

            const toast = formatWhatsAppErrorForToast(error);

            expect(toast.type).toBe('warning');
        });
    });

    describe('getContextualWhatsAppError', () => {
        it('should provide contextual error for setup operation', () => {
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const feedback = getContextualWhatsAppError(error, 'setup');

            expect(feedback.title).toBe('WhatsApp Setup Connection Failed');
            expect(feedback.suggestions).toContain('Ensure you have admin permissions');
        });

        it('should provide contextual error for connect operation', () => {
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const feedback = getContextualWhatsAppError(error, 'connect');

            expect(feedback.title).toBe('WhatsApp Connection Connection Failed');
            expect(feedback.suggestions).toContain('Ensure your phone has internet connection');
        });

        it('should provide contextual error for send_message operation', () => {
            const error = new WhatsAppError(
                'Message send failed',
                WhatsAppErrorCode.MESSAGE_SEND_FAILED
            );

            const feedback = getContextualWhatsAppError(error, 'send_message');

            expect(feedback.title).toBe('Message Send Message Send Failed');
            expect(feedback.suggestions).toContain('Check if the recipient\'s phone number is correct');
        });

        it('should provide contextual error for send_bulk operation', () => {
            const error = new WhatsAppError(
                'Rate limit exceeded',
                WhatsAppErrorCode.RATE_LIMIT_EXCEEDED
            );

            const feedback = getContextualWhatsAppError(error, 'send_bulk');

            expect(feedback.title).toBe('Bulk Message Too Many Messages');
            expect(feedback.suggestions).toContain('Consider sending to fewer recipients');
        });

        it('should provide contextual error for status_check operation', () => {
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const feedback = getContextualWhatsAppError(error, 'status_check');

            expect(feedback.title).toBe('Status Check Connection Failed');
            expect(feedback.suggestions).toContain('Refresh the page and try again');
        });
    });

    describe('getErrorAction', () => {
        it('should return retry action for retryable errors', () => {
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const action = getErrorAction(error);

            expect(action).not.toBeNull();
            expect(action?.action).toBe('retry');
            expect(action?.label).toBe('Retry');
        });

        it('should return setup action for credential errors', () => {
            const error = new WhatsAppError(
                'Credentials not found',
                WhatsAppErrorCode.CREDENTIALS_NOT_FOUND
            );

            const action = getErrorAction(error);

            expect(action).not.toBeNull();
            expect(action?.action).toBe('setup');
            expect(action?.label).toBe('Setup WhatsApp');
        });

        it('should return reconnect action for connection errors', () => {
            const error = new WhatsAppError(
                'WhatsApp not connected',
                WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED
            );

            const action = getErrorAction(error);

            expect(action).not.toBeNull();
            expect(action?.action).toBe('reconnect');
            expect(action?.label).toBe('Reconnect');
        });

        it('should return contact action for config errors', () => {
            const error = new WhatsAppError(
                'Environment config error',
                WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR
            );

            const action = getErrorAction(error);

            expect(action).not.toBeNull();
            expect(action?.action).toBe('contact');
            expect(action?.label).toBe('Contact Support');
        });

        it('should return null for errors without action buttons', () => {
            const error = new WhatsAppError(
                'Invalid phone number',
                WhatsAppErrorCode.INVALID_PHONE_NUMBER
            );

            const action = getErrorAction(error);

            expect(action).toBeNull();
        });
    });

    describe('getWhatsAppErrorSeverity', () => {
        it('should return critical severity for environment config errors', () => {
            const error = new WhatsAppError(
                'Environment config error',
                WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR
            );

            const severity = getWhatsAppErrorSeverity(error);

            expect(severity).toBe('critical');
        });

        it('should return high severity for authentication and connection errors', () => {
            const authError = new WhatsAppError(
                'Authentication failed',
                WhatsAppErrorCode.AUTHENTICATION_FAILED
            );
            const connError = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            expect(getWhatsAppErrorSeverity(authError)).toBe('high');
            expect(getWhatsAppErrorSeverity(connError)).toBe('high');
        });

        it('should return medium severity for message and connection errors', () => {
            const msgError = new WhatsAppError(
                'Message send failed',
                WhatsAppErrorCode.MESSAGE_SEND_FAILED
            );
            const notConnectedError = new WhatsAppError(
                'WhatsApp not connected',
                WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED
            );

            expect(getWhatsAppErrorSeverity(msgError)).toBe('medium');
            expect(getWhatsAppErrorSeverity(notConnectedError)).toBe('medium');
        });

        it('should return low severity for rate limit and validation errors', () => {
            const rateLimitError = new WhatsAppError(
                'Rate limit exceeded',
                WhatsAppErrorCode.RATE_LIMIT_EXCEEDED
            );
            const phoneError = new WhatsAppError(
                'Invalid phone number',
                WhatsAppErrorCode.INVALID_PHONE_NUMBER
            );
            const credentialsError = new WhatsAppError(
                'Credentials not found',
                WhatsAppErrorCode.CREDENTIALS_NOT_FOUND
            );

            expect(getWhatsAppErrorSeverity(rateLimitError)).toBe('low');
            expect(getWhatsAppErrorSeverity(phoneError)).toBe('low');
            expect(getWhatsAppErrorSeverity(credentialsError)).toBe('low');
        });

        it('should return medium severity for generic errors', () => {
            const error = new Error('Generic error');

            const severity = getWhatsAppErrorSeverity(error);

            expect(severity).toBe('medium');
        });
    });

    describe('formatBulkOperationResults', () => {
        it('should format successful bulk operation results', () => {
            const results = {
                totalSent: 5,
                totalFailed: 0,
                results: [
                    { success: true, memberName: 'John Doe' },
                    { success: true, memberName: 'Jane Smith' },
                    { success: true, memberName: 'Bob Johnson' },
                    { success: true, memberName: 'Alice Brown' },
                    { success: true, memberName: 'Charlie Wilson' }
                ]
            };

            const formatted = formatBulkOperationResults(results);

            expect(formatted.title).toBe('All Messages Sent Successfully');
            expect(formatted.message).toBe('Successfully sent 5 WhatsApp messages.');
            expect(formatted.type).toBe('success');
            expect(formatted.details).toBeUndefined();
        });

        it('should format single successful message result', () => {
            const results = {
                totalSent: 1,
                totalFailed: 0,
                results: [
                    { success: true, memberName: 'John Doe' }
                ]
            };

            const formatted = formatBulkOperationResults(results);

            expect(formatted.message).toBe('Successfully sent 1 WhatsApp message.');
        });

        it('should format completely failed bulk operation results', () => {
            const results = {
                totalSent: 0,
                totalFailed: 3,
                results: [
                    { success: false, memberName: 'John Doe', error: 'Invalid phone number' },
                    { success: false, memberName: 'Jane Smith', error: 'WhatsApp not connected' },
                    { success: false, memberName: 'Bob Johnson', error: 'Rate limit exceeded' }
                ]
            };

            const formatted = formatBulkOperationResults(results);

            expect(formatted.title).toBe('All Messages Failed');
            expect(formatted.message).toBe('Failed to send 3 WhatsApp messages.');
            expect(formatted.type).toBe('error');
            expect(formatted.details).toHaveLength(3);
            expect(formatted.details?.[0]).toBe('John Doe: Invalid phone number');
        });

        it('should format partial success bulk operation results', () => {
            const results = {
                totalSent: 2,
                totalFailed: 2,
                results: [
                    { success: true, memberName: 'John Doe' },
                    { success: false, memberName: 'Jane Smith', error: 'Invalid phone number' },
                    { success: true, memberName: 'Bob Johnson' },
                    { success: false, memberName: 'Alice Brown', error: 'WhatsApp not connected' }
                ]
            };

            const formatted = formatBulkOperationResults(results);

            expect(formatted.title).toBe('Partial Success');
            expect(formatted.message).toBe('Sent 2 of 4 messages successfully. 2 messages failed.');
            expect(formatted.type).toBe('warning');
            expect(formatted.details).toHaveLength(2);
        });

        it('should limit error details to 5 for complete failures', () => {
            const results = {
                totalSent: 0,
                totalFailed: 7,
                results: Array.from({ length: 7 }, (_, i) => ({
                    success: false,
                    memberName: `Member ${i + 1}`,
                    error: 'Some error'
                }))
            };

            const formatted = formatBulkOperationResults(results);

            expect(formatted.details).toHaveLength(5);
        });

        it('should limit error details to 3 for partial failures', () => {
            const results = {
                totalSent: 2,
                totalFailed: 5,
                results: [
                    { success: true, memberName: 'Success 1' },
                    { success: true, memberName: 'Success 2' },
                    ...Array.from({ length: 5 }, (_, i) => ({
                        success: false,
                        memberName: `Failed ${i + 1}`,
                        error: 'Some error'
                    }))
                ]
            };

            const formatted = formatBulkOperationResults(results);

            expect(formatted.details).toHaveLength(3);
        });

        it('should handle results with missing member names', () => {
            const results = {
                totalSent: 0,
                totalFailed: 2,
                results: [
                    { success: false, error: 'Invalid phone number' },
                    { success: false, memberName: 'Jane Smith', error: 'WhatsApp not connected' }
                ]
            };

            const formatted = formatBulkOperationResults(results);

            expect(formatted.details?.[0]).toBe('Unknown member: Invalid phone number');
            expect(formatted.details?.[1]).toBe('Jane Smith: WhatsApp not connected');
        });

        it('should handle results with missing error messages', () => {
            const results = {
                totalSent: 0,
                totalFailed: 1,
                results: [
                    { success: false, memberName: 'John Doe' }
                ]
            };

            const formatted = formatBulkOperationResults(results);

            expect(formatted.details?.[0]).toBe('John Doe: Unknown error');
        });
    });
});