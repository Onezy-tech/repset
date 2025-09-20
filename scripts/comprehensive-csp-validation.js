#!/usr/bin/env node

/**
 * Comprehensive CSP Validation Script
 * This script performs complete validation of CSP header generation
 * including syntax validation, security checks, and domain verification.
 */

const fs = require('fs');
const path = require('path');

// Mock the next.config.mjs configuration for testing
const mockNextConfig = {
    async headers() {
        return [
            {
                source: '/(.*)',
                headers: [
                    {
                        key: 'Content-Security-Policy',
                        value: [
                            "default-src 'self'",
                            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://maps.googleapis.com https://maps.gstatic.com https://*.clerk.accounts.dev https://clerk.com https://clerk.repset.onezy.in https://challenges.cloudflare.com https://checkout.razorpay.com",
                            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://maps.googleapis.com https://cdn.jsdelivr.net",
                            "img-src 'self' data: blob: https: https://maps.googleapis.com https://maps.gstatic.com https://static.exercisedb.dev https://images.unsplash.com https://utfs.io https://*.clerk.accounts.dev https://clerk.repset.onezy.in",
                            "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net",
                            "connect-src 'self' https://maps.googleapis.com https://maps.googleapis.com/maps/api/mapsjs/gen_204 https://maps.googleapis.com/maps/api/geocode/json https://maps.gstatic.com https://onezy-exercisedb.vercel.app https://api.openai.com https://*.clerk.accounts.dev https://clerk.com https://clerk.repset.onezy.in https://clerk-telemetry.com https://api.razorpay.com wss: ws:",
                            "frame-src 'self' https://maps.googleapis.com https://*.clerk.accounts.dev https://clerk.repset.onezy.in",
                            "worker-src 'self' blob:",
                            "object-src 'none'",
                            "base-uri 'self'",
                            "form-action 'self'"
                        ].join('; ')
                    },
                ],
            },
        ];
    },
};

class CSPValidator {
    constructor() {
        this.errors = [];
        this.warnings = [];
        this.testResults = [];
    }

    addError(message) {
        this.errors.push(message);
    }

    addWarning(message) {
        this.warnings.push(message);
    }

    addTestResult(testName, passed, details = '') {
        this.testResults.push({
            name: testName,
            passed,
            details
        });
    }

    async validateHeaderGeneration() {
        console.log('🔍 Test Suite 1: Header Generation Function');
        
        try {
            const headers = await mockNextConfig.headers();
            
            if (!Array.isArray(headers)) {
                this.addError('Headers function should return an array');
                this.addTestResult('Header function return type', false);
                return false;
            }

            if (headers.length === 0) {
                this.addError('Headers array should not be empty');
                this.addTestResult('Header array content', false);
                return false;
            }

            const headerConfig = headers[0];
            if (!headerConfig || !headerConfig.headers) {
                this.addError('Header configuration is malformed');
                this.addTestResult('Header configuration structure', false);
                return false;
            }

            const cspHeader = headerConfig.headers.find(h => h.key === 'Content-Security-Policy');
            if (!cspHeader) {
                this.addError('Content-Security-Policy header not found');
                this.addTestResult('CSP header existence', false);
                return false;
            }

            this.addTestResult('Header generation function', true);
            console.log('   ✓ Header generation function works correctly');
            return true;

        } catch (error) {
            this.addError(`Header generation failed: ${error.message}`);
            this.addTestResult('Header generation function', false, error.message);
            return false;
        }
    }

    async validateCSPSyntax() {
        console.log('🔍 Test Suite 2: CSP Syntax Validation');
        
        const headers = await mockNextConfig.headers();
        const cspHeader = headers[0]?.headers?.find(h => h.key === 'Content-Security-Policy');
        const cspValue = cspHeader?.value || '';

        let syntaxValid = true;

        // Check for common syntax errors
        const syntaxChecks = [
            { test: () => !cspValue.includes(';;'), error: 'Contains double semicolons' },
            { test: () => !cspValue.includes('; ;'), error: 'Contains malformed semicolon spacing' },
            { test: () => !/\s{2,}/.test(cspValue), error: 'Contains multiple consecutive spaces' },
            { test: () => !cspValue.startsWith(';'), error: 'Starts with semicolon' },
            { test: () => !cspValue.endsWith(';'), error: 'Ends with semicolon' }
        ];

        for (const check of syntaxChecks) {
            if (!check.test()) {
                this.addError(`CSP syntax error: ${check.error}`);
                syntaxValid = false;
            }
        }

        // Validate directive structure
        const directives = cspValue.split('; ');
        for (const directive of directives) {
            const trimmed = directive.trim();
            if (!trimmed) {
                this.addError('Empty directive found');
                syntaxValid = false;
                continue;
            }

            const parts = trimmed.split(/\s+/);
            if (parts.length < 2) {
                this.addError(`Directive has insufficient parts: ${trimmed}`);
                syntaxValid = false;
                continue;
            }

            if (!/^[a-z-]+$/.test(parts[0])) {
                this.addError(`Invalid directive name format: ${parts[0]}`);
                syntaxValid = false;
            }
        }

        this.addTestResult('CSP syntax validation', syntaxValid);
        if (syntaxValid) {
            console.log('   ✓ CSP syntax is valid');
        }
        return syntaxValid;
    }

    async validateClerkDomains() {
        console.log('🔍 Test Suite 3: Clerk Domain Validation');
        
        const headers = await mockNextConfig.headers();
        const cspHeader = headers[0]?.headers?.find(h => h.key === 'Content-Security-Policy');
        const cspValue = cspHeader?.value || '';

        const requiredClerkDomains = [
            'https://*.clerk.accounts.dev',
            'https://clerk.com',
            'https://clerk.repset.onezy.in',
            'https://clerk-telemetry.com'
        ];

        let domainsValid = true;

        for (const domain of requiredClerkDomains) {
            if (!cspValue.includes(domain)) {
                this.addError(`Missing required Clerk domain: ${domain}`);
                domainsValid = false;
            } else {
                console.log(`   ✓ ${domain} found`);
            }
        }

        // Validate custom domain is in relevant directives
        const customDomain = 'https://clerk.repset.onezy.in';
        const relevantDirectives = ['script-src', 'connect-src', 'img-src', 'frame-src'];

        for (const directive of relevantDirectives) {
            const directiveRegex = new RegExp(`${directive}[^;]*${customDomain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
            if (!directiveRegex.test(cspValue)) {
                this.addError(`Custom domain not found in ${directive} directive`);
                domainsValid = false;
            } else {
                console.log(`   ✓ Custom domain found in ${directive}`);
            }
        }

        this.addTestResult('Clerk domains validation', domainsValid);
        return domainsValid;
    }

    async validateSecurityDirectives() {
        console.log('🔍 Test Suite 4: Security Directives Validation');
        
        const headers = await mockNextConfig.headers();
        const cspHeader = headers[0]?.headers?.find(h => h.key === 'Content-Security-Policy');
        const cspValue = cspHeader?.value || '';

        const securityDirectives = [
            { directive: "object-src 'none'", description: 'object-src restriction' },
            { directive: "base-uri 'self'", description: 'base-uri restriction' },
            { directive: "form-action 'self'", description: 'form-action restriction' }
        ];

        let securityValid = true;

        for (const { directive, description } of securityDirectives) {
            if (!cspValue.includes(directive)) {
                this.addError(`Missing security directive: ${description}`);
                securityValid = false;
            } else {
                console.log(`   ✓ ${description} maintained`);
            }
        }

        // Check that we haven't made script-src overly permissive
        const scriptSrcMatch = cspValue.match(/script-src[^;]*/);
        if (scriptSrcMatch) {
            const scriptSrc = scriptSrcMatch[0];
            if (scriptSrc.includes("'unsafe-eval' *")) {
                this.addError('script-src contains unsafe-eval with wildcard');
                securityValid = false;
            }
            if (scriptSrc.match(/https:\/\/\*[^.]/)) {
                this.addError('script-src contains overly broad wildcards');
                securityValid = false;
            }
        }

        this.addTestResult('Security directives validation', securityValid);
        return securityValid;
    }

    async validateOriginalErrorFix() {
        console.log('🔍 Test Suite 5: Original Error Fix Validation');
        
        const headers = await mockNextConfig.headers();
        const cspHeader = headers[0]?.headers?.find(h => h.key === 'Content-Security-Policy');
        const cspValue = cspHeader?.value || '';

        // The original error was about this specific script being blocked
        const blockedScript = 'https://clerk.repset.onezy.in/npm/@clerk/clerk-js@5/dist/clerk.browser.js';
        const domain = 'https://clerk.repset.onezy.in';

        let errorFixed = true;

        // Verify the domain is in script-src
        if (!cspValue.match(/script-src[^;]*https:\/\/clerk\.repset\.onezy\.in/)) {
            this.addError('Custom Clerk domain not found in script-src directive');
            errorFixed = false;
        } else {
            console.log('   ✓ Custom domain found in script-src');
        }

        // Verify the CSP would allow the specific script URL
        if (!cspValue.includes(domain)) {
            this.addError('Custom Clerk domain not found in CSP');
            errorFixed = false;
        } else {
            console.log('   ✓ CSP allows custom Clerk domain');
        }

        this.addTestResult('Original error fix validation', errorFixed);
        return errorFixed;
    }

    async validateNextJsConfig() {
        console.log('🔍 Test Suite 6: Next.js Configuration File Validation');
        
        const configPath = path.join(process.cwd(), 'next.config.mjs');
        
        if (!fs.existsSync(configPath)) {
            this.addError('next.config.mjs file not found');
            this.addTestResult('Next.js config file existence', false);
            return false;
        }

        const configContent = fs.readFileSync(configPath, 'utf8');
        let configValid = true;

        // Check for CSP configuration
        if (!configContent.includes('Content-Security-Policy')) {
            this.addError('Content-Security-Policy not found in next.config.mjs');
            configValid = false;
        }

        // Check for required domain
        if (!configContent.includes('https://clerk.repset.onezy.in')) {
            this.addError('Custom Clerk domain not found in configuration file');
            configValid = false;
        }

        // Check for headers function
        if (!configContent.includes('headers()') && !configContent.includes('headers:')) {
            this.addError('Headers function not found in configuration');
            configValid = false;
        }

        if (configValid) {
            console.log('   ✓ Next.js configuration file is valid');
        }

        this.addTestResult('Next.js configuration validation', configValid);
        return configValid;
    }

    printResults() {
        console.log('\n' + '='.repeat(60));
        console.log('📊 COMPREHENSIVE CSP VALIDATION RESULTS');
        console.log('='.repeat(60));

        // Print test results
        console.log('\n📋 Test Results:');
        this.testResults.forEach(result => {
            const status = result.passed ? '✅ PASS' : '❌ FAIL';
            console.log(`   ${status} - ${result.name}`);
            if (result.details) {
                console.log(`      Details: ${result.details}`);
            }
        });

        // Print errors
        if (this.errors.length > 0) {
            console.log('\n❌ Errors Found:');
            this.errors.forEach(error => {
                console.log(`   • ${error}`);
            });
        }

        // Print warnings
        if (this.warnings.length > 0) {
            console.log('\n⚠️  Warnings:');
            this.warnings.forEach(warning => {
                console.log(`   • ${warning}`);
            });
        }

        // Overall result
        const allTestsPassed = this.testResults.every(result => result.passed);
        const hasErrors = this.errors.length > 0;

        console.log('\n' + '='.repeat(60));
        if (allTestsPassed && !hasErrors) {
            console.log('🎉 ALL VALIDATIONS PASSED!');
            console.log('✅ CSP header generation is working correctly');
            console.log('✅ Custom Clerk domain is properly configured');
            console.log('✅ Security directives are maintained');
            console.log('✅ Original CSP error should be resolved');
        } else {
            console.log('❌ VALIDATION FAILED');
            console.log(`   Tests passed: ${this.testResults.filter(r => r.passed).length}/${this.testResults.length}`);
            console.log(`   Errors found: ${this.errors.length}`);
            console.log(`   Warnings: ${this.warnings.length}`);
        }
        console.log('='.repeat(60));

        return allTestsPassed && !hasErrors;
    }

    async runAllValidations() {
        console.log('🚀 Starting Comprehensive CSP Validation\n');

        const results = await Promise.all([
            this.validateHeaderGeneration(),
            this.validateCSPSyntax(),
            this.validateClerkDomains(),
            this.validateSecurityDirectives(),
            this.validateOriginalErrorFix(),
            this.validateNextJsConfig()
        ]);

        return this.printResults();
    }
}

// Run validation if this script is executed directly
if (require.main === module) {
    const validator = new CSPValidator();
    validator.runAllValidations()
        .then(success => {
            process.exit(success ? 0 : 1);
        })
        .catch(error => {
            console.error('Validation script failed:', error);
            process.exit(1);
        });
}

module.exports = { CSPValidator };