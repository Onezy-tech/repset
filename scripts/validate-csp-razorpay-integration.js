#!/usr/bin/env node

/**
 * CSP Razorpay Integration Validation Script
 * 
 * This script validates that the CSP configuration properly allows
 * Razorpay domains and tests the payment integration.
 */

const https = require('https');
const http = require('http');

// Configuration
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const RAZORPAY_DOMAINS = [
    'https://checkout.razorpay.com',
    'https://api.razorpay.com'
];

const REQUIRED_CSP_DIRECTIVES = {
    'script-src': ['https://checkout.razorpay.com'],
    'connect-src': ['https://api.razorpay.com', 'https://checkout.razorpay.com'],
    'frame-src': ['https://api.razorpay.com']
};

class CSPRazorpayValidator {
    constructor() {
        this.results = {
            cspValidation: { passed: false, details: [] },
            razorpayDomains: { passed: false, details: [] },
            violationHandler: { passed: false, details: [] },
            overall: { passed: false, score: 0 }
        };
    }

    /**
     * Run all validation tests
     */
    async validate() {
        console.log('🔍 Starting CSP Razorpay Integration Validation...\n');

        try {
            await this.validateCSPHeaders();
            await this.validateRazorpayDomains();
            await this.validateViolationHandler();
            
            this.calculateOverallScore();
            this.printResults();
            
            return this.results.overall.passed;
        } catch (error) {
            console.error('❌ Validation failed with error:', error.message);
            return false;
        }
    }

    /**
     * Validate CSP headers include Razorpay domains
     */
    async validateCSPHeaders() {
        console.log('📋 Validating CSP Headers...');
        
        try {
            const response = await this.makeRequest('/');
            const cspHeader = response.headers['content-security-policy'];
            
            if (!cspHeader) {
                this.results.cspValidation.details.push('❌ No CSP header found');
                return;
            }

            console.log('✅ CSP header found');
            this.results.cspValidation.details.push('✅ CSP header present');

            // Parse CSP directives
            const directives = this.parseCSPHeader(cspHeader);
            
            // Check each required directive
            let allDirectivesPassed = true;
            
            for (const [directive, requiredDomains] of Object.entries(REQUIRED_CSP_DIRECTIVES)) {
                const directiveValues = directives[directive] || [];
                
                for (const domain of requiredDomains) {
                    if (directiveValues.some(value => value.includes(domain))) {
                        console.log(`✅ ${directive} includes ${domain}`);
                        this.results.cspValidation.details.push(`✅ ${directive} includes ${domain}`);
                    } else {
                        console.log(`❌ ${directive} missing ${domain}`);
                        this.results.cspValidation.details.push(`❌ ${directive} missing ${domain}`);
                        allDirectivesPassed = false;
                    }
                }
            }

            this.results.cspValidation.passed = allDirectivesPassed;
            
        } catch (error) {
            console.log(`❌ CSP validation failed: ${error.message}`);
            this.results.cspValidation.details.push(`❌ Error: ${error.message}`);
        }
    }

    /**
     * Validate Razorpay domains are accessible
     */
    async validateRazorpayDomains() {
        console.log('\n🏦 Validating Razorpay Domain Accessibility...');
        
        let allDomainsAccessible = true;
        
        for (const domain of RAZORPAY_DOMAINS) {
            try {
                console.log(`Testing ${domain}...`);
                
                // Test domain accessibility
                const accessible = await this.testDomainAccessibility(domain);
                
                if (accessible) {
                    console.log(`✅ ${domain} is accessible`);
                    this.results.razorpayDomains.details.push(`✅ ${domain} accessible`);
                } else {
                    console.log(`❌ ${domain} is not accessible`);
                    this.results.razorpayDomains.details.push(`❌ ${domain} not accessible`);
                    allDomainsAccessible = false;
                }
                
            } catch (error) {
                console.log(`❌ ${domain} test failed: ${error.message}`);
                this.results.razorpayDomains.details.push(`❌ ${domain} error: ${error.message}`);
                allDomainsAccessible = false;
            }
        }
        
        this.results.razorpayDomains.passed = allDomainsAccessible;
    }

    /**
     * Validate CSP violation handler
     */
    async validateViolationHandler() {
        console.log('\n🛡️ Validating CSP Violation Handler...');
        
        try {
            // Test CSP violation endpoint
            const testReport = {
                'csp-report': {
                    'blocked-uri': 'https://test-violation.example.com/script.js',
                    'violated-directive': 'script-src \'self\'',
                    'original-policy': 'script-src \'self\'; object-src \'none\';'
                }
            };

            const response = await this.makeRequest('/api/csp-violation', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(testReport)
            });

            if (response.statusCode === 200) {
                console.log('✅ CSP violation handler is working');
                this.results.violationHandler.details.push('✅ Violation handler responds correctly');
                this.results.violationHandler.passed = true;
            } else {
                console.log(`❌ CSP violation handler returned status ${response.statusCode}`);
                this.results.violationHandler.details.push(`❌ Handler returned status ${response.statusCode}`);
            }

        } catch (error) {
            console.log(`❌ CSP violation handler test failed: ${error.message}`);
            this.results.violationHandler.details.push(`❌ Handler error: ${error.message}`);
        }
    }

    /**
     * Parse CSP header into directives
     */
    parseCSPHeader(cspHeader) {
        const directives = {};
        
        cspHeader.split(';').forEach(directive => {
            const trimmed = directive.trim();
            if (trimmed) {
                const [name, ...values] = trimmed.split(/\s+/);
                directives[name] = values;
            }
        });
        
        return directives;
    }

    /**
     * Test if a domain is accessible
     */
    async testDomainAccessibility(domain) {
        return new Promise((resolve) => {
            const url = new URL(domain);
            const client = url.protocol === 'https:' ? https : http;
            
            const req = client.request({
                hostname: url.hostname,
                port: url.port || (url.protocol === 'https:' ? 443 : 80),
                path: '/',
                method: 'HEAD',
                timeout: 5000
            }, (res) => {
                resolve(res.statusCode < 400);
            });

            req.on('error', () => resolve(false));
            req.on('timeout', () => {
                req.destroy();
                resolve(false);
            });
            
            req.end();
        });
    }

    /**
     * Make HTTP request to the application
     */
    async makeRequest(path, options = {}) {
        return new Promise((resolve, reject) => {
            const url = new URL(path, BASE_URL);
            const client = url.protocol === 'https:' ? https : http;
            
            const requestOptions = {
                hostname: url.hostname,
                port: url.port || (url.protocol === 'https:' ? 443 : 80),
                path: url.pathname + url.search,
                method: options.method || 'GET',
                headers: options.headers || {},
                timeout: 10000
            };

            const req = client.request(requestOptions, (res) => {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    resolve({
                        statusCode: res.statusCode,
                        headers: res.headers,
                        body: data
                    });
                });
            });

            req.on('error', reject);
            req.on('timeout', () => {
                req.destroy();
                reject(new Error('Request timeout'));
            });

            if (options.body) {
                req.write(options.body);
            }
            
            req.end();
        });
    }

    /**
     * Calculate overall validation score
     */
    calculateOverallScore() {
        const tests = [
            this.results.cspValidation,
            this.results.razorpayDomains,
            this.results.violationHandler
        ];
        
        const passedTests = tests.filter(test => test.passed).length;
        const totalTests = tests.length;
        
        this.results.overall.score = Math.round((passedTests / totalTests) * 100);
        this.results.overall.passed = passedTests === totalTests;
    }

    /**
     * Print validation results
     */
    printResults() {
        console.log('\n' + '='.repeat(60));
        console.log('📊 CSP RAZORPAY INTEGRATION VALIDATION RESULTS');
        console.log('='.repeat(60));
        
        console.log('\n📋 CSP Headers Validation:');
        this.results.cspValidation.details.forEach(detail => console.log(`  ${detail}`));
        
        console.log('\n🏦 Razorpay Domains Validation:');
        this.results.razorpayDomains.details.forEach(detail => console.log(`  ${detail}`));
        
        console.log('\n🛡️ Violation Handler Validation:');
        this.results.violationHandler.details.forEach(detail => console.log(`  ${detail}`));
        
        console.log('\n' + '='.repeat(60));
        console.log(`📈 OVERALL SCORE: ${this.results.overall.score}%`);
        
        if (this.results.overall.passed) {
            console.log('🎉 ALL VALIDATIONS PASSED! CSP Razorpay integration is working correctly.');
        } else {
            console.log('⚠️ SOME VALIDATIONS FAILED. Please review the issues above.');
        }
        
        console.log('='.repeat(60));
    }
}

// Run validation if called directly
if (require.main === module) {
    const validator = new CSPRazorpayValidator();
    
    validator.validate().then(success => {
        process.exit(success ? 0 : 1);
    }).catch(error => {
        console.error('Validation script failed:', error);
        process.exit(1);
    });
}

module.exports = { CSPRazorpayValidator };