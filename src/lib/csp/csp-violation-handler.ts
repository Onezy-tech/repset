/**
 * CSP Violation Handler
 * 
 * This module handles Content Security Policy violations, providing
 * comprehensive logging and user-friendly error messages for Razorpay
 * and other CSP-related issues.
 */

export interface CSPViolationEvent {
    blockedURI: string
    violatedDirective: string
    originalPolicy: string
    timestamp: Date
    userAgent?: string
    sourceFile?: string
    lineNumber?: number
    columnNumber?: number
    disposition?: 'enforce' | 'report'
}

export interface CSPViolationReport {
    'csp-report': {
        'blocked-uri': string
        'violated-directive': string
        'original-policy': string
        'source-file'?: string
        'line-number'?: number
        'column-number'?: number
        disposition?: string
        'user-agent'?: string
    }
}

export interface CSPMonitoringStats {
    totalViolations: number
    razorpayViolations: number
    lastViolation?: Date
    commonViolations: Record<string, number>
    violationsByDirective: Record<string, number>
}

export class CSPViolationHandler {
    private stats: CSPMonitoringStats = {
        totalViolations: 0,
        razorpayViolations: 0,
        commonViolations: {},
        violationsByDirective: {}
    }

    /**
     * Handle CSP violation from browser report
     */
    handleViolationReport(report: CSPViolationReport): void {
        const cspReport = report['csp-report']

        const violation: CSPViolationEvent = {
            blockedURI: cspReport['blocked-uri'],
            violatedDirective: cspReport['violated-directive'],
            originalPolicy: cspReport['original-policy'],
            timestamp: new Date(),
            sourceFile: cspReport['source-file'],
            lineNumber: cspReport['line-number'],
            columnNumber: cspReport['column-number'],
            disposition: cspReport.disposition as 'enforce' | 'report'
        }

        this.handleViolation(violation)
    }

    /**
     * Handle CSP violation event
     */
    handleViolation(violation: CSPViolationEvent): void {
        // Update statistics
        this.updateStats(violation)

        // Log violation details
        this.logViolation(violation)

        // Check if it's a Razorpay-related violation
        if (this.isRazorpayViolation(violation)) {
            this.handleRazorpayViolation(violation)
        }

        // Check for other critical violations
        if (this.isCriticalViolation(violation)) {
            this.handleCriticalViolation(violation)
        }
    }

    /**
     * Update violation statistics
     */
    private updateStats(violation: CSPViolationEvent): void {
        this.stats.totalViolations++
        this.stats.lastViolation = violation.timestamp

        // Track violations by directive
        const directive = violation.violatedDirective.split(' ')[0] || 'unknown'
        this.stats.violationsByDirective[directive] =
            (this.stats.violationsByDirective[directive] || 0) + 1

        // Track common violations
        const violationKey = `${directive}:${violation.blockedURI}`
        this.stats.commonViolations[violationKey] =
            (this.stats.commonViolations[violationKey] || 0) + 1

        // Track Razorpay violations
        if (this.isRazorpayViolation(violation)) {
            this.stats.razorpayViolations++
        }
    }

    /**
     * Log CSP violation with appropriate severity
     */
    private logViolation(violation: CSPViolationEvent): void {
        const logData = {
            type: 'CSP_VIOLATION',
            blockedURI: violation.blockedURI,
            violatedDirective: violation.violatedDirective,
            timestamp: violation.timestamp.toISOString(),
            sourceFile: violation.sourceFile,
            lineNumber: violation.lineNumber,
            columnNumber: violation.columnNumber,
            disposition: violation.disposition,
            userAgent: violation.userAgent
        }

        if (this.isRazorpayViolation(violation)) {
            console.error('🏦 Razorpay CSP Violation:', logData)
        } else if (this.isCriticalViolation(violation)) {
            console.error('🚨 Critical CSP Violation:', logData)
        } else {
            console.warn('⚠️ CSP Violation:', logData)
        }
    }

    /**
     * Handle Razorpay-specific CSP violations
     */
    private handleRazorpayViolation(violation: CSPViolationEvent): void {
        console.error('Razorpay CSP violation detected - payment processing may be blocked', {
            blockedURI: violation.blockedURI,
            violatedDirective: violation.violatedDirective,
            timestamp: violation.timestamp,
            suggestion: 'Verify Razorpay domains are included in CSP configuration',
            requiredDomains: [
                'https://checkout.razorpay.com',
                'https://api.razorpay.com',
                'https://lumberjack.razorpay.com'
            ],
            configurationHelp: 'Check next.config.mjs CSP headers configuration'
        })

        // In a real application, you might want to:
        // - Send an alert to monitoring systems
        // - Display a user-friendly error message
        // - Log to external monitoring service
        this.notifyPaymentError(violation)
    }

    /**
     * Handle critical CSP violations
     */
    private handleCriticalViolation(violation: CSPViolationEvent): void {
        console.error('Critical CSP violation - potential security issue', {
            blockedURI: violation.blockedURI,
            violatedDirective: violation.violatedDirective,
            timestamp: violation.timestamp,
            severity: 'HIGH',
            actionRequired: 'Review CSP configuration immediately'
        })
    }

    /**
     * Check if violation is related to Razorpay
     */
    private isRazorpayViolation(violation: CSPViolationEvent): boolean {
        const razorpayDomains = [
            'checkout.razorpay.com',
            'api.razorpay.com',
            'lumberjack.razorpay.com',
            'razorpay.com'
        ]

        return razorpayDomains.some(domain =>
            violation.blockedURI.includes(domain)
        )
    }

    /**
     * Check if violation is critical
     */
    private isCriticalViolation(violation: CSPViolationEvent): boolean {
        // Consider violations critical if they involve:
        // - Script injection attempts
        // - Data exfiltration attempts
        // - Unknown external domains

        const criticalPatterns = [
            'javascript:',
            'data:text/html',
            'blob:',
            'eval',
            'inline'
        ]

        return criticalPatterns.some(pattern =>
            violation.blockedURI.includes(pattern) ||
            violation.violatedDirective.includes(pattern)
        )
    }

    /**
     * Notify about payment-related errors
     */
    private notifyPaymentError(violation: CSPViolationEvent): void {
        // In a real application, this would integrate with your notification system
        console.warn('Payment system notification:', {
            message: 'Payment processing temporarily unavailable due to security policy',
            technicalDetails: {
                blockedResource: violation.blockedURI,
                directive: violation.violatedDirective
            },
            userMessage: 'We are experiencing technical difficulties with payment processing. Please try again in a few moments.',
            supportAction: 'Contact support if the issue persists'
        })
    }

    /**
     * Get violation statistics
     */
    getStats(): CSPMonitoringStats {
        return { ...this.stats }
    }

    /**
     * Reset violation statistics
     */
    resetStats(): void {
        this.stats = {
            totalViolations: 0,
            razorpayViolations: 0,
            commonViolations: {},
            violationsByDirective: {}
        }
    }

    /**
     * Get top violated directives
     */
    getTopViolatedDirectives(limit: number = 5): Array<{ directive: string; count: number }> {
        return Object.entries(this.stats.violationsByDirective)
            .sort(([, a], [, b]) => b - a)
            .slice(0, limit)
            .map(([directive, count]) => ({ directive, count }))
    }

    /**
     * Get most common violations
     */
    getMostCommonViolations(limit: number = 10): Array<{ violation: string; count: number }> {
        return Object.entries(this.stats.commonViolations)
            .sort(([, a], [, b]) => b - a)
            .slice(0, limit)
            .map(([violation, count]) => ({ violation, count }))
    }

    /**
     * Generate violation report
     */
    generateReport(): {
        summary: CSPMonitoringStats
        topDirectives: Array<{ directive: string; count: number }>
        commonViolations: Array<{ violation: string; count: number }>
        recommendations: string[]
    } {
        const recommendations: string[] = []

        // Analyze violations and provide recommendations
        if (this.stats.razorpayViolations > 0) {
            recommendations.push('Review Razorpay CSP configuration - payment processing may be affected')
        }

        const scriptViolations = this.stats.violationsByDirective['script-src'] || 0
        if (scriptViolations > 10) {
            recommendations.push('High number of script-src violations - consider reviewing inline script usage')
        }

        const styleViolations = this.stats.violationsByDirective['style-src'] || 0
        if (styleViolations > 5) {
            recommendations.push('Multiple style-src violations - consider using nonce-based CSP for styles')
        }

        return {
            summary: this.getStats(),
            topDirectives: this.getTopViolatedDirectives(),
            commonViolations: this.getMostCommonViolations(),
            recommendations
        }
    }
}

// Export singleton instance
export const cspViolationHandler = new CSPViolationHandler()