import { describe, expect, it } from 'vitest';
import { DEFAULT_TIMEOUT_CONFIG, getOperationTimeout, isSlowOperation } from '../timeout-config';

describe('Timeout Configuration', () => {
    it('should return default timeout for unknown operations', () => {
        const timeout = getOperationTimeout('unknown.operation');
        expect(timeout).toBe(DEFAULT_TIMEOUT_CONFIG.defaultTimeout);
    });

    it('should return specific timeout for gym operations', () => {
        const timeout = getOperationTimeout('gym.search');
        expect(timeout).toBe(20000);
    });

    it('should return specific timeout for user operations', () => {
        const timeout = getOperationTimeout('user.getProfile');
        expect(timeout).toBe(5000);
    });

    it('should identify slow operations correctly', () => {
        expect(isSlowOperation('gym.search')).toBe(true);
        expect(isSlowOperation('analytics.getStats')).toBe(true);
        expect(isSlowOperation('user.getProfile')).toBe(false);
    });

    it('should have valid retry strategy configuration', () => {
        const { retryStrategy } = DEFAULT_TIMEOUT_CONFIG;
        expect(retryStrategy.maxRetries).toBeGreaterThan(0);
        expect(retryStrategy.backoffMultiplier).toBeGreaterThan(1);
        expect(retryStrategy.maxBackoffDelay).toBeGreaterThan(0);
    });

    it('should have reasonable timeout values', () => {
        Object.values(DEFAULT_TIMEOUT_CONFIG.operationTimeouts).forEach(timeout => {
            expect(timeout).toBeGreaterThan(0);
            expect(timeout).toBeLessThan(60000); // Less than 1 minute
        });
    });
});