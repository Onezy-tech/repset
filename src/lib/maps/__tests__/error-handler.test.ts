/**
 * Tests for Maps API Error Handler
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { handleMapsError, mapsErrorHandler, withMapsErrorHandling } from '../error-handler';

describe('Maps API Error Handler', () => {
    beforeEach(() => {
        mapsErrorHandler.clearErrorLog();
    });

    describe('Error Categorization', () => {
        it('should categorize CSP violations correctly', () => {
            const error = new Error('ERR_BLOCKED_BY_CLIENT');
            const context = { operation: 'test', component: 'test' };

            const { error: mapsError, fallback } = handleMapsError(error, context);

            expect(mapsError.type).toBe('csp_violation');
            expect(fallback.showFallbackUI).toBe(true);
            expect(fallback.retryable).toBe(false);
        });

        it('should categorize network errors correctly', () => {
            const error = new Error('Network request failed');
            const context = { operation: 'test', component: 'test' };

            const { error: mapsError, fallback } = handleMapsError(error, context);

            expect(mapsError.type).toBe('network_error');
            expect(fallback.retryable).toBe(true);
        });

        it('should categorize quota errors correctly', () => {
            const error = new Error('OVER_QUERY_LIMIT');
            const context = { operation: 'test', component: 'test' };

            const { error: mapsError, fallback } = handleMapsError(error, context);

            expect(mapsError.type).toBe('quota_exceeded');
            expect(fallback.retryable).toBe(false);
        });

        it('should categorize API errors correctly', () => {
            const error = new Error('INVALID_REQUEST');
            const context = { operation: 'test', component: 'test' };

            const { error: mapsError, fallback } = handleMapsError(error, context);

            expect(mapsError.type).toBe('api_error');
            expect(fallback.retryable).toBe(true);
        });

        it('should categorize unknown errors correctly', () => {
            const error = new Error('Some random error');
            const context = { operation: 'test', component: 'test' };

            const { error: mapsError, fallback } = handleMapsError(error, context);

            expect(mapsError.type).toBe('unknown');
            expect(fallback.retryable).toBe(true);
        });
    });

    describe('Error Logging', () => {
        it('should log errors and maintain error statistics', () => {
            const error1 = new Error('ERR_BLOCKED_BY_CLIENT');
            const error2 = new Error('Network error');
            const context = { operation: 'test', component: 'test' };

            handleMapsError(error1, context);
            handleMapsError(error2, context);

            const stats = mapsErrorHandler.getErrorStats();
            expect(stats.total).toBe(2);
            expect(stats.byType.csp_violation).toBe(1);
            expect(stats.byType.network_error).toBe(1);
        });
    });

    describe('withMapsErrorHandling', () => {
        it('should handle successful operations', async () => {
            const operation = async () => ({ success: true });
            const context = { operation: 'test', component: 'test' };

            const result = await withMapsErrorHandling(operation, context);

            expect(result.data).toEqual({ success: true });
            expect(result.error).toBeUndefined();
            expect(result.fallback).toBeUndefined();
        });

        it('should handle failed operations', async () => {
            const operation = async () => {
                throw new Error('ERR_BLOCKED_BY_CLIENT');
            };
            const context = { operation: 'test', component: 'test' };

            const result = await withMapsErrorHandling(operation, context);

            expect(result.data).toBeUndefined();
            expect(result.error?.type).toBe('csp_violation');
            expect(result.fallback?.showFallbackUI).toBe(true);
        });
    });
});