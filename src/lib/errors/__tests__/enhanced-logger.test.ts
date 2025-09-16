/**
 * Tests for enhanced error logging system
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    EnhancedErrorLogger,
    LogLevel,
    logCSPViolation,
    logError,
    logMapsAPIError,
    logTRPCError,
    logTimeoutError
} from '../enhanced-logger';
import { ErrorActionability, ErrorCategory } from '../error-categorizer';
import { ErrorSeverity } from '../error-types';

// Mock console methods
const mockConsole = {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn()
};

vi.stubGlobal('console', mockConsole);

describe('EnhancedErrorLogger', () => {
    let logger: EnhancedErrorLogger;

    beforeEach(() => {
        // Create a fresh instance for each test
        logger = new (EnhancedErrorLogger as any)();
        vi.clearAllMocks();
    });

    describe('Basic Error Logging', () => {
        it('should log a simple error with categorization', () => {
            const error = new Error('Test error message');
            const logEntry = logger.logError(error);

            expect(logEntry.categorizedError.category).toBe(ErrorCategory.UNKNOWN);
            expect(logEntry.categorizedError.severity).toBe(ErrorSeverity.MEDIUM);
            expect(logEntry.categorizedError.message).toBe('Test error message');
            expect(logEntry.timestamp).toBeInstanceOf(Date);
            expect(logEntry.id).toMatch(/^log_\d+_[a-z0-9]+$/);
        });

        it('should log CSP violation errors correctly', () => {
            const cspError = "Refused to connect to 'https://clerk-telemetry.com/v1/event' because it violates CSP";
            const logEntry = logger.logError(cspError);

            expect(logEntry.categorizedError.category).toBe(ErrorCategory.CSP_VIOLATION);
            expect(logEntry.categorizedError.severity).toBe(ErrorSeverity.LOW);
            expect(logEntry.level).toBe(LogLevel.INFO);
        });

        it('should log timeout errors with proper severity', () => {
            const timeoutError = "Request timeout after 35000ms";
            const context = { operation: 'gym.getById', duration: 35000 };
            const logEntry = logger.logError(timeoutError, context);

            expect(logEntry.categorizedError.category).toBe(ErrorCategory.TIMEOUT);
            expect(logEntry.categorizedError.severity).toBe(ErrorSeverity.HIGH);
            expect(logEntry.level).toBe(LogLevel.ERROR);
        });
    });

    describe('Specialized Logging Methods', () => {
        it('should log tRPC errors with operation context', () => {
            const error = new Error('tRPC procedure failed');
            const operation = 'gym.findMany';
            const input = { limit: 10 };
            const duration = 1500;

            const logEntry = logger.logTRPCError(error, operation, input, duration);

            expect(logEntry.context?.source).toBe('trpc');
            expect(logEntry.context?.operation).toBe(operation);
            expect(logEntry.context?.duration).toBe(duration);
            expect(logEntry.context?.input).toEqual(input);
        });

        it('should sanitize sensitive input data', () => {
            const error = new Error('Authentication failed');
            const operation = 'auth.login';
            const input = { email: 'test@example.com', password: 'secret123', apiKey: 'sk_test_123' };

            const logEntry = logger.logTRPCError(error, operation, input);

            expect(logEntry.context?.input.email).toBe('test@example.com');
            expect(logEntry.context?.input.password).toBe('[REDACTED]');
            expect(logEntry.context?.input.apiKey).toBe('[REDACTED]');
        });

        it('should log timeout errors with specific context', () => {
            const operation = 'platform.getGymAccess';
            const duration = 15000;
            const url = '/api/platform/gym-access';
            const retryAttempt = 2;

            const logEntry = logger.logTimeoutError(operation, duration, url, retryAttempt);

            expect(logEntry.categorizedError.category).toBe(ErrorCategory.TIMEOUT);
            expect(logEntry.context?.type).toBe('timeout');
            expect(logEntry.context?.operation).toBe(operation);
            expect(logEntry.context?.duration).toBe(duration);
            expect(logEntry.context?.url).toBe(url);
            expect(logEntry.context?.retryAttempt).toBe(retryAttempt);
        });

        it('should log CSP violations with detailed context', () => {
            const blockedURI = 'https://clerk-telemetry.com/v1/event';
            const violatedDirective = 'connect-src';
            const originalPolicy = "connect-src 'self'";
            const documentURI = 'https://example.com/page';

            const logEntry = logger.logCSPViolation(
                blockedURI,
                violatedDirective,
                originalPolicy,
                documentURI
            );

            expect(logEntry.categorizedError.category).toBe(ErrorCategory.CSP_VIOLATION);
            expect(logEntry.context?.type).toBe('csp-violation');
            expect(logEntry.context?.cspViolation?.blockedURI).toBe(blockedURI);
            expect(logEntry.context?.cspViolation?.violatedDirective).toBe(violatedDirective);
        });

        it('should log Maps API errors with masked API keys', () => {
            const error = new Error('Maps API quota exceeded');
            const endpoint = '/maps/api/geocode/json';
            const apiKey = 'AIzaSyBvOkBwgGlbUiuS-mLKgmsvsIm4mO6ZWqo';
            const statusCode = 403;

            const logEntry = logger.logMapsAPIError(error, endpoint, apiKey, statusCode);

            expect(logEntry.categorizedError.category).toBe(ErrorCategory.MAPS_API);
            expect(logEntry.context?.source).toBe('maps-api');
            expect(logEntry.context?.mapsAPI?.endpoint).toBe(endpoint);
            expect(logEntry.context?.mapsAPI?.apiKey).toBe('AIza...ZWqo');
            expect(logEntry.context?.mapsAPI?.statusCode).toBe(statusCode);
        });
    });

    describe('Error Grouping', () => {
        it('should group similar errors together', () => {
            const error1 = new Error('Connection timeout after 10000ms');
            const error2 = new Error('Connection timeout after 15000ms');
            const error3 = new Error('Connection timeout after 12000ms');

            logger.logError(error1, { operation: 'test1' });
            logger.logError(error2, { operation: 'test2' });
            logger.logError(error3, { operation: 'test3' });

            const stats = logger.getErrorStats();
            expect(stats.topErrorGroups.length).toBeGreaterThan(0);

            const timeoutGroup = stats.topErrorGroups.find(group =>
                group.category === ErrorCategory.TIMEOUT
            );
            expect(timeoutGroup?.count).toBe(3);
        });

        it('should limit group size to prevent memory issues', () => {
            const maxGroupSize = 5;

            // Log more errors than the max group size
            for (let i = 0; i < 10; i++) {
                logger.logError(new Error('Repeated error'), {}, { maxGroupSize });
            }

            const stats = logger.getErrorStats();
            const group = stats.topErrorGroups[0];
            expect(group.errors.length).toBeLessThanOrEqual(maxGroupSize);
            expect(group.count).toBe(10); // Count should still be accurate
        });
    });

    describe('Error Statistics', () => {
        it('should provide comprehensive error statistics', () => {
            // Log various types of errors
            logger.logError(new Error('CSP violation'), { type: 'csp-violation' });
            logger.logError(new Error('Timeout error'), { type: 'timeout' });
            logger.logError(new Error('Maps API error'), { source: 'maps-api' });
            logger.logError(new Error('Unknown error'));

            const stats = logger.getErrorStats();

            expect(stats.totalErrors).toBe(4);
            expect(stats.errorsByCategory[ErrorCategory.CSP_VIOLATION]).toBe(1);
            expect(stats.errorsByCategory[ErrorCategory.TIMEOUT]).toBe(1);
            expect(stats.errorsByCategory[ErrorCategory.MAPS_API]).toBe(1);
            expect(stats.errorsByCategory[ErrorCategory.UNKNOWN]).toBe(1);
        });

        it('should filter errors by category', () => {
            logger.logError(new Error('CSP violation'), { type: 'csp-violation' });
            logger.logError(new Error('Another CSP violation'), { type: 'csp-violation' });
            logger.logError(new Error('Timeout error'), { type: 'timeout' });

            const cspErrors = logger.getErrorsByCategory(ErrorCategory.CSP_VIOLATION);
            expect(cspErrors.length).toBe(2);

            const timeoutErrors = logger.getErrorsByCategory(ErrorCategory.TIMEOUT);
            expect(timeoutErrors.length).toBe(1);
        });

        it('should identify actionable errors', () => {
            logger.logError(new Error('CSP violation'), { type: 'csp-violation' });
            logger.logError(new Error('Development warning'), { environment: 'development' });

            const actionableErrors = logger.getActionableErrors();
            expect(actionableErrors.length).toBeGreaterThan(0);

            actionableErrors.forEach(error => {
                expect(error.categorizedError.actionability).toBe(ErrorActionability.ACTIONABLE);
            });
        });
    });

    describe('Development Mode Suppression', () => {
        it('should suppress low-severity development warnings when configured', () => {
            const devWarning = 'Development key warning';
            const context = { environment: 'development' };

            const logEntry = logger.logError(devWarning, context, {
                suppressInDevelopment: true
            });

            // Should still create log entry but not log to console for suppressed errors
            expect(logEntry.categorizedError.category).toBe(ErrorCategory.DEVELOPMENT);
        });
    });

    describe('Log Management', () => {
        it('should clear old log entries', () => {
            // Add some errors
            logger.logError(new Error('Old error 1'));
            logger.logError(new Error('Old error 2'));

            const initialCount = logger.getErrorStats().totalErrors;
            expect(initialCount).toBe(2);

            // Clear entries older than 0ms (should clear all)
            logger.clearOldEntries(0);

            const finalCount = logger.getErrorStats().totalErrors;
            expect(finalCount).toBe(0);
        });

        it('should export logs in JSON format', () => {
            logger.logError(new Error('Test error'));

            const exportedLogs = logger.exportLogs('json');
            const parsedLogs = JSON.parse(exportedLogs);

            expect(Array.isArray(parsedLogs)).toBe(true);
            expect(parsedLogs.length).toBe(1);
            expect(parsedLogs[0].categorizedError.message).toBe('Test error');
        });

        it('should export logs in CSV format', () => {
            logger.logError(new Error('Test error'));

            const exportedLogs = logger.exportLogs('csv');
            const lines = exportedLogs.split('\n');

            expect(lines[0]).toContain('timestamp,level,category'); // Header
            expect(lines[1]).toContain('Test error'); // Data row
        });
    });

    describe('Console Logging', () => {
        it('should log to console with appropriate levels', () => {
            // Test different severity levels
            logger.logError(new Error('Low severity'), {}, {
                includeStackTrace: false
            });

            logger.logError(new Error('High severity network error'), {
                source: 'network'
            }, {
                includeStackTrace: false
            });

            // Verify console methods were called
            expect(mockConsole.error).toHaveBeenCalled();
        });

        it('should include stack traces when requested', () => {
            const error = new Error('Error with stack');
            logger.logError(error, {}, { includeStackTrace: true });

            // Should have logged the error with stack trace
            expect(mockConsole.error).toHaveBeenCalled();
        });
    });
});

describe('Convenience Functions', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should provide convenient logError function', () => {
        const error = new Error('Convenience test');
        const logEntry = logError(error);

        expect(logEntry.categorizedError.message).toBe('Convenience test');
    });

    it('should provide convenient logTRPCError function', () => {
        const error = new Error('tRPC test');
        const logEntry = logTRPCError(error, 'test.operation');

        expect(logEntry.context?.operation).toBe('test.operation');
        expect(logEntry.context?.source).toBe('trpc');
    });

    it('should provide convenient logTimeoutError function', () => {
        const logEntry = logTimeoutError('test.operation', 5000);

        expect(logEntry.categorizedError.category).toBe(ErrorCategory.TIMEOUT);
        expect(logEntry.context?.operation).toBe('test.operation');
        expect(logEntry.context?.duration).toBe(5000);
    });

    it('should provide convenient logCSPViolation function', () => {
        const logEntry = logCSPViolation(
            'https://example.com',
            'connect-src',
            "connect-src 'self'"
        );

        expect(logEntry.categorizedError.category).toBe(ErrorCategory.CSP_VIOLATION);
        expect(logEntry.context?.cspViolation?.blockedURI).toBe('https://example.com');
    });

    it('should provide convenient logMapsAPIError function', () => {
        const error = new Error('Maps error');
        const logEntry = logMapsAPIError(error, '/geocode', 'test-key', 403);

        expect(logEntry.categorizedError.category).toBe(ErrorCategory.MAPS_API);
        expect(logEntry.context?.mapsAPI?.endpoint).toBe('/geocode');
        expect(logEntry.context?.mapsAPI?.statusCode).toBe(403);
    });
});