/**
 * Integration Tests for Error Handling
 * Simple tests to verify error handling functionality
 */

import { describe, expect, it } from 'vitest';
import {
    ErrorSeverity,
    WorkoutError,
    WorkoutErrorCode
} from '../../../types/workout';

describe('WorkoutError Integration', () => {
    it('should create WorkoutError with all properties', () => {
        const error = new WorkoutError(
            WorkoutErrorCode.NETWORK_ERROR,
            'Network connection failed',
            true,
            5000,
            ErrorSeverity.HIGH,
            {
                userId: 'test-user',
                operation: 'fetchExercises',
                timestamp: new Date()
            }
        );

        expect(error.code).toBe(WorkoutErrorCode.NETWORK_ERROR);
        expect(error.message).toBe('Network connection failed');
        expect(error.retryable).toBe(true);
        expect(error.retryAfter).toBe(5000);
        expect(error.severity).toBe(ErrorSeverity.HIGH);
        expect(error.context?.userId).toBe('test-user');
        expect(error.errorId).toBeDefined();
        expect(error.timestamp).toBeInstanceOf(Date);
    });

    it('should generate user-friendly messages', () => {
        const networkError = new WorkoutError(
            WorkoutErrorCode.NETWORK_ERROR,
            'Technical network error'
        );

        const userMessage = networkError.getUserMessage();
        expect(userMessage).toBe('Connection issue detected. Please check your internet connection.');
    });

    it('should generate recovery actions', () => {
        const retryableError = new WorkoutError(
            WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
            'API unavailable',
            true
        );

        const actions = retryableError.getRecoveryActions();
        expect(actions.length).toBeGreaterThan(0);

        const retryAction = actions.find(a => a.type === 'retry');
        expect(retryAction).toBeDefined();
        expect(retryAction?.label).toBe('Try Again');
    });

    it('should not generate retry actions for non-retryable errors', () => {
        const nonRetryableError = new WorkoutError(
            WorkoutErrorCode.INVALID_EXERCISE_ID,
            'Exercise not found',
            false
        );

        const actions = nonRetryableError.getRecoveryActions();
        const retryAction = actions.find(a => a.type === 'retry');
        expect(retryAction).toBeUndefined();
    });
});

describe('Error Code Mapping', () => {
    it('should have all required error codes', () => {
        const requiredCodes = [
            'EXTERNAL_API_UNAVAILABLE',
            'RATE_LIMIT_EXCEEDED',
            'INVALID_EXERCISE_ID',
            'CACHE_ERROR',
            'SEARCH_TIMEOUT',
            'CIRCUIT_BREAKER_OPEN',
            'NETWORK_ERROR',
            'VALIDATION_ERROR',
            'SERVICE_DEGRADED',
            'FALLBACK_ACTIVATED',
            'RETRY_EXHAUSTED',
            'PARTIAL_FAILURE'
        ];

        requiredCodes.forEach(code => {
            expect(WorkoutErrorCode[code as keyof typeof WorkoutErrorCode]).toBeDefined();
        });
    });

    it('should have all severity levels', () => {
        const severityLevels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

        severityLevels.forEach(level => {
            expect(ErrorSeverity[level as keyof typeof ErrorSeverity]).toBeDefined();
        });
    });
});