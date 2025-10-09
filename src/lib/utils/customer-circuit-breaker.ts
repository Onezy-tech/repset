/**
 * Customer Circuit Breaker Recovery Mechanisms
 * Implements comprehensive circuit breaker recovery strategies for customer operations
 * Requirements: 3.3, 3.4 - Circuit breaker recovery and graceful degradation
 */

import { logger } from '../logger';
import {
    CustomerError,
    CustomerErrorContext,
    CustomerErrorType,
    CustomerRecoveryStrategy
} from './customer-error-handling';
import { ErrorCategory, ErrorSeverity } from './errorHandling';
import { CircuitBreaker } from './retry';

export interface CustomerCircuitBreakerConfig {
    failureThreshold: number;
    recoveryTimeoutMs: number;
    halfOpenMaxAttempts: number;
    healthCheckIntervalMs: number;
    gracefulDegradationEnabled: boolean;
    alternativeLookupEnabled: boolean;
    cacheEnabled: boolean;
    cacheTtlMs: number;
}

export interface CustomerLookupCache {
    email: string;
    customerId: string;
    customerData: any;
    timestamp: number;
    source: 'razorpay' | 'local' | 'fallback';
}

export interface AlternativeLookupResult {
    success: boolean;
    customerId?: string;
    customerData?: any;
    source: 'cache' | 'local_db' | 'fallback_api' | 'manual_intervention';
    confidence: 'high' | 'medium' | 'low';
    requiresValidation: boolean;
}

export interface CircuitBreakerHealthMetrics {
    state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
    failures: number;
    lastFailureTime: number;
    successRate: number;
    averageResponseTime: number;
    lastHealthCheck: number;
    recoveryAttempts: number;
    alternativeLookupUsage: number;
    cacheHitRate: number;
}

/**
 * Enhanced Circuit Breaker for Customer Operations
 */
export class CustomerCircuitBreaker extends CircuitBreaker {
    private healthMetrics: CircuitBreakerHealthMetrics;
    private lookupCache = new Map<string, CustomerLookupCache>();
    private healthCheckTimer?: NodeJS.Timeout;
    private recoveryAttempts = 0;
    private alternativeLookupUsage = 0;
    private cacheHits = 0;
    private totalRequests = 0;
    private responseTimes: number[] = [];

    constructor(
        private config: CustomerCircuitBreakerConfig = {
            failureThreshold: 5,
            recoveryTimeoutMs: 60000,
            halfOpenMaxAttempts: 3,
            healthCheckIntervalMs: 30000,
            gracefulDegradationEnabled: true,
            alternativeLookupEnabled: true,
            cacheEnabled: true,
            cacheTtlMs: 300000 // 5 minutes
        }
    ) {
        super(config.failureThreshold, config.recoveryTimeoutMs, 'customer-operations');

        this.healthMetrics = {
            state: 'CLOSED',
            failures: 0,
            lastFailureTime: 0,
            successRate: 100,
            averageResponseTime: 0,
            lastHealthCheck: Date.now(),
            recoveryAttempts: 0,
            alternativeLookupUsage: 0,
            cacheHitRate: 0
        };

        this.startHealthMonitoring();
    }

    /**
     * Execute customer operation with circuit breaker protection and recovery
     */
    async executeCustomerOperation<T>(
        operation: () => Promise<T>,
        context: CustomerErrorContext,
        alternativeLookup?: () => Promise<AlternativeLookupResult>
    ): Promise<T> {
        const startTime = Date.now();
        this.totalRequests++;

        try {
            // Check if we can use cached result
            if (this.config.cacheEnabled && context.customerEmail) {
                const cachedResult = this.getCachedCustomer(context.customerEmail);
                if (cachedResult) {
                    this.cacheHits++;
                    logger.debug('Using cached customer data', {
                        customerEmail: this.redactEmail(context.customerEmail),
                        cacheAge: Date.now() - cachedResult.timestamp,
                        source: cachedResult.source
                    });
                    return cachedResult.customerData as T;
                }
            }

            // Try primary operation through circuit breaker
            const result = await this.execute(async () => {
                const operationResult = await operation();

                // Cache successful result
                if (this.config.cacheEnabled && context.customerEmail && operationResult) {
                    this.cacheCustomer(context.customerEmail, operationResult, 'razorpay');
                }

                return operationResult;
            });

            // Record success metrics
            this.recordResponseTime(Date.now() - startTime);
            return result;

        } catch (error) {
            // Circuit breaker is open or operation failed
            if (this.isCircuitBreakerError(error)) {
                logger.warn('Circuit breaker is open, attempting alternative lookup', {
                    customerEmail: context.customerEmail ? this.redactEmail(context.customerEmail) : undefined,
                    circuitBreakerState: this.getState().state,
                    alternativeLookupEnabled: this.config.alternativeLookupEnabled
                });

                // Try alternative lookup if available and enabled
                if (this.config.alternativeLookupEnabled && alternativeLookup) {
                    return await this.executeAlternativeLookup(alternativeLookup, context);
                }

                // Apply graceful degradation
                if (this.config.gracefulDegradationEnabled) {
                    return await this.applyGracefulDegradation(context);
                }
            }

            // Record failure metrics
            this.recordResponseTime(Date.now() - startTime);
            throw error;
        }
    }

    /**
     * Execute alternative customer lookup when circuit breaker is open
     */
    private async executeAlternativeLookup<T>(
        alternativeLookup: () => Promise<AlternativeLookupResult>,
        context: CustomerErrorContext
    ): Promise<T> {
        this.alternativeLookupUsage++;

        try {
            const result = await alternativeLookup();

            if (result.success && result.customerData) {
                logger.info('Alternative customer lookup successful', {
                    customerEmail: context.customerEmail ? this.redactEmail(context.customerEmail) : undefined,
                    source: result.source,
                    confidence: result.confidence,
                    requiresValidation: result.requiresValidation
                });

                // Cache alternative lookup result
                if (this.config.cacheEnabled && context.customerEmail) {
                    this.cacheCustomer(context.customerEmail, result.customerData, 'fallback');
                }

                return result.customerData as T;
            }

            throw new CustomerError(
                'Alternative customer lookup failed',
                CustomerErrorType.CUSTOMER_NOT_FOUND,
                { canRecover: false, strategy: 'manual_intervention' } as CustomerRecoveryStrategy,
                ErrorCategory.EXTERNAL_SERVICE,
                ErrorSeverity.HIGH,
                false,
                context
            );

        } catch (error) {
            logger.error('Alternative customer lookup failed', {
                customerEmail: context.customerEmail ? this.redactEmail(context.customerEmail) : undefined,
                error: error instanceof Error ? error.message : String(error)
            });
            throw error;
        }
    }

    /**
     * Apply graceful degradation strategies
     */
    private async applyGracefulDegradation<T>(context: CustomerErrorContext): Promise<T> {
        logger.info('Applying graceful degradation for customer operation', {
            customerEmail: context.customerEmail ? this.redactEmail(context.customerEmail) : undefined,
            operation: context.operation
        });

        // Strategy 1: Return cached data if available (even if expired)
        if (this.config.cacheEnabled && context.customerEmail) {
            const expiredCache = this.getCachedCustomer(context.customerEmail, true);
            if (expiredCache) {
                logger.warn('Using expired cached customer data for graceful degradation', {
                    customerEmail: this.redactEmail(context.customerEmail),
                    cacheAge: Date.now() - expiredCache.timestamp
                });
                return expiredCache.customerData as T;
            }
        }

        // Strategy 2: Provide minimal customer object for creation operations
        if (context.operation === 'createOrFindCustomer' && context.customerEmail) {
            const fallbackCustomer = {
                id: `fallback_${Date.now()}`,
                email: context.customerEmail,
                name: 'Customer', // Generic name
                contact: null,
                notes: {
                    fallback: 'true',
                    created_during_outage: new Date().toISOString()
                },
                created_at: Math.floor(Date.now() / 1000)
            };

            logger.warn('Providing fallback customer object for graceful degradation', {
                customerEmail: this.redactEmail(context.customerEmail),
                fallbackId: fallbackCustomer.id
            });

            return fallbackCustomer as T;
        }

        // Strategy 3: Throw user-friendly error with recovery instructions
        throw new CustomerError(
            'Customer service is temporarily unavailable',
            CustomerErrorType.CUSTOMER_CIRCUIT_BREAKER_OPEN,
            {
                canRecover: true,
                strategy: 'circuit_breaker_wait',
                estimatedRecoveryTime: this.config.recoveryTimeoutMs
            } as CustomerRecoveryStrategy,
            ErrorCategory.EXTERNAL_SERVICE,
            ErrorSeverity.MEDIUM,
            true,
            context
        );
    }

    /**
     * Validate circuit breaker recovery and reset if healthy
     */
    async validateAndResetCircuitBreaker(): Promise<boolean> {
        const currentState = this.getState();

        if (currentState.state !== 'OPEN') {
            return true; // Already closed or half-open
        }

        logger.info('Attempting circuit breaker recovery validation', {
            failures: currentState.failures,
            lastFailureTime: currentState.lastFailureTime,
            timeSinceLastFailure: Date.now() - currentState.lastFailureTime
        });

        try {
            // Perform health check operation
            const healthCheckResult = await this.performHealthCheck();

            if (healthCheckResult.healthy) {
                this.recoveryAttempts++;
                logger.info('Circuit breaker health check passed, attempting reset', {
                    recoveryAttempts: this.recoveryAttempts,
                    healthScore: healthCheckResult.healthScore
                });

                // Force transition to half-open for testing
                await this.forceTransitionToHalfOpen();
                return true;
            }

            logger.warn('Circuit breaker health check failed', {
                healthScore: healthCheckResult.healthScore,
                issues: healthCheckResult.issues
            });
            return false;

        } catch (error) {
            logger.error('Circuit breaker recovery validation failed', {
                error: error instanceof Error ? error.message : String(error)
            });
            return false;
        }
    }

    /**
     * Perform health check for circuit breaker recovery
     */
    private async performHealthCheck(): Promise<{
        healthy: boolean;
        healthScore: number;
        issues: string[];
    }> {
        const issues: string[] = [];
        let healthScore = 100;

        // Check 1: Service availability (mock check)
        try {
            // This would typically be a lightweight API call to check service health
            // For now, we'll simulate based on recent failure patterns
            const recentFailures = this.getRecentFailureRate();
            if (recentFailures > 0.5) {
                issues.push('High recent failure rate');
                healthScore -= 30;
            }
        } catch (error) {
            issues.push('Service availability check failed');
            healthScore -= 50;
        }

        // Check 2: Response time trends
        const avgResponseTime = this.getAverageResponseTime();
        if (avgResponseTime > 5000) { // 5 seconds
            issues.push('High response times detected');
            healthScore -= 20;
        }

        // Check 3: Cache health
        if (this.config.cacheEnabled) {
            const cacheHitRate = this.getCacheHitRate();
            if (cacheHitRate < 0.1) { // Less than 10% hit rate
                issues.push('Low cache hit rate');
                healthScore -= 10;
            }
        }

        const healthy = healthScore >= 70 && issues.length === 0;

        return {
            healthy,
            healthScore,
            issues
        };
    }

    /**
     * Force transition to half-open state for testing recovery
     */
    private async forceTransitionToHalfOpen(): Promise<void> {
        // This is a protected method to force state transition
        // In a real implementation, this would be part of the base CircuitBreaker class
        (this as any).state = 'HALF_OPEN';
        (this as any).failures = 0;

        logger.info('Circuit breaker forced to HALF_OPEN state for recovery testing');
    }

    /**
     * Cache customer data
     */
    private cacheCustomer(email: string, customerData: any, source: 'razorpay' | 'local' | 'fallback'): void {
        if (!this.config.cacheEnabled) return;

        const cacheEntry: CustomerLookupCache = {
            email,
            customerId: customerData.id || customerData.customerId,
            customerData,
            timestamp: Date.now(),
            source
        };

        this.lookupCache.set(email, cacheEntry);

        // Clean up old cache entries
        this.cleanupCache();
    }

    /**
     * Get cached customer data
     */
    private getCachedCustomer(email: string, allowExpired: boolean = false): CustomerLookupCache | null {
        if (!this.config.cacheEnabled) return null;

        const cached = this.lookupCache.get(email);
        if (!cached) return null;

        const age = Date.now() - cached.timestamp;
        if (!allowExpired && age > this.config.cacheTtlMs) {
            this.lookupCache.delete(email);
            return null;
        }

        return cached;
    }

    /**
     * Clean up expired cache entries
     */
    private cleanupCache(): void {
        const now = Date.now();
        for (const [email, entry] of this.lookupCache.entries()) {
            if (now - entry.timestamp > this.config.cacheTtlMs) {
                this.lookupCache.delete(email);
            }
        }
    }

    /**
     * Start health monitoring
     */
    private startHealthMonitoring(): void {
        if (this.healthCheckTimer) {
            clearInterval(this.healthCheckTimer);
        }

        this.healthCheckTimer = setInterval(async () => {
            await this.updateHealthMetrics(true); // Force logging during scheduled health checks

            // Auto-recovery attempt if circuit breaker is open
            const currentState = this.getState();
            if (currentState.state === 'OPEN') {
                await this.validateAndResetCircuitBreaker();
            }
        }, this.config.healthCheckIntervalMs);
    }

    /**
     * Update health metrics
     */
    private async updateHealthMetrics(forceLog: boolean = false): Promise<void> {
        const currentState = this.getState();

        this.healthMetrics = {
            state: currentState.state as any,
            failures: currentState.failures,
            lastFailureTime: currentState.lastFailureTime,
            successRate: this.calculateSuccessRate(),
            averageResponseTime: this.getAverageResponseTime(),
            lastHealthCheck: Date.now(),
            recoveryAttempts: this.recoveryAttempts,
            alternativeLookupUsage: this.alternativeLookupUsage,
            cacheHitRate: this.getCacheHitRate()
        };

        // Only log during scheduled health checks or when there are issues
        if (forceLog && (currentState.state !== 'CLOSED' || currentState.failures > 0)) {
            logger.debug('Updated circuit breaker health metrics', this.healthMetrics);
        }
    }

    /**
     * Override execute to properly track failures and update health metrics
     */
    async execute<T>(operation: () => Promise<T>): Promise<T> {
        try {
            const result = await super.execute(operation);
            await this.updateHealthMetrics(); // Update metrics but don't log
            return result;
        } catch (error) {
            await this.updateHealthMetrics(); // Update metrics but don't log
            throw error;
        }
    }

    /**
     * Get comprehensive health metrics
     */
    getHealthMetrics(): CircuitBreakerHealthMetrics {
        // Ensure metrics are up to date
        const currentState = this.getState();
        this.healthMetrics.state = currentState.state as any;
        this.healthMetrics.failures = currentState.failures;
        this.healthMetrics.lastFailureTime = currentState.lastFailureTime;

        return { ...this.healthMetrics };
    }

    /**
     * Utility methods
     */
    private isCircuitBreakerError(error: any): boolean {
        return error?.message?.includes('Circuit breaker') ||
            error?.message?.includes('is OPEN');
    }

    private redactEmail(email: string): string {
        const [local, domain] = email.split('@');
        if (!local || !domain) {
            return '***@***'; // Fallback for malformed emails
        }
        return `${local.substring(0, 2)}***@${domain}`;
    }

    private recordResponseTime(time: number): void {
        this.responseTimes.push(time);
        // Keep only last 100 response times
        if (this.responseTimes.length > 100) {
            this.responseTimes.shift();
        }
    }

    private getAverageResponseTime(): number {
        if (this.responseTimes.length === 0) return 0;
        return this.responseTimes.reduce((sum, time) => sum + time, 0) / this.responseTimes.length;
    }

    private calculateSuccessRate(): number {
        if (this.totalRequests === 0) return 100;
        const failures = this.getState().failures;
        return Math.max(0, ((this.totalRequests - failures) / this.totalRequests) * 100);
    }

    private getCacheHitRate(): number {
        if (this.totalRequests === 0) return 0;
        return (this.cacheHits / this.totalRequests) * 100;
    }

    private getRecentFailureRate(): number {
        // This would typically analyze recent failure patterns
        // For now, return a simple calculation based on current failures
        const currentState = this.getState();
        return Math.min(currentState.failures / this.config.failureThreshold, 1);
    }

    /**
     * Cleanup resources
     */
    destroy(): void {
        if (this.healthCheckTimer) {
            clearInterval(this.healthCheckTimer);
            this.healthCheckTimer = undefined;
        }
        this.lookupCache.clear();
    }
}

/**
 * Alternative customer lookup strategies
 */
export class AlternativeCustomerLookup {
    constructor(
        private localDbLookup?: (email: string) => Promise<any>,
        private fallbackApiLookup?: (email: string) => Promise<any>
    ) { }

    /**
     * Perform alternative customer lookup using multiple strategies
     */
    async performLookup(email: string, context: CustomerErrorContext): Promise<AlternativeLookupResult> {
        const strategies = [
            { name: 'local_db', lookup: this.localDbLookup, confidence: 'high' as const },
            { name: 'fallback_api', lookup: this.fallbackApiLookup, confidence: 'medium' as const }
        ];

        for (const strategy of strategies) {
            if (!strategy.lookup) continue;

            try {
                logger.debug(`Attempting alternative lookup via ${strategy.name}`, {
                    customerEmail: this.redactEmail(email)
                });

                const result = await strategy.lookup(email);

                if (result) {
                    return {
                        success: true,
                        customerId: result.id || result.customerId,
                        customerData: result,
                        source: strategy.name as any,
                        confidence: strategy.confidence,
                        requiresValidation: strategy.name !== 'local_db'
                    };
                }
            } catch (error) {
                logger.warn(`Alternative lookup via ${strategy.name} failed`, {
                    customerEmail: this.redactEmail(email),
                    error: error instanceof Error ? error.message : String(error)
                });
            }
        }

        return {
            success: false,
            source: 'manual_intervention',
            confidence: 'low',
            requiresValidation: true
        };
    }

    private redactEmail(email: string): string {
        const [local, domain] = email.split('@');
        if (!local || !domain) {
            return '***@***'; // Fallback for malformed emails
        }
        return `${local.substring(0, 2)}***@${domain}`;
    }
}

// Global instance for customer operations
export const customerCircuitBreaker = new CustomerCircuitBreaker();

// Alternative lookup instance
export const alternativeCustomerLookup = new AlternativeCustomerLookup();