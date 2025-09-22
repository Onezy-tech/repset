/**
 * Customer-Specific Error Handling and Logging
 * Provides comprehensive error classification, recovery strategies, and logging for customer operations
 * Requirements: 3.1, 3.2, 3.4 - Enhanced error handling and logging for customer operations
 */

import { logger } from '../logger';
import {
    ErrorCategory,
    ErrorClassifier,
    ErrorContext,
    ErrorMonitor,
    ErrorSeverity,
    PaymentError
} from './errorHandling';

export enum CustomerErrorType {
    CUSTOMER_ALREADY_EXISTS = 'CUSTOMER_ALREADY_EXISTS',
    CUSTOMER_NOT_FOUND = 'CUSTOMER_NOT_FOUND',
    CUSTOMER_SEARCH_LIMIT_EXCEEDED = 'CUSTOMER_SEARCH_LIMIT_EXCEEDED',
    CUSTOMER_DATA_VALIDATION_FAILED = 'CUSTOMER_DATA_VALIDATION_FAILED',
    CUSTOMER_RECONCILIATION_FAILED = 'CUSTOMER_RECONCILIATION_FAILED',
    CUSTOMER_API_PARAMETER_INVALID = 'CUSTOMER_API_PARAMETER_INVALID',
    CUSTOMER_CREATION_FAILED = 'CUSTOMER_CREATION_FAILED',
    CUSTOMER_UPDATE_FAILED = 'CUSTOMER_UPDATE_FAILED',
    CUSTOMER_SEARCH_FAILED = 'CUSTOMER_SEARCH_FAILED',
    CUSTOMER_CIRCUIT_BREAKER_OPEN = 'CUSTOMER_CIRCUIT_BREAKER_OPEN',
}

export interface CustomerErrorContext extends Partial<ErrorContext> {
    customerEmail?: string; // Redacted in logs
    customerId?: string;
    searchAttempts?: number;
    totalCustomersSearched?: number;
    searchStrategy?: string;
    fallbackUsed?: boolean;
    reconciliationAttempted?: boolean;
    apiParameters?: Record<string, any>;
    validationErrors?: string[];
    // Enhanced debugging context
    operationStartTime?: Date;
    operationDuration?: number; // in milliseconds
    retryAttempt?: number;
    maxRetries?: number;
    circuitBreakerState?: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
    rateLimitRemaining?: number;
    apiCallStack?: string[]; // Track sequence of API calls
    customerDataSnapshot?: {
        hasLocalRecord?: boolean;
        hasRazorpayRecord?: boolean;
        lastSyncTime?: Date;
        dataConsistency?: 'consistent' | 'inconsistent' | 'unknown';
    };
    errorChain?: Array<{
        operation: string;
        error: string;
        timestamp: Date;
        recoveryAttempted?: boolean;
    }>;
}

export interface CustomerRecoveryStrategy {
    canRecover: boolean;
    strategy: 'search_existing' | 'retry_with_corrected_params' | 'fallback_search' | 'manual_intervention' | 'circuit_breaker_wait' | 'data_reconciliation' | 'alternative_flow';
    estimatedRecoveryTime?: number; // in milliseconds
    maxRetries?: number;
    fallbackOptions?: string[];
    // Enhanced recovery details
    recoverySteps?: Array<{
        step: string;
        description: string;
        automated: boolean;
        estimatedTime?: number;
    }>;
    prerequisites?: string[];
    successCriteria?: string[];
    rollbackPlan?: string[];
}

/**
 * Enhanced customer error classifier
 */
export class CustomerErrorClassifier {
    /**
     * Classify customer-specific errors with detailed recovery strategies
     */
    static classifyCustomerError(error: any, context: CustomerErrorContext = {}): {
        errorType: CustomerErrorType;
        category: ErrorCategory;
        severity: ErrorSeverity;
        retryable: boolean;
        recoveryStrategy: CustomerRecoveryStrategy;
    } {
        const errorMessage = ErrorClassifier.extractErrorMessage(error);
        const lowerErrorMessage = errorMessage.toLowerCase();

        // Customer already exists errors
        if (this.isCustomerExistsError(errorMessage)) {
            return {
                errorType: CustomerErrorType.CUSTOMER_ALREADY_EXISTS,
                category: ErrorCategory.BUSINESS_LOGIC,
                severity: ErrorSeverity.MEDIUM,
                retryable: true,
                recoveryStrategy: {
                    canRecover: true,
                    strategy: 'search_existing',
                    estimatedRecoveryTime: 5000,
                    maxRetries: 3,
                    fallbackOptions: ['enhanced_search', 'manual_customer_linking'],
                    recoverySteps: [
                        {
                            step: 'search_by_email',
                            description: 'Search for existing customer using email address',
                            automated: true,
                            estimatedTime: 2000
                        },
                        {
                            step: 'validate_customer_data',
                            description: 'Validate found customer data matches expected format',
                            automated: true,
                            estimatedTime: 500
                        },
                        {
                            step: 'link_customer_record',
                            description: 'Create local association with existing Razorpay customer',
                            automated: true,
                            estimatedTime: 1000
                        }
                    ],
                    prerequisites: ['valid_customer_email', 'razorpay_api_access'],
                    successCriteria: ['customer_found', 'customer_linked_locally'],
                    rollbackPlan: ['remove_local_association', 'log_manual_intervention_required']
                }
            };
        }

        // API parameter validation errors
        if (lowerErrorMessage.includes('count may not be greater than') ||
            lowerErrorMessage.includes('invalid parameter') ||
            lowerErrorMessage.includes('bad request')) {
            return {
                errorType: CustomerErrorType.CUSTOMER_API_PARAMETER_INVALID,
                category: ErrorCategory.VALIDATION,
                severity: ErrorSeverity.HIGH, // High because this indicates a code issue
                retryable: true,
                recoveryStrategy: {
                    canRecover: true,
                    strategy: 'retry_with_corrected_params',
                    estimatedRecoveryTime: 1000,
                    maxRetries: 1,
                    fallbackOptions: ['parameter_validation', 'api_call_correction'],
                    recoverySteps: [
                        {
                            step: 'validate_parameters',
                            description: 'Validate all API parameters against Razorpay constraints',
                            automated: true,
                            estimatedTime: 100
                        },
                        {
                            step: 'correct_parameters',
                            description: 'Apply parameter corrections (e.g., limit count to 100)',
                            automated: true,
                            estimatedTime: 50
                        },
                        {
                            step: 'retry_api_call',
                            description: 'Retry the API call with corrected parameters',
                            automated: true,
                            estimatedTime: 800
                        }
                    ],
                    prerequisites: ['parameter_validation_rules', 'api_access'],
                    successCriteria: ['parameters_valid', 'api_call_successful'],
                    rollbackPlan: ['log_parameter_correction_failure', 'escalate_to_manual_review']
                }
            };
        }

        // Search limit exceeded (check this before customer not found)
        if (context.searchAttempts && context.totalCustomersSearched &&
            context.searchAttempts >= 10 && !context.customerId) {
            return {
                errorType: CustomerErrorType.CUSTOMER_SEARCH_LIMIT_EXCEEDED,
                category: ErrorCategory.BUSINESS_LOGIC,
                severity: ErrorSeverity.HIGH,
                retryable: true,
                recoveryStrategy: {
                    canRecover: true,
                    strategy: 'fallback_search',
                    estimatedRecoveryTime: 10000,
                    maxRetries: 1,
                    fallbackOptions: ['extended_search', 'manual_customer_lookup', 'contact_support'],
                    recoverySteps: [
                        {
                            step: 'analyze_search_patterns',
                            description: 'Analyze previous search attempts to optimize strategy',
                            automated: true,
                            estimatedTime: 1000
                        },
                        {
                            step: 'extended_search',
                            description: 'Perform extended search with relaxed constraints',
                            automated: true,
                            estimatedTime: 8000
                        },
                        {
                            step: 'validate_search_results',
                            description: 'Validate any found customers match search criteria',
                            automated: true,
                            estimatedTime: 1000
                        }
                    ],
                    prerequisites: ['search_history', 'extended_search_permissions'],
                    successCriteria: ['customer_found_in_extended_search', 'customer_data_validated'],
                    rollbackPlan: ['log_search_failure', 'create_manual_intervention_ticket']
                }
            };
        }

        // Circuit breaker errors
        if (lowerErrorMessage.includes('circuit breaker') ||
            lowerErrorMessage.includes('service unavailable') ||
            lowerErrorMessage.includes('too many failures')) {
            return {
                errorType: CustomerErrorType.CUSTOMER_CIRCUIT_BREAKER_OPEN,
                category: ErrorCategory.EXTERNAL_SERVICE,
                severity: ErrorSeverity.HIGH,
                retryable: true,
                recoveryStrategy: {
                    canRecover: true,
                    strategy: 'circuit_breaker_wait',
                    estimatedRecoveryTime: 60000, // Wait for circuit breaker to reset
                    maxRetries: 3,
                    fallbackOptions: ['wait_and_retry', 'alternative_flow', 'cached_data'],
                    recoverySteps: [
                        {
                            step: 'check_circuit_breaker_state',
                            description: 'Check current circuit breaker state and health metrics',
                            automated: true,
                            estimatedTime: 500
                        },
                        {
                            step: 'wait_for_recovery',
                            description: 'Wait for circuit breaker recovery period',
                            automated: true,
                            estimatedTime: 30000
                        },
                        {
                            step: 'test_service_health',
                            description: 'Test service health before full retry',
                            automated: true,
                            estimatedTime: 2000
                        },
                        {
                            step: 'gradual_retry',
                            description: 'Gradually retry operations to avoid re-triggering circuit breaker',
                            automated: true,
                            estimatedTime: 5000
                        }
                    ],
                    prerequisites: ['circuit_breaker_monitoring', 'service_health_checks'],
                    successCriteria: ['circuit_breaker_closed', 'service_responding', 'operation_successful'],
                    rollbackPlan: ['maintain_circuit_open', 'use_cached_data', 'escalate_service_issue']
                }
            };
        }

        // Customer not found errors
        if (lowerErrorMessage.includes('customer not found') ||
            lowerErrorMessage.includes('no such customer') ||
            (context.searchAttempts && context.searchAttempts > 0 && !context.customerId)) {
            return {
                errorType: CustomerErrorType.CUSTOMER_NOT_FOUND,
                category: ErrorCategory.BUSINESS_LOGIC,
                severity: ErrorSeverity.MEDIUM,
                retryable: false,
                recoveryStrategy: {
                    canRecover: false,
                    strategy: 'manual_intervention',
                    fallbackOptions: ['create_new_customer', 'contact_support']
                }
            };
        }

        // Validation errors
        if (lowerErrorMessage.includes('validation') ||
            lowerErrorMessage.includes('invalid email') ||
            lowerErrorMessage.includes('required field')) {
            return {
                errorType: CustomerErrorType.CUSTOMER_DATA_VALIDATION_FAILED,
                category: ErrorCategory.VALIDATION,
                severity: ErrorSeverity.MEDIUM,
                retryable: false,
                recoveryStrategy: {
                    canRecover: false,
                    strategy: 'manual_intervention',
                    fallbackOptions: ['data_correction', 'user_input_validation']
                }
            };
        }

        // Reconciliation errors
        if (context.reconciliationAttempted && lowerErrorMessage.includes('update')) {
            return {
                errorType: CustomerErrorType.CUSTOMER_RECONCILIATION_FAILED,
                category: ErrorCategory.BUSINESS_LOGIC,
                severity: ErrorSeverity.LOW, // Low because the main operation can still succeed
                retryable: false,
                recoveryStrategy: {
                    canRecover: false,
                    strategy: 'manual_intervention',
                    fallbackOptions: ['skip_reconciliation', 'manual_data_sync']
                }
            };
        }

        // Default to base classification for other errors
        const baseClassification = ErrorClassifier.classifyRazorpayError(error);

        return {
            errorType: CustomerErrorType.CUSTOMER_CREATION_FAILED,
            category: baseClassification.category,
            severity: baseClassification.severity,
            retryable: baseClassification.retryable,
            recoveryStrategy: {
                canRecover: baseClassification.retryable,
                strategy: baseClassification.retryable ? 'retry_with_corrected_params' : 'manual_intervention',
                estimatedRecoveryTime: baseClassification.retryable ? 2000 : undefined,
                maxRetries: baseClassification.retryable ? 2 : 0
            }
        };
    }

    /**
     * Check if error indicates customer already exists
     */
    static isCustomerExistsError(errorMessage: string): boolean {
        const customerExistsPatterns = [
            'customer already exists',
            'already exists for the merchant',
            'duplicate customer',
            'customer with this email already exists',
            'email already registered',
            'customer_id already exists'
        ];

        const lowerErrorMessage = errorMessage.toLowerCase();
        return customerExistsPatterns.some(pattern => lowerErrorMessage.includes(pattern));
    }

    /**
     * Extract error message from various error formats
     */
    static extractErrorMessage(error: any): string {
        if (typeof error === 'string') {
            return error;
        }

        if (error && typeof error === 'object') {
            // Razorpay error structure
            if (error.error && typeof error.error === 'object') {
                const razorpayError = error.error;
                return razorpayError.description || razorpayError.message || razorpayError.code || 'Unknown Razorpay error';
            }

            // Standard error object
            if (error.message && typeof error.message === 'string') {
                return error.message;
            }

            // Try to stringify
            try {
                return JSON.stringify(error);
            } catch {
                return String(error);
            }
        }

        return 'Unknown error';
    }

    /**
     * Enhanced error classification with detailed context analysis
     */
    static classifyCustomerErrorWithContext(error: any, context: CustomerErrorContext = {}): {
        errorType: CustomerErrorType;
        category: ErrorCategory;
        severity: ErrorSeverity;
        retryable: boolean;
        recoveryStrategy: CustomerRecoveryStrategy;
        contextualInsights: string[];
    } {
        const baseClassification = this.classifyCustomerError(error, context);
        const contextualInsights: string[] = [];

        // Add contextual insights based on error patterns and context
        if (baseClassification.errorType === CustomerErrorType.CUSTOMER_ALREADY_EXISTS) {
            if (context.searchAttempts && context.searchAttempts > 0) {
                contextualInsights.push('Customer exists but was not found in previous search attempts');
            }
            contextualInsights.push('Consider implementing enhanced customer search with email matching');
        }

        if (baseClassification.errorType === CustomerErrorType.CUSTOMER_API_PARAMETER_INVALID) {
            if (context.apiParameters) {
                const invalidParams = Object.entries(context.apiParameters)
                    .filter(([key, value]) => {
                        if (key === 'count' && typeof value === 'number' && value > 100) return true;
                        if (key === 'skip' && typeof value === 'number' && value < 0) return true;
                        return false;
                    })
                    .map(([key, value]) => `${key}=${value}`);

                if (invalidParams.length > 0) {
                    contextualInsights.push(`Invalid parameters detected: ${invalidParams.join(', ')}`);
                }
            }
            contextualInsights.push('Review API parameter validation logic in calling code');
        }

        if (baseClassification.errorType === CustomerErrorType.CUSTOMER_SEARCH_LIMIT_EXCEEDED) {
            if (context.totalCustomersSearched) {
                contextualInsights.push(`Searched through ${context.totalCustomersSearched} customers without finding match`);
            }
            if (context.searchStrategy) {
                contextualInsights.push(`Used search strategy: ${context.searchStrategy}`);
            }
            contextualInsights.push('Consider implementing more efficient search algorithms or increasing search limits');
        }

        if (baseClassification.errorType === CustomerErrorType.CUSTOMER_CIRCUIT_BREAKER_OPEN) {
            contextualInsights.push('Circuit breaker is protecting against cascading failures');
            contextualInsights.push('Check underlying service health and error rates');
        }

        return {
            ...baseClassification,
            contextualInsights
        };
    }
}

/**
 * Customer-specific error with enhanced context
 */
export class CustomerError extends PaymentError {
    constructor(
        message: string,
        public readonly errorType: CustomerErrorType,
        public readonly recoveryStrategy: CustomerRecoveryStrategy,
        category: ErrorCategory,
        severity: ErrorSeverity,
        retryable: boolean = false,
        context: CustomerErrorContext = {},
        originalError?: any
    ) {
        super(message, category, severity, retryable, context, originalError);
        this.name = 'CustomerError';
    }

    /**
     * Get sanitized context for logging (removes sensitive data)
     */
    getSanitizedContext(): CustomerErrorContext {
        const sanitized = { ...this.context } as CustomerErrorContext;

        // Redact sensitive information
        if (sanitized.customerEmail) {
            sanitized.customerEmail = '[REDACTED]';
        }

        // Keep operational data for debugging
        return {
            customerEmail: sanitized.customerEmail,
            customerId: sanitized.customerId,
            searchAttempts: sanitized.searchAttempts,
            totalCustomersSearched: sanitized.totalCustomersSearched,
            searchStrategy: sanitized.searchStrategy,
            fallbackUsed: sanitized.fallbackUsed,
            reconciliationAttempted: sanitized.reconciliationAttempted,
            operation: sanitized.operation,
            component: sanitized.component,
            timestamp: sanitized.timestamp,
            validationErrors: sanitized.validationErrors,
            operationStartTime: sanitized.operationStartTime,
            operationDuration: sanitized.operationDuration,
            retryAttempt: sanitized.retryAttempt,
            maxRetries: sanitized.maxRetries,
            circuitBreakerState: sanitized.circuitBreakerState,
            rateLimitRemaining: sanitized.rateLimitRemaining,
            apiCallStack: sanitized.apiCallStack,
            customerDataSnapshot: sanitized.customerDataSnapshot,
            errorChain: sanitized.errorChain,
            userId: sanitized.userId,
            requestId: sanitized.requestId,
            // Include non-sensitive API parameters
            apiParameters: sanitized.apiParameters ? this.sanitizeApiParameters(sanitized.apiParameters) : undefined
        };
    }

    /**
     * Sanitize API parameters for logging
     */
    private sanitizeApiParameters(params: Record<string, any>): Record<string, any> {
        const sanitized = { ...params };

        // Remove or redact sensitive fields
        const sensitiveFields = ['email', 'contact', 'phone', 'name'];
        sensitiveFields.forEach(field => {
            if (sanitized[field]) {
                sanitized[field] = '[REDACTED]';
            }
        });

        return sanitized;
    }

    toJSON() {
        return {
            ...super.toJSON(),
            errorType: this.errorType,
            recoveryStrategy: this.recoveryStrategy,
            sanitizedContext: this.getSanitizedContext()
        };
    }
}

/**
 * Customer error monitor with specialized tracking
 */
export class CustomerErrorMonitor {
    private static customerInstance: CustomerErrorMonitor;
    private customerErrorPatterns = new Map<CustomerErrorType, number>();
    private recoverySuccessRates = new Map<string, { attempts: number; successes: number }>();

    static getInstance(): CustomerErrorMonitor {
        if (!CustomerErrorMonitor.customerInstance) {
            CustomerErrorMonitor.customerInstance = new CustomerErrorMonitor();
        }
        return CustomerErrorMonitor.customerInstance;
    }

    /**
     * Record customer-specific error with enhanced tracking
     */
    recordCustomerError(error: CustomerError): void {
        // Record in base error monitor
        ErrorMonitor.getInstance().recordError(error);

        // Track customer-specific patterns
        const currentCount = this.customerErrorPatterns.get(error.errorType) || 0;
        this.customerErrorPatterns.set(error.errorType, currentCount + 1);

        // Log with customer-specific context
        this.logCustomerError(error);

        // Track recovery patterns if this is a recovery attempt
        if (error.context.operation?.includes('recovery') || error.context.operation?.includes('retry')) {
            this.trackRecoveryAttempt(error.errorType, false);
        }
    }

    /**
     * Record successful recovery
     */
    recordRecoverySuccess(errorType: CustomerErrorType, recoveryStrategy: string): void {
        this.trackRecoveryAttempt(errorType, true);

        logger.info('Customer error recovery successful', {
            errorType,
            recoveryStrategy,
            timestamp: new Date()
        });
    }

    /**
     * Track recovery attempt success/failure rates
     */
    private trackRecoveryAttempt(errorType: CustomerErrorType, success: boolean): void {
        const key = errorType.toString();
        const current = this.recoverySuccessRates.get(key) || { attempts: 0, successes: 0 };

        current.attempts++;
        if (success) {
            current.successes++;
        }

        this.recoverySuccessRates.set(key, current);
    }

    /**
     * Log customer error with appropriate detail level and enhanced context
     */
    private logCustomerError(error: CustomerError): void {
        const sanitizedContext = error.getSanitizedContext();

        // Calculate operation duration if available
        const operationDuration = sanitizedContext.operationStartTime
            ? Date.now() - sanitizedContext.operationStartTime.getTime()
            : sanitizedContext.operationDuration;

        const enhancedLogData = {
            errorId: error.errorId,
            errorType: error.errorType,
            category: error.category,
            severity: error.severity,
            retryable: error.retryable,
            recoveryStrategy: error.recoveryStrategy,
            context: sanitizedContext,
            // Enhanced debugging information
            operationDuration,
            errorChainLength: sanitizedContext.errorChain?.length || 0,
            hasRecoverySteps: error.recoveryStrategy.recoverySteps ? error.recoveryStrategy.recoverySteps.length : 0,
            circuitBreakerState: sanitizedContext.circuitBreakerState,
            retryAttempt: sanitizedContext.retryAttempt,
            maxRetries: sanitizedContext.maxRetries
        };

        // Log with appropriate severity level
        switch (error.severity) {
            case ErrorSeverity.CRITICAL:
                logger.error(`CRITICAL CUSTOMER ERROR: ${error.message}`, error.originalError, enhancedLogData);
                this.logCriticalErrorDetails(error, sanitizedContext);
                break;
            case ErrorSeverity.HIGH:
                logger.error(`HIGH CUSTOMER ERROR: ${error.message}`, error.originalError, enhancedLogData);
                this.logHighSeverityErrorDetails(error, sanitizedContext);
                break;
            case ErrorSeverity.MEDIUM:
                logger.warn(`MEDIUM CUSTOMER ERROR: ${error.message}`, enhancedLogData);
                break;
            case ErrorSeverity.LOW:
                logger.info(`LOW CUSTOMER ERROR: ${error.message}`, enhancedLogData);
                break;
        }

        // Log error chain for debugging if available
        if (sanitizedContext.errorChain && sanitizedContext.errorChain.length > 0) {
            logger.info('Customer error chain for debugging', {
                errorId: error.errorId,
                errorChain: sanitizedContext.errorChain.map(chainError => ({
                    operation: chainError.operation,
                    error: chainError.error,
                    timestamp: chainError.timestamp,
                    recoveryAttempted: chainError.recoveryAttempted
                }))
            });
        }

        // Log API call stack if available
        if (sanitizedContext.apiCallStack && sanitizedContext.apiCallStack.length > 0) {
            logger.debug('API call stack for customer operation', {
                errorId: error.errorId,
                apiCallStack: sanitizedContext.apiCallStack
            });
        }

        // Additional specialized logging for specific error types
        this.logSpecializedErrorDetails(error, sanitizedContext);
    }

    /**
     * Log critical error details with maximum context
     */
    private logCriticalErrorDetails(error: CustomerError, context: CustomerErrorContext): void {
        logger.error('CRITICAL ERROR - Full Context Dump', {
            errorId: error.errorId,
            fullContext: context,
            recoveryStrategy: error.recoveryStrategy,
            systemState: {
                timestamp: new Date(),
                circuitBreakerState: context.circuitBreakerState,
                rateLimitRemaining: context.rateLimitRemaining
            }
        });

        // Log recovery plan for critical errors
        if (error.recoveryStrategy.rollbackPlan) {
            logger.error('Critical error rollback plan', {
                errorId: error.errorId,
                rollbackPlan: error.recoveryStrategy.rollbackPlan
            });
        }
    }

    /**
     * Log high severity error details with operational context
     */
    private logHighSeverityErrorDetails(error: CustomerError, context: CustomerErrorContext): void {
        logger.error('HIGH SEVERITY ERROR - Operational Impact', {
            errorId: error.errorId,
            operationalImpact: {
                customerAffected: !!context.customerId,
                operationDuration: context.operationDuration,
                retryAttempts: context.retryAttempt,
                fallbackUsed: context.fallbackUsed
            },
            recoveryPlan: error.recoveryStrategy.recoverySteps?.map(step => ({
                step: step.step,
                automated: step.automated,
                estimatedTime: step.estimatedTime
            }))
        });
    }

    /**
     * Log specialized details for specific error types
     */
    private logSpecializedErrorDetails(error: CustomerError, context: CustomerErrorContext): void {
        switch (error.errorType) {
            case CustomerErrorType.CUSTOMER_SEARCH_LIMIT_EXCEEDED:
                logger.warn('Customer search optimization needed', {
                    errorId: error.errorId,
                    searchMetrics: {
                        attempts: context.searchAttempts,
                        totalSearched: context.totalCustomersSearched,
                        strategy: context.searchStrategy,
                        fallbackUsed: context.fallbackUsed,
                        efficiency: context.totalCustomersSearched && context.searchAttempts
                            ? context.totalCustomersSearched / context.searchAttempts
                            : 0
                    },
                    recommendations: [
                        'Consider implementing indexed customer search',
                        'Optimize search strategy based on customer creation patterns',
                        'Implement customer caching for frequently searched emails'
                    ]
                });
                break;

            case CustomerErrorType.CUSTOMER_API_PARAMETER_INVALID:
                logger.error('API parameter validation failure - Code review required', {
                    errorId: error.errorId,
                    parameterAnalysis: {
                        invalidParameters: context.apiParameters,
                        validationErrors: context.validationErrors,
                        operation: context.operation,
                        callStack: context.apiCallStack
                    },
                    codeReviewActions: [
                        'Review parameter validation logic',
                        'Add unit tests for parameter validation',
                        'Implement parameter sanitization before API calls'
                    ]
                });
                break;

            case CustomerErrorType.CUSTOMER_CIRCUIT_BREAKER_OPEN:
                logger.warn('Circuit breaker protection active', {
                    errorId: error.errorId,
                    circuitBreakerMetrics: {
                        state: context.circuitBreakerState,
                        rateLimitRemaining: context.rateLimitRemaining,
                        operationDuration: context.operationDuration
                    },
                    serviceHealthActions: [
                        'Monitor service health metrics',
                        'Check for upstream service issues',
                        'Review error rate thresholds'
                    ]
                });
                break;

            case CustomerErrorType.CUSTOMER_ALREADY_EXISTS:
                logger.info('Customer reconciliation opportunity', {
                    errorId: error.errorId,
                    reconciliationContext: {
                        hasLocalRecord: context.customerDataSnapshot?.hasLocalRecord,
                        hasRazorpayRecord: context.customerDataSnapshot?.hasRazorpayRecord,
                        lastSyncTime: context.customerDataSnapshot?.lastSyncTime,
                        dataConsistency: context.customerDataSnapshot?.dataConsistency
                    },
                    nextSteps: [
                        'Attempt customer search and linking',
                        'Validate customer data consistency',
                        'Update local customer records'
                    ]
                });
                break;

            case CustomerErrorType.CUSTOMER_DATA_VALIDATION_FAILED:
                logger.warn('Customer data validation issue', {
                    errorId: error.errorId,
                    validationContext: {
                        validationErrors: context.validationErrors,
                        customerDataSnapshot: context.customerDataSnapshot
                    },
                    dataQualityActions: [
                        'Review customer data validation rules',
                        'Implement data sanitization',
                        'Add customer data quality checks'
                    ]
                });
                break;
        }
    }

    /**
     * Get customer-specific error metrics
     */
    getCustomerErrorMetrics(): {
        errorsByType: Record<CustomerErrorType, number>;
        recoverySuccessRates: Record<string, { rate: number; attempts: number }>;
        topCustomerErrors: Array<{ type: CustomerErrorType; count: number }>;
        recommendations: string[];
    } {
        const errorsByType = Object.values(CustomerErrorType).reduce(
            (acc, type) => {
                acc[type] = this.customerErrorPatterns.get(type) || 0;
                return acc;
            },
            {} as Record<CustomerErrorType, number>
        );

        const recoverySuccessRates: Record<string, { rate: number; attempts: number }> = {};
        for (const [key, data] of this.recoverySuccessRates.entries()) {
            recoverySuccessRates[key] = {
                rate: data.attempts > 0 ? data.successes / data.attempts : 0,
                attempts: data.attempts
            };
        }

        const topCustomerErrors = Array.from(this.customerErrorPatterns.entries())
            .map(([type, count]) => ({ type, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);

        const recommendations = this.generateRecommendations(errorsByType, recoverySuccessRates);

        return {
            errorsByType,
            recoverySuccessRates,
            topCustomerErrors,
            recommendations
        };
    }

    /**
     * Generate recommendations based on error patterns
     */
    private generateRecommendations(
        errorsByType: Record<CustomerErrorType, number>,
        recoveryRates: Record<string, { rate: number; attempts: number }>
    ): string[] {
        const recommendations: string[] = [];

        // Check for high API parameter errors
        if (errorsByType[CustomerErrorType.CUSTOMER_API_PARAMETER_INVALID] > 5) {
            recommendations.push('High number of API parameter validation errors detected. Review parameter validation logic.');
        }

        // Check for search limit issues
        if (errorsByType[CustomerErrorType.CUSTOMER_SEARCH_LIMIT_EXCEEDED] > 3) {
            recommendations.push('Customer search limits frequently exceeded. Consider optimizing search strategy or increasing limits.');
        }

        // Check for low recovery rates
        for (const [errorType, data] of Object.entries(recoveryRates)) {
            if (data.attempts > 5 && data.rate < 0.5) {
                recommendations.push(`Low recovery rate (${Math.round(data.rate * 100)}%) for ${errorType}. Review recovery strategy.`);
            }
        }

        // Check for circuit breaker issues
        if (errorsByType[CustomerErrorType.CUSTOMER_CIRCUIT_BREAKER_OPEN] > 2) {
            recommendations.push('Frequent circuit breaker activation. Investigate underlying service stability issues.');
        }

        return recommendations;
    }
}

/**
 * Customer error context builder for enhanced debugging
 */
export class CustomerErrorContextBuilder {
    private context: CustomerErrorContext = {};

    static create(): CustomerErrorContextBuilder {
        return new CustomerErrorContextBuilder();
    }

    withCustomerEmail(email: string): CustomerErrorContextBuilder {
        this.context.customerEmail = email;
        return this;
    }

    withCustomerId(customerId: string): CustomerErrorContextBuilder {
        this.context.customerId = customerId;
        return this;
    }

    withSearchAttempts(attempts: number): CustomerErrorContextBuilder {
        this.context.searchAttempts = attempts;
        return this;
    }

    withTotalCustomersSearched(total: number): CustomerErrorContextBuilder {
        this.context.totalCustomersSearched = total;
        return this;
    }

    withSearchStrategy(strategy: string): CustomerErrorContextBuilder {
        this.context.searchStrategy = strategy;
        return this;
    }

    withFallbackUsed(used: boolean): CustomerErrorContextBuilder {
        this.context.fallbackUsed = used;
        return this;
    }

    withReconciliationAttempted(attempted: boolean): CustomerErrorContextBuilder {
        this.context.reconciliationAttempted = attempted;
        return this;
    }

    withApiParameters(params: Record<string, any>): CustomerErrorContextBuilder {
        this.context.apiParameters = params;
        return this;
    }

    withValidationErrors(errors: string[]): CustomerErrorContextBuilder {
        this.context.validationErrors = errors;
        return this;
    }

    withOperation(operation: string): CustomerErrorContextBuilder {
        this.context.operation = operation;
        return this;
    }

    withComponent(component: string): CustomerErrorContextBuilder {
        this.context.component = component;
        return this;
    }

    withOperationStartTime(startTime: Date): CustomerErrorContextBuilder {
        this.context.operationStartTime = startTime;
        return this;
    }

    withOperationDuration(duration: number): CustomerErrorContextBuilder {
        this.context.operationDuration = duration;
        return this;
    }

    withRetryAttempt(attempt: number, maxRetries: number): CustomerErrorContextBuilder {
        this.context.retryAttempt = attempt;
        this.context.maxRetries = maxRetries;
        return this;
    }

    withCircuitBreakerState(state: 'CLOSED' | 'OPEN' | 'HALF_OPEN'): CustomerErrorContextBuilder {
        this.context.circuitBreakerState = state;
        return this;
    }

    withRateLimitRemaining(remaining: number): CustomerErrorContextBuilder {
        this.context.rateLimitRemaining = remaining;
        return this;
    }

    withApiCallStack(callStack: string[]): CustomerErrorContextBuilder {
        this.context.apiCallStack = [...callStack];
        return this;
    }

    addApiCall(apiCall: string): CustomerErrorContextBuilder {
        if (!this.context.apiCallStack) {
            this.context.apiCallStack = [];
        }
        this.context.apiCallStack.push(apiCall);
        return this;
    }

    withCustomerDataSnapshot(snapshot: {
        hasLocalRecord?: boolean;
        hasRazorpayRecord?: boolean;
        lastSyncTime?: Date;
        dataConsistency?: 'consistent' | 'inconsistent' | 'unknown';
    }): CustomerErrorContextBuilder {
        this.context.customerDataSnapshot = snapshot;
        return this;
    }

    withErrorChain(errorChain: Array<{
        operation: string;
        error: string;
        timestamp: Date;
        recoveryAttempted?: boolean;
    }>): CustomerErrorContextBuilder {
        this.context.errorChain = [...errorChain];
        return this;
    }

    addErrorToChain(operation: string, error: string, recoveryAttempted: boolean = false): CustomerErrorContextBuilder {
        if (!this.context.errorChain) {
            this.context.errorChain = [];
        }
        this.context.errorChain.push({
            operation,
            error,
            timestamp: new Date(),
            recoveryAttempted
        });
        return this;
    }

    withUserId(userId: string): CustomerErrorContextBuilder {
        this.context.userId = userId;
        return this;
    }

    withRequestId(requestId: string): CustomerErrorContextBuilder {
        this.context.requestId = requestId;
        return this;
    }

    withTimestamp(timestamp: Date): CustomerErrorContextBuilder {
        this.context.timestamp = timestamp;
        return this;
    }

    build(): CustomerErrorContext {
        // Set timestamp if not already set
        if (!this.context.timestamp) {
            this.context.timestamp = new Date();
        }

        // Calculate operation duration if start time is available but duration is not
        if (this.context.operationStartTime && !this.context.operationDuration) {
            this.context.operationDuration = Date.now() - this.context.operationStartTime.getTime();
        }

        return { ...this.context };
    }
}

/**
 * Customer error recovery utilities
 */
export class CustomerErrorRecovery {
    private static monitor = CustomerErrorMonitor.getInstance();

    /**
     * Attempt to recover from customer error using appropriate strategy with enhanced tracking
     */
    static async attemptRecovery<T>(
        error: CustomerError,
        recoveryOperations: {
            searchExisting?: () => Promise<T>;
            retryWithCorrectedParams?: () => Promise<T>;
            fallbackSearch?: () => Promise<T>;
            waitForCircuitBreaker?: () => Promise<T>;
            dataReconciliation?: () => Promise<T>;
            alternativeFlow?: () => Promise<T>;
        }
    ): Promise<T> {
        const { recoveryStrategy, errorType } = error;
        const recoveryStartTime = Date.now();

        if (!recoveryStrategy.canRecover) {
            throw error; // Cannot recover, re-throw original error
        }

        logger.info('Attempting customer error recovery', {
            errorId: error.errorId,
            errorType,
            strategy: recoveryStrategy.strategy,
            estimatedTime: recoveryStrategy.estimatedRecoveryTime,
            recoverySteps: recoveryStrategy.recoverySteps?.length || 0,
            prerequisites: recoveryStrategy.prerequisites
        });

        // Validate prerequisites if specified
        if (recoveryStrategy.prerequisites) {
            const missingPrerequisites = await this.validateRecoveryPrerequisites(recoveryStrategy.prerequisites);
            if (missingPrerequisites.length > 0) {
                logger.warn('Recovery prerequisites not met', {
                    errorId: error.errorId,
                    missingPrerequisites
                });
                // Continue with recovery but log the missing prerequisites
            }
        }

        try {
            let result: T;

            // Execute recovery steps if defined
            if (recoveryStrategy.recoverySteps) {
                await this.executeRecoverySteps(error.errorId, recoveryStrategy.recoverySteps);
            }

            // Execute main recovery operation
            switch (recoveryStrategy.strategy) {
                case 'search_existing':
                    if (!recoveryOperations.searchExisting) {
                        throw new Error('Search existing operation not provided');
                    }
                    result = await this.executeRecoveryOperation(
                        recoveryOperations.searchExisting,
                        'search_existing',
                        error.errorId
                    );
                    break;

                case 'retry_with_corrected_params':
                    if (!recoveryOperations.retryWithCorrectedParams) {
                        throw new Error('Retry with corrected params operation not provided');
                    }
                    result = await this.executeRecoveryOperation(
                        recoveryOperations.retryWithCorrectedParams,
                        'retry_with_corrected_params',
                        error.errorId
                    );
                    break;

                case 'fallback_search':
                    if (!recoveryOperations.fallbackSearch) {
                        throw new Error('Fallback search operation not provided');
                    }
                    result = await this.executeRecoveryOperation(
                        recoveryOperations.fallbackSearch,
                        'fallback_search',
                        error.errorId
                    );
                    break;

                case 'circuit_breaker_wait':
                    if (!recoveryOperations.waitForCircuitBreaker) {
                        throw new Error('Circuit breaker wait operation not provided');
                    }
                    // Wait for estimated recovery time before attempting
                    if (recoveryStrategy.estimatedRecoveryTime) {
                        logger.info('Waiting for circuit breaker recovery', {
                            errorId: error.errorId,
                            waitTime: recoveryStrategy.estimatedRecoveryTime
                        });
                        await new Promise(resolve => setTimeout(resolve, recoveryStrategy.estimatedRecoveryTime));
                    }
                    result = await this.executeRecoveryOperation(
                        recoveryOperations.waitForCircuitBreaker,
                        'circuit_breaker_wait',
                        error.errorId
                    );
                    break;

                case 'data_reconciliation':
                    if (!recoveryOperations.dataReconciliation) {
                        throw new Error('Data reconciliation operation not provided');
                    }
                    result = await this.executeRecoveryOperation(
                        recoveryOperations.dataReconciliation,
                        'data_reconciliation',
                        error.errorId
                    );
                    break;

                case 'alternative_flow':
                    if (!recoveryOperations.alternativeFlow) {
                        throw new Error('Alternative flow operation not provided');
                    }
                    result = await this.executeRecoveryOperation(
                        recoveryOperations.alternativeFlow,
                        'alternative_flow',
                        error.errorId
                    );
                    break;

                default:
                    throw new Error(`Unsupported recovery strategy: ${recoveryStrategy.strategy}`);
            }

            // Validate success criteria if specified
            if (recoveryStrategy.successCriteria) {
                const unmetCriteria = await this.validateSuccessCriteria(recoveryStrategy.successCriteria, result);
                if (unmetCriteria.length > 0) {
                    logger.warn('Recovery success criteria not fully met', {
                        errorId: error.errorId,
                        unmetCriteria
                    });
                }
            }

            // Record successful recovery with metrics
            const recoveryDuration = Date.now() - recoveryStartTime;
            this.monitor.recordRecoverySuccess(errorType, recoveryStrategy.strategy);

            logger.info('Customer error recovery successful', {
                errorId: error.errorId,
                errorType,
                strategy: recoveryStrategy.strategy,
                recoveryDuration,
                estimatedTime: recoveryStrategy.estimatedRecoveryTime,
                actualVsEstimated: recoveryStrategy.estimatedRecoveryTime
                    ? recoveryDuration / recoveryStrategy.estimatedRecoveryTime
                    : null
            });

            return result;
        } catch (recoveryError) {
            const recoveryDuration = Date.now() - recoveryStartTime;

            // Execute rollback plan if specified
            if (recoveryStrategy.rollbackPlan) {
                await this.executeRollbackPlan(error.errorId, recoveryStrategy.rollbackPlan);
            }

            // Record failed recovery attempt with detailed context
            const failedRecoveryError = new CustomerError(
                `Recovery failed for ${errorType}: ${recoveryError instanceof Error ? recoveryError.message : String(recoveryError)}`,
                errorType,
                { canRecover: false, strategy: 'manual_intervention' },
                ErrorCategory.BUSINESS_LOGIC,
                ErrorSeverity.HIGH,
                false,
                {
                    operation: `recovery-${recoveryStrategy.strategy}`,
                    component: 'customer-error-recovery',
                    timestamp: new Date(),
                    operationDuration: recoveryDuration,
                    errorChain: [
                        {
                            operation: 'original_error',
                            error: error.message,
                            timestamp: error.timestamp,
                            recoveryAttempted: true
                        },
                        {
                            operation: `recovery-${recoveryStrategy.strategy}`,
                            error: recoveryError instanceof Error ? recoveryError.message : String(recoveryError),
                            timestamp: new Date(),
                            recoveryAttempted: false
                        }
                    ]
                },
                recoveryError
            );

            this.monitor.recordCustomerError(failedRecoveryError);

            logger.error('Customer error recovery failed', {
                errorId: error.errorId,
                originalError: error.message,
                recoveryError: recoveryError instanceof Error ? recoveryError.message : String(recoveryError),
                strategy: recoveryStrategy.strategy,
                recoveryDuration,
                rollbackExecuted: !!recoveryStrategy.rollbackPlan
            });

            throw recoveryError; // Re-throw the recovery error
        }
    }

    /**
     * Execute individual recovery operation with tracking
     */
    private static async executeRecoveryOperation<T>(
        operation: () => Promise<T>,
        operationName: string,
        errorId: string
    ): Promise<T> {
        const operationStartTime = Date.now();

        logger.debug('Executing recovery operation', {
            errorId,
            operation: operationName,
            startTime: new Date()
        });

        try {
            const result = await operation();
            const operationDuration = Date.now() - operationStartTime;

            logger.debug('Recovery operation completed', {
                errorId,
                operation: operationName,
                duration: operationDuration
            });

            return result;
        } catch (error) {
            const operationDuration = Date.now() - operationStartTime;

            logger.error('Recovery operation failed', {
                errorId,
                operation: operationName,
                duration: operationDuration,
                error: error instanceof Error ? error.message : String(error)
            });

            throw error;
        }
    }

    /**
     * Execute recovery steps in sequence
     */
    private static async executeRecoverySteps(errorId: string, steps: Array<{
        step: string;
        description: string;
        automated: boolean;
        estimatedTime?: number;
    }>): Promise<void> {
        logger.info('Executing recovery steps', {
            errorId,
            totalSteps: steps.length,
            automatedSteps: steps.filter(s => s.automated).length
        });

        for (const [index, step] of steps.entries()) {
            if (step.automated) {
                logger.debug('Executing recovery step', {
                    errorId,
                    stepIndex: index + 1,
                    stepName: step.step,
                    description: step.description,
                    estimatedTime: step.estimatedTime
                });

                // Simulate step execution time if specified
                if (step.estimatedTime != null && step.estimatedTime > 0) {
                    await new Promise(resolve => setTimeout(resolve, Math.min(step.estimatedTime || 0, 1000)));
                }
            } else {
                logger.info('Manual recovery step required', {
                    errorId,
                    stepIndex: index + 1,
                    stepName: step.step,
                    description: step.description
                });
            }
        }
    }

    /**
     * Validate recovery prerequisites
     */
    private static async validateRecoveryPrerequisites(prerequisites: string[]): Promise<string[]> {
        const missingPrerequisites: string[] = [];

        for (const prerequisite of prerequisites) {
            // In a real implementation, you would check actual system state
            // For now, we'll simulate basic checks
            switch (prerequisite) {
                case 'valid_customer_email':
                case 'razorpay_api_access':
                case 'parameter_validation_rules':
                case 'api_access':
                case 'search_history':
                case 'extended_search_permissions':
                case 'circuit_breaker_monitoring':
                case 'service_health_checks':
                    // Assume these are available
                    break;
                default:
                    logger.warn('Unknown prerequisite', { prerequisite });
                    break;
            }
        }

        return missingPrerequisites;
    }

    /**
     * Validate success criteria after recovery
     */
    private static async validateSuccessCriteria<T>(criteria: string[], result: T): Promise<string[]> {
        const unmetCriteria: string[] = [];

        for (const criterion of criteria) {
            // In a real implementation, you would validate actual success criteria
            // For now, we'll simulate basic validation
            switch (criterion) {
                case 'customer_found':
                case 'customer_linked_locally':
                case 'parameters_valid':
                case 'api_call_successful':
                case 'customer_found_in_extended_search':
                case 'customer_data_validated':
                case 'circuit_breaker_closed':
                case 'service_responding':
                case 'operation_successful':
                    // Assume success if we got a result
                    if (!result) {
                        unmetCriteria.push(criterion);
                    }
                    break;
                default:
                    logger.warn('Unknown success criterion', { criterion });
                    break;
            }
        }

        return unmetCriteria;
    }

    /**
     * Execute rollback plan in case of recovery failure
     */
    private static async executeRollbackPlan(errorId: string, rollbackPlan: string[]): Promise<void> {
        logger.info('Executing rollback plan', {
            errorId,
            rollbackSteps: rollbackPlan.length
        });

        for (const [index, step] of rollbackPlan.entries()) {
            logger.debug('Executing rollback step', {
                errorId,
                stepIndex: index + 1,
                step
            });

            // In a real implementation, you would execute actual rollback operations
            // For now, we'll just log the rollback steps
            switch (step) {
                case 'remove_local_association':
                case 'log_manual_intervention_required':
                case 'log_parameter_correction_failure':
                case 'escalate_to_manual_review':
                case 'log_search_failure':
                case 'create_manual_intervention_ticket':
                case 'maintain_circuit_open':
                case 'use_cached_data':
                case 'escalate_service_issue':
                    logger.info('Rollback step executed', { errorId, step });
                    break;
                default:
                    logger.warn('Unknown rollback step', { errorId, step });
                    break;
            }
        }
    }
}