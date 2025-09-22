/**
 * Unit tests for CSP Configuration Manager
 * 
 * Tests CSP configuration manager with Razorpay domain validation,
 * security validation, and CSP header generation.
 */

import {
    BASE_CSP_CONFIG,
    CSPConfigManager,
    RAZORPAY_CSP_DIRECTIVES,
    type CSPConfig,
    type CSPViolation
} from '@/lib/csp/csp-config'
import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('CSPConfigManager', () => {
    let cspManager: CSPConfigManager

    beforeEach(() => {
        cspManager = new CSPConfigManager()
        vi.clearAllMocks()
    })

    describe('Constructor and Initialization', () => {
        it('should initialize with base configuration', () => {
            const config = cspManager.getConfig()

            expect(config).toBeDefined()
            expect(config['script-src']).toContain("'self'")
            expect(config['default-src']).toContain("'self'")
        })

        it('should automatically add Razorpay domains during initialization', () => {
            const config = cspManager.getConfig()

            // Check script-src includes Razorpay
            expect(config['script-src']).toContain('https://checkout.razorpay.com')

            // Check connect-src includes Razorpay
            expect(config['connect-src']).toContain('https://api.razorpay.com')
            expect(config['connect-src']).toContain('https://checkout.razorpay.com')

            // Check frame-src includes Razorpay
            expect(config['frame-src']).toContain('https://api.razorpay.com')
            expect(config['frame-src']).toContain('https://checkout.razorpay.com')
        })

        it('should remove duplicate entries from directives', () => {
            const customConfig: CSPConfig = {
                ...BASE_CSP_CONFIG,
                'script-src': [...BASE_CSP_CONFIG['script-src'], 'https://checkout.razorpay.com']
            }

            const manager = new CSPConfigManager(customConfig)
            const config = manager.getConfig()

            // Count occurrences of Razorpay domain
            const razorpayCount = config['script-src'].filter(
                src => src === 'https://checkout.razorpay.com'
            ).length

            expect(razorpayCount).toBe(1)
        })

        it('should accept custom base configuration', () => {
            const customConfig: CSPConfig = {
                ...BASE_CSP_CONFIG,
                'img-src': ["'self'", 'https://custom-domain.com']
            }

            const manager = new CSPConfigManager(customConfig)
            const config = manager.getConfig()

            expect(config['img-src']).toContain('https://custom-domain.com')
        })
    })

    describe('CSP Header Generation', () => {
        it('should generate properly formatted CSP headers', () => {
            const headers = cspManager.getCSPHeaders()

            expect(headers).toHaveProperty('Content-Security-Policy')
            expect(typeof headers['Content-Security-Policy']).toBe('string')

            const cspString = headers['Content-Security-Policy']
            expect(cspString).toContain('script-src')
            expect(cspString).toContain('connect-src')
            expect(cspString).toContain('frame-src')
        })

        it('should include Razorpay domains in CSP header string', () => {
            const headers = cspManager.getCSPHeaders()
            const cspString = headers['Content-Security-Policy']

            expect(cspString).toContain('https://checkout.razorpay.com')
            expect(cspString).toContain('https://api.razorpay.com')
        })

        it('should format directives with semicolon separation', () => {
            const headers = cspManager.getCSPHeaders()
            const cspString = headers['Content-Security-Policy']

            // Should have semicolon-separated directives
            expect(cspString).toContain('; ')
            expect(cspString).toContain('script-src')
            expect(cspString).toContain('connect-src')
        })

        it('should include all required security directives', () => {
            const headers = cspManager.getCSPHeaders()
            const cspString = headers['Content-Security-Policy']

            expect(cspString).toContain("object-src 'none'")
            expect(cspString).toContain("base-uri 'self'")
            expect(cspString).toContain('report-uri /api/csp-violation')
        })
    })

    describe('CSP Configuration Validation', () => {
        it('should validate secure CSP configuration', () => {
            const result = cspManager.validateCSPConfig()

            expect(result.isValid).toBe(true)
            expect(result.vulnerabilities).toHaveLength(0)
        })

        it('should detect missing Razorpay domains as vulnerabilities', () => {
            // Create manager without Razorpay domains
            const configWithoutRazorpay: CSPConfig = {
                ...BASE_CSP_CONFIG,
                'script-src': BASE_CSP_CONFIG['script-src'].filter(
                    src => !src.includes('razorpay')
                ),
                'connect-src': BASE_CSP_CONFIG['connect-src'].filter(
                    src => !src.includes('razorpay')
                )
            }

            const manager = new CSPConfigManager(configWithoutRazorpay)
            // Remove Razorpay domains manually to test validation
            const config = manager.getConfig()
            config['script-src'] = config['script-src'].filter(src => !src.includes('razorpay'))
            config['connect-src'] = config['connect-src'].filter(src => !src.includes('razorpay'))
            manager.updateConfig(config)

            const result = manager.validateCSPConfig()

            expect(result.isValid).toBe(false)
            expect(result.vulnerabilities).toContain('Razorpay checkout domain missing from script-src')
            expect(result.vulnerabilities).toContain('Razorpay API domains missing from connect-src')
        })

        it('should detect wildcard usage as vulnerability', () => {
            const unsafeConfig: CSPConfig = {
                ...BASE_CSP_CONFIG,
                'script-src': [...BASE_CSP_CONFIG['script-src'], '*']
            }

            const manager = new CSPConfigManager(unsafeConfig)
            const result = manager.validateCSPConfig()

            expect(result.isValid).toBe(false)
            expect(result.vulnerabilities).toContain('Wildcard (*) used in script-src - major security risk')
        })

        it('should warn about unsafe-eval and unsafe-inline', () => {
            const result = cspManager.validateCSPConfig()

            // Base config includes unsafe directives, should warn
            expect(result.warnings).toContain("'unsafe-eval' in script-src reduces security")
            expect(result.warnings).toContain("'unsafe-inline' in script-src reduces security")
        })

        it('should detect missing object-src none as vulnerability', () => {
            const unsafeConfig: CSPConfig = {
                ...BASE_CSP_CONFIG,
                'object-src': ["'self'"] // Should be 'none'
            }

            const manager = new CSPConfigManager(unsafeConfig)
            const result = manager.validateCSPConfig()

            expect(result.isValid).toBe(false)
            expect(result.vulnerabilities).toContain("object-src should be set to 'none' for security")
        })

        it('should warn about subdomain wildcards', () => {
            const configWithSubdomainWildcard: CSPConfig = {
                ...BASE_CSP_CONFIG,
                'script-src': [...BASE_CSP_CONFIG['script-src'], '*.example.com']
            }

            const manager = new CSPConfigManager(configWithSubdomainWildcard)
            const result = manager.validateCSPConfig()

            expect(result.warnings).toContain('Subdomain wildcard used in script-src: *.example.com')
        })
    })

    describe('CSP Violation Handling', () => {
        let consoleSpy: any

        beforeEach(() => {
            consoleSpy = {
                warn: vi.spyOn(console, 'warn').mockImplementation(() => { }),
                error: vi.spyOn(console, 'error').mockImplementation(() => { })
            }
        })

        it('should log CSP violations with proper details', () => {
            const violation: CSPViolation = {
                blockedURI: 'https://malicious-site.com/script.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date(),
                userAgent: 'Mozilla/5.0...',
                sourceFile: 'https://example.com/page.html',
                lineNumber: 42
            }

            cspManager.logCSPViolation(violation)

            expect(consoleSpy.warn).toHaveBeenCalledWith(
                'CSP Violation detected:',
                expect.objectContaining({
                    blockedURI: violation.blockedURI,
                    violatedDirective: violation.violatedDirective,
                    timestamp: violation.timestamp,
                    userAgent: violation.userAgent,
                    sourceFile: violation.sourceFile,
                    lineNumber: violation.lineNumber
                })
            )
        })

        it('should identify and handle Razorpay violations specially', () => {
            const razorpayViolation: CSPViolation = {
                blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            cspManager.logCSPViolation(razorpayViolation)

            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Razorpay CSP violation - payment processing may be blocked:',
                expect.objectContaining({
                    blockedURI: razorpayViolation.blockedURI,
                    suggestion: 'Verify Razorpay domains are included in CSP configuration'
                })
            )
        })

        it('should detect Razorpay violations correctly', () => {
            const testCases = [
                {
                    uri: 'https://checkout.razorpay.com/v1/checkout.js',
                    shouldBeRazorpay: true
                },
                {
                    uri: 'https://api.razorpay.com/v1/payments',
                    shouldBeRazorpay: true
                },
                {
                    uri: 'https://razorpay.com/docs',
                    shouldBeRazorpay: true
                },
                {
                    uri: 'https://malicious-site.com/script.js',
                    shouldBeRazorpay: false
                },
                {
                    uri: 'https://google.com/analytics.js',
                    shouldBeRazorpay: false
                }
            ]

            testCases.forEach(({ uri, shouldBeRazorpay }) => {
                const violation: CSPViolation = {
                    blockedURI: uri,
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                }

                cspManager.logCSPViolation(violation)

                if (shouldBeRazorpay) {
                    expect(consoleSpy.error).toHaveBeenCalledWith(
                        'Razorpay CSP violation - payment processing may be blocked:',
                        expect.any(Object)
                    )
                }
            })
        })
    })

    describe('Configuration Updates', () => {
        it('should allow updating CSP configuration', () => {
            const updates: Partial<CSPConfig> = {
                'img-src': ["'self'", 'https://new-domain.com']
            }

            cspManager.updateConfig(updates)
            const config = cspManager.getConfig()

            expect(config['img-src']).toContain('https://new-domain.com')
        })

        it('should remove duplicates after configuration updates', () => {
            const updates: Partial<CSPConfig> = {
                'script-src': [...cspManager.getConfig()['script-src'], "'self'", 'https://checkout.razorpay.com']
            }

            cspManager.updateConfig(updates)
            const config = cspManager.getConfig()

            // Count occurrences of 'self'
            const selfCount = config['script-src'].filter(src => src === "'self'").length
            expect(selfCount).toBe(1)

            // Count occurrences of Razorpay domain
            const razorpayCount = config['script-src'].filter(
                src => src === 'https://checkout.razorpay.com'
            ).length
            expect(razorpayCount).toBe(1)
        })

        it('should preserve existing configuration when updating', () => {
            const originalConfig = cspManager.getConfig()
            const originalScriptSrc = [...originalConfig['script-src']]

            const updates: Partial<CSPConfig> = {
                'img-src': ["'self'", 'https://new-domain.com']
            }

            cspManager.updateConfig(updates)
            const updatedConfig = cspManager.getConfig()

            // Script-src should remain unchanged
            expect(updatedConfig['script-src']).toEqual(originalScriptSrc)

            // Img-src should be updated
            expect(updatedConfig['img-src']).toContain('https://new-domain.com')
        })
    })

    describe('Razorpay CSP Directives', () => {
        it('should have correct Razorpay CSP directives defined', () => {
            expect(RAZORPAY_CSP_DIRECTIVES.scriptSrc).toContain('https://checkout.razorpay.com')
            expect(RAZORPAY_CSP_DIRECTIVES.connectSrc).toContain('https://api.razorpay.com')
            expect(RAZORPAY_CSP_DIRECTIVES.connectSrc).toContain('https://checkout.razorpay.com')
            expect(RAZORPAY_CSP_DIRECTIVES.frameSrc).toContain('https://api.razorpay.com')
            expect(RAZORPAY_CSP_DIRECTIVES.frameSrc).toContain('https://checkout.razorpay.com')
        })

        it('should include all required Razorpay domains', () => {
            const config = cspManager.getConfig()

            // Verify all Razorpay domains are included in appropriate directives
            RAZORPAY_CSP_DIRECTIVES.scriptSrc.forEach(domain => {
                expect(config['script-src']).toContain(domain)
                expect(config['script-src-elem']).toContain(domain)
            })

            RAZORPAY_CSP_DIRECTIVES.connectSrc.forEach(domain => {
                expect(config['connect-src']).toContain(domain)
            })

            RAZORPAY_CSP_DIRECTIVES.frameSrc.forEach(domain => {
                expect(config['frame-src']).toContain(domain)
            })
        })
    })

    describe('Edge Cases and Error Handling', () => {
        it('should handle empty configuration gracefully', () => {
            const emptyConfig: CSPConfig = {
                'default-src': [],
                'script-src': [],
                'script-src-elem': [],
                'connect-src': [],
                'frame-src': [],
                'style-src': [],
                'img-src': [],
                'font-src': [],
                'worker-src': [],
                'object-src': [],
                'base-uri': [],
                'form-action': [],
                'report-uri': []
            }

            expect(() => new CSPConfigManager(emptyConfig)).not.toThrow()

            const manager = new CSPConfigManager(emptyConfig)
            const config = manager.getConfig()

            // Should still add Razorpay domains
            expect(config['script-src']).toContain('https://checkout.razorpay.com')
        })

        it('should handle malformed violation objects gracefully', () => {
            const malformedViolation = {
                blockedURI: '',
                violatedDirective: '',
                originalPolicy: '',
                timestamp: new Date()
            } as CSPViolation

            expect(() => cspManager.logCSPViolation(malformedViolation)).not.toThrow()
        })

        it('should handle undefined or null values in configuration', () => {
            const configWithNulls = {
                ...BASE_CSP_CONFIG,
                'script-src': [...BASE_CSP_CONFIG['script-src'], null as any, undefined as any]
            }

            expect(() => new CSPConfigManager(configWithNulls)).not.toThrow()
        })
    })
})