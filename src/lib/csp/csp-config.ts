/**
 * CSP Configuration Manager for Razorpay Integration
 * 
 * This module manages Content Security Policy configuration to ensure
 * Razorpay payment scripts can load while maintaining security best practices.
 */

export interface CSPConfig {
    'script-src': string[]
    'script-src-elem': string[]
    'connect-src': string[]
    'frame-src': string[]
    'style-src': string[]
    'img-src': string[]
    'font-src': string[]
    'worker-src': string[]
    'object-src': string[]
    'base-uri': string[]
    'form-action': string[]
    'default-src': string[]
    'report-uri': string[]
}

export interface RazorpayCSPDirectives {
    scriptSrc: string[]
    connectSrc: string[]
    frameSrc: string[]
}

export interface CSPValidationResult {
    isValid: boolean
    isSecure: boolean
    vulnerabilities: string[]
    warnings: string[]
}

export interface CSPViolation {
    blockedURI: string
    violatedDirective: string
    originalPolicy: string
    timestamp: Date
    userAgent?: string
    sourceFile?: string
    lineNumber?: number
}

/**
 * Razorpay-specific CSP directives
 */
export const RAZORPAY_CSP_DIRECTIVES: RazorpayCSPDirectives = {
    scriptSrc: ['https://checkout.razorpay.com', 'https://browser.sentry-cdn.com'],
    connectSrc: ['https://api.razorpay.com', 'https://checkout.razorpay.com', 'https://lumberjack.razorpay.com'],
    frameSrc: ['https://api.razorpay.com', 'https://checkout.razorpay.com']
}

/**
 * Base CSP configuration with security defaults
 */
export const BASE_CSP_CONFIG: CSPConfig = {
    'default-src': ["'self'"],
    'script-src': [
        "'self'",
        "'unsafe-inline'",
        "'unsafe-eval'",
        "https://maps.googleapis.com",
        "https://maps.gstatic.com",
        "https://*.clerk.accounts.dev",
        "https://clerk.com",
        "https://clerk.repset.onezy.in",
        "https://challenges.cloudflare.com"
    ],
    'script-src-elem': [
        "'self'",
        "'unsafe-inline'",
        "https://maps.googleapis.com",
        "https://maps.gstatic.com",
        "https://*.clerk.accounts.dev",
        "https://clerk.com",
        "https://clerk.repset.onezy.in",
        "https://challenges.cloudflare.com"
    ],
    'style-src': [
        "'self'",
        "'unsafe-inline'",
        "https://fonts.googleapis.com",
        "https://maps.googleapis.com",
        "https://cdn.jsdelivr.net"
    ],
    'img-src': [
        "'self'",
        "data:",
        "blob:",
        "https:",
        "https://maps.googleapis.com",
        "https://maps.gstatic.com",
        "https://static.exercisedb.dev",
        "https://images.unsplash.com",
        "https://utfs.io",
        "https://*.utfs.io",
        "https://uploadthing.com",
        "https://*.uploadthing.com",
        "https://*.clerk.accounts.dev",
        "https://clerk.repset.onezy.in"
    ],
    'font-src': [
        "'self'",
        "https://fonts.gstatic.com",
        "https://cdn.jsdelivr.net"
    ],
    'connect-src': [
        "'self'",
        "https://maps.googleapis.com",
        "https://maps.googleapis.com/maps/api/mapsjs/gen_204",
        "https://maps.googleapis.com/maps/api/geocode/json",
        "https://maps.gstatic.com",
        "https://onezy-exercisedb.vercel.app",
        "https://api.openai.com",
        "https://*.clerk.accounts.dev",
        "https://clerk.com",
        "https://clerk.repset.onezy.in",
        "https://clerk-telemetry.com",
        "https://api.razorpay.com",
        "https://checkout.razorpay.com",
        "https://lumberjack.razorpay.com",
        "https://analytics.razorpay.com",
        "https://cdn.razorpay.com",
        "https://sea1.ingest.uploadthing.com",
        "https://*.ingest.uploadthing.com",
        "https://api.uploadthing.com",
        "https://uploadthing.com",
        "wss:",
        "ws:"
    ],
    'frame-src': [
        "'self'",
        "https://maps.googleapis.com",
        "https://*.clerk.accounts.dev",
        "https://clerk.repset.onezy.in",
        "https://challenges.cloudflare.com"
    ],
    'worker-src': ["'self'", "blob:"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'report-uri': ["/api/csp-violation"]
}

export class CSPConfigManager {
    private config: CSPConfig

    constructor(baseConfig: CSPConfig = BASE_CSP_CONFIG) {
        this.config = { ...baseConfig }
        this.addRazorpayDirectives()
    }

    /**
     * Add Razorpay-specific CSP directives to the configuration
     */
    private addRazorpayDirectives(): void {
        // Add Razorpay domains to script-src
        this.config['script-src'] = [
            ...this.config['script-src'],
            ...RAZORPAY_CSP_DIRECTIVES.scriptSrc
        ]

        // Add Razorpay domains to script-src-elem
        this.config['script-src-elem'] = [
            ...this.config['script-src-elem'],
            ...RAZORPAY_CSP_DIRECTIVES.scriptSrc
        ]

        // Add Razorpay domains to connect-src
        this.config['connect-src'] = [
            ...this.config['connect-src'],
            ...RAZORPAY_CSP_DIRECTIVES.connectSrc
        ]

        // Add Razorpay domains to frame-src
        this.config['frame-src'] = [
            ...this.config['frame-src'],
            ...RAZORPAY_CSP_DIRECTIVES.frameSrc
        ]

        // Remove duplicates
        this.removeDuplicates()
    }

    /**
     * Remove duplicate entries from CSP directives
     */
    private removeDuplicates(): void {
        Object.keys(this.config).forEach(key => {
            const directive = key as keyof CSPConfig
            this.config[directive] = [...new Set(this.config[directive])]
        })
    }

    /**
     * Get CSP headers formatted for Next.js
     */
    getCSPHeaders(): Record<string, string> {
        const cspString = Object.entries(this.config)
            .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
            .join('; ')

        return {
            'Content-Security-Policy': cspString
        }
    }

    /**
     * Validate CSP configuration for security and correctness
     */
    validateCSPConfig(): CSPValidationResult {
        const vulnerabilities: string[] = []
        const warnings: string[] = []

        // Check for unsafe directives
        if (this.config['script-src'].includes("'unsafe-eval'")) {
            warnings.push("'unsafe-eval' in script-src reduces security")
        }

        if (this.config['script-src'].includes("'unsafe-inline'")) {
            warnings.push("'unsafe-inline' in script-src reduces security")
        }

        // Check for wildcard usage
        Object.entries(this.config).forEach(([directive, sources]) => {
            sources.forEach((source: string) => {
                if (source === '*') {
                    vulnerabilities.push(`Wildcard (*) used in ${directive} - major security risk`)
                }
                if (source.startsWith('*') && source !== "'*'") {
                    warnings.push(`Subdomain wildcard used in ${directive}: ${source}`)
                }
            })
        })

        // Check for missing essential directives
        if (!this.config['object-src'] || !this.config['object-src'].includes("'none'")) {
            vulnerabilities.push("object-src should be set to 'none' for security")
        }

        // Validate Razorpay domains are present
        const hasRazorpayScript = this.config['script-src'].some(src =>
            src.includes('checkout.razorpay.com')
        )
        const hasRazorpayConnect = this.config['connect-src'].some(src =>
            src.includes('api.razorpay.com') || src.includes('checkout.razorpay.com')
        )

        if (!hasRazorpayScript) {
            vulnerabilities.push("Razorpay checkout domain missing from script-src")
        }

        if (!hasRazorpayConnect) {
            vulnerabilities.push("Razorpay API domains missing from connect-src")
        }

        return {
            isValid: vulnerabilities.length === 0,
            isSecure: vulnerabilities.length === 0 && warnings.length < 3,
            vulnerabilities,
            warnings
        }
    }

    /**
     * Log CSP violation for monitoring
     */
    logCSPViolation(violation: CSPViolation): void {
        // Check if this is a Razorpay-related violation
        if (this.isRazorpayViolation(violation)) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Razorpay CSP violation - payment processing may be blocked:', {
                blockedURI: violation.blockedURI,
                suggestion: 'Verify Razorpay domains are included in CSP configuration'
            })
        }
    }

    /**
     * Check if a CSP violation is related to Razorpay
     */
    private isRazorpayViolation(violation: CSPViolation): boolean {
        const razorpayDomains = [
            'checkout.razorpay.com',
            'api.razorpay.com',
            'razorpay.com'
        ]

        return razorpayDomains.some(domain =>
            violation.blockedURI.includes(domain)
        )
    }

    /**
     * Get current CSP configuration
     */
    getConfig(): CSPConfig {
        return { ...this.config }
    }

    /**
     * Update CSP configuration with new directives
     */
    updateConfig(updates: Partial<CSPConfig>): void {
        this.config = { ...this.config, ...updates }
        this.removeDuplicates()
    }
}

// Export singleton instance
export const cspManager = new CSPConfigManager()