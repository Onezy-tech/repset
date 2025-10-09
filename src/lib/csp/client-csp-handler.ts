/**
 * Client-side CSP Handler
 * 
 * This module provides client-side utilities for handling CSP violations
 * and displaying user-friendly error messages, particularly for Razorpay
 * payment processing issues.
 */

export interface CSPErrorContext {
    isPaymentRelated: boolean
    blockedResource: string
    errorType: 'script' | 'style' | 'connect' | 'frame' | 'other'
    userMessage: string
    technicalMessage: string
    recoveryActions: string[]
}

export class ClientCSPHandler {
    private static instance: ClientCSPHandler
    private errorCallbacks: Array<(context: CSPErrorContext) => void> = []

    private constructor() {
        this.setupCSPErrorListener()
    }

    static getInstance(): ClientCSPHandler {
        if (!ClientCSPHandler.instance) {
            ClientCSPHandler.instance = new ClientCSPHandler()
        }
        return ClientCSPHandler.instance
    }

    /**
     * Set up CSP error event listener
     */
    private setupCSPErrorListener(): void {
        if (typeof window === 'undefined') return

        // Listen for security policy violations
        document.addEventListener('securitypolicyviolation', (event) => {
            this.handleCSPViolation(event)
        })

        // Listen for script loading errors that might be CSP-related
        window.addEventListener('error', (event) => {
            if (event.target && (event.target as any).tagName === 'SCRIPT') {
                this.handleScriptError(event)
            }
        })
    }

    /**
     * Handle CSP violation events
     */
    private handleCSPViolation(event: SecurityPolicyViolationEvent): void {
        const context = this.createErrorContext(event.blockedURI, event.violatedDirective)

        // Notify registered callbacks
        this.notifyErrorCallbacks(context)

        // Handle Razorpay-specific violations
        if (context.isPaymentRelated) {
            this.handlePaymentError(context)
        }
    }

    /**
     * Handle script loading errors
     */
    private handleScriptError(event: ErrorEvent): void {
        const target = event.target as HTMLScriptElement
        if (!target || !target.src) return

        const context = this.createErrorContext(target.src, 'script-src')

        :', {
            src: target.src,
            message: event.message,
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno
        })

        // Notify registered callbacks
        this.notifyErrorCallbacks(context)

        // Handle Razorpay-specific script errors
        if (context.isPaymentRelated) {
            this.handlePaymentError(context)
        }
    }

    /**
     * Create error context from violation details
     */
    private createErrorContext(blockedURI: string, violatedDirective: string): CSPErrorContext {
        const isPaymentRelated = this.isPaymentRelated(blockedURI)
        const errorType = this.getErrorType(violatedDirective)

        let userMessage: string
        let technicalMessage: string
        let recoveryActions: string[]

        if (isPaymentRelated) {
            userMessage = 'We are experiencing technical difficulties with payment processing. Please try again in a few moments.'
            technicalMessage = `Payment script blocked by security policy: ${blockedURI}`
            recoveryActions = [
                'Refresh the page and try again',
                'Clear your browser cache and cookies',
                'Try using a different browser',
                'Contact support if the issue persists'
            ]
        } else {
            userMessage = 'Some features may not work properly due to security restrictions.'
            technicalMessage = `Resource blocked by security policy: ${blockedURI}`
            recoveryActions = [
                'Refresh the page',
                'Try again in a few moments',
                'Contact support if issues persist'
            ]
        }

        return {
            isPaymentRelated,
            blockedResource: blockedURI,
            errorType,
            userMessage,
            technicalMessage,
            recoveryActions
        }
    }

    /**
     * Check if blocked resource is payment-related
     */
    private isPaymentRelated(blockedURI: string): boolean {
        const paymentDomains = [
            'razorpay.com',
            'checkout.razorpay.com',
            'api.razorpay.com'
        ]

        return paymentDomains.some(domain => blockedURI.includes(domain))
    }

    /**
     * Get error type from violated directive
     */
    private getErrorType(violatedDirective: string): 'script' | 'style' | 'connect' | 'frame' | 'other' {
        if (violatedDirective.includes('script-src')) return 'script'
        if (violatedDirective.includes('style-src')) return 'style'
        if (violatedDirective.includes('connect-src')) return 'connect'
        if (violatedDirective.includes('frame-src')) return 'frame'
        return 'other'
    }

    /**
     * Handle payment-related CSP errors
     */
    private handlePaymentError(context: CSPErrorContext): void {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Payment processing blocked by CSP:', context)

        // In a real application, you might want to:
        // - Show a user-friendly error modal
        // - Disable payment buttons
        // - Redirect to an error page
        // - Send analytics event

        this.showPaymentErrorNotification(context)
    }

    /**
     * Show payment error notification
     */
    private showPaymentErrorNotification(context: CSPErrorContext): void {
        // This is a simple implementation - in a real app you'd integrate with your notification system
        if (typeof window !== 'undefined' && window.console) {
            console.group('🏦 Payment System Error')
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Message:', context.userMessage)
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Technical Details:', context.technicalMessage)
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Recovery Actions:', context.recoveryActions)
            console.groupEnd()
        }

        // Dispatch custom event for components to listen to
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('payment-csp-error', {
                detail: context
            }))
        }
    }

    /**
     * Notify registered error callbacks
     */
    private notifyErrorCallbacks(context: CSPErrorContext): void {
        this.errorCallbacks.forEach(callback => {
            try {
                callback(context)
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error in CSP error callback:', error)
            }
        })
    }

    /**
     * Register callback for CSP errors
     */
    onCSPError(callback: (context: CSPErrorContext) => void): () => void {
        this.errorCallbacks.push(callback)

        // Return unsubscribe function
        return () => {
            const index = this.errorCallbacks.indexOf(callback)
            if (index > -1) {
                this.errorCallbacks.splice(index, 1)
            }
        }
    }

    /**
     * Check if Razorpay scripts are loaded
     */
    checkRazorpayScripts(): {
        isLoaded: boolean
        missingScripts: string[]
        recommendations: string[]
    } {
        const requiredScripts = [
            'https://checkout.razorpay.com/v1/checkout.js'
        ]

        const missingScripts: string[] = []
        const recommendations: string[] = []

        requiredScripts.forEach(scriptSrc => {
            const script = document.querySelector(`script[src="${scriptSrc}"]`)
            if (!script) {
                missingScripts.push(scriptSrc)
            }
        })

        if (missingScripts.length > 0) {
            recommendations.push('Verify CSP configuration allows Razorpay domains')
            recommendations.push('Check browser console for CSP violation errors')
            recommendations.push('Ensure payment scripts are properly loaded')
        }

        return {
            isLoaded: missingScripts.length === 0,
            missingScripts,
            recommendations
        }
    }

    /**
     * Test CSP configuration by attempting to load a test resource
     */
    testCSPConfiguration(): Promise<{
        success: boolean
        errors: string[]
        warnings: string[]
    }> {
        return new Promise((resolve) => {
            const errors: string[] = []
            const warnings: string[] = []

            // Test script loading
            const testScript = document.createElement('script')
            testScript.src = 'https://checkout.razorpay.com/v1/checkout.js'
            testScript.onload = () => {
                resolve({ success: true, errors, warnings })
            }
            testScript.onerror = () => {
                errors.push('Failed to load Razorpay checkout script')
                resolve({ success: false, errors, warnings })
            }

            // Set timeout for test
            setTimeout(() => {
                if (errors.length === 0) {
                    warnings.push('Script loading test timed out')
                }
                resolve({ success: errors.length === 0, errors, warnings })
            }, 5000)

            document.head.appendChild(testScript)
        })
    }
}

// Export singleton instance
export const clientCSPHandler = ClientCSPHandler.getInstance()

// React hook for using CSP error handling
export function useCSPErrorHandler() {
    if (typeof window === 'undefined') {
        return {
            onCSPError: () => () => { },
            checkRazorpayScripts: () => ({ isLoaded: false, missingScripts: [], recommendations: [] }),
            testCSPConfiguration: () => Promise.resolve({ success: false, errors: [], warnings: [] })
        }
    }

    return {
        onCSPError: clientCSPHandler.onCSPError.bind(clientCSPHandler),
        checkRazorpayScripts: clientCSPHandler.checkRazorpayScripts.bind(clientCSPHandler),
        testCSPConfiguration: clientCSPHandler.testCSPConfiguration.bind(clientCSPHandler)
    }
}