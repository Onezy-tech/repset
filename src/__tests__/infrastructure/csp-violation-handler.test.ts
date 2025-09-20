/**
 * Unit tests for CSP Violation Handler
 * 
 * Tests CSP violation handler for proper violation processing,
 * Razorpay-specific handling, statistics tracking, and reporting.
 */

import {
    CSPViolationHandler,
    cspViolationHandler,
    type CSPViolationEvent,
    type CSPViolationReport
} from '@/lib/csp/csp-violation-handler'
import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('CSPViolationHandler', () => {
    let handler: CSPViolationHandler
    let consoleSpy: {
        warn: any
        error: any
        info: any
    }

    beforeEach(() => {
        handler = new CSPViolationHandler()

        // Mock console methods
        consoleSpy = {
            warn: vi.spyOn(console, 'warn').mockImplementation(() => { }),
            error: vi.spyOn(console, 'error').mockImplementation(() => { }),
            info: vi.spyOn(console, 'info').mockImplementation(() => { })
        }

        vi.clearAllMocks()
    })

    afterEach(() => {
        Object.values(consoleSpy).forEach(spy => spy.mockRestore())
    })

    describe('Constructor and Initialization', () => {
        it('should initialize with empty statistics', () => {
            const stats = handler.getStats()

            expect(stats.totalViolations).toBe(0)
            expect(stats.razorpayViolations).toBe(0)
            expect(stats.lastViolation).toBeUndefined()
            expect(Object.keys(stats.commonViolations)).toHaveLength(0)
            expect(Object.keys(stats.violationsByDirective)).toHaveLength(0)
        })

        it('should use singleton instance correctly', () => {
            expect(cspViolationHandler).toBeInstanceOf(CSPViolationHandler)
        })
    })

    describe('Basic Violation Handling', () => {
        it('should handle CSP violation event correctly', () => {
            const violation: CSPViolationEvent = {
                blockedURI: 'https://malicious-site.com/script.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date(),
                userAgent: 'Mozilla/5.0...',
                sourceFile: 'https://example.com/page.html',
                lineNumber: 42
            }

            handler.handleViolation(violation)

            const stats = handler.getStats()
            expect(stats.totalViolations).toBe(1)
            expect(stats.lastViolation).toEqual(violation.timestamp)
        })

        it('should log violation with appropriate severity', () => {
            const violation: CSPViolationEvent = {
                blockedURI: 'https://example.com/script.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            handler.handleViolation(violation)

            expect(consoleSpy.warn).toHaveBeenCalledWith(
                '⚠️ CSP Violation:',
                expect.objectContaining({
                    type: 'CSP_VIOLATION',
                    blockedURI: violation.blockedURI,
                    violatedDirective: violation.violatedDirective,
                    timestamp: violation.timestamp.toISOString()
                })
            )
        })

        it('should handle violation report from browser', () => {
            const report: CSPViolationReport = {
                'csp-report': {
                    'blocked-uri': 'https://malicious-site.com/script.js',
                    'violated-directive': 'script-src',
                    'original-policy': "script-src 'self'",
                    'source-file': 'https://example.com/page.html',
                    'line-number': 42,
                    'column-number': 10,
                    'user-agent': 'Mozilla/5.0...'
                }
            }

            handler.handleViolationReport(report)

            const stats = handler.getStats()
            expect(stats.totalViolations).toBe(1)
        })

        it('should update statistics correctly', () => {
            const violation1: CSPViolationEvent = {
                blockedURI: 'https://example.com/script1.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            const violation2: CSPViolationEvent = {
                blockedURI: 'https://example.com/style.css',
                violatedDirective: 'style-src',
                originalPolicy: "style-src 'self'",
                timestamp: new Date()
            }

            handler.handleViolation(violation1)
            handler.handleViolation(violation2)

            const stats = handler.getStats()
            expect(stats.totalViolations).toBe(2)
            expect(stats.violationsByDirective['script-src']).toBe(1)
            expect(stats.violationsByDirective['style-src']).toBe(1)
        })
    })

    describe('Razorpay Violation Detection and Handling', () => {
        it('should detect Razorpay violations correctly', () => {
            const razorpayViolations = [
                {
                    blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                },
                {
                    blockedURI: 'https://api.razorpay.com/v1/payments',
                    violatedDirective: 'connect-src',
                    originalPolicy: "connect-src 'self'",
                    timestamp: new Date()
                },
                {
                    blockedURI: 'https://razorpay.com/docs',
                    violatedDirective: 'frame-src',
                    originalPolicy: "frame-src 'self'",
                    timestamp: new Date()
                }
            ]

            razorpayViolations.forEach(violation => {
                handler.handleViolation(violation)
            })

            const stats = handler.getStats()
            expect(stats.razorpayViolations).toBe(3)
            expect(stats.totalViolations).toBe(3)
        })

        it('should handle Razorpay violations with special logging', () => {
            const razorpayViolation: CSPViolationEvent = {
                blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            handler.handleViolation(razorpayViolation)

            expect(consoleSpy.error).toHaveBeenCalledWith(
                '🏦 Razorpay CSP Violation:',
                expect.objectContaining({
                    type: 'CSP_VIOLATION',
                    blockedURI: razorpayViolation.blockedURI
                })
            )

            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Razorpay CSP violation detected - payment processing may be blocked',
                expect.objectContaining({
                    blockedURI: razorpayViolation.blockedURI,
                    suggestion: 'Verify Razorpay domains are included in CSP configuration',
                    requiredDomains: [
                        'https://checkout.razorpay.com',
                        'https://api.razorpay.com'
                    ]
                })
            )
        })

        it('should not detect non-Razorpay violations as Razorpay', () => {
            const nonRazorpayViolations = [
                {
                    blockedURI: 'https://malicious-site.com/script.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                },
                {
                    blockedURI: 'https://google.com/analytics.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                }
            ]

            nonRazorpayViolations.forEach(violation => {
                handler.handleViolation(violation)
            })

            const stats = handler.getStats()
            expect(stats.razorpayViolations).toBe(0)
            expect(stats.totalViolations).toBe(2)
        })

        it('should notify about payment errors for Razorpay violations', () => {
            const razorpayViolation: CSPViolationEvent = {
                blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            handler.handleViolation(razorpayViolation)

            expect(consoleSpy.warn).toHaveBeenCalledWith(
                'Payment system notification:',
                expect.objectContaining({
                    message: 'Payment processing temporarily unavailable due to security policy',
                    userMessage: 'We are experiencing technical difficulties with payment processing. Please try again in a few moments.'
                })
            )
        })
    })

    describe('Critical Violation Detection', () => {
        it('should detect critical violations', () => {
            const criticalViolations = [
                {
                    blockedURI: 'javascript:alert(1)',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                },
                {
                    blockedURI: 'data:text/html,<script>alert(1)</script>',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                },
                {
                    blockedURI: 'blob:https://example.com/12345',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                }
            ]

            criticalViolations.forEach(violation => {
                handler.handleViolation(violation)
            })

            expect(consoleSpy.error).toHaveBeenCalledWith(
                '🚨 Critical CSP Violation:',
                expect.any(Object)
            )

            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Critical CSP violation - potential security issue',
                expect.objectContaining({
                    severity: 'HIGH',
                    actionRequired: 'Review CSP configuration immediately'
                })
            )
        })

        it('should not flag normal violations as critical', () => {
            const normalViolation: CSPViolationEvent = {
                blockedURI: 'https://example.com/script.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            handler.handleViolation(normalViolation)

            expect(consoleSpy.error).not.toHaveBeenCalledWith(
                'Critical CSP violation - potential security issue',
                expect.any(Object)
            )
        })
    })

    describe('Statistics and Monitoring', () => {
        it('should track violations by directive correctly', () => {
            const violations = [
                { directive: 'script-src', count: 3 },
                { directive: 'style-src', count: 2 },
                { directive: 'img-src', count: 1 }
            ]

            violations.forEach(({ directive, count }) => {
                for (let i = 0; i < count; i++) {
                    handler.handleViolation({
                        blockedURI: `https://example.com/resource${i}.js`,
                        violatedDirective: directive,
                        originalPolicy: `${directive} 'self'`,
                        timestamp: new Date()
                    })
                }
            })

            const stats = handler.getStats()
            expect(stats.violationsByDirective['script-src']).toBe(3)
            expect(stats.violationsByDirective['style-src']).toBe(2)
            expect(stats.violationsByDirective['img-src']).toBe(1)
        })

        it('should track common violations', () => {
            const sameViolation: CSPViolationEvent = {
                blockedURI: 'https://example.com/script.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            // Trigger same violation multiple times
            handler.handleViolation(sameViolation)
            handler.handleViolation(sameViolation)
            handler.handleViolation(sameViolation)

            const stats = handler.getStats()
            const violationKey = 'script-src:https://example.com/script.js'
            expect(stats.commonViolations[violationKey]).toBe(3)
        })

        it('should reset statistics correctly', () => {
            const violation: CSPViolationEvent = {
                blockedURI: 'https://example.com/script.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            handler.handleViolation(violation)

            let stats = handler.getStats()
            expect(stats.totalViolations).toBe(1)

            handler.resetStats()

            stats = handler.getStats()
            expect(stats.totalViolations).toBe(0)
            expect(stats.razorpayViolations).toBe(0)
            expect(Object.keys(stats.commonViolations)).toHaveLength(0)
            expect(Object.keys(stats.violationsByDirective)).toHaveLength(0)
        })

        it('should get top violated directives', () => {
            const violations = [
                { directive: 'script-src', count: 5 },
                { directive: 'style-src', count: 3 },
                { directive: 'img-src', count: 2 },
                { directive: 'connect-src', count: 1 }
            ]

            violations.forEach(({ directive, count }) => {
                for (let i = 0; i < count; i++) {
                    handler.handleViolation({
                        blockedURI: `https://example.com/resource${i}`,
                        violatedDirective: directive,
                        originalPolicy: `${directive} 'self'`,
                        timestamp: new Date()
                    })
                }
            })

            const topDirectives = handler.getTopViolatedDirectives(3)

            expect(topDirectives).toHaveLength(3)
            expect(topDirectives[0]).toEqual({ directive: 'script-src', count: 5 })
            expect(topDirectives[1]).toEqual({ directive: 'style-src', count: 3 })
            expect(topDirectives[2]).toEqual({ directive: 'img-src', count: 2 })
        })

        it('should get most common violations', () => {
            const violations = [
                { uri: 'https://example.com/script1.js', count: 4 },
                { uri: 'https://example.com/script2.js', count: 2 },
                { uri: 'https://example.com/script3.js', count: 1 }
            ]

            violations.forEach(({ uri, count }) => {
                for (let i = 0; i < count; i++) {
                    handler.handleViolation({
                        blockedURI: uri,
                        violatedDirective: 'script-src',
                        originalPolicy: "script-src 'self'",
                        timestamp: new Date()
                    })
                }
            })

            const commonViolations = handler.getMostCommonViolations(2)

            expect(commonViolations).toHaveLength(2)
            expect(commonViolations[0].violation).toBe('script-src:https://example.com/script1.js')
            expect(commonViolations[0].count).toBe(4)
            expect(commonViolations[1].violation).toBe('script-src:https://example.com/script2.js')
            expect(commonViolations[1].count).toBe(2)
        })
    })

    describe('Violation Reporting', () => {
        it('should generate comprehensive violation report', () => {
            // Add some violations
            const violations = [
                {
                    blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                },
                {
                    blockedURI: 'https://example.com/script.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                }
            ]

            violations.forEach(violation => {
                for (let i = 0; i < 12; i++) { // Trigger many times to test recommendations
                    handler.handleViolation(violation)
                }
            })

            const report = handler.generateReport()

            expect(report.summary).toBeDefined()
            expect(report.topDirectives).toBeDefined()
            expect(report.commonViolations).toBeDefined()
            expect(report.recommendations).toBeDefined()

            expect(report.recommendations).toContain('Review Razorpay CSP configuration - payment processing may be affected')
            expect(report.recommendations).toContain('High number of script-src violations - consider reviewing inline script usage')
        })

        it('should provide style-src recommendations', () => {
            // Add many style-src violations
            for (let i = 0; i < 10; i++) {
                handler.handleViolation({
                    blockedURI: `https://example.com/style${i}.css`,
                    violatedDirective: 'style-src',
                    originalPolicy: "style-src 'self'",
                    timestamp: new Date()
                })
            }

            const report = handler.generateReport()

            expect(report.recommendations).toContain('Multiple style-src violations - consider using nonce-based CSP for styles')
        })

        it('should handle empty statistics in report generation', () => {
            const report = handler.generateReport()

            expect(report.summary.totalViolations).toBe(0)
            expect(report.topDirectives).toHaveLength(0)
            expect(report.commonViolations).toHaveLength(0)
            expect(report.recommendations).toHaveLength(0)
        })
    })

    describe('Edge Cases and Error Handling', () => {
        it('should handle malformed violation events gracefully', () => {
            const malformedViolation = {
                blockedURI: '',
                violatedDirective: '',
                originalPolicy: '',
                timestamp: new Date()
            } as CSPViolationEvent

            expect(() => handler.handleViolation(malformedViolation)).not.toThrow()

            const stats = handler.getStats()
            expect(stats.totalViolations).toBe(1)
        })

        it('should handle missing violation properties', () => {
            const incompleteViolation = {
                blockedURI: 'https://example.com/script.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
                // Missing optional properties
            } as CSPViolationEvent

            expect(() => handler.handleViolation(incompleteViolation)).not.toThrow()
        })

        it('should handle malformed CSP report gracefully', () => {
            const malformedReport = {
                'csp-report': {
                    'blocked-uri': '',
                    'violated-directive': '',
                    'original-policy': ''
                    // Missing optional properties
                }
            } as CSPViolationReport

            expect(() => handler.handleViolationReport(malformedReport)).not.toThrow()
        })

        it('should handle undefined or null values in violation data', () => {
            const violationWithNulls = {
                blockedURI: 'https://example.com/script.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date(),
                userAgent: null as any,
                sourceFile: undefined as any,
                lineNumber: undefined as any
            } as CSPViolationEvent

            expect(() => handler.handleViolation(violationWithNulls)).not.toThrow()
        })

        it('should handle very long URIs and policies', () => {
            const longURI = 'https://example.com/' + 'a'.repeat(1000) + '/script.js'
            const longPolicy = "script-src 'self' " + 'https://domain.com '.repeat(100)

            const violation: CSPViolationEvent = {
                blockedURI: longURI,
                violatedDirective: 'script-src',
                originalPolicy: longPolicy,
                timestamp: new Date()
            }

            expect(() => handler.handleViolation(violation)).not.toThrow()
        })

        it('should handle concurrent violation processing', () => {
            const violations = Array.from({ length: 100 }, (_, i) => ({
                blockedURI: `https://example.com/script${i}.js`,
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }))

            // Process violations concurrently
            const promises = violations.map(violation =>
                Promise.resolve(handler.handleViolation(violation))
            )

            expect(() => Promise.all(promises)).not.toThrow()
        })
    })
})