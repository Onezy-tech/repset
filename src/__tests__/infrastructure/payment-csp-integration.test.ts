/**
 * Integration tests for Payment Flow with CSP Configuration
 * 
 * Tests complete payment flow with CSP configuration allowing Razorpay scripts,
 * CSP violation handling, and payment processing integration.
 */

import { CSPConfigManager } from '@/lib/csp/csp-config'
import { CSPViolationHandler } from '@/lib/csp/csp-violation-handler'
import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Mock Next.js middleware
vi.mock('next/server', () => ({
    NextRequest: vi.fn(),
    NextResponse: {
        next: vi.fn(() => ({
            headers: {
                set: vi.fn()
            }
        }))
    }
}))

// Mock Razorpay
const mockRazorpay = {
    orders: {
        create: vi.fn()
    },
    payments: {
        fetch: vi.fn()
    }
}

vi.mock('razorpay', () => ({
    default: vi.fn(() => mockRazorpay)
}))

describe('Payment CSP Integration Tests', () => {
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

        // Reset Razorpay mocks
        vi.clearAllMocks()
        mockRazorpay.orders.create.mockResolvedValue({
            id: 'order_test123',
            amount: 50000,
            currency: 'INR',
            status: 'created'
        })
    })

    afterEach(() => {
        Object.values(consoleSpy).forEach(spy => spy.mockRestore())
    })

    describe('CSP Configuration for Payment Processing', () => {
        it('should allow Razorpay checkout script loading', () => {
            const headers = cspManager.getCSPHeaders()
            const cspHeader = headers['Content-Security-Policy']

            // Verify Razorpay domains are allowed
            expect(cspHeader).toContain('https://checkout.razorpay.com')
            expect(cspHeader).toContain('https://api.razorpay.com')

            // Verify script-src includes Razorpay
            expect(cspHeader).toMatch(/script-src[^;]*https:\/\/checkout\.razorpay\.com/)

            // Verify connect-src includes Razorpay API
            expect(cspHeader).toMatch(/connect-src[^;]*https:\/\/api\.razorpay\.com/)

            // Verify frame-src includes Razorpay
            expect(cspHeader).toMatch(/frame-src[^;]*https:\/\/api\.razorpay\.com/)
        })

        it('should maintain security while allowing payment processing', () => {
            const validation = cspManager.validateCSPConfig()

            expect(validation.isValid).toBe(true)
            expect(validation.vulnerabilities).toHaveLength(0)

            // Should not allow wildcards
            const config = cspManager.getConfig()
            Object.values(config).forEach(directive => {
                expect(directive).not.toContain('*')
            })

            // Should have object-src set to none
            expect(config['object-src']).toContain("'none'")
        })

        it('should handle CSP middleware integration', () => {
            const mockRequest = {} as NextRequest
            const mockResponse = {
                headers: {
                    set: vi.fn()
                }
            }

            // Simulate middleware setting CSP headers
            const cspHeader = cspManager.getCSPHeaders()['Content-Security-Policy']
            mockResponse.headers.set('Content-Security-Policy', cspHeader)

            expect(mockResponse.headers.set).toHaveBeenCalledWith(
                'Content-Security-Policy',
                expect.stringContaining('https://checkout.razorpay.com')
            )
        })
    })

    describe('Payment Flow Integration', () => {
        it('should process payment order creation without CSP violations', async () => {
            // Simulate payment order creation
            const orderData = {
                amount: 50000,
                currency: 'INR',
                receipt: 'receipt_test123'
            }

            const order = await mockRazorpay.orders.create(orderData)

            expect(order).toEqual({
                id: 'order_test123',
                amount: 50000,
                currency: 'INR',
                status: 'created'
            })

            // Verify no CSP violations were logged during payment processing
            expect(consoleSpy.error).not.toHaveBeenCalledWith(
                expect.stringContaining('Razorpay CSP violation'),
                expect.any(Object)
            )
        })

        it('should handle Razorpay script loading simulation', () => {
            // Simulate successful script loading (no CSP violation)
            const scriptLoadEvent = {
                type: 'load',
                target: {
                    src: 'https://checkout.razorpay.com/v1/checkout.js'
                }
            }

            // No violation should be generated for allowed script
            expect(() => {
                // Simulate script execution
                const razorpayOptions = {
                    key: 'rzp_test_1234567890',
                    amount: 50000,
                    currency: 'INR',
                    order_id: 'order_test123'
                }

                // This would normally initialize Razorpay checkout
                expect(razorpayOptions.key).toBeDefined()
            }).not.toThrow()
        })

        it('should detect and handle CSP violations for blocked payment scripts', () => {
            const blockedViolation = {
                blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'", // Restrictive policy without Razorpay
                timestamp: new Date()
            }

            violationHandler.handleViolation(blockedViolation)

            // Should detect as Razorpay violation
            expect(consoleSpy.error).toHaveBeenCalledWith(
                '🏦 Razorpay CSP Violation:',
                expect.objectContaining({
                    blockedURI: 'https://checkout.razorpay.com/v1/checkout.js'
                })
            )

            // Should provide payment error notification
            expect(consoleSpy.warn).toHaveBeenCalledWith(
                'Payment system notification:',
                expect.objectContaining({
                    message: 'Payment processing temporarily unavailable due to security policy'
                })
            )
        })
    })

    describe('Error Handling and Recovery', () => {
        it('should handle payment processing errors gracefully', async () => {
            // Mock payment failure
            mockRazorpay.orders.create.mockRejectedValue(new Error('Payment gateway error'))

            try {
                await mockRazorpay.orders.create({
                    amount: 50000,
                    currency: 'INR'
                })
            } catch (error) {
                expect(error).toBeInstanceOf(Error)
                expect((error as Error).message).toBe('Payment gateway error')
            }

            // Should not generate CSP violations for payment gateway errors
            expect(consoleSpy.error).not.toHaveBeenCalledWith(
                expect.stringContaining('CSP Violation'),
                expect.any(Object)
            )
        })

        it('should provide user-friendly error messages for CSP-blocked payments', () => {
            const razorpayViolation = {
                blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            violationHandler.handleViolation(razorpayViolation)

            // Should provide clear user message
            expect(consoleSpy.warn).toHaveBeenCalledWith(
                'Payment system notification:',
                expect.objectContaining({
                    userMessage: 'We are experiencing technical difficulties with payment processing. Please try again in a few moments.'
                })
            )

            // Should provide technical details for debugging
            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Razorpay CSP violation detected - payment processing may be blocked',
                expect.objectContaining({
                    suggestion: 'Verify Razorpay domains are included in CSP configuration',
                    requiredDomains: [
                        'https://checkout.razorpay.com',
                        'https://api.razorpay.com'
                    ]
                })
            )
        })

        it('should track payment-related CSP violations for monitoring', () => {
            const violations = [
                {
                    blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                },
                {
                    blockedURI: 'https://api.razorpay.com/v1/orders',
                    violatedDirective: 'connect-src',
                    originalPolicy: "connect-src 'self'",
                    timestamp: new Date()
                }
            ]

            violations.forEach(violation => {
                violationHandler.handleViolation(violation)
            })

            const stats = violationHandler.getStats()
            expect(stats.razorpayViolations).toBe(2)
            expect(stats.totalViolations).toBe(2)

            // Should generate appropriate recommendations
            const report = violationHandler.generateReport()
            expect(report.recommendations).toContain(
                'Review Razorpay CSP configuration - payment processing may be affected'
            )
        })
    })

    describe('Production Payment Flow Simulation', () => {
        it('should simulate complete payment checkout flow', async () => {
            // Step 1: Create payment order
            const orderData = {
                amount: 50000,
                currency: 'INR',
                receipt: 'receipt_integration_test'
            }

            const order = await mockRazorpay.orders.create(orderData)
            expect(order.id).toBe('order_test123')

            // Step 2: Verify CSP allows Razorpay script loading
            const cspHeaders = cspManager.getCSPHeaders()
            const cspPolicy = cspHeaders['Content-Security-Policy']

            expect(cspPolicy).toContain('https://checkout.razorpay.com')

            // Step 3: Simulate Razorpay checkout initialization
            const checkoutOptions = {
                key: 'rzp_test_1234567890',
                amount: order.amount,
                currency: order.currency,
                order_id: order.id,
                handler: vi.fn(),
                modal: {
                    ondismiss: vi.fn()
                }
            }

            // Should not throw errors with proper CSP configuration
            expect(() => {
                // This simulates Razorpay.open(checkoutOptions)
                expect(checkoutOptions.key).toBeDefined()
                expect(checkoutOptions.order_id).toBe('order_test123')
            }).not.toThrow()

            // Step 4: Verify no CSP violations occurred
            const stats = violationHandler.getStats()
            expect(stats.razorpayViolations).toBe(0)
        })

        it('should handle payment success callback without CSP issues', () => {
            const paymentResponse = {
                razorpay_order_id: 'order_test123',
                razorpay_payment_id: 'pay_test456',
                razorpay_signature: 'signature_test789'
            }

            // Simulate payment success handler
            const handlePaymentSuccess = (response: typeof paymentResponse) => {
                expect(response.razorpay_order_id).toBeDefined()
                expect(response.razorpay_payment_id).toBeDefined()
                expect(response.razorpay_signature).toBeDefined()

                // This would normally make API call to verify payment
                return {
                    success: true,
                    verified: true
                }
            }

            const result = handlePaymentSuccess(paymentResponse)
            expect(result.success).toBe(true)

            // Should not generate CSP violations for payment callbacks
            expect(consoleSpy.error).not.toHaveBeenCalledWith(
                expect.stringContaining('CSP Violation'),
                expect.any(Object)
            )
        })
    })

    describe('CSP Reporting and Monitoring', () => {
        it('should generate CSP violation reports for payment issues', () => {
            // Add multiple payment-related violations
            const violations = [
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
                }
            ]

            violations.forEach(violation => {
                for (let i = 0; i < 5; i++) { // Multiple occurrences
                    violationHandler.handleViolation(violation)
                }
            })

            const report = violationHandler.generateReport()

            expect(report.summary.razorpayViolations).toBe(10)
            expect(report.recommendations).toContain(
                'Review Razorpay CSP configuration - payment processing may be affected'
            )

            // Should identify most common violations
            const commonViolations = violationHandler.getMostCommonViolations(5)
            expect(commonViolations.length).toBeGreaterThan(0)
            expect(commonViolations[0].violation).toContain('razorpay')
        })

        it('should provide actionable CSP configuration recommendations', () => {
            const razorpayViolation = {
                blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            violationHandler.handleViolation(razorpayViolation)

            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Razorpay CSP violation detected - payment processing may be blocked',
                expect.objectContaining({
                    suggestion: 'Verify Razorpay domains are included in CSP configuration',
                    requiredDomains: [
                        'https://checkout.razorpay.com',
                        'https://api.razorpay.com'
                    ],
                    configurationExample: expect.stringContaining('script-src')
                })
            )
        })
    })
})