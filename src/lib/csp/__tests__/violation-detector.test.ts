import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CSPViolationDetector } from '../violation-detector';

// Mock SecurityPolicyViolationEvent
class MockSecurityPolicyViolationEvent extends Event {
    public blockedURI: string;
    public violatedDirective: string;
    public originalPolicy: string;
    public documentURI: string;
    public referrer: string;
    public lineNumber?: number;
    public columnNumber?: number;
    public sourceFile?: string;

    constructor(type: string, eventInitDict: {
        blockedURI: string;
        violatedDirective: string;
        originalPolicy: string;
        documentURI: string;
        referrer: string;
        lineNumber?: number;
        columnNumber?: number;
        sourceFile?: string;
    }) {
        super(type);
        this.blockedURI = eventInitDict.blockedURI;
        this.violatedDirective = eventInitDict.violatedDirective;
        this.originalPolicy = eventInitDict.originalPolicy;
        this.documentURI = eventInitDict.documentURI;
        this.referrer = eventInitDict.referrer;
        this.lineNumber = eventInitDict.lineNumber;
        this.columnNumber = eventInitDict.columnNumber;
        this.sourceFile = eventInitDict.sourceFile;
    }
}

describe('CSPViolationDetector', () => {
    let detector: CSPViolationDetector;
    let mockDocument: any;

    beforeEach(() => {
        // Mock document and navigator
        mockDocument = {
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        };

        global.document = mockDocument;
        global.navigator = { userAgent: 'test-user-agent' } as any;

        detector = new CSPViolationDetector();
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    describe('Violation Detection Setup', () => {
        it('should set up security policy violation listener on construction', () => {
            expect(mockDocument.addEventListener).toHaveBeenCalledWith(
                'securitypolicyviolation',
                expect.any(Function)
            );
        });
    });

    describe('Violation Recording', () => {
        it('should record CSP violations when they occur', () => {
            const mockViolationEvent = new MockSecurityPolicyViolationEvent('securitypolicyviolation', {
                blockedURI: 'https://clerk-telemetry.com/v1/event',
                violatedDirective: 'connect-src',
                originalPolicy: "default-src 'self'; connect-src 'self'",
                documentURI: 'https://localhost:3000',
                referrer: '',
            });

            // Simulate the event listener being called
            const eventListener = mockDocument.addEventListener.mock.calls[0][1];
            eventListener(mockViolationEvent);

            const violations = detector.getViolations();
            expect(violations).toHaveLength(1);
            expect(violations[0]).toMatchObject({
                blockedURI: 'https://clerk-telemetry.com/v1/event',
                violatedDirective: 'connect-src',
                originalPolicy: "default-src 'self'; connect-src 'self'",
                documentURI: 'https://localhost:3000',
                userAgent: 'test-user-agent',
            });
        });

        it('should include timestamp in violation records', () => {
            const mockViolationEvent = new MockSecurityPolicyViolationEvent('securitypolicyviolation', {
                blockedURI: 'https://example.com',
                violatedDirective: 'script-src',
                originalPolicy: "default-src 'self'",
                documentURI: 'https://localhost:3000',
                referrer: '',
            });

            const beforeTime = new Date();
            const eventListener = mockDocument.addEventListener.mock.calls[0][1];
            eventListener(mockViolationEvent);
            const afterTime = new Date();

            const violations = detector.getViolations();
            expect(violations[0].timestamp).toBeInstanceOf(Date);
            expect(violations[0].timestamp.getTime()).toBeGreaterThanOrEqual(beforeTime.getTime());
            expect(violations[0].timestamp.getTime()).toBeLessThanOrEqual(afterTime.getTime());
        });
    });

    describe('Violation Filtering', () => {
        beforeEach(() => {
            // Add some test violations
            const violations = [
                {
                    blockedURI: 'https://clerk-telemetry.com/v1/event',
                    violatedDirective: 'connect-src',
                    originalPolicy: "default-src 'self'",
                    documentURI: 'https://localhost:3000',
                    referrer: '',
                },
                {
                    blockedURI: 'https://maps.googleapis.com/maps/api/mapsjs/gen_204',
                    violatedDirective: 'connect-src',
                    originalPolicy: "default-src 'self'",
                    documentURI: 'https://localhost:3000',
                    referrer: '',
                },
                {
                    blockedURI: 'https://example.com/script.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "default-src 'self'",
                    documentURI: 'https://localhost:3000',
                    referrer: '',
                },
            ];

            violations.forEach(violation => {
                const mockEvent = new MockSecurityPolicyViolationEvent('securitypolicyviolation', violation);
                const eventListener = mockDocument.addEventListener.mock.calls[0][1];
                eventListener(mockEvent);
            });
        });

        it('should filter violations by directive', () => {
            const connectSrcViolations = detector.getViolationsByDirective('connect-src');
            expect(connectSrcViolations).toHaveLength(2);

            const scriptSrcViolations = detector.getViolationsByDirective('script-src');
            expect(scriptSrcViolations).toHaveLength(1);
        });

        it('should filter violations by URI', () => {
            const clerkViolations = detector.getViolationsByURI('clerk-telemetry.com');
            expect(clerkViolations).toHaveLength(1);
            expect(clerkViolations[0].blockedURI).toContain('clerk-telemetry.com');

            const mapsViolations = detector.getViolationsByURI('maps.googleapis.com');
            expect(mapsViolations).toHaveLength(1);
            expect(mapsViolations[0].blockedURI).toContain('maps.googleapis.com');
        });
    });

    describe('Specific Service Detection', () => {
        it('should detect Clerk telemetry blocking', () => {
            expect(detector.isClerkTelemetryBlocked()).toBe(false);

            const clerkViolation = new MockSecurityPolicyViolationEvent('securitypolicyviolation', {
                blockedURI: 'https://clerk-telemetry.com/v1/event',
                violatedDirective: 'connect-src',
                originalPolicy: "default-src 'self'",
                documentURI: 'https://localhost:3000',
                referrer: '',
            });

            const eventListener = mockDocument.addEventListener.mock.calls[0][1];
            eventListener(clerkViolation);

            expect(detector.isClerkTelemetryBlocked()).toBe(true);
        });

        it('should detect Maps API blocking', () => {
            expect(detector.isMapsAPIBlocked()).toBe(false);

            const mapsViolation = new MockSecurityPolicyViolationEvent('securitypolicyviolation', {
                blockedURI: 'https://maps.googleapis.com/maps/api/mapsjs/gen_204',
                violatedDirective: 'connect-src',
                originalPolicy: "default-src 'self'",
                documentURI: 'https://localhost:3000',
                referrer: '',
            });

            const eventListener = mockDocument.addEventListener.mock.calls[0][1];
            eventListener(mapsViolation);

            expect(detector.isMapsAPIBlocked()).toBe(true);
        });
    });

    describe('Violation Listeners', () => {
        it('should notify listeners when violations occur', () => {
            const listener = vi.fn();
            const unsubscribe = detector.onViolation(listener);

            const mockViolation = new MockSecurityPolicyViolationEvent('securitypolicyviolation', {
                blockedURI: 'https://example.com',
                violatedDirective: 'script-src',
                originalPolicy: "default-src 'self'",
                documentURI: 'https://localhost:3000',
                referrer: '',
            });

            const eventListener = mockDocument.addEventListener.mock.calls[0][1];
            eventListener(mockViolation);

            expect(listener).toHaveBeenCalledTimes(1);
            expect(listener).toHaveBeenCalledWith(expect.objectContaining({
                blockedURI: 'https://example.com',
                violatedDirective: 'script-src',
            }));

            unsubscribe();
        });

        it('should allow unsubscribing from violation notifications', () => {
            const listener = vi.fn();
            const unsubscribe = detector.onViolation(listener);

            unsubscribe();

            const mockViolation = new MockSecurityPolicyViolationEvent('securitypolicyviolation', {
                blockedURI: 'https://example.com',
                violatedDirective: 'script-src',
                originalPolicy: "default-src 'self'",
                documentURI: 'https://localhost:3000',
                referrer: '',
            });

            const eventListener = mockDocument.addEventListener.mock.calls[0][1];
            eventListener(mockViolation);

            expect(listener).not.toHaveBeenCalled();
        });

        it('should handle errors in violation listeners gracefully', () => {
            const errorListener = vi.fn(() => {
                throw new Error('Listener error');
            });
            const normalListener = vi.fn();

            detector.onViolation(errorListener);
            detector.onViolation(normalListener);

            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

            const mockViolation = new MockSecurityPolicyViolationEvent('securitypolicyviolation', {
                blockedURI: 'https://example.com',
                violatedDirective: 'script-src',
                originalPolicy: "default-src 'self'",
                documentURI: 'https://localhost:3000',
                referrer: '',
            });

            const eventListener = mockDocument.addEventListener.mock.calls[0][1];
            eventListener(mockViolation);

            expect(errorListener).toHaveBeenCalled();
            expect(normalListener).toHaveBeenCalled();
            expect(consoleSpy).toHaveBeenCalledWith('Error in CSP violation listener:', expect.any(Error));

            consoleSpy.mockRestore();
        });
    });

    describe('Violation Summary', () => {
        beforeEach(() => {
            // Add test violations for summary testing
            const violations = [
                {
                    blockedURI: 'https://clerk-telemetry.com/v1/event',
                    violatedDirective: 'connect-src',
                    originalPolicy: "default-src 'self'",
                    documentURI: 'https://localhost:3000',
                    referrer: '',
                },
                {
                    blockedURI: 'https://clerk-telemetry.com/v1/metrics',
                    violatedDirective: 'connect-src',
                    originalPolicy: "default-src 'self'",
                    documentURI: 'https://localhost:3000',
                    referrer: '',
                },
                {
                    blockedURI: 'https://maps.googleapis.com/script.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "default-src 'self'",
                    documentURI: 'https://localhost:3000',
                    referrer: '',
                },
            ];

            violations.forEach(violation => {
                const mockEvent = new MockSecurityPolicyViolationEvent('securitypolicyviolation', violation);
                const eventListener = mockDocument.addEventListener.mock.calls[0][1];
                eventListener(mockEvent);
            });
        });

        it('should generate violation summary with counts by directive and domain', () => {
            const summary = detector.getViolationSummary();

            expect(summary.total).toBe(3);
            expect(summary.byDirective['connect-src']).toBe(2);
            expect(summary.byDirective['script-src']).toBe(1);
            expect(summary.byDomain['clerk-telemetry.com']).toBe(2);
            expect(summary.byDomain['maps.googleapis.com']).toBe(1);
        });
    });

    describe('Violation Management', () => {
        it('should clear all violations', () => {
            const mockViolation = new MockSecurityPolicyViolationEvent('securitypolicyviolation', {
                blockedURI: 'https://example.com',
                violatedDirective: 'script-src',
                originalPolicy: "default-src 'self'",
                documentURI: 'https://localhost:3000',
                referrer: '',
            });

            const eventListener = mockDocument.addEventListener.mock.calls[0][1];
            eventListener(mockViolation);

            expect(detector.getViolations()).toHaveLength(1);

            detector.clearViolations();

            expect(detector.getViolations()).toHaveLength(0);
        });
    });
});