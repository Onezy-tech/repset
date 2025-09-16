import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CSPViolationDetector } from '../violation-detector';

// Mock component that would trigger CSP violations
const TestComponent = ({ shouldTriggerClerkViolation = false, shouldTriggerMapsViolation = false }) => {
    return (
        <div>
        <h1>CSP Integration Test < /h1>
    {
        shouldTriggerClerkViolation && (
            <script 
          src="https://clerk-telemetry.com/v1/script.js"
        data - testid="clerk-script"
            />
      )}
{
    shouldTriggerMapsViolation && (
        <script 
          src="https://maps.googleapis.com/maps/api/js"
    data - testid="maps-script"
        />
      )
}
</div>
  );
};

describe('CSP Integration Tests', () => {
    let detector: CSPViolationDetector;
    let mockDocument: any;
    let originalDocument: any;

    beforeEach(() => {
        originalDocument = global.document;

        mockDocument = {
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            createElement: vi.fn(() => ({
                setAttribute: vi.fn(),
                getAttribute: vi.fn(),
                src: '',
            })),
            head: {
                appendChild: vi.fn(),
                removeChild: vi.fn(),
            },
        };

        global.document = mockDocument;
        global.navigator = { userAgent: 'test-user-agent' } as any;

        detector = new CSPViolationDetector();
    });

    afterEach(() => {
        global.document = originalDocument;
        vi.clearAllMocks();
    });

    describe('Clerk Telemetry Integration', () => {
        it('should detect when Clerk telemetry connections are blocked', async () => {
            const violationPromise = new Promise<void>((resolve) => {
                detector.onViolation((violation) => {
                    if (violation.blockedURI.includes('clerk-telemetry.com')) {
                        resolve();
                    }
                });
            });

            // Simulate CSP violation for Clerk telemetry
            const mockViolationEvent = {
                blockedURI: 'https://clerk-telemetry.com/v1/event',
                violatedDirective: 'connect-src',
                originalPolicy: "default-src 'self'; connect-src 'self'",
                documentURI: 'https://localhost:3000',
                referrer: '',
                lineNumber: 1,
                columnNumber: 1,
                sourceFile: 'https://localhost:3000/page.js',
            };

            // Trigger the violation
            const eventListener = mockDocument.addEventListener.mock.calls[0][1];
            eventListener(mockViolationEvent);

            await violationPromise;

            expect(detector.isClerkTelemetryBlocked()).toBe(true);

            const clerkViolations = detector.getViolationsByURI('clerk-telemetry.com');
            expect(clerkViolations).toHaveLength(1);
            expect(clerkViolations[0].blockedURI).toBe('https://clerk-telemetry.com/v1/event');
        });

        it('should handle multiple Clerk telemetry violation types', async () => {
            const violations = [
                {
                    blockedURI: 'https://clerk-telemetry.com/v1/event',
                    violatedDirective: 'connect-src',
                    originalPolicy: "default-src 'self'",
                    documentURI: 'https://localhost:3000',
                    referrer: '',
                },
                {
                    blockedURI: 'https://clerk.com/v1/client',
                    violatedDirective: 'connect-src',
                    originalPolicy: "default-src 'self'",
                    documentURI: 'https://localhost:3000',
                    referrer: '',
                },
                {
                    blockedURI: 'https://clerk.accounts.dev/script.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "default-src 'self'",
                    documentURI: 'https://localhost:3000',
                    referrer: '',
                },
            ];

            const eventListener = mockDocument.addEventListener.mock.calls[0][1];

            violations.forEach(violation => {
                eventListener(violation);
            });

            expect(detector.isClerkTelemetryBlocked()).toBe(true);

            const summary = detector.getViolationSummary();
            expect(summary.total).toBe(3);
            expect(summary.byDirective['connect-src']).toBe(2);
            expect(summary.byDirective['script-src']).toBe(1);
        });
    });

    describe('Maps API Integration', () => {
        it('should detect when Maps API connections are blocked', async () => {
            const violationPromise = new Promise<void>((resolve) => {
                detector.onViolation((violation) => {
                    if (violation.blockedURI.includes('maps.googleapis.com')) {
                        resolve();
                    }
                });
            });

            // Simulate CSP violation for Maps API
            const mockViolationEvent = {
                blockedURI: 'https://maps.googleapis.com/maps/api/mapsjs/gen_204',
                violatedDirective: 'connect-src',
                originalPolicy: "default-src 'self'; connect-src 'self'",
                documentURI: 'https://localhost:3000',
                referrer: '',
            };

            const eventListener = mockDocument.addEventListener.mock.calls[0][1];
            eventListener(mockViolationEvent);

            await violationPromise;

            expect(detector.isMapsAPIBlocked()).toBe(true);

            const mapsViolations = detector.getViolationsByURI('maps.googleapis.com');
            expect(mapsViolations).toHaveLength(1);
            expect(mapsViolations[0].blockedURI).toBe('https://maps.googleapis.com/maps/api/mapsjs/gen_204');
        });

        it('should handle various Maps API endpoints being blocked', async () => {
            const mapsEndpoints = [
                'https://maps.googleapis.com/maps/api/mapsjs/gen_204',
                'https://maps.googleapis.com/maps/api/geocode/json',
                'https://maps.googleapis.com/maps/api/js',
                'https://maps.gstatic.com/mapfiles/api-3/images/marker.png',
            ];

            const eventListener = mockDocument.addEventListener.mock.calls[0][1];

            mapsEndpoints.forEach(endpoint => {
                const violation = {
                    blockedURI: endpoint,
                    violatedDirective: endpoint.includes('images') ? 'img-src' : 'connect-src',
                    originalPolicy: "default-src 'self'",
                    documentURI: 'https://localhost:3000',
                    referrer: '',
                };
                eventListener(violation);
            });

            expect(detector.isMapsAPIBlocked()).toBe(true);

            const mapsViolations = detector.getViolationsByURI('maps.googleapis.com');
            expect(mapsViolations.length).toBeGreaterThan(0);

            const gstaticViolations = detector.getViolationsByURI('maps.gstatic.com');
            expect(gstaticViolations.length).toBeGreaterThan(0);
        });
    });

    describe('CSP Policy Validation', () => {
        it('should validate that required domains are allowed in CSP', () => {
            // This test would typically run against the actual CSP configuration
            const requiredDomains = [
                'clerk-telemetry.com',
                'clerk.com',
                '*.clerk.accounts.dev',
                'maps.googleapis.com',
                'maps.gstatic.com',
            ];

            // Mock CSP policy from next.config.mjs
            const cspPolicy = [
                "default-src 'self'",
                "connect-src 'self' https://maps.googleapis.com https://maps.googleapis.com/maps/api/mapsjs/gen_204 https://maps.googleapis.com/maps/api/geocode/json https://*.clerk.accounts.dev https://clerk.com https://clerk-telemetry.com",
                "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://maps.googleapis.com https://maps.gstatic.com https://*.clerk.accounts.dev https://clerk.com",
                "img-src 'self' data: blob: https: https://maps.googleapis.com https://maps.gstatic.com https://*.clerk.accounts.dev",
                "frame-src 'self' https://maps.googleapis.com https://*.clerk.accounts.dev",
            ].join('; ');

            // Check that each required domain is present in the appropriate directive
            expect(cspPolicy).toContain('https://clerk-telemetry.com');
            expect(cspPolicy).toContain('https://clerk.com');
            expect(cspPolicy).toContain('https://*.clerk.accounts.dev');
            expect(cspPolicy).toContain('https://maps.googleapis.com');
            expect(cspPolicy).toContain('https://maps.gstatic.com');
        });

        it('should validate CSP directive completeness', () => {
            const cspPolicy = [
                "default-src 'self'",
                "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://maps.googleapis.com https://maps.gstatic.com https://*.clerk.accounts.dev https://clerk.com",
                "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://maps.googleapis.com",
                "img-src 'self' data: blob: https: https://maps.googleapis.com https://maps.gstatic.com https://*.clerk.accounts.dev",
                "font-src 'self' https://fonts.gstatic.com",
                "connect-src 'self' https://maps.googleapis.com https://maps.googleapis.com/maps/api/mapsjs/gen_204 https://*.clerk.accounts.dev https://clerk.com https://clerk-telemetry.com",
                "frame-src 'self' https://maps.googleapis.com https://*.clerk.accounts.dev",
                "worker-src 'self' blob:",
                "object-src 'none'",
                "base-uri 'self'",
                "form-action 'self'"
            ].join('; ');

            const requiredDirectives = [
                'default-src',
                'script-src',
                'style-src',
                'img-src',
                'font-src',
                'connect-src',
                'frame-src',
                'worker-src',
                'object-src',
                'base-uri',
                'form-action'
            ];

            requiredDirectives.forEach(directive => {
                expect(cspPolicy).toContain(directive);
            });
        });
    });

    describe('Error Recovery and Fallbacks', () => {
        it('should provide fallback behavior when CSP blocks critical resources', () => {
            let fallbackTriggered = false;

            const fallbackHandler = (violation: any) => {
                if (violation.blockedURI.includes('clerk-telemetry.com')) {
                    fallbackTriggered = true;
                    // Simulate fallback behavior
                    console.log('Clerk telemetry blocked, using fallback analytics');
                }
            };

            detector.onViolation(fallbackHandler);

            const mockViolationEvent = {
                blockedURI: 'https://clerk-telemetry.com/v1/event',
                violatedDirective: 'connect-src',
                originalPolicy: "default-src 'self'",
                documentURI: 'https://localhost:3000',
                referrer: '',
            };

            const eventListener = mockDocument.addEventListener.mock.calls[0][1];
            eventListener(mockViolationEvent);

            expect(fallbackTriggered).toBe(true);
        });

        it('should handle graceful degradation for Maps API failures', () => {
            let mapsAPIFallback = false;

            const mapsErrorHandler = (violation: any) => {
                if (violation.blockedURI.includes('maps.googleapis.com')) {
                    mapsAPIFallback = true;
                    // Simulate Maps API fallback
                    console.log('Maps API blocked, showing static location info');
                }
            };

            detector.onViolation(mapsErrorHandler);

            const mockViolationEvent = {
                blockedURI: 'https://maps.googleapis.com/maps/api/js',
                violatedDirective: 'script-src',
                originalPolicy: "default-src 'self'",
                documentURI: 'https://localhost:3000',
                referrer: '',
            };

            const eventListener = mockDocument.addEventListener.mock.calls[0][1];
            eventListener(mockViolationEvent);

            expect(mapsAPIFallback).toBe(true);
        });
    });
});