/**
 * Unit tests for Razorpay CSP Handler
 * 
 * Tests CSP-compliant script loading, integrity checks, fallback handling,
 * and CSP violation detection for Razorpay integration.
 */

import { RazorpayCSPHandler, razorpayCSPHandler } from '@/lib/csp/razorpay-csp-handler';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock DOM APIs
const mockDocument = {
    createElement: vi.fn(),
    head: {
        appendChild: vi.fn(),
    },
    querySelectorAll: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
};

const mockWindow = {
    Razorpay: undefined as any,
};

// Mock script element
const createMockScript = () => ({
    src: '',
    async: false,
    integrity: '',
    crossOrigin: '',
    onload: null as any,
    onerror: null as any,
    remove: vi.fn(),
});

describe('RazorpayCSPHandler', () => {
    let handler: RazorpayCSPHandler;
    let mockScript: ReturnType<typeof createMockScript>;

    beforeEach(() => {
        // Reset mocks
        vi.clearAllMocks();

        // Setup DOM mocks
        global.document = mockDocument as any;
        global.window = mockWindow as any;
        global.fetch = vi.fn();
        global.setTimeout = vi.fn((fn) => fn()) as any;
        global.clearTimeout = vi.fn();

        // Create fresh handler instance
        handler = RazorpayCSPHandler.getInstance();

        // Reset handler state
        handler.clearLoadPromise();

        // Setup mock script
        mockScript = createMockScript();
        mockDocument.createElement.mockReturnValue(mockScript);
        mockDocument.querySelectorAll.mockReturnValue([]);

        // Reset window.Razorpay
        mockWindow.Razorpay = undefined;
    });

    describe('Singleton Pattern', () => {
        it('should return the same instance', () => {
            const instance1 = RazorpayCSPHandler.getInstance();
            const instance2 = RazorpayCSPHandler.getInstance();
            expect(instance1).toBe(instance2);
        });

        it('should use the exported singleton', () => {
            expect(razorpayCSPHandler).toBeInstanceOf(RazorpayCSPHandler);
        });
    });

    describe('Script Loading', () => {
        it('should return true if Razorpay is already loaded', async () => {
            mockWindow.Razorpay = vi.fn();

            const result = await handler.loadRazorpayScript();

            expect(result).toBe(true);
            expect(mockDocument.createElement).not.toHaveBeenCalled();
        });

        it('should create and append script element', async () => {
            const loadPromise = handler.loadRazorpayScript();

            // Simulate successful script load
            mockWindow.Razorpay = vi.fn();
            mockScript.onload();

            const result = await loadPromise;

            expect(result).toBe(true);
            expect(mockDocument.createElement).toHaveBeenCalledWith('script');
            expect(mockDocument.head.appendChild).toHaveBeenCalledWith(mockScript);
            expect(mockScript.src).toBe('https://checkout.razorpay.com/v1/checkout.js');
            expect(mockScript.async).toBe(true);
        });

        it('should set integrity and crossorigin when provided', async () => {
            const loadPromise = handler.loadRazorpayScript();

            // Check if integrity would be set (in real config)
            expect(mockScript.crossOrigin).toBe('anonymous');

            // Simulate successful load
            mockWindow.Razorpay = vi.fn();
            mockScript.onload();

            await loadPromise;
        });

        it('should remove existing scripts before loading new one', async () => {
            const existingScript = { remove: vi.fn() };
            mockDocument.querySelectorAll.mockReturnValue([existingScript]);

            const loadPromise = handler.loadRazorpayScript();

            expect(mockDocument.querySelectorAll).toHaveBeenCalledWith('script[src*="razorpay"], script[src*="checkout"]');
            expect(existingScript.remove).toHaveBeenCalled();

            // Complete the load
            mockWindow.Razorpay = vi.fn();
            mockScript.onload();
            await loadPromise;
        });

        it('should handle script loading timeout', async () => {
            let timeoutCallback: Function;
            global.setTimeout = vi.fn((callback, delay) => {
                timeoutCallback = callback;
                return 123;
            }) as any;

            const loadPromise = handler.loadRazorpayScript();

            // Trigger timeout
            timeoutCallback!();

            const result = await loadPromise;

            expect(result).toBe(false);
            expect(mockScript.remove).toHaveBeenCalled();
        });

        it('should try fallback URL on primary failure', async () => {
            const loadPromise = handler.loadRazorpayScript();

            // Simulate primary script failure
            mockScript.onerror(new Error('Primary failed'));

            // Should create second script for fallback
            const fallbackScript = createMockScript();
            mockDocument.createElement.mockReturnValueOnce(fallbackScript);

            // Simulate fallback success
            mockWindow.Razorpay = vi.fn();
            fallbackScript.onload();

            const result = await loadPromise;

            expect(result).toBe(true);
            expect(mockDocument.createElement).toHaveBeenCalledTimes(2);
        });

        it('should try multiple script configurations', async () => {
            const loadPromise = handler.loadRazorpayScript();

            // Simulate first script failure
            mockScript.onerror(new Error('First script failed'));

            // Should try second configuration
            const secondScript = createMockScript();
            mockDocument.createElement.mockReturnValueOnce(secondScript);

            // Simulate second script success
            mockWindow.Razorpay = vi.fn();
            secondScript.onload();

            const result = await loadPromise;

            expect(result).toBe(true);
        });

        it('should return false when all attempts fail', async () => {
            const loadPromise = handler.loadRazorpayScript();

            // Simulate all scripts failing
            mockScript.onerror(new Error('Failed'));

            const result = await loadPromise;

            expect(result).toBe(false);

            const status = handler.getStatus();
            expect(status.scriptLoaded).toBe(false);
            expect(status.errors.length).toBeGreaterThan(0);
        });
    });

    describe('CSP Violation Detection', () => {
        it('should detect CSP-related errors', async () => {
            const loadPromise = handler.loadRazorpayScript();

            // Simulate CSP error
            const cspError = new Error('Content Security Policy blocked');
            mockScript.onerror(cspError);

            await loadPromise;

            const status = handler.getStatus();
            expect(status.cspCompliant).toBe(false);
            expect(status.errors.some(error => error.includes('CSP'))).toBe(true);
        });

        it('should add CSP violation listener', async () => {
            const loadPromise = handler.loadRazorpayScript();

            expect(mockDocument.addEventListener).toHaveBeenCalledWith(
                'securitypolicyviolation',
                expect.any(Function)
            );

            // Complete load
            mockWindow.Razorpay = vi.fn();
            mockScript.onload();
            await loadPromise;
        });

        it('should report CSP violations to endpoint', async () => {
            const mockFetch = vi.fn().mockResolvedValue({ ok: true });
            global.fetch = mockFetch;

            const loadPromise = handler.loadRazorpayScript();

            // Get the violation listener
            const violationListener = mockDocument.addEventListener.mock.calls
                .find(call => call[0] === 'securitypolicyviolation')?.[1];

            expect(violationListener).toBeDefined();

            // Simulate CSP violation event
            const violationEvent = {
                blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                sourceFile: 'https://example.com/page.html',
                lineNumber: 42,
                columnNumber: 10
            };

            violationListener(violationEvent);

            // Should report to CSP violation endpoint
            expect(mockFetch).toHaveBeenCalledWith('/api/csp-violation', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: expect.stringContaining('checkout.razorpay.com')
            });

            // Complete load
            mockWindow.Razorpay = vi.fn();
            mockScript.onload();
            await loadPromise;
        });
    });

    describe('Status Tracking', () => {
        it('should track successful load status', async () => {
            const loadPromise = handler.loadRazorpayScript();

            mockWindow.Razorpay = vi.fn();
            mockScript.onload();

            await loadPromise;

            const status = handler.getStatus();
            expect(status.scriptLoaded).toBe(true);
            expect(status.cspCompliant).toBe(true);
            expect(status.fallbackUsed).toBe(false);
            expect(status.loadTime).toBeGreaterThan(0);
        });

        it('should track fallback usage', async () => {
            const loadPromise = handler.loadRazorpayScript();

            // Simulate primary failure
            mockScript.onerror(new Error('Primary failed'));

            // Simulate fallback success
            const fallbackScript = createMockScript();
            mockDocument.createElement.mockReturnValueOnce(fallbackScript);
            mockWindow.Razorpay = vi.fn();
            fallbackScript.onload();

            await loadPromise;

            const status = handler.getStatus();
            expect(status.fallbackUsed).toBe(true);
        });

        it('should track integrity verification', async () => {
            // This would be tested with actual integrity hashes in production
            const loadPromise = handler.loadRazorpayScript();

            mockWindow.Razorpay = vi.fn();
            mockScript.onload();

            await loadPromise;

            const status = handler.getStatus();
            // In current implementation, integrity is not set, so it should be false
            expect(status.integrityVerified).toBe(false);
        });

        it('should collect errors and warnings', async () => {
            const loadPromise = handler.loadRazorpayScript();

            mockScript.onerror(new Error('Test error'));

            await loadPromise;

            const status = handler.getStatus();
            expect(status.errors.length).toBeGreaterThan(0);
            expect(status.errors[0]).toContain('Test error');
        });
    });

    describe('Utility Methods', () => {
        it('should correctly detect if Razorpay is loaded', () => {
            expect(handler.isRazorpayLoaded()).toBe(false);

            mockWindow.Razorpay = vi.fn();
            expect(handler.isRazorpayLoaded()).toBe(true);

            mockWindow.Razorpay = 'not a function';
            expect(handler.isRazorpayLoaded()).toBe(false);
        });

        it('should clear load promise for retry', async () => {
            const firstPromise = handler.loadRazorpayScript();
            const secondPromise = handler.loadRazorpayScript();

            // Should return same promise
            expect(firstPromise).toBe(secondPromise);

            handler.clearLoadPromise();

            const thirdPromise = handler.loadRazorpayScript();

            // Should be different promise after clearing
            expect(firstPromise).not.toBe(thirdPromise);

            // Clean up
            mockWindow.Razorpay = vi.fn();
            mockScript.onload();
            await Promise.all([firstPromise, thirdPromise]);
        });
    });

    describe('CSP Testing', () => {
        it('should run CSP configuration test', async () => {
            mockWindow.Razorpay = vi.fn();

            const testResults = await handler.testCSPConfiguration();

            expect(testResults).toHaveProperty('passed');
            expect(testResults).toHaveProperty('results');
            expect(Array.isArray(testResults.results)).toBe(true);

            // Should have multiple test results
            expect(testResults.results.length).toBeGreaterThan(0);

            // Each result should have required properties
            testResults.results.forEach(result => {
                expect(result).toHaveProperty('test');
                expect(result).toHaveProperty('passed');
                expect(result).toHaveProperty('message');
            });
        });

        it('should provide CSP recommendations', () => {
            const recommendations = handler.getCSPRecommendations();

            expect(recommendations).toHaveProperty('required');
            expect(recommendations).toHaveProperty('recommended');
            expect(recommendations).toHaveProperty('security');

            expect(Array.isArray(recommendations.required)).toBe(true);
            expect(Array.isArray(recommendations.recommended)).toBe(true);
            expect(Array.isArray(recommendations.security)).toBe(true);

            // Should include key Razorpay domains
            const requiredString = recommendations.required.join(' ');
            expect(requiredString).toContain('checkout.razorpay.com');
            expect(requiredString).toContain('api.razorpay.com');
        });
    });

    describe('Error Handling', () => {
        it('should handle network errors gracefully', async () => {
            const loadPromise = handler.loadRazorpayScript();

            const networkError = new Error('Network error');
            mockScript.onerror(networkError);

            const result = await loadPromise;

            expect(result).toBe(false);

            const status = handler.getStatus();
            expect(status.errors.some(error => error.includes('Network error'))).toBe(true);
        });

        it('should handle CSP violation reporting errors', async () => {
            const mockFetch = vi.fn().mockRejectedValue(new Error('Fetch failed'));
            global.fetch = mockFetch;

            const loadPromise = handler.loadRazorpayScript();

            // Get violation listener
            const violationListener = mockDocument.addEventListener.mock.calls
                .find(call => call[0] === 'securitypolicyviolation')?.[1];

            // Simulate violation
            const violationEvent = {
                blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'"
            };

            // Should not throw even if reporting fails
            expect(() => violationListener(violationEvent)).not.toThrow();

            // Complete load
            mockWindow.Razorpay = vi.fn();
            mockScript.onload();
            await loadPromise;
        });

        it('should handle missing DOM APIs gracefully', () => {
            // Temporarily remove document
            const originalDocument = global.document;
            global.document = undefined as any;

            expect(() => handler.isRazorpayLoaded()).not.toThrow();

            // Restore document
            global.document = originalDocument;
        });
    });

    describe('Concurrent Loading', () => {
        it('should handle concurrent load requests', async () => {
            const promise1 = handler.loadRazorpayScript();
            const promise2 = handler.loadRazorpayScript();
            const promise3 = handler.loadRazorpayScript();

            // All should return the same promise
            expect(promise1).toBe(promise2);
            expect(promise2).toBe(promise3);

            // Complete the load
            mockWindow.Razorpay = vi.fn();
            mockScript.onload();

            const results = await Promise.all([promise1, promise2, promise3]);

            // All should succeed
            expect(results).toEqual([true, true, true]);

            // Should only create one script element
            expect(mockDocument.createElement).toHaveBeenCalledTimes(1);
        });
    });
});