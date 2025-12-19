/**
 * Error categorization system for console errors and warnings
 * Categorizes errors by type, severity, and actionability
 */

import { ErrorSeverity } from './error-types';

export enum ErrorCategory {
    CSP_VIOLATION = 'CSP_VIOLATION',
    TIMEOUT = 'TIMEOUT',
    MAPS_API = 'MAPS_API',
    DEVELOPMENT = 'DEVELOPMENT',
    TRPC = 'TRPC',
    NETWORK = 'NETWORK',
    AUTHENTICATION = 'AUTHENTICATION',
    VALIDATION = 'VALIDATION',
    UNKNOWN = 'UNKNOWN'
}

export enum ErrorActionability {
    ACTIONABLE = 'ACTIONABLE',           // Developer can fix this
    INFORMATIONAL = 'INFORMATIONAL',     // Good to know but no action needed
    SYSTEM = 'SYSTEM',                   // System/infrastructure issue
    USER_ERROR = 'USER_ERROR'            // User input/behavior issue
}

export interface CategorizedError {
    category: ErrorCategory;
    severity: ErrorSeverity;
    actionability: ErrorActionability;
    message: string;
    originalError: Error | string;
    context?: Record<string, any>;
    suggestions?: string[];
    timestamp: Date;
    source?: string;
}

export interface CSPViolationDetails {
    blockedURI: string;
    violatedDirective: string;
    originalPolicy: string;
    documentURI?: string;
}

export interface TimeoutErrorDetails {
    operation: string;
    duration: number;
    url?: string;
    retryAttempt?: number;
}

export interface MapsAPIErrorDetails {
    apiKey?: string;
    endpoint?: string;
    statusCode?: number;
    quotaExceeded?: boolean;
}

export interface DevelopmentErrorDetails {
    type: 'positioning' | 'development-key' | 'api-limit' | 'performance' | 'warning';
    component?: string;
    file?: string;
    line?: number;
}

export class ErrorCategorizer {
    /**
     * Categorize an error based on its properties and context
     */
    static categorizeError(error: Error | string, context?: Record<string, any>): CategorizedError {
        const errorMessage = typeof error === 'string' ? error : error.message;
        const timestamp = new Date();

        // CSP Violation Detection
        if (this.isCSPViolation(errorMessage, context)) {
            return this.categorizeCSPViolation(error, context, timestamp);
        }

        // Timeout Error Detection
        if (this.isTimeoutError(errorMessage, context)) {
            return this.categorizeTimeoutError(error, context, timestamp);
        }

        // Maps API Error Detection
        if (this.isMapsAPIError(errorMessage, context)) {
            return this.categorizeMapsAPIError(error, context, timestamp);
        }

        // Development Error Detection
        if (this.isDevelopmentError(errorMessage, context)) {
            return this.categorizeDevelopmentError(error, context, timestamp);
        }

        // tRPC Error Detection
        if (this.isTRPCError(errorMessage, context)) {
            return this.categorizeTRPCError(error, context, timestamp);
        }

        // Network Error Detection
        if (this.isNetworkError(errorMessage, context)) {
            return this.categorizeNetworkError(error, context, timestamp);
        }

        // Authentication Error Detection
        if (this.isAuthenticationError(errorMessage, context)) {
            return this.categorizeAuthenticationError(error, context, timestamp);
        }

        // Validation Error Detection
        if (this.isValidationError(errorMessage, context)) {
            return this.categorizeValidationError(error, context, timestamp);
        }

        // Default to unknown category
        return this.categorizeUnknownError(error, context, timestamp);
    }

    /**
     * Check if error is a CSP violation
     */
    private static isCSPViolation(message: string, context?: Record<string, any>): boolean {
        const cspIndicators = [
            'Content Security Policy',
            'CSP',
            'blocked by CSP',
            'violates the following Content Security Policy directive',
            'refused to connect',
            'refused to load',
            'blocked:csp'
        ];

        return cspIndicators.some(indicator =>
            message.toLowerCase().includes(indicator.toLowerCase())
        ) || context?.type === 'csp-violation';
    }

    /**
     * Check if error is a timeout
     */
    private static isTimeoutError(message: string, context?: Record<string, any>): boolean {
        const timeoutIndicators = [
            'timeout',
            'timed out',
            'request timeout',
            'connection timeout',
            'ETIMEDOUT',
            'AbortError'
        ];

        return timeoutIndicators.some(indicator =>
            message.toLowerCase().includes(indicator.toLowerCase())
        ) || context?.type === 'timeout';
    }

    /**
     * Check if error is Maps API related
     */
    private static isMapsAPIError(message: string, context?: Record<string, any>): boolean {
        const mapsIndicators = [
            'maps.googleapis.com',
            'Google Maps',
            'Maps API',
            'ERR_BLOCKED_BY_CLIENT',
            'maps/api',
            'InvalidKeyMapError',
            'QuotaExceededError'
        ];

        return mapsIndicators.some(indicator =>
            message.toLowerCase().includes(indicator.toLowerCase())
        ) || context?.source === 'maps-api';
    }

    /**
     * Check if error is development-related
     */
    private static isDevelopmentError(message: string, context?: Record<string, any>): boolean {
        const devIndicators = [
            'development key',
            'dev mode',
            'localhost',
            'development environment',
            'positioning',
            'container positioning',
            'scroll offset',
            'development warning'
        ];

        return devIndicators.some(indicator =>
            message.toLowerCase().includes(indicator.toLowerCase())
        ) || context?.environment === 'development';
    }

    /**
     * Check if error is tRPC related
     */
    private static isTRPCError(message: string, context?: Record<string, any>): boolean {
        const trpcIndicators = [
            'trpc',
            'TRPCError',
            'procedure',
            'mutation',
            'query'
        ];

        return trpcIndicators.some(indicator =>
            message.toLowerCase().includes(indicator.toLowerCase())
        ) || context?.source === 'trpc';
    }

    /**
     * Check if error is network related
     */
    private static isNetworkError(message: string, context?: Record<string, any>): boolean {
        const networkIndicators = [
            'network error',
            'fetch failed',
            'connection refused',
            'ECONNREFUSED',
            'ENOTFOUND',
            'ERR_NETWORK'
        ];

        return networkIndicators.some(indicator =>
            message.toLowerCase().includes(indicator.toLowerCase())
        );
    }

    /**
     * Check if error is authentication related
     */
    private static isAuthenticationError(message: string, context?: Record<string, any>): boolean {
        const authIndicators = [
            'unauthorized',
            'authentication',
            'login required',
            'invalid token',
            'expired token',
            'clerk'
        ];

        return authIndicators.some(indicator =>
            message.toLowerCase().includes(indicator.toLowerCase())
        );
    }

    /**
     * Check if error is validation related
     */
    private static isValidationError(message: string, context?: Record<string, any>): boolean {
        const validationIndicators = [
            'validation',
            'invalid input',
            'required field',
            'schema error',
            'zod'
        ];

        return validationIndicators.some(indicator =>
            message.toLowerCase().includes(indicator.toLowerCase())
        );
    }

    /**
     * Categorize CSP violation errors
     */
    private static categorizeCSPViolation(
        error: Error | string,
        context?: Record<string, any>,
        timestamp?: Date
    ): CategorizedError {
        const message = typeof error === 'string' ? error : error.message;

        // Extract CSP details from message
        const cspDetails = this.extractCSPDetails(message, context);

        // Determine severity based on blocked resource
        let severity = ErrorSeverity.MEDIUM;
        let suggestions: string[] = [];

        if (cspDetails.blockedURI.includes('clerk-telemetry')) {
            severity = ErrorSeverity.LOW;
            suggestions = [
                'Add Clerk telemetry domains to CSP connect-src directive',
                'Update next.config.mjs CSP configuration'
            ];
        } else if (cspDetails.blockedURI.includes('maps.googleapis.com')) {
            severity = ErrorSeverity.MEDIUM;
            suggestions = [
                'Add Maps API endpoints to CSP connect-src directive',
                'Verify Maps API key configuration'
            ];
        } else {
            suggestions = [
                'Review CSP configuration in next.config.mjs',
                'Add required domains to appropriate CSP directives'
            ];
        }

        return {
            category: ErrorCategory.CSP_VIOLATION,
            severity,
            actionability: ErrorActionability.ACTIONABLE,
            message,
            originalError: error,
            context: { ...context, cspDetails },
            suggestions,
            timestamp: timestamp || new Date(),
            source: 'csp'
        };
    }

    /**
     * Categorize timeout errors
     */
    private static categorizeTimeoutError(
        error: Error | string,
        context?: Record<string, any>,
        timestamp?: Date
    ): CategorizedError {
        const message = typeof error === 'string' ? error : error.message;

        const timeoutDetails = this.extractTimeoutDetails(message, context);

        let severity = ErrorSeverity.MEDIUM;
        const actionability = ErrorActionability.ACTIONABLE;
        const suggestions: string[] = [];

        // Determine severity based on operation and duration
        if (timeoutDetails.duration > 30000) {
            severity = ErrorSeverity.HIGH;
            suggestions.push('Consider increasing timeout threshold for this operation');
        }

        if (timeoutDetails.operation.includes('gym') || timeoutDetails.operation.includes('platform')) {
            suggestions.push('Implement retry logic with exponential backoff');
            suggestions.push('Add loading states for better UX');
        }

        suggestions.push('Check network connectivity and server performance');

        return {
            category: ErrorCategory.TIMEOUT,
            severity,
            actionability,
            message,
            originalError: error,
            context: { ...context, timeoutDetails },
            suggestions,
            timestamp: timestamp || new Date(),
            source: 'timeout'
        };
    }

    /**
     * Categorize Maps API errors
     */
    private static categorizeMapsAPIError(
        error: Error | string,
        context?: Record<string, any>,
        timestamp?: Date
    ): CategorizedError {
        const message = typeof error === 'string' ? error : error.message;

        const mapsDetails = this.extractMapsAPIDetails(message, context);

        let severity = ErrorSeverity.MEDIUM;
        let actionability = ErrorActionability.ACTIONABLE;
        const suggestions: string[] = [];

        if (mapsDetails.quotaExceeded) {
            severity = ErrorSeverity.HIGH;
            actionability = ErrorActionability.SYSTEM;
            suggestions.push('Check Google Maps API quota and billing');
            suggestions.push('Implement API usage monitoring');
        } else if (message.includes('ERR_BLOCKED_BY_CLIENT')) {
            suggestions.push('Update CSP configuration for Maps API');
            suggestions.push('Check network connectivity');
        } else {
            suggestions.push('Verify Maps API key configuration');
            suggestions.push('Check API key restrictions and permissions');
        }

        return {
            category: ErrorCategory.MAPS_API,
            severity,
            actionability,
            message,
            originalError: error,
            context: { ...context, mapsDetails },
            suggestions,
            timestamp: timestamp || new Date(),
            source: 'maps-api'
        };
    }

    /**
     * Categorize development errors
     */
    private static categorizeDevelopmentError(
        error: Error | string,
        context?: Record<string, any>,
        timestamp?: Date
    ): CategorizedError {
        const message = typeof error === 'string' ? error : error.message;

        const devDetails = this.extractDevelopmentDetails(message, context);

        let severity = ErrorSeverity.LOW;
        let actionability = ErrorActionability.INFORMATIONAL;
        const suggestions: string[] = [];

        if (devDetails.type === 'positioning') {
            actionability = ErrorActionability.ACTIONABLE;
            suggestions.push('Check container CSS positioning properties');
            suggestions.push('Verify scroll offset calculations');
        } else if (devDetails.type === 'development-key') {
            suggestions.push('Replace development keys with production keys for deployment');
        } else if (devDetails.type === 'performance') {
            severity = ErrorSeverity.MEDIUM;
            suggestions.push('Consider optimizing component rendering');
            suggestions.push('Review performance monitoring tools');
        }

        return {
            category: ErrorCategory.DEVELOPMENT,
            severity,
            actionability,
            message,
            originalError: error,
            context: { ...context, devDetails },
            suggestions,
            timestamp: timestamp || new Date(),
            source: 'development'
        };
    }

    /**
     * Categorize tRPC errors
     */
    private static categorizeTRPCError(
        error: Error | string,
        context?: Record<string, any>,
        timestamp?: Date
    ): CategorizedError {
        const message = typeof error === 'string' ? error : error.message;

        return {
            category: ErrorCategory.TRPC,
            severity: ErrorSeverity.MEDIUM,
            actionability: ErrorActionability.ACTIONABLE,
            message,
            originalError: error,
            context,
            suggestions: [
                'Check tRPC procedure implementation',
                'Verify input validation and types',
                'Review server-side error handling'
            ],
            timestamp: timestamp || new Date(),
            source: 'trpc'
        };
    }

    /**
     * Categorize network errors
     */
    private static categorizeNetworkError(
        error: Error | string,
        context?: Record<string, any>,
        timestamp?: Date
    ): CategorizedError {
        const message = typeof error === 'string' ? error : error.message;

        return {
            category: ErrorCategory.NETWORK,
            severity: ErrorSeverity.HIGH,
            actionability: ErrorActionability.SYSTEM,
            message,
            originalError: error,
            context,
            suggestions: [
                'Check network connectivity',
                'Verify server availability',
                'Implement retry logic for network failures'
            ],
            timestamp: timestamp || new Date(),
            source: 'network'
        };
    }

    /**
     * Categorize authentication errors
     */
    private static categorizeAuthenticationError(
        error: Error | string,
        context?: Record<string, any>,
        timestamp?: Date
    ): CategorizedError {
        const message = typeof error === 'string' ? error : error.message;

        return {
            category: ErrorCategory.AUTHENTICATION,
            severity: ErrorSeverity.HIGH,
            actionability: ErrorActionability.USER_ERROR,
            message,
            originalError: error,
            context,
            suggestions: [
                'Check user authentication status',
                'Verify token validity',
                'Redirect to login if necessary'
            ],
            timestamp: timestamp || new Date(),
            source: 'auth'
        };
    }

    /**
     * Categorize validation errors
     */
    private static categorizeValidationError(
        error: Error | string,
        context?: Record<string, any>,
        timestamp?: Date
    ): CategorizedError {
        const message = typeof error === 'string' ? error : error.message;

        return {
            category: ErrorCategory.VALIDATION,
            severity: ErrorSeverity.LOW,
            actionability: ErrorActionability.USER_ERROR,
            message,
            originalError: error,
            context,
            suggestions: [
                'Check input validation rules',
                'Verify required fields are provided',
                'Review data format requirements'
            ],
            timestamp: timestamp || new Date(),
            source: 'validation'
        };
    }

    /**
     * Categorize unknown errors
     */
    private static categorizeUnknownError(
        error: Error | string,
        context?: Record<string, any>,
        timestamp?: Date
    ): CategorizedError {
        const message = typeof error === 'string' ? error : error.message;

        return {
            category: ErrorCategory.UNKNOWN,
            severity: ErrorSeverity.MEDIUM,
            actionability: ErrorActionability.ACTIONABLE,
            message,
            originalError: error,
            context,
            suggestions: [
                'Review error message and stack trace',
                'Check application logs for more context',
                'Consider adding specific error handling for this case'
            ],
            timestamp: timestamp || new Date(),
            source: 'unknown'
        };
    }

    /**
     * Extract CSP violation details from error message
     */
    private static extractCSPDetails(message: string, context?: Record<string, any>): CSPViolationDetails {
        const details: CSPViolationDetails = {
            blockedURI: '',
            violatedDirective: '',
            originalPolicy: ''
        };

        // Extract blocked URI
        const uriMatch = message.match(/(?:refused to (?:connect to|load)|blocked) ['"]?([^'"]+)['"]?/i);
        if (uriMatch && uriMatch[1]) {
            details.blockedURI = uriMatch[1];
        }

        // Extract violated directive
        const directiveMatch = message.match(/violates the following Content Security Policy directive: ['"]?([^'"]+)['"]?/i);
        if (directiveMatch && directiveMatch[1]) {
            details.violatedDirective = directiveMatch[1];
        }

        // Add context details if available
        if (context?.cspViolation) {
            Object.assign(details, context.cspViolation);
        }

        return details;
    }

    /**
     * Extract timeout details from error message and context
     */
    private static extractTimeoutDetails(message: string, context?: Record<string, any>): TimeoutErrorDetails {
        const details: TimeoutErrorDetails = {
            operation: 'unknown',
            duration: 0
        };

        // Extract operation name
        if (context?.operation) {
            details.operation = context.operation;
        } else {
            const operationMatch = message.match(/(?:operation|request|query|mutation):\s*([^\s]+)/i);
            if (operationMatch && operationMatch[1]) {
                details.operation = operationMatch[1];
            }
        }

        // Extract duration
        if (context?.duration) {
            details.duration = context.duration;
        } else {
            const durationMatch = message.match(/(\d+)(?:ms|milliseconds?)/i);
            if (durationMatch && durationMatch[1]) {
                details.duration = parseInt(durationMatch[1]);
            }
        }

        // Extract URL
        if (context?.url) {
            details.url = context.url;
        }

        // Extract retry attempt
        if (context?.retryAttempt) {
            details.retryAttempt = context.retryAttempt;
        }

        return details;
    }

    /**
     * Extract Maps API error details
     */
    private static extractMapsAPIDetails(message: string, context?: Record<string, any>): MapsAPIErrorDetails {
        const details: MapsAPIErrorDetails = {};

        // Check for quota exceeded
        if (message.toLowerCase().includes('quota') || message.toLowerCase().includes('limit')) {
            details.quotaExceeded = true;
        }

        // Extract status code
        const statusMatch = message.match(/status:?\s*(\d{3})/i);
        if (statusMatch && statusMatch[1]) {
            details.statusCode = parseInt(statusMatch[1]);
        }

        // Extract endpoint
        const endpointMatch = message.match(/maps\.googleapis\.com([^\s]+)/i);
        if (endpointMatch && endpointMatch[1]) {
            details.endpoint = endpointMatch[1];
        }

        // Add context details
        if (context?.mapsAPI) {
            Object.assign(details, context.mapsAPI);
        }

        return details;
    }

    /**
     * Extract development error details
     */
    private static extractDevelopmentDetails(message: string, context?: Record<string, any>): DevelopmentErrorDetails {
        let type: DevelopmentErrorDetails['type'] = 'warning';

        if (message.toLowerCase().includes('positioning')) {
            type = 'positioning';
        } else if (message.toLowerCase().includes('development key')) {
            type = 'development-key';
        } else if (message.toLowerCase().includes('api') && message.toLowerCase().includes('limit')) {
            type = 'api-limit';
        } else if (message.toLowerCase().includes('performance')) {
            type = 'performance';
        }

        const details: DevelopmentErrorDetails = { type };

        // Extract component name
        const componentMatch = message.match(/component:\s*([^\s]+)/i);
        if (componentMatch && componentMatch[1]) {
            details.component = componentMatch[1];
        }

        // Add context details
        if (context?.development) {
            Object.assign(details, context.development);
        }

        return details;
    }

    /**
     * Get error priority for sorting/filtering
     */
    static getErrorPriority(categorizedError: CategorizedError): number {
        let priority = 0;

        // Severity weight
        switch (categorizedError.severity) {
            case ErrorSeverity.CRITICAL:
                priority += 1000;
                break;
            case ErrorSeverity.HIGH:
                priority += 100;
                break;
            case ErrorSeverity.MEDIUM:
                priority += 10;
                break;
            case ErrorSeverity.LOW:
                priority += 1;
                break;
        }

        // Actionability weight
        switch (categorizedError.actionability) {
            case ErrorActionability.ACTIONABLE:
                priority += 50;
                break;
            case ErrorActionability.USER_ERROR:
                priority += 30;
                break;
            case ErrorActionability.SYSTEM:
                priority += 20;
                break;
            case ErrorActionability.INFORMATIONAL:
                priority += 5;
                break;
        }

        return priority;
    }

    /**
     * Check if error should be suppressed in development
     */
    static shouldSuppressInDevelopment(categorizedError: CategorizedError): boolean {
        // Suppress low-severity informational development errors
        return categorizedError.category === ErrorCategory.DEVELOPMENT &&
            categorizedError.severity === ErrorSeverity.LOW &&
            categorizedError.actionability === ErrorActionability.INFORMATIONAL;
    }
}
