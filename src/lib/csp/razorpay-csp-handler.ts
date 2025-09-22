/**
 * Razorpay CSP Handler
 * 
 * This module provides secure script loading for Razorpay with CSP compliance,
 * integrity checks, and fallback handling for CSP-blocked resources.
 */

export interface RazorpayScriptConfig {
    src: string;
    integrity?: string;
    crossorigin?: 'anonymous' | 'use-credentials';
    fallbackSrc?: string;
    timeout?: number;
}

export interface RazorpayCSPStatus {
    scriptLoaded: boolean;
    cspCompliant: boolean;
    integrityVerified: boolean;
    fallbackUsed: boolean;
    errors: string[];
    warnings: string[];
    loadTime?: number;
}

export class RazorpayCSPHandler {
    private static instance: RazorpayCSPHandler;
    private loadPromise: Promise<boolean> | null = null;
    private status: RazorpayCSPStatus = {
        scriptLoaded: false,
        cspCompliant: true,
        integrityVerified: false,
        fallbackUsed: false,
        errors: [],
        warnings: []
    };

    // Razorpay script configurations with integrity hashes
    private readonly scriptConfigs: RazorpayScriptConfig[] = [
        {
            src: 'https://checkout.razorpay.com/v1/checkout.js',
            // Note: In production, you should include actual integrity hashes
            // integrity: 'sha384-...',
            crossorigin: 'anonymous',
            fallbackSrc: 'https://cdn.razorpay.com/static/checkout.js',
            timeout: 10000
        },
        {
            src: 'https://js.razorpay.com/v1/checkout.js',
            crossorigin: 'anonymous',
            timeout: 8000
        }
    ];

    private constructor() { }

    public static getInstance(): RazorpayCSPHandler {
        if (!RazorpayCSPHandler.instance) {
            RazorpayCSPHandler.instance = new RazorpayCSPHandler();
        }
        return RazorpayCSPHandler.instance;
    }

    /**
     * Load Razorpay script with CSP compliance and integrity checks
     */
    public async loadRazorpayScript(): Promise<boolean> {
        // Return existing promise if already loading
        if (this.loadPromise) {
            return this.loadPromise;
        }

        // Return true if already loaded
        if (this.isRazorpayLoaded()) {
            this.status.scriptLoaded = true;
            return true;
        }

        this.loadPromise = this.performScriptLoad();
        return this.loadPromise;
    }

    /**
     * Perform the actual script loading with fallback handling
     */
    private async performScriptLoad(): Promise<boolean> {
        const startTime = Date.now();
        this.resetStatus();

        // Try each script configuration in order
        for (let i = 0; i < this.scriptConfigs.length; i++) {
            const config = this.scriptConfigs[i];

            if (!config) {
                continue; // Skip if config is undefined (shouldn't happen)
            }

            try {
                console.log(`🔄 Attempting to load Razorpay script from: ${config.src}`);

                const success = await this.loadScriptWithConfig(config);

                if (success) {
                    this.status.scriptLoaded = true;
                    this.status.loadTime = Date.now() - startTime;
                    this.status.fallbackUsed = i > 0;

                    console.log(`✅ Razorpay script loaded successfully from: ${config.src}`);

                    // Verify Razorpay object is available
                    if (this.isRazorpayLoaded()) {
                        this.logSuccessfulLoad(config, i > 0);
                        return true;
                    } else {
                        this.status.warnings.push('Script loaded but Razorpay object not available');
                    }
                }
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'Unknown error';
                this.status.errors.push(`Failed to load from ${config.src}: ${errorMessage}`);

                console.warn(`⚠️ Failed to load Razorpay script from ${config.src}:`, errorMessage);

                // Try fallback URL if available
                if (config.fallbackSrc && !this.status.fallbackUsed) {
                    try {
                        console.log(`🔄 Trying fallback URL: ${config.fallbackSrc}`);

                        const fallbackConfig = { ...config, src: config.fallbackSrc };
                        const fallbackSuccess = await this.loadScriptWithConfig(fallbackConfig);

                        if (fallbackSuccess && this.isRazorpayLoaded()) {
                            this.status.scriptLoaded = true;
                            this.status.fallbackUsed = true;
                            this.status.loadTime = Date.now() - startTime;

                            console.log(`✅ Razorpay script loaded from fallback: ${config.fallbackSrc}`);
                            this.logSuccessfulLoad(fallbackConfig, true);
                            return true;
                        }
                    } catch (fallbackError) {
                        const fallbackErrorMessage = fallbackError instanceof Error ? fallbackError.message : 'Unknown error';
                        this.status.errors.push(`Fallback also failed: ${fallbackErrorMessage}`);
                    }
                }
            }
        }

        // All attempts failed
        this.status.scriptLoaded = false;
        this.status.cspCompliant = false;
        this.logFailedLoad();

        return false;
    }

    /**
     * Load script with specific configuration
     */
    private loadScriptWithConfig(config: RazorpayScriptConfig): Promise<boolean> {
        return new Promise((resolve, reject) => {
            // Remove any existing Razorpay scripts
            this.removeExistingScripts();

            const script = document.createElement('script');
            script.src = config.src;
            script.async = true;

            // Set integrity if provided
            if (config.integrity) {
                script.integrity = config.integrity;
                script.crossOrigin = config.crossorigin || 'anonymous';
            }

            // Set up timeout
            const timeout = setTimeout(() => {
                script.remove();
                reject(new Error(`Script loading timeout after ${config.timeout}ms`));
            }, config.timeout || 10000);

            script.onload = () => {
                clearTimeout(timeout);

                // Verify integrity if hash was provided
                if (config.integrity) {
                    this.status.integrityVerified = true;
                }

                resolve(true);
            };

            script.onerror = (event) => {
                clearTimeout(timeout);
                script.remove();

                // Check if error is CSP-related
                const errorMessage = this.detectCSPError(event);
                if (errorMessage.includes('CSP')) {
                    this.status.cspCompliant = false;
                }

                reject(new Error(errorMessage));
            };

            // Add CSP violation detection
            this.addCSPViolationListener(config.src);

            document.head.appendChild(script);
        });
    }

    /**
     * Remove existing Razorpay scripts
     */
    private removeExistingScripts(): void {
        const existingScripts = document.querySelectorAll('script[src*="razorpay"], script[src*="checkout"]');
        existingScripts.forEach(script => script.remove());
    }

    /**
     * Detect CSP-related errors
     */
    private detectCSPError(event: any): string {
        // Common CSP error patterns
        const cspPatterns = [
            'Content Security Policy',
            'CSP',
            'blocked by CSP',
            'refused to load',
            'violates the following Content Security Policy'
        ];

        const errorString = event?.message || event?.error?.message || 'Script loading failed';

        for (const pattern of cspPatterns) {
            if (errorString.toLowerCase().includes(pattern.toLowerCase())) {
                return `CSP Error: ${errorString}`;
            }
        }

        return errorString;
    }

    /**
     * Add CSP violation listener for Razorpay-specific violations
     */
    private addCSPViolationListener(scriptSrc: string): void {
        const handleCSPViolation = (event: SecurityPolicyViolationEvent) => {
            if (event.blockedURI.includes('razorpay') || event.blockedURI === scriptSrc) {
                this.status.cspCompliant = false;
                this.status.errors.push(`CSP Violation: ${event.violatedDirective} blocked ${event.blockedURI}`);

                console.error('🚨 Razorpay CSP Violation detected:', {
                    blockedURI: event.blockedURI,
                    violatedDirective: event.violatedDirective,
                    originalPolicy: event.originalPolicy,
                    scriptSrc
                });

                // Report to CSP violation handler
                this.reportCSPViolation(event);
            }
        };

        // Add listener temporarily
        document.addEventListener('securitypolicyviolation', handleCSPViolation);

        // Remove listener after 30 seconds
        setTimeout(() => {
            document.removeEventListener('securitypolicyviolation', handleCSPViolation);
        }, 30000);
    }

    /**
     * Report CSP violation to monitoring endpoint
     */
    private async reportCSPViolation(event: SecurityPolicyViolationEvent): Promise<void> {
        try {
            await fetch('/api/csp-violation', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    'csp-report': {
                        'blocked-uri': event.blockedURI,
                        'violated-directive': event.violatedDirective,
                        'original-policy': event.originalPolicy,
                        'source-file': event.sourceFile,
                        'line-number': event.lineNumber,
                        'column-number': event.columnNumber,
                        'user-agent': navigator.userAgent,
                        'razorpay-context': true
                    }
                })
            });
        } catch (error) {
            console.warn('Failed to report CSP violation:', error);
        }
    }

    /**
     * Check if Razorpay is loaded and available
     */
    public isRazorpayLoaded(): boolean {
        return typeof window !== 'undefined' &&
            typeof window.Razorpay !== 'undefined' &&
            typeof window.Razorpay === 'function';
    }

    /**
     * Get current CSP status
     */
    public getStatus(): RazorpayCSPStatus {
        return { ...this.status };
    }

    /**
     * Reset status for new load attempt
     */
    private resetStatus(): void {
        this.status = {
            scriptLoaded: false,
            cspCompliant: true,
            integrityVerified: false,
            fallbackUsed: false,
            errors: [],
            warnings: []
        };
    }

    /**
     * Log successful script load
     */
    private logSuccessfulLoad(config: RazorpayScriptConfig, usedFallback: boolean): void {
        console.log('✅ Razorpay CSP Handler - Script loaded successfully:', {
            src: config.src,
            fallbackUsed: usedFallback,
            integrityVerified: this.status.integrityVerified,
            loadTime: this.status.loadTime,
            cspCompliant: this.status.cspCompliant
        });
    }

    /**
     * Log failed script load
     */
    private logFailedLoad(): void {
        console.error('❌ Razorpay CSP Handler - All script loading attempts failed:', {
            errors: this.status.errors,
            warnings: this.status.warnings,
            cspCompliant: this.status.cspCompliant,
            attemptsCount: this.scriptConfigs.length
        });
    }

    /**
     * Test CSP configuration for Razorpay
     */
    public async testCSPConfiguration(): Promise<{
        passed: boolean;
        results: Array<{
            test: string;
            passed: boolean;
            message: string;
        }>;
    }> {
        const results = [];

        // Test 1: Script loading
        try {
            const scriptLoaded = await this.loadRazorpayScript();
            results.push({
                test: 'Script Loading',
                passed: scriptLoaded,
                message: scriptLoaded ? 'Razorpay script loaded successfully' : 'Failed to load Razorpay script'
            });
        } catch (error) {
            results.push({
                test: 'Script Loading',
                passed: false,
                message: `Script loading failed: ${error instanceof Error ? error.message : 'Unknown error'}`
            });
        }

        // Test 2: CSP Compliance
        results.push({
            test: 'CSP Compliance',
            passed: this.status.cspCompliant,
            message: this.status.cspCompliant ? 'No CSP violations detected' : 'CSP violations detected'
        });

        // Test 3: Razorpay Object Availability
        const razorpayAvailable = this.isRazorpayLoaded();
        results.push({
            test: 'Razorpay Object',
            passed: razorpayAvailable,
            message: razorpayAvailable ? 'Razorpay object is available' : 'Razorpay object not available'
        });

        // Test 4: Integrity Verification (if applicable)
        if (this.scriptConfigs.some(config => config.integrity)) {
            results.push({
                test: 'Integrity Verification',
                passed: this.status.integrityVerified,
                message: this.status.integrityVerified ? 'Script integrity verified' : 'Script integrity not verified'
            });
        }

        const allPassed = results.every(result => result.passed);

        return {
            passed: allPassed,
            results
        };
    }

    /**
     * Get CSP recommendations for Razorpay
     */
    public getCSPRecommendations(): {
        required: string[];
        recommended: string[];
        security: string[];
    } {
        return {
            required: [
                "script-src: https://checkout.razorpay.com https://cdn.razorpay.com https://js.razorpay.com",
                "connect-src: https://api.razorpay.com https://checkout.razorpay.com https://lumberjack.razorpay.com",
                "frame-src: https://checkout.razorpay.com https://api.razorpay.com https://3ds.razorpay.com",
                "style-src: https://checkout.razorpay.com https://cdn.razorpay.com",
                "img-src: https://cdn.razorpay.com https://checkout.razorpay.com https://*.razorpay.com"
            ],
            recommended: [
                "form-action: https://api.razorpay.com https://checkout.razorpay.com",
                "child-src: https://checkout.razorpay.com https://api.razorpay.com",
                "worker-src: https://checkout.razorpay.com",
                "media-src: https://checkout.razorpay.com https://cdn.razorpay.com"
            ],
            security: [
                "Use integrity hashes for script-src when possible",
                "Implement report-uri for CSP violation monitoring",
                "Consider using nonce-based CSP for enhanced security",
                "Regularly update CSP policies based on violation reports"
            ]
        };
    }

    /**
     * Clear load promise to allow retry
     */
    public clearLoadPromise(): void {
        this.loadPromise = null;
    }
}

// Export singleton instance
export const razorpayCSPHandler = RazorpayCSPHandler.getInstance();

// Utility functions for easy access
export const loadRazorpayScript = () => razorpayCSPHandler.loadRazorpayScript();
export const isRazorpayLoaded = () => razorpayCSPHandler.isRazorpayLoaded();
export const getRazorpayCSPStatus = () => razorpayCSPHandler.getStatus();
export const testRazorpayCSP = () => razorpayCSPHandler.testCSPConfiguration();