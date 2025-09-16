/**
 * Client-side error handling initialization
 * This module sets up global error handlers and CSP violation monitoring
 */

import { cspViolationDetector } from '../csp';
import { setupDevelopmentConsoleFiltering } from '../dev-utils/console-filter';
import { errorLogger } from './enhanced-logger';

/**
 * Initialize client-side error handling
 * Should be called once when the app starts
 */
export function initializeClientErrorHandling(): void {
    if (typeof window === 'undefined') {
        return; // Server-side, skip initialization
    }

    // Global error handler for unhandled errors
    window.addEventListener('error', (event) => {
        errorLogger.logError(event.error || new Error(event.message), {
            source: 'global-error-handler',
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
            type: 'javascript-error'
        });
    });

    // Global handler for unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
        const error = event.reason instanceof Error
            ? event.reason
            : new Error(String(event.reason));

        errorLogger.logError(error, {
            source: 'unhandled-promise-rejection',
            type: 'promise-rejection'
        });
    });

    // CSP violation monitoring
    cspViolationDetector.onViolation((violation) => {
        // Only log actionable CSP violations (not development noise)
        if (shouldLogCSPViolation(violation)) {
            errorLogger.logCSPViolation(
                violation.blockedURI,
                violation.violatedDirective,
                violation.originalPolicy,
                violation.documentURI,
                {
                    source: 'csp-violation',
                    userAgent: violation.userAgent,
                    lineNumber: violation.lineNumber,
                    columnNumber: violation.columnNumber,
                    sourceFile: violation.sourceFile
                }
            );
        }
    });

    // Console error interception for development
    if (process.env.NODE_ENV === 'development') {
        const originalConsoleError = console.error;
        console.error = (...args: any[]) => {
            // Call original console.error
            originalConsoleError.apply(console, args);

            // Log structured errors for certain patterns
            const message = args.join(' ');
            if (shouldLogConsoleError(message)) {
                errorLogger.logError(new Error(message), {
                    source: 'console-error',
                    type: 'development-error',
                    args: args.map(arg => typeof arg === 'object' ? JSON.stringify(arg) : String(arg))
                });
            }
        };
    }

    // Setup development console filtering to reduce noise
    setupDevelopmentConsoleFiltering({
        suppressReactDevTools: true,
        suppressClerkDevWarnings: true,
        suppressHMRMessages: true,
        suppressWebpackMessages: true
    });

    console.log('✅ Client error handling initialized');
}

/**
 * Determine if a CSP violation should be logged
 */
function shouldLogCSPViolation(violation: any): boolean {
    const { blockedURI, violatedDirective } = violation;

    // Skip common development noise
    if (process.env.NODE_ENV === 'development') {
        // Skip browser extension violations
        if (blockedURI.includes('extension://') || blockedURI.includes('moz-extension://')) {
            return false;
        }

        // Skip inline script violations in development (common with hot reload)
        if (violatedDirective.includes('script-src') && blockedURI === 'inline') {
            return false;
        }
    }

    // Log Google Maps violations (these are actionable)
    if (blockedURI.includes('maps.googleapis.com') || blockedURI.includes('maps.gstatic.com')) {
        return true;
    }

    // Log Clerk violations (these are actionable)
    if (blockedURI.includes('clerk.com') || blockedURI.includes('clerk.accounts.dev')) {
        return true;
    }

    // Log other external service violations
    return !blockedURI.includes('localhost') && !blockedURI.includes('127.0.0.1');
}

/**
 * Determine if a console error should be logged to our error system
 */
function shouldLogConsoleError(message: string): boolean {
    // Skip React DevTools messages
    if (message.includes('Download the React DevTools')) {
        return false;
    }

    // Skip Clerk development warnings
    if (message.includes('Clerk has been loaded with development keys')) {
        return false;
    }

    // Skip webpack HMR messages
    if (message.includes('[HMR]') || message.includes('[webpack]')) {
        return false;
    }

    // Log TRPC errors (these are actionable)
    if (message.includes('TRPCClientError') || message.includes('obs$.subscribe')) {
        return true;
    }

    // Log timeout errors
    if (message.includes('timeout') || message.includes('TimeoutError')) {
        return true;
    }

    // Log undefined reference errors
    if (message.includes('is not defined') || message.includes('ReferenceError')) {
        return true;
    }

    // Log other runtime errors
    return message.includes('Error:') || message.includes('TypeError:') || message.includes('ReferenceError:');
}