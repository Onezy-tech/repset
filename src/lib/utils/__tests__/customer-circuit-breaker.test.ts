/**
 * Customer Circuit Breaker Recovery Tests
 * Tests for circuit breaker recovery mechanisms and alternative lookup strategies
 * Requirements: 3.3, 3.4 - Circuit breaker recovery and graceful degradation testing
 */

import { Mock, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    AlternativeCustomerLookup,
    CustomerCircuitBreaker,
    CustomerCircuitBreakerConfig
} from '../customer-circuit-breaker';
import {
    CustomerErrorContext
} from '../customer-error-handling';

// Mock logger
vi.mock('../../logger', () => ({
    logger: {
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn()
    }
}));

describe('CustomerCircuitBreaker', () => {
    let circuitBreaker: CustomerCircuitBreaker;
    let mockOperation: Mock;
    let mockAlternativeLookup: Mock;
    let testConfig: CustomerCircuitBreakerConfig;

    beforeEach(() => {
        testConfig = {
            failureThreshold: 3,
            recoveryTimeoutMs: 1000, // 1 second for testing
            halfOpenMaxAttempts: 2,
            healthCheckIntervalMs: 500,
            gracefulDegradationEnabled: true,
            alternativeLookupEnabled: true,
            cacheEnabled: true,
            cacheTtlMs: 5000 // 5 seconds for testing
        };

        circuitBreaker = new CustomerCircuitBreaker(testConfig);
        mockOperation = vi.fn();
        mockAlternativeLookup = vi.fn();
    });

    afterEach(() => {
        circuitBreaker.destroy();
        vi.clearAllMocks();
    });

    describe('Circuit Breaker State Management', () => {
        it('should start in CLOSED state', () => {
            const metrics = circuitBreaker.getHealthMetrics();
            expect(metrics.state).toBe('CLOSED');
            expect(metrics.failures).toBe(0);
        });

        it('should transition to OPEN after failure threshold', async () => {
            const context: CustomerErrorContext = {
                customerEmail: 'test@example.com',
                operation: 'createOrFindCustomer'
            };

            mockOperation.mockRejectedValue(new Error('API Error'));

            // Trigger failures to reach threshold
            for (let i = 0; i < testConfig.failureThreshold; i++) {
                try {
                    await circuitBreaker.executeCustomerOperation(mockOperation, context);
                } catch (error) {
                    // Expected to fail
                }
            }

            const metrics = circuitBreaker.getHealthMetrics();
            expect(metrics.state).toBe('OPEN');
            expect(metrics.failures).toBe(testConfig.failureThreshold);
        });

        it('should use alternative lookup when circuit breaker is open', async () => {
            const context: CustomerErrorContext = {
                customerEmail: 'test@example.com',
                operation: 'createOrFindCustomer'
            };

            const expectedCustomer = {
                id: 'alt_customer_123',
                email: 'test@example.com',
                name: 'Test Customer'
            };

            // Force circuit breaker to open
            mockOperation.mockRejectedValue(new Error('API Error'));
            for (let i = 0; i < testConfig.failureThreshold; i++) {
                try {
                    await circuitBreaker.executeCustomerOperation(mockOperation, context);
                } catch (error) {
                    // Expected to fail
                }
            }

            // Setup alternative lookup
            mockAlternativeLookup.mockResolvedValue({
                success: true,
                customerId: expectedCustomer.id,
                customerData: expectedCustomer,
                source: 'local_db',
                confidence: 'high',
                requiresValidation: false
            });

            const result = await circuitBreaker.executeCustomerOperation(
                mockOperation,
                context,
                mockAlternativeLookup
            );

            expect(result).toEqual(expectedCustomer);
            expect(mockAlternativeLookup).toHaveBeenCalledOnce();
            expect(mockOperation).not.toHaveBeenCalled(); // Should not call primary operation
        });
    });

    describe('Caching Mechanism', () => {
        it('should cache successful customer lookups', async () => {
            const context: CustomerErrorContext = {
                customerEmail: 'test@example.com',
                operation: 'findCustomerByEmail'
            };

            const customerData = {
                id: 'customer_123',
                email: 'test@example.com',
                name: 'Test Customer'
            };

            mockOperation.mockResolvedValue(customerData);

            // First call should execute operation
            const result1 = await circuitBreaker.executeCustomerOperation(mockOperation, context);
            expect(result1).toEqual(customerData);
            expect(mockOperation).toHaveBeenCalledTimes(1);

            // Second call should use cache
            const result2 = await circuitBreaker.executeCustomerOperation(mockOperation, context);
            expect(result2).toEqual(customerData);
            expect(mockOperation).toHaveBeenCalledTimes(1); // Still only called once
        });

        it('should expire cached data after TTL', async () => {
            const shortTtlConfig = { ...testConfig, cacheTtlMs: 100 }; // 100ms TTL
            const shortTtlCircuitBreaker = new CustomerCircuitBreaker(shortTtlConfig);

            const context: CustomerErrorContext = {
                customerEmail: 'test@example.com',
                operation: 'findCustomerByEmail'
            };

            const customerData = {
                id: 'customer_123',
                email: 'test@example.com',
                name: 'Test Customer'
            };

            mockOperation.mockResolvedValue(customerData);

            // First call
            await shortTtlCircuitBreaker.executeCustomerOperation(mockOperation, context);
            expect(mockOperation).toHaveBeenCalledTimes(1);

            // Wait for cache to expire
            await new Promise(resolve => setTimeout(resolve, 150));

            // Second call should execute operation again
            await shortTtlCircuitBreaker.executeCustomerOperation(mockOperation, context);
            expect(mockOperation).toHaveBeenCalledTimes(2);

            shortTtlCircuitBreaker.destroy();
        });

        it('should use expired cache for graceful degradation', async () => {
            const shortTtlConfig = { ...testConfig, cacheTtlMs: 100 };
            const shortTtlCircuitBreaker = new CustomerCircuitBreaker(shortTtlConfig);

            const context: CustomerErrorContext = {
                customerEmail: 'test@example.com',
                operation: 'findCustomerByEmail'
            };

            const customerData = {
                id: 'customer_123',
                email: 'test@example.com',
                name: 'Test Customer'
            };

            // First, cache some data
            mockOperation.mockResolvedValue(customerData);
            await shortTtlCircuitBreaker.executeCustomerOperation(mockOperation, context);

            // Wait for cache to expire
            await new Promise(resolve => setTimeout(resolve, 150));

            // Force circuit breaker open
            mockOperation.mockRejectedValue(new Error('Circuit breaker is OPEN'));
            for (let i = 0; i < testConfig.failureThreshold; i++) {
                try {
                    await shortTtlCircuitBreaker.executeCustomerOperation(mockOperation, context);
                } catch (error) {
                    // Expected to fail
                }
            }

            // Now try operation with circuit breaker open - should use expired cache
            const result = await shortTtlCircuitBreaker.executeCustomerOperation(mockOperation, context);
            expect(result).toEqual(customerData);

            shortTtlCircuitBreaker.destroy();
        });
    });

    describe('Graceful Degradation', () => {
        it('should provide fallback customer for creation operations', async () => {
            const context: CustomerErrorContext = {
                customerEmail: 'test@example.com',
                operation: 'createOrFindCustomer'
            };

            // Force circuit breaker open
            mockOperation.mockRejectedValue(new Error('API Error'));
            for (let i = 0; i < testConfig.failureThreshold; i++) {
                try {
                    await circuitBreaker.executeCustomerOperation(mockOperation, context);
                } catch (error) {
                    // Expected to fail
                }
            }

            // Disable alternative lookup to test graceful degradation
            const noAltLookupConfig = { ...testConfig, alternativeLookupEnabled: false };
            const noAltCircuitBreaker = new CustomerCircuitBreaker(noAltLookupConfig);

            // Force this circuit breaker open too
            for (let i = 0; i < testConfig.failureThreshold; i++) {
                try {
                    await noAltCircuitBreaker.executeCustomerOperation(mockOperation, context);
                } catch (error) {
                    // Expected to fail
                }
            }

            const result = await noAltCircuitBreaker.executeCustomerOperation(mockOperation, context);

            expect(result).toMatchObject({
                email: 'test@example.com',
                name: 'Customer',
                notes: expect.objectContaining({
                    fallback: 'true',
                    created_during_outage: expect.any(String)
                })
            });

            noAltCircuitBreaker.destroy();
        });

        it('should throw user-friendly error when graceful degradation is disabled', async () => {
            const noGracefulConfig = { ...testConfig, gracefulDegradationEnabled: false, alternativeLookupEnabled: false };
            const noGracefulCircuitBreaker = new CustomerCircuitBreaker(noGracefulConfig);

            const context: CustomerErrorContext = {
                customerEmail: 'test@example.com',
                operation: 'findCustomerByEmail'
            };

            // Force circuit breaker open
            mockOperation.mockRejectedValue(new Error('API Error'));
            for (let i = 0; i < testConfig.failureThreshold; i++) {
                try {
                    await noGracefulCircuitBreaker.executeCustomerOperation(mockOperation, context);
                } catch (error) {
                    // Expected to fail
                }
            }

            await expect(
                noGracefulCircuitBreaker.executeCustomerOperation(mockOperation, context)
            ).rejects.toThrow('Circuit breaker');

            noGracefulCircuitBreaker.destroy();
        });
    });

    describe('Health Monitoring and Recovery', () => {
        it('should update health metrics periodically', async () => {
            const context: CustomerErrorContext = {
                customerEmail: 'test@example.com',
                operation: 'findCustomerByEmail'
            };

            mockOperation.mockResolvedValue({ id: 'customer_123' });

            // Execute some operations
            await circuitBreaker.executeCustomerOperation(mockOperation, context);
            await circuitBreaker.executeCustomerOperation(mockOperation, context);

            const metrics = circuitBreaker.getHealthMetrics();
            expect(metrics.successRate).toBeGreaterThan(0);
            expect(metrics.averageResponseTime).toBeGreaterThanOrEqual(0);
            expect(metrics.cacheHitRate).toBeGreaterThanOrEqual(0);
        });

        it('should attempt recovery validation when circuit breaker is open', async () => {
            const context: CustomerErrorContext = {
                customerEmail: 'test@example.com',
                operation: 'findCustomerByEmail'
            };

            // Force circuit breaker open
            mockOperation.mockRejectedValue(new Error('API Error'));
            for (let i = 0; i < testConfig.failureThreshold; i++) {
                try {
                    await circuitBreaker.executeCustomerOperation(mockOperation, context);
                } catch (error) {
                    // Expected to fail
                }
            }

            expect(circuitBreaker.getHealthMetrics().state).toBe('OPEN');

            // Test recovery validation
            const recoveryResult = await circuitBreaker.validateAndResetCircuitBreaker();

            // Recovery might succeed or fail based on health check
            expect(typeof recoveryResult).toBe('boolean');
        });
    });

    describe('Response Time Tracking', () => {
        it('should track response times for operations', async () => {
            const context: CustomerErrorContext = {
                customerEmail: 'test@example.com',
                operation: 'findCustomerByEmail'
            };

            // Mock operation with delay
            mockOperation.mockImplementation(async () => {
                await new Promise(resolve => setTimeout(resolve, 50));
                return { id: 'customer_123' };
            });

            await circuitBreaker.executeCustomerOperation(mockOperation, context);

            const metrics = circuitBreaker.getHealthMetrics();
            expect(metrics.averageResponseTime).toBeGreaterThan(0);
        });
    });
});

describe('AlternativeCustomerLookup', () => {
    let alternativeLookup: AlternativeCustomerLookup;
    let mockLocalDbLookup: Mock;
    let mockFallbackApiLookup: Mock;

    beforeEach(() => {
        mockLocalDbLookup = vi.fn();
        mockFallbackApiLookup = vi.fn();
        alternativeLookup = new AlternativeCustomerLookup(mockLocalDbLookup, mockFallbackApiLookup);
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    it('should try local database lookup first', async () => {
        const customerData = {
            id: 'local_customer_123',
            email: 'test@example.com',
            name: 'Test Customer'
        };

        mockLocalDbLookup.mockResolvedValue(customerData);

        const result = await alternativeLookup.performLookup('test@example.com', {});

        expect(result).toEqual({
            success: true,
            customerId: customerData.id,
            customerData,
            source: 'local_db',
            confidence: 'high',
            requiresValidation: false
        });

        expect(mockLocalDbLookup).toHaveBeenCalledWith('test@example.com');
        expect(mockFallbackApiLookup).not.toHaveBeenCalled();
    });

    it('should try fallback API if local database fails', async () => {
        const customerData = {
            id: 'fallback_customer_123',
            email: 'test@example.com',
            name: 'Test Customer'
        };

        mockLocalDbLookup.mockRejectedValue(new Error('Database error'));
        mockFallbackApiLookup.mockResolvedValue(customerData);

        const result = await alternativeLookup.performLookup('test@example.com', {});

        expect(result).toEqual({
            success: true,
            customerId: customerData.id,
            customerData,
            source: 'fallback_api',
            confidence: 'medium',
            requiresValidation: true
        });

        expect(mockLocalDbLookup).toHaveBeenCalledWith('test@example.com');
        expect(mockFallbackApiLookup).toHaveBeenCalledWith('test@example.com');
    });

    it('should return manual intervention result if all strategies fail', async () => {
        mockLocalDbLookup.mockRejectedValue(new Error('Database error'));
        mockFallbackApiLookup.mockRejectedValue(new Error('API error'));

        const result = await alternativeLookup.performLookup('test@example.com', {});

        expect(result).toEqual({
            success: false,
            source: 'manual_intervention',
            confidence: 'low',
            requiresValidation: true
        });
    });

    it('should handle null results from lookup strategies', async () => {
        mockLocalDbLookup.mockResolvedValue(null);
        mockFallbackApiLookup.mockResolvedValue(null);

        const result = await alternativeLookup.performLookup('test@example.com', {});

        expect(result).toEqual({
            success: false,
            source: 'manual_intervention',
            confidence: 'low',
            requiresValidation: true
        });
    });
});

describe('Integration Tests', () => {
    let circuitBreaker: CustomerCircuitBreaker;
    let alternativeLookup: AlternativeCustomerLookup;
    let mockOperation: Mock;
    let mockLocalDbLookup: Mock;

    beforeEach(() => {
        const testConfig: CustomerCircuitBreakerConfig = {
            failureThreshold: 2,
            recoveryTimeoutMs: 500,
            halfOpenMaxAttempts: 1,
            healthCheckIntervalMs: 200,
            gracefulDegradationEnabled: true,
            alternativeLookupEnabled: true,
            cacheEnabled: true,
            cacheTtlMs: 2000
        };

        circuitBreaker = new CustomerCircuitBreaker(testConfig);
        mockOperation = vi.fn();
        mockLocalDbLookup = vi.fn();
        alternativeLookup = new AlternativeCustomerLookup(mockLocalDbLookup);
    });

    afterEach(() => {
        circuitBreaker.destroy();
        vi.clearAllMocks();
    });

    it('should handle complete failure and recovery cycle', async () => {
        const context: CustomerErrorContext = {
            customerEmail: 'test@example.com',
            operation: 'findCustomerByEmail'
        };

        const customerData = {
            id: 'customer_123',
            email: 'test@example.com',
            name: 'Test Customer'
        };

        // Phase 1: Normal operation
        mockOperation.mockResolvedValue(customerData);
        const result1 = await circuitBreaker.executeCustomerOperation(mockOperation, context);
        expect(result1).toEqual(customerData);

        // Phase 2: Force failures to open circuit breaker
        mockOperation.mockRejectedValue(new Error('API Error'));
        for (let i = 0; i < 2; i++) {
            try {
                await circuitBreaker.executeCustomerOperation(mockOperation, context);
            } catch (error) {
                // Expected to fail
            }
        }

        expect(circuitBreaker.getHealthMetrics().state).toBe('OPEN');

        // Phase 3: Alternative lookup should work
        mockLocalDbLookup.mockResolvedValue(customerData);
        const alternativeLookupFn = () => alternativeLookup.performLookup(context.customerEmail!, context);

        const result2 = await circuitBreaker.executeCustomerOperation(
            mockOperation,
            context,
            alternativeLookupFn
        );
        expect(result2).toEqual(customerData);

        // Phase 4: Recovery after timeout
        await new Promise(resolve => setTimeout(resolve, 600)); // Wait for recovery timeout

        mockOperation.mockResolvedValue(customerData);
        const result3 = await circuitBreaker.executeCustomerOperation(mockOperation, context);
        expect(result3).toEqual(customerData);
    });
});