import { TRPCError } from '@trpc/server';
import { vi } from 'vitest';

/**
 * Types of errors that can be simulated
 */
export enum ErrorType {
    NETWORK = 'NETWORK',
    DATABASE = 'DATABASE',
    CACHE = 'CACHE',
    PERMISSION = 'PERMISSION',
    VALIDATION = 'VALIDATION',
    TIMEOUT = 'TIMEOUT',
    CIRCUIT_BREAKER = 'CIRCUIT_BREAKER',
    RATE_LIMIT = 'RATE_LIMIT',
}

/**
 * Error simulation configuration
 */
export interface ErrorSimulationConfig {
    type: ErrorType;
    message?: string;
    statusCode?: number;
    delay?: number;
    retryable?: boolean;
    metadata?: Record<string, any>;
}

/**
 * Network error simulation
 */
export class NetworkErrorSimulator {
    /**
     * Simulate a network timeout
     */
    static timeout(message = 'Request timeout'): Error {
        const error = new Error(message);
        error.name = 'TimeoutError';
        (error as any).code = 'TIMEOUT';
        return error;
    }

    /**
     * Simulate a connection error
     */
    static connectionError(message = 'Connection failed'): Error {
        const error = new Error(message);
        error.name = 'ConnectionError';
        (error as any).code = 'ECONNREFUSED';
        return error;
    }

    /**
     * Simulate an HTTP error
     */
    static httpError(statusCode: number, message?: string): Error {
        const error = new Error(message || `HTTP ${statusCode} Error`);
        error.name = 'HTTPError';
        (error as any).statusCode = statusCode;
        (error as any).status = statusCode;
        return error;
    }

    /**
     * Simulate a DNS resolution error
     */
    static dnsError(message = 'DNS resolution failed'): Error {
        const error = new Error(message);
        error.name = 'DNSError';
        (error as any).code = 'ENOTFOUND';
        return error;
    }
}

/**
 * Database error simulation
 */
export class DatabaseErrorSimulator {
    /**
     * Simulate a connection error
     */
    static connectionError(message = 'Database connection failed'): Error {
        const error = new Error(message);
        error.name = 'DatabaseConnectionError';
        (error as any).code = 'P1001';
        return error;
    }

    /**
     * Simulate a constraint violation
     */
    static constraintViolation(constraint: string, message?: string): Error {
        const error = new Error(message || `Constraint violation: ${constraint}`);
        error.name = 'ConstraintViolationError';
        (error as any).code = 'P2002';
        (error as any).meta = { target: [constraint] };
        return error;
    }

    /**
     * Simulate a record not found error
     */
    static recordNotFound(model: string, message?: string): Error {
        const error = new Error(message || `${model} record not found`);
        error.name = 'RecordNotFoundError';
        (error as any).code = 'P2025';
        (error as any).meta = { cause: `Record to update not found.` };
        return error;
    }

    /**
     * Simulate a transaction error
     */
    static transactionError(message = 'Transaction failed'): Error {
        const error = new Error(message);
        error.name = 'TransactionError';
        (error as any).code = 'P2034';
        return error;
    }

    /**
     * Simulate a timeout error
     */
    static timeout(message = 'Database operation timeout'): Error {
        const error = new Error(message);
        error.name = 'DatabaseTimeoutError';
        (error as any).code = 'P1008';
        return error;
    }
}

/**
 * Cache error simulation
 */
export class CacheErrorSimulator {
    /**
     * Simulate a cache connection error
     */
    static connectionError(message = 'Cache connection failed'): Error {
        const error = new Error(message);
        error.name = 'CacheConnectionError';
        (error as any).code = 'CACHE_CONNECTION_FAILED';
        return error;
    }

    /**
     * Simulate a cache timeout
     */
    static timeout(message = 'Cache operation timeout'): Error {
        const error = new Error(message);
        error.name = 'CacheTimeoutError';
        (error as any).code = 'CACHE_TIMEOUT';
        return error;
    }

    /**
     * Simulate a serialization error
     */
    static serializationError(message = 'Cache serialization failed'): Error {
        const error = new Error(message);
        error.name = 'CacheSerializationError';
        (error as any).code = 'CACHE_SERIALIZATION_ERROR';
        return error;
    }

    /**
     * Simulate a cache full error
     */
    static cacheFull(message = 'Cache is full'): Error {
        const error = new Error(message);
        error.name = 'CacheFullError';
        (error as any).code = 'CACHE_FULL';
        return error;
    }
}

/**
 * Permission error simulation
 */
export class PermissionErrorSimulator {
    /**
     * Simulate an unauthorized error
     */
    static unauthorized(message = 'Unauthorized access'): TRPCError {
        return new TRPCError({
            code: 'UNAUTHORIZED',
            message,
        });
    }

    /**
     * Simulate a forbidden error
     */
    static forbidden(message = 'Access forbidden'): TRPCError {
        return new TRPCError({
            code: 'FORBIDDEN',
            message,
        });
    }

    /**
     * Simulate an invalid role error
     */
    static invalidRole(role: string, message?: string): TRPCError {
        return new TRPCError({
            code: 'FORBIDDEN',
            message: message || `Invalid role: ${role}`,
        });
    }

    /**
     * Simulate a missing permission error
     */
    static missingPermission(permission: string, message?: string): TRPCError {
        return new TRPCError({
            code: 'FORBIDDEN',
            message: message || `Missing permission: ${permission}`,
        });
    }
}

/**
 * Validation error simulation
 */
export class ValidationErrorSimulator {
    /**
     * Simulate a bad request error
     */
    static badRequest(message = 'Bad request'): TRPCError {
        return new TRPCError({
            code: 'BAD_REQUEST',
            message,
        });
    }

    /**
     * Simulate a validation error with field details
     */
    static fieldValidation(field: string, message?: string): TRPCError {
        return new TRPCError({
            code: 'BAD_REQUEST',
            message: message || `Validation failed for field: ${field}`,
        });
    }

    /**
     * Simulate a parse error
     */
    static parseError(message = 'Failed to parse input'): TRPCError {
        return new TRPCError({
            code: 'PARSE_ERROR',
            message,
        });
    }
}

/**
 * Circuit breaker simulation
 */
export class CircuitBreakerSimulator {
    private static isOpen = false;
    private static failureCount = 0;
    private static lastFailureTime = 0;

    /**
     * Open the circuit breaker
     */
    static open(): void {
        this.isOpen = true;
        this.failureCount = 5; // Simulate threshold reached
        this.lastFailureTime = Date.now();
    }

    /**
     * Close the circuit breaker
     */
    static close(): void {
        this.isOpen = false;
        this.failureCount = 0;
        this.lastFailureTime = 0;
    }

    /**
     * Check if circuit breaker is open
     */
    static isCircuitOpen(): boolean {
        return this.isOpen;
    }

    /**
     * Simulate circuit breaker error
     */
    static circuitOpenError(message = 'Circuit breaker is open'): Error {
        const error = new Error(message);
        error.name = 'CircuitBreakerOpenError';
        (error as any).code = 'CIRCUIT_BREAKER_OPEN';
        return error;
    }

    /**
     * Reset circuit breaker state
     */
    static reset(): void {
        this.close();
    }
}

/**
 * Rate limiting simulation
 */
export class RateLimitSimulator {
    private static requestCounts = new Map<string, number>();
    private static limits = new Map<string, number>();

    /**
     * Set rate limit for a key
     */
    static setLimit(key: string, limit: number): void {
        this.limits.set(key, limit);
        this.requestCounts.set(key, 0);
    }

    /**
     * Increment request count
     */
    static incrementRequests(key: string): void {
        const current = this.requestCounts.get(key) || 0;
        this.requestCounts.set(key, current + 1);
    }

    /**
     * Check if rate limit is exceeded
     */
    static isLimitExceeded(key: string): boolean {
        const count = this.requestCounts.get(key) || 0;
        const limit = this.limits.get(key) || Infinity;
        return count >= limit;
    }

    /**
     * Simulate rate limit error
     */
    static rateLimitError(message = 'Rate limit exceeded'): TRPCError {
        return new TRPCError({
            code: 'TOO_MANY_REQUESTS',
            message,
        });
    }

    /**
     * Reset rate limiting state
     */
    static reset(): void {
        this.requestCounts.clear();
        this.limits.clear();
    }
}

/**
 * Main error simulator class
 */
export class ErrorSimulator {
    /**
     * Simulate network errors
     */
    static network = NetworkErrorSimulator;

    /**
     * Simulate database errors
     */
    static database = DatabaseErrorSimulator;

    /**
     * Simulate cache errors
     */
    static cache = CacheErrorSimulator;

    /**
     * Simulate permission errors
     */
    static permission = PermissionErrorSimulator;

    /**
     * Simulate validation errors
     */
    static validation = ValidationErrorSimulator;

    /**
     * Simulate circuit breaker
     */
    static circuitBreaker = CircuitBreakerSimulator;

    /**
     * Simulate rate limiting
     */
    static rateLimit = RateLimitSimulator;

    /**
     * Create a mock function that throws an error
     */
    static createFailingMock(error: Error): any {
        return vi.fn().mockRejectedValue(error);
    }

    /**
     * Create a mock function that succeeds after failures
     */
    static createEventuallySucceedingMock(error: Error, failureCount: number, successValue: any = {}): any {
        let callCount = 0;
        return vi.fn().mockImplementation(() => {
            callCount++;
            if (callCount <= failureCount) {
                return Promise.reject(error);
            }
            return Promise.resolve(successValue);
        });
    }

    /**
     * Create a mock function that fails intermittently
     */
    static createIntermittentlyFailingMock(error: Error, failureRate: number = 0.5, successValue: any = {}): any {
        return vi.fn().mockImplementation(() => {
            if (Math.random() < failureRate) {
                return Promise.reject(error);
            }
            return Promise.resolve(successValue);
        });
    }

    /**
     * Create a mock function with delay
     */
    static createDelayedMock(delay: number, value: any = {}): any {
        return vi.fn().mockImplementation(() =>
            new Promise(resolve => setTimeout(() => resolve(value), delay))
        );
    }

    /**
     * Create a mock function that times out
     */
    static createTimeoutMock(timeout: number): any {
        return vi.fn().mockImplementation(() =>
            new Promise((_, reject) =>
                setTimeout(() => reject(this.network.timeout()), timeout)
            )
        );
    }

    /**
     * Reset all simulators
     */
    static resetAll(): void {
        this.circuitBreaker.reset();
        this.rateLimit.reset();
    }

    /**
     * Simulate a specific error type
     */
    static simulateError(config: ErrorSimulationConfig): Error {
        const { type, message, statusCode, metadata } = config;

        switch (type) {
            case ErrorType.NETWORK:
                return statusCode
                    ? this.network.httpError(statusCode, message)
                    : this.network.connectionError(message);

            case ErrorType.DATABASE:
                return this.database.connectionError(message);

            case ErrorType.CACHE:
                return this.cache.connectionError(message);

            case ErrorType.PERMISSION:
                return this.permission.unauthorized(message);

            case ErrorType.VALIDATION:
                return this.validation.badRequest(message);

            case ErrorType.TIMEOUT:
                return this.network.timeout(message);

            case ErrorType.CIRCUIT_BREAKER:
                return this.circuitBreaker.circuitOpenError(message);

            case ErrorType.RATE_LIMIT:
                return this.rateLimit.rateLimitError(message);

            default:
                return new Error(message || 'Simulated error');
        }
    }
}