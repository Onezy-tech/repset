#!/usr/bin/env node

/**
 * Razorpay CSP Configuration Test Script
 * 
 * This script tests the CSP configuration for Razorpay integration
 * by validating headers, testing script loading, and checking for violations.
 */

const https = require('https');
const http = require('http');
const { URL } = require('url');

// Test configuration
const TEST_CONFIG = {
    baseUrl: process.env.TEST_URL || 'http://localhost:3000',
    timeout: 10000,
    razorpayDomains: [
        'checkout.razorpay.com',
        'api.razorpay.com',
        'cdn.razorpay.com',
        'js.razorpay.com',
        'lumberjack.razorpay.com',
        'analytics.razorpay.com',
        '3ds.razorpay.com',
        'bank-redirects.razorpay.com'
    ],
    requiredDirectives: [
        'script-src',
        'connect-src',
        'frame-src',
        'style-src',
        'img-src',
        'font-src',
        'form-action'
    ]
};

class RazorpayCSPTester {
    constructor() {
        this.results = {
            passed: 0,
            failed: 0,
            warnings: 0,
            tests: []
        };
    }

    /**
     * Run all CSP tests
     */
    async runAllTests() {
        console.log('🧪 Starting Razorpay CSP Configuration Tests\n');
        console.log(`Testing URL: ${TEST_CONFIG.baseUrl}\n`);

        try {
            // Test 1: Fetch CSP headers
            await this.testCSPHeaders();

            // Test 2: Validate Razorpay domains in CSP
            await this.testRazorpayDomainsInCSP();

            // Test 3: Test CSP violation endpoint
            await this.testCSPViolationEndpoint();

            // Test 4: Test script loading simulation
            await this.testScriptLoadingSimulation();

            // Test 5: Validate CSP monitoring endpoint
            await this.testCSPMonitoringEndpoint();

            // Print results
            this.printResults();

        } catch (error) {
            console.error('❌ Test suite failed:', error.message);
            process.exit(1);
        }
    }

    /**
     * Test CSP headers are present and valid
     */
    async testCSPHeaders() {
        console.log('📋 Testing CSP Headers...');

        try {
            const response = await this.makeRequest('/');
            const cspHeader = response.headers['content-security-policy'];

            if (!cspHeader) {
                this.addResult('CSP Headers', false, 'Content-Security-Policy header not found');
                return;
            }

            // Parse CSP directives
            const directives = this.parseCSPHeader(cspHeader);
            
            // Check required directives
            const missingDirectives = TEST_CONFIG.requiredDirectives.filter(
                directive => !directives[directive]
            );

            if (missingDirectives.length > 0) {
                this.addResult(
                    'CSP Headers', 
                    false, 
                    `Missing required directives: ${missingDirectives.join(', ')}`
                );
                return;
            }

            // Check for report-uri
            if (!directives['report-uri']) {
                this.addResult(
                    'CSP Headers', 
                    true, 
                    'CSP headers present but missing report-uri',
                    'warning'
                );
            } else {
                this.addResult('CSP Headers', true, 'All required CSP directives present');
            }

            // Store directives for other tests
            this.cspDirectives = directives;

        } catch (error) {
            this.addResult('CSP Headers', false, `Failed to fetch headers: ${error.message}`);
        }
    }

    /**
     * Test that Razorpay domains are included in CSP
     */
    async testRazorpayDomainsInCSP() {
        console.log('🏦 Testing Razorpay Domains in CSP...');

        if (!this.cspDirectives) {
            this.addResult('Razorpay Domains', false, 'CSP directives not available');
            return;
        }

        const issues = [];
        const warnings = [];

        // Check script-src for Razorpay domains
        const scriptSrc = this.cspDirectives['script-src'] || '';
        const missingScriptDomains = TEST_CONFIG.razorpayDomains.filter(domain => 
            !scriptSrc.includes(domain) && 
            ['checkout.razorpay.com', 'cdn.razorpay.com', 'js.razorpay.com'].includes(domain)
        );

        if (missingScriptDomains.length > 0) {
            issues.push(`script-src missing: ${missingScriptDomains.join(', ')}`);
        }

        // Check connect-src for API domains
        const connectSrc = this.cspDirectives['connect-src'] || '';
        const missingConnectDomains = TEST_CONFIG.razorpayDomains.filter(domain => 
            !connectSrc.includes(domain) && 
            ['api.razorpay.com', 'checkout.razorpay.com', 'lumberjack.razorpay.com'].includes(domain)
        );

        if (missingConnectDomains.length > 0) {
            issues.push(`connect-src missing: ${missingConnectDomains.join(', ')}`);
        }

        // Check frame-src for checkout iframe
        const frameSrc = this.cspDirectives['frame-src'] || '';
        if (!frameSrc.includes('checkout.razorpay.com')) {
            issues.push('frame-src missing: checkout.razorpay.com');
        }

        // Check for 3DS and bank redirect domains
        if (!frameSrc.includes('3ds.razorpay.com')) {
            warnings.push('frame-src missing 3DS domain: 3ds.razorpay.com');
        }

        if (issues.length > 0) {
            this.addResult('Razorpay Domains', false, issues.join('; '));
        } else if (warnings.length > 0) {
            this.addResult('Razorpay Domains', true, warnings.join('; '), 'warning');
        } else {
            this.addResult('Razorpay Domains', true, 'All required Razorpay domains present in CSP');
        }
    }

    /**
     * Test CSP violation endpoint
     */
    async testCSPViolationEndpoint() {
        console.log('🚨 Testing CSP Violation Endpoint...');

        try {
            const testReport = {
                'csp-report': {
                    'blocked-uri': 'https://test.example.com/script.js',
                    'violated-directive': 'script-src',
                    'original-policy': "script-src 'self'",
                    'source-file': 'https://example.com/test.html',
                    'line-number': 1,
                    'column-number': 1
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
                this.addResult('CSP Violation Endpoint', true, 'Endpoint accepts violation reports');
            } else {
                this.addResult(
                    'CSP Violation Endpoint', 
                    false, 
                    `Unexpected status code: ${response.statusCode}`
                );
            }

        } catch (error) {
            this.addResult('CSP Violation Endpoint', false, `Endpoint test failed: ${error.message}`);
        }
    }

    /**
     * Test script loading simulation
     */
    async testScriptLoadingSimulation() {
        console.log('📜 Testing Script Loading Simulation...');

        // This is a simplified test - in a real browser environment,
        // you would test actual script loading with CSP
        
        const scriptUrls = [
            'https://checkout.razorpay.com/v1/checkout.js',
            'https://cdn.razorpay.com/static/checkout.js',
            'https://js.razorpay.com/v1/checkout.js'
        ];

        let workingUrls = 0;
        const issues = [];

        for (const url of scriptUrls) {
            try {
                const response = await this.makeRequest(url, { external: true });
                if (response.statusCode === 200) {
                    workingUrls++;
                } else {
                    issues.push(`${url} returned ${response.statusCode}`);
                }
            } catch (error) {
                issues.push(`${url} failed: ${error.message}`);
            }
        }

        if (workingUrls > 0) {
            this.addResult(
                'Script Loading', 
                true, 
                `${workingUrls}/${scriptUrls.length} Razorpay script URLs accessible`
            );
        } else {
            this.addResult('Script Loading', false, 'No Razorpay script URLs accessible');
        }

        if (issues.length > 0) {
            console.log('   Issues found:', issues.join('; '));
        }
    }

    /**
     * Test CSP monitoring endpoint
     */
    async testCSPMonitoringEndpoint() {
        console.log('📊 Testing CSP Monitoring Endpoint...');

        try {
            const response = await this.makeRequest('/api/csp-monitoring');

            if (response.statusCode === 200) {
                const data = JSON.parse(response.body);
                if (data.status === 'success') {
                    this.addResult('CSP Monitoring', true, 'Monitoring endpoint operational');
                } else {
                    this.addResult('CSP Monitoring', false, 'Monitoring endpoint returned error');
                }
            } else {
                this.addResult(
                    'CSP Monitoring', 
                    false, 
                    `Monitoring endpoint returned ${response.statusCode}`
                );
            }

        } catch (error) {
            this.addResult('CSP Monitoring', false, `Monitoring endpoint failed: ${error.message}`);
        }
    }

    /**
     * Parse CSP header into directives
     */
    parseCSPHeader(cspHeader) {
        const directives = {};
        const parts = cspHeader.split(';');

        for (const part of parts) {
            const trimmed = part.trim();
            if (trimmed) {
                const [directive, ...values] = trimmed.split(/\s+/);
                directives[directive] = values.join(' ');
            }
        }

        return directives;
    }

    /**
     * Make HTTP request
     */
    makeRequest(path, options = {}) {
        return new Promise((resolve, reject) => {
            const url = options.external ? path : `${TEST_CONFIG.baseUrl}${path}`;
            const parsedUrl = new URL(url);
            const isHttps = parsedUrl.protocol === 'https:';
            const client = isHttps ? https : http;

            const requestOptions = {
                hostname: parsedUrl.hostname,
                port: parsedUrl.port || (isHttps ? 443 : 80),
                path: parsedUrl.pathname + parsedUrl.search,
                method: options.method || 'GET',
                headers: options.headers || {},
                timeout: TEST_CONFIG.timeout
            };

            const req = client.request(requestOptions, (res) => {
                let body = '';
                res.on('data', (chunk) => body += chunk);
                res.on('end', () => {
                    resolve({
                        statusCode: res.statusCode,
                        headers: res.headers,
                        body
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
     * Add test result
     */
    addResult(testName, passed, message, type = 'test') {
        const result = { testName, passed, message, type };
        this.results.tests.push(result);

        if (type === 'warning') {
            this.results.warnings++;
            console.log(`   ⚠️  ${testName}: ${message}`);
        } else if (passed) {
            this.results.passed++;
            console.log(`   ✅ ${testName}: ${message}`);
        } else {
            this.results.failed++;
            console.log(`   ❌ ${testName}: ${message}`);
        }
    }

    /**
     * Print final results
     */
    printResults() {
        console.log('\n' + '='.repeat(60));
        console.log('📊 TEST RESULTS SUMMARY');
        console.log('='.repeat(60));
        console.log(`✅ Passed: ${this.results.passed}`);
        console.log(`❌ Failed: ${this.results.failed}`);
        console.log(`⚠️  Warnings: ${this.results.warnings}`);
        console.log(`📋 Total Tests: ${this.results.tests.length}`);

        const successRate = Math.round((this.results.passed / this.results.tests.length) * 100);
        console.log(`📈 Success Rate: ${successRate}%`);

        if (this.results.failed > 0) {
            console.log('\n❌ FAILED TESTS:');
            this.results.tests
                .filter(test => !test.passed && test.type !== 'warning')
                .forEach(test => {
                    console.log(`   • ${test.testName}: ${test.message}`);
                });
        }

        if (this.results.warnings > 0) {
            console.log('\n⚠️  WARNINGS:');
            this.results.tests
                .filter(test => test.type === 'warning')
                .forEach(test => {
                    console.log(`   • ${test.testName}: ${test.message}`);
                });
        }

        console.log('\n' + '='.repeat(60));

        if (this.results.failed === 0) {
            console.log('🎉 All critical tests passed! Razorpay CSP configuration looks good.');
            process.exit(0);
        } else {
            console.log('🚨 Some tests failed. Please review the CSP configuration.');
            process.exit(1);
        }
    }
}

// Run tests if this script is executed directly
if (require.main === module) {
    const tester = new RazorpayCSPTester();
    tester.runAllTests().catch(error => {
        console.error('Test suite crashed:', error);
        process.exit(1);
    });
}

module.exports = RazorpayCSPTester;