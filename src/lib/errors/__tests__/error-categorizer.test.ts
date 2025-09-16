/**
 * Tests for error categorization system
 */

import { describe, expect, it } from 'vitest';
import {
    ErrorActionability,
    ErrorCategorizer,
    ErrorCategory,
    type CategorizedError
} from '../error-categorizer';
import { ErrorSeverity } from '../error-types';

describe('ErrorCategorizer', () => {
    describe('CSP Violation Detection', () => {
        it('should categorize CSP violations correctly', () => {
            const error = "Refused to connect to 'https://clerk-telemetry.com/v1/event' because it violates the following Content Security Policy directive: \"connect-src 'self'\"";

            const result = ErrorCategorizer.categorizeError(error);

            expect(result.category).toBe(ErrorCategory.CSP_VIOLATION);
            expect(result.severity).toBe(ErrorSeverity.LOW);
            expect(result.actionability).toBe(ErrorActionability.ACTIONABLE);
            expect(result.suggestions).toContain('Add Clerk telemetry domains to CSP connect-src directive');
        });

        it('should detect Maps API CSP violations', () => {
            const error = "Refused to load 'https://maps.googleapis.com/maps/api/mapsjs/gen_204' because it violates CSP";

            const result = ErrorCategorizer.categorizeError(error);

            expect(result.category).toBe(ErrorCategory.CSP_VIOLATION);
            expect(result.severity).toBe(ErrorSeverity.MEDIUM);
            expect(result.suggestions).toContain('Add Maps API endpoints to CSP connect-src directive');
        });
    });

    describe('Timeout Error Detection', () => {
        it('should categorize timeout errors correctly', () => {
            const error = "Request timeout after 10000ms";
            const context = { operation: 'gym.getById', duration: 10000 };

            const result = ErrorCategorizer.categorizeError(error, context);

            expect(result.category).toBe(ErrorCategory.TIMEOUT);
            expect(result.severity).toBe(ErrorSeverity.MEDIUM);
            expect(result.actionability).toBe(ErrorActionability.ACTIONABLE);
            expect(result.suggestions).toContain('Implement retry logic with exponential backoff');
        });

        it('should handle high-duration timeouts with higher severity', () => {
            const error = "Operation timed out";
            const context = { operation: 'platform.query', duration: 35000 };

            const result = ErrorCategorizer.categorizeError(error, context);

            expect(result.category).toBe(ErrorCategory.TIMEOUT);
            expect(result.severity).toBe(ErrorSeverity.HIGH);
            expect(result.suggestions).toContain('Consider increasing timeout threshold for this operation');
        });
    });

    describe('Maps API Error Detection', () => {
        it('should categorize Maps API errors correctly', () => {
            const error = "ERR_BLOCKED_BY_CLIENT at maps.googleapis.com";

            const result = ErrorCategorizer.categorizeError(error);

            expect(result.category).toBe(ErrorCategory.MAPS_API);
            expect(result.severity).toBe(ErrorSeverity.MEDIUM);
            expect(result.actionability).toBe(ErrorActionability.ACTIONABLE);
            expect(result.suggestions).toContain('Update CSP configuration for Maps API');
        });

        it('should handle quota exceeded errors', () => {
            const error = "QuotaExceededError: You have exceeded your daily quota";

            const result = ErrorCategorizer.categorizeError(error);

            expect(result.category).toBe(ErrorCategory.MAPS_API);
            expect(result.severity).toBe(ErrorSeverity.HIGH);
            expect(result.actionability).toBe(ErrorActionability.SYSTEM);
            expect(result.suggestions).toContain('Check Google Maps API quota and billing');
        });
    });

    describe('Development Error Detection', () => {
        it('should categorize development positioning errors', () => {
            const error = "Container positioning issue detected in scroll offset calculation";

            const result = ErrorCategorizer.categorizeError(error);

            expect(result.category).toBe(ErrorCategory.DEVELOPMENT);
            expect(result.severity).toBe(ErrorSeverity.LOW);
            expect(result.actionability).toBe(ErrorActionability.ACTIONABLE);
            expect(result.suggestions).toContain('Check container CSS positioning properties');
        });

        it('should categorize development key warnings', () => {
            const error = "Using development key in production environment";

            const result = ErrorCategorizer.categorizeError(error);

            expect(result.category).toBe(ErrorCategory.DEVELOPMENT);
            expect(result.severity).toBe(ErrorSeverity.LOW);
            expect(result.actionability).toBe(ErrorActionability.INFORMATIONAL);
            expect(result.suggestions).toContain('Replace development keys with production keys for deployment');
        });
    });

    describe('tRPC Error Detection', () => {
        it('should categorize tRPC errors correctly', () => {
            const error = "TRPCError: Procedure not found";

            const result = ErrorCategorizer.categorizeError(error);

            expect(result.category).toBe(ErrorCategory.TRPC);
            expect(result.severity).toBe(ErrorSeverity.MEDIUM);
            expect(result.actionability).toBe(ErrorActionability.ACTIONABLE);
            expect(result.suggestions).toContain('Check tRPC procedure implementation');
        });
    });

    describe('Network Error Detection', () => {
        it('should categorize network errors correctly', () => {
            const error = "Network error: ECONNREFUSED";

            const result = ErrorCategorizer.categorizeError(error);

            expect(result.category).toBe(ErrorCategory.NETWORK);
            expect(result.severity).toBe(ErrorSeverity.HIGH);
            expect(result.actionability).toBe(ErrorActionability.SYSTEM);
            expect(result.suggestions).toContain('Check network connectivity');
        });
    });

    describe('Authentication Error Detection', () => {
        it('should categorize authentication errors correctly', () => {
            const error = "Unauthorized: Invalid token";

            const result = ErrorCategorizer.categorizeError(error);

            expect(result.category).toBe(ErrorCategory.AUTHENTICATION);
            expect(result.severity).toBe(ErrorSeverity.HIGH);
            expect(result.actionability).toBe(ErrorActionability.USER_ERROR);
            expect(result.suggestions).toContain('Check user authentication status');
        });
    });

    describe('Validation Error Detection', () => {
        it('should categorize validation errors correctly', () => {
            const error = "Validation failed: Required field missing";

            const result = ErrorCategorizer.categorizeError(error);

            expect(result.category).toBe(ErrorCategory.VALIDATION);
            expect(result.severity).toBe(ErrorSeverity.LOW);
            expect(result.actionability).toBe(ErrorActionability.USER_ERROR);
            expect(result.suggestions).toContain('Check input validation rules');
        });
    });

    describe('Unknown Error Handling', () => {
        it('should categorize unknown errors with default values', () => {
            const error = "Some random error message";

            const result = ErrorCategorizer.categorizeError(error);

            expect(result.category).toBe(ErrorCategory.UNKNOWN);
            expect(result.severity).toBe(ErrorSeverity.MEDIUM);
            expect(result.actionability).toBe(ErrorActionability.ACTIONABLE);
            expect(result.suggestions).toContain('Review error message and stack trace');
        });
    });

    describe('Error Priority Calculation', () => {
        it('should calculate priority correctly for high severity actionable errors', () => {
            const error: CategorizedError = {
                category: ErrorCategory.NETWORK,
                severity: ErrorSeverity.HIGH,
                actionability: ErrorActionability.ACTIONABLE,
                message: 'Test error',
                originalError: new Error('Test'),
                timestamp: new Date()
            };

            const priority = ErrorCategorizer.getErrorPriority(error);

            expect(priority).toBe(150); // 100 (HIGH) + 50 (ACTIONABLE)
        });

        it('should calculate priority correctly for critical system errors', () => {
            const error: CategorizedError = {
                category: ErrorCategory.DATABASE,
                severity: ErrorSeverity.CRITICAL,
                actionability: ErrorActionability.SYSTEM,
                message: 'Test error',
                originalError: new Error('Test'),
                timestamp: new Date()
            };

            const priority = ErrorCategorizer.getErrorPriority(error);

            expect(priority).toBe(1020); // 1000 (CRITICAL) + 20 (SYSTEM)
        });
    });

    describe('Development Suppression', () => {
        it('should suppress low-severity informational development errors', () => {
            const error: CategorizedError = {
                category: ErrorCategory.DEVELOPMENT,
                severity: ErrorSeverity.LOW,
                actionability: ErrorActionability.INFORMATIONAL,
                message: 'Development warning',
                originalError: new Error('Test'),
                timestamp: new Date()
            };

            const shouldSuppress = ErrorCategorizer.shouldSuppressInDevelopment(error);

            expect(shouldSuppress).toBe(true);
        });

        it('should not suppress actionable development errors', () => {
            const error: CategorizedError = {
                category: ErrorCategory.DEVELOPMENT,
                severity: ErrorSeverity.LOW,
                actionability: ErrorActionability.ACTIONABLE,
                message: 'Development error',
                originalError: new Error('Test'),
                timestamp: new Date()
            };

            const shouldSuppress = ErrorCategorizer.shouldSuppressInDevelopment(error);

            expect(shouldSuppress).toBe(false);
        });
    });

    describe('Context Extraction', () => {
        it('should extract CSP violation details from context', () => {
            const error = "CSP violation detected";
            const context = {
                type: 'csp-violation',
                cspViolation: {
                    blockedURI: 'https://example.com',
                    violatedDirective: 'connect-src',
                    originalPolicy: "connect-src 'self'"
                }
            };

            const result = ErrorCategorizer.categorizeError(error, context);

            expect(result.category).toBe(ErrorCategory.CSP_VIOLATION);
            expect(result.context?.cspDetails?.blockedURI).toBe('https://example.com');
            expect(result.context?.cspDetails?.violatedDirective).toBe('connect-src');
        });

        it('should extract timeout details from context', () => {
            const error = "Request timed out";
            const context = {
                type: 'timeout',
                operation: 'gym.findMany',
                duration: 15000,
                url: '/api/gyms',
                retryAttempt: 2
            };

            const result = ErrorCategorizer.categorizeError(error, context);

            expect(result.category).toBe(ErrorCategory.TIMEOUT);
            expect(result.context?.timeoutDetails?.operation).toBe('gym.findMany');
            expect(result.context?.timeoutDetails?.duration).toBe(15000);
            expect(result.context?.timeoutDetails?.retryAttempt).toBe(2);
        });
    });
});