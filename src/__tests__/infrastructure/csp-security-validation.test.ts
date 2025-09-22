/**
 * Tests for CSP Security Validation and Configuration Management
 * 
 * Tests CSP security validation, configuration management,
 * and security best practices enforcement.
 */

import { CSPConfigManager, type CSPConfig } from '@/lib/csp/csp-config'
import { CSPViolationHandler } from '@/lib/csp/csp-violation-handler'
import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('CSP Security Validation Tests', () => {
    let cspManager: CSPConfigManager
    let violationHandler: CSPViolationHandler
    let consoleSpy: {
        warn: any
        error: any
        info: any
    }

    beforeEach(() => {
        cspManager = new CSPConfigManager()
        violationHandler = new CSPViolationHandler()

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

    describe('CSP Security Best Practices', () => {
        it('should enforce object-src none for security', () => {
            const config = cspManager.getConfig()
            expect(config['object-src']).toContain("'none'")

            const validation = cspManager.validateCSPConfig()
            expect(validation.isValid).toBe(true)
        })

        it('should detect insecure object-src configuration', () => {
            const insecureConfig: CSPConfig = {
                'default-src': ["'self'"],
                'script-src': ["'self'"],
                'script-src-elem': ["'self'"],
                'connect-src': ["'self'"],
                'frame-src': ["'self'"],
                'style-src': ["'self'"],
                'img-src': ["'self'"],
                'font-src': ["'self'"],
                'worker-src': ["'self'"],
                'object-src': ["'self'"], // Insecure - should be 'none'
                'base-uri': ["'self'"],
                'form-action': ["'self'"],
                'report-uri': ['/api/csp-violation']
            }

            const manager = new CSPConfigManager(insecureConfig)
            const validation = manager.validateCSPConfig()

            expect(validation.isValid).toBe(false)
            expect(validation.vulnerabilities).toContain("object-src should be set to 'none' for security")
        })

        it('should enforce base-uri self restriction', () => {
            const config = cspManager.getConfig()
            expect(config['base-uri']).toContain("'self'")
            expect(config['base-uri']).not.toContain('*')
        })

        it('should detect wildcard vulnerabilities', () => {
            const wildcardConfig: CSPConfig = {
                'default-src': ["'self'"],
                'script-src': ["'self'", '*'], // Dangerous wildcard
                'script-src-elem': ["'self'"],
                'connect-src': ["'self'"],
                'frame-src': ["'self'"],
                'style-src': ["'self'"],
                'img-src': ["'self'"],
                'font-src': ["'self'"],
                'worker-src': ["'self'"],
                'object-src': ["'none'"],
                'base-uri': ["'self'"],
                'form-action': ["'self'"],
                'report-uri': ['/api/csp-violation']
            }

            const manager = new CSPConfigManager(wildcardConfig)
            const validation = manager.validateCSPConfig()

            expect(validation.isValid).toBe(false)
            expect(validation.vulnerabilities).toContain('Wildcard (*) used in script-src - major security risk')
        })

        it('should warn about unsafe directives', () => {
            const validation = cspManager.validateCSPConfig()

            // Base config includes unsafe directives for development
            expect(validation.warnings).toContain("'unsafe-eval' in script-src reduces security")
            expect(validation.warnings).toContain("'unsafe-inline' in script-src reduces security")
        })

        it('should detect subdomain wildcard usage', () => {
            const subdomainConfig: CSPConfig = {
                'default-src': ["'self'"],
                'script-src': ["'self'", '*.example.com'], // Subdomain wildcard
                'script-src-elem': ["'self'"],
                'connect-src': ["'self'"],
                'frame-src': ["'self'"],
                'style-src': ["'self'"],
                'img-src': ["'self'"],
                'font-src': ["'self'"],
                'worker-src': ["'self'"],
                'object-src': ["'none'"],
                'base-uri': ["'self'"],
                'form-action': ["'self'"],
                'report-uri': ['/api/csp-violation']
            }

            const manager = new CSPConfigManager(subdomainConfig)
            const validation = manager.validateCSPConfig()

            expect(validation.warnings).toContain('Subdomain wildcard used in script-src: *.example.com')
        })
    })

    describe('Razorpay Security Integration', () => {
        it('should allow only specific Razorpay domains', () => {
            const config = cspManager.getConfig()

            // Should include specific Razorpay domains
            expect(config['script-src']).toContain('https://checkout.razorpay.com')
            expect(config['connect-src']).toContain('https://api.razorpay.com')

            // Should not include wildcards for Razorpay
            expect(config['script-src']).not.toContain('*.razorpay.com')
            expect(config['connect-src']).not.toContain('*.razorpay.com')
        })

        it('should validate Razorpay domain requirements', () => {
            const validation = cspManager.validateCSPConfig()

            expect(validation.isValid).toBe(true)

            // Should not flag Razorpay domains as vulnerabilities
            expect(validation.vulnerabilities).not.toContain(
                expect.stringContaining('razorpay')
            )
        })

        it('should detect missing Razorpay domains', () => {
            // Create config without Razorpay domains
            const configWithoutRazorpay: CSPConfig = {
                'default-src': ["'self'"],
                'script-src': ["'self'", "'unsafe-eval'", "'unsafe-inline'"],
                'script-src-elem': ["'self'"],
                'connect-src': ["'self'"],
                'frame-src': ["'self'"],
                'style-src': ["'self'"],
                'img-src': ["'self'"],
                'font-src': ["'self'"],
                'worker-src': ["'self'"],
                'object-src': ["'none'"],
                'base-uri': ["'self'"],
                'form-action': ["'self'"],
                'report-uri': ['/api/csp-violation']
            }

            const manager = new CSPConfigManager(configWithoutRazorpay)
            const validation = manager.validateCSPConfig()

            expect(validation.isValid).toBe(false)
            expect(validation.vulnerabilities).toContain('Razorpay checkout domain missing from script-src')
            expect(validation.vulnerabilities).toContain('Razorpay API domains missing from connect-src')
        })

        it('should maintain security while allowing payment processing', () => {
            const config = cspManager.getConfig()
            const validation = cspManager.validateCSPConfig()

            // Should be valid overall
            expect(validation.isValid).toBe(true)

            // Should maintain security restrictions
            expect(config['object-src']).toContain("'none'")
            expect(config['base-uri']).toContain("'self'")

            // Should not allow wildcards
            Object.values(config).forEach(directive => {
                expect(directive).not.toContain('*')
            })

            // Should include Razorpay domains
            expect(config['script-src']).toContain('https://checkout.razorpay.com')
        })
    })

    describe('CSP Header Security', () => {
        it('should generate secure CSP headers', () => {
            const headers = cspManager.getCSPHeaders()
            const cspHeader = headers['Content-Security-Policy']

            // Should include security directives
            expect(cspHeader).toContain("object-src 'none'")
            expect(cspHeader).toContain("base-uri 'self'")
            expect(cspHeader).toContain('report-uri /api/csp-violation')

            // Should not contain dangerous patterns
            expect(cspHeader).not.toContain('*')
            expect(cspHeader).not.toContain('data:')
            expect(cspHeader).not.toContain('javascript:')
        })

        it('should properly format CSP header string', () => {
            const headers = cspManager.getCSPHeaders()
            const cspHeader = headers['Content-Security-Policy']

            // Should be properly formatted
            expect(cspHeader).toMatch(/^[^;]+;(\s*[^;]+;)*$/)

            // Should have semicolon separators
            expect(cspHeader.split(';').length).toBeGreaterThan(5)

            // Should not have trailing semicolon
            expect(cspHeader).not.toMatch(/;$/)
        })

        it('should include all required security directives', () => {
            const headers = cspManager.getCSPHeaders()
            const cspHeader = headers['Content-Security-Policy']

            const requiredDirectives = [
                'default-src',
                'script-src',
                'connect-src',
                'frame-src',
                'style-src',
                'img-src',
                'object-src',
                'base-uri'
            ]

            requiredDirectives.forEach(directive => {
                expect(cspHeader).toContain(directive)
            })
        })

        it('should handle CSP header length limits', () => {
            const headers = cspManager.getCSPHeaders()
            const cspHeader = headers['Content-Security-Policy']

            // Should not exceed reasonable header length (8KB limit for most servers)
            expect(cspHeader.length).toBeLessThan(8192)
        })
    })

    describe('CSP Violation Security Analysis', () => {
        it('should identify critical security violations', () => {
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
                }
            ]

            criticalViolations.forEach(violation => {
                violationHandler.handleViolation(violation)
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

        it('should analyze violation patterns for security risks', () => {
            // Simulate multiple violations from same source
            const suspiciousViolations = Array.from({ length: 10 }, (_, i) => ({
                blockedURI: `https://malicious-site.com/script${i}.js`,
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }))

            suspiciousViolations.forEach(violation => {
                violationHandler.handleViolation(violation)
            })

            const report = violationHandler.generateReport()

            expect(report.recommendations).toContain(
                'High number of script-src violations - consider reviewing inline script usage'
            )

            // Should detect pattern
            const commonViolations = violationHandler.getMostCommonViolations(5)
            expect(commonViolations.length).toBeGreaterThan(0)
            expect(commonViolations[0].violation).toContain('malicious-site.com')
        })

        it('should provide security recommendations based on violations', () => {
            // Add various types of violations
            const violations = [
                {
                    blockedURI: 'https://example.com/style.css',
                    violatedDirective: 'style-src',
                    originalPolicy: "style-src 'self'",
                    timestamp: new Date()
                },
                {
                    blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                }
            ]

            violations.forEach(violation => {
                for (let i = 0; i < 8; i++) { // Trigger recommendation threshold
                    violationHandler.handleViolation(violation)
                }
            })

            const report = violationHandler.generateReport()

            expect(report.recommendations).toContain(
                'Multiple style-src violations - consider using nonce-based CSP for styles'
            )
            expect(report.recommendations).toContain(
                'Review Razorpay CSP configuration - payment processing may be affected'
            )
        })
    })

    describe('CSP Configuration Management', () => {
        it('should allow secure configuration updates', () => {
            const originalConfig = cspManager.getConfig()

            const updates = {
                'img-src': [...originalConfig['img-src'], 'https://trusted-cdn.com']
            }

            cspManager.updateConfig(updates)
            const updatedConfig = cspManager.getConfig()

            expect(updatedConfig['img-src']).toContain('https://trusted-cdn.com')

            // Should still be secure
            const validation = cspManager.validateCSPConfig()
            expect(validation.isValid).toBe(true)
        })

        it('should prevent insecure configuration updates', () => {
            const insecureUpdates = {
                'script-src': ['*'] // Dangerous wildcard
            }

            cspManager.updateConfig(insecureUpdates)
            const validation = cspManager.validateCSPConfig()

            expect(validation.isValid).toBe(false)
            expect(validation.vulnerabilities).toContain('Wildcard (*) used in script-src - major security risk')
        })

        it('should maintain Razorpay domains during updates', () => {
            const updates = {
                'script-src': ["'self'", 'https://new-domain.com']
            }

            cspManager.updateConfig(updates)
            const config = cspManager.getConfig()

            // Should still include Razorpay domains
            expect(config['script-src']).toContain('https://checkout.razorpay.com')
            expect(config['script-src']).toContain('https://new-domain.com')
        })

        it('should validate configuration changes', () => {
            const originalValidation = cspManager.validateCSPConfig()
            expect(originalValidation.isValid).toBe(true)

            // Make secure update
            cspManager.updateConfig({
                'font-src': ["'self'", 'https://fonts.googleapis.com']
            })

            const updatedValidation = cspManager.validateCSPConfig()
            expect(updatedValidation.isValid).toBe(true)

            // Make insecure update
            cspManager.updateConfig({
                'object-src': ["'self'"] // Should be 'none'
            })

            const insecureValidation = cspManager.validateCSPConfig()
            expect(insecureValidation.isValid).toBe(false)
        })
    })

    describe('Production Security Validation', () => {
        it('should enforce stricter security in production', () => {
            const originalEnv = process.env.NODE_ENV
            process.env.NODE_ENV = 'production'

            const validation = cspManager.validateCSPConfig()

            // Should warn about unsafe directives in production
            expect(validation.warnings).toContain("'unsafe-eval' in script-src reduces security")
            expect(validation.warnings).toContain("'unsafe-inline' in script-src reduces security")

            process.env.NODE_ENV = originalEnv
        })

        it('should recommend nonce-based CSP for production', () => {
            const validation = cspManager.validateCSPConfig()

            if (validation.warnings.some(w => w.includes('unsafe-inline'))) {
                expect(validation.recommendations).toContain(
                    'Consider using nonce-based CSP instead of unsafe-inline for better security'
                )
            }
        })

        it('should validate CSP reporting configuration', () => {
            const config = cspManager.getConfig()
            expect(config['report-uri']).toContain('/api/csp-violation')

            const headers = cspManager.getCSPHeaders()
            expect(headers['Content-Security-Policy']).toContain('report-uri /api/csp-violation')
        })
    })

    describe('CSP Security Monitoring', () => {
        it('should track security-relevant violations', () => {
            const securityViolations = [
                {
                    blockedURI: 'javascript:void(0)',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                },
                {
                    blockedURI: 'data:application/javascript,alert(1)',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                }
            ]

            securityViolations.forEach(violation => {
                violationHandler.handleViolation(violation)
            })

            const stats = violationHandler.getStats()
            expect(stats.totalViolations).toBe(2)

            // Should be flagged as critical
            expect(consoleSpy.error).toHaveBeenCalledWith(
                '🚨 Critical CSP Violation:',
                expect.any(Object)
            )
        })

        it('should generate security-focused violation reports', () => {
            // Add mix of violations
            const violations = [
                {
                    blockedURI: 'javascript:alert(1)',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                },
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
                violationHandler.handleViolation(violation)
            })

            const report = violationHandler.generateReport()

            expect(report.summary.totalViolations).toBe(3)
            expect(report.summary.razorpayViolations).toBe(1)
            expect(report.securityAnalysis).toBeDefined()
            expect(report.securityAnalysis.criticalViolations).toBe(1)
            expect(report.securityAnalysis.riskLevel).toBe('HIGH')
        })

        it('should provide actionable security recommendations', () => {
            const criticalViolation = {
                blockedURI: 'javascript:alert(1)',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            violationHandler.handleViolation(criticalViolation)

            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Critical CSP violation - potential security issue',
                expect.objectContaining({
                    actionRequired: 'Review CSP configuration immediately',
                    securityImplications: 'Potential XSS attack attempt',
                    recommendedActions: [
                        'Investigate source of javascript: URI',
                        'Review application for XSS vulnerabilities',
                        'Consider implementing stricter CSP policy'
                    ]
                })
            )
        })
    })
})