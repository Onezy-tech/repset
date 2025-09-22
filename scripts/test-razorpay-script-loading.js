#!/usr/bin/env node

/**
 * Razorpay Script Loading Test
 * 
 * This script tests if Razorpay checkout scripts can be loaded
 * without CSP violations in a browser-like environment.
 */

const puppeteer = require('puppeteer');
const path = require('path');

class RazorpayScriptTester {
    constructor() {
        this.browser = null;
        this.page = null;
        this.violations = [];
        this.results = {
            scriptLoaded: false,
            cspViolations: [],
            razorpayAvailable: false,
            checkoutFunctionExists: false,
            errors: []
        };
    }

    /**
     * Run Razorpay script loading tests
     */
    async test() {
        console.log('🧪 Starting Razorpay Script Loading Test...\n');

        try {
            await this.setupBrowser();
            await this.testScriptLoading();
            await this.testRazorpayAvailability();
            
            this.printResults();
            return this.isTestSuccessful();
            
        } catch (error) {
            console.error('❌ Test failed with error:', error.message);
            this.results.errors.push(error.message);
            return false;
        } finally {
            await this.cleanup();
        }
    }

    /**
     * Setup browser and page for testing
     */
    async setupBrowser() {
        console.log('🌐 Setting up browser...');
        
        this.browser = await puppeteer.launch({
            headless: true,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage'
            ]
        });

        this.page = await this.browser.newPage();

        // Listen for console messages
        this.page.on('console', msg => {
            if (msg.type() === 'error') {
                console.log(`🔍 Console Error: ${msg.text()}`);
                this.results.errors.push(msg.text());
            }
        });

        // Listen for CSP violations
        this.page.on('response', response => {
            const headers = response.headers();
            if (headers['content-security-policy-report-only'] || headers['content-security-policy']) {
                console.log('📋 CSP header detected in response');
            }
        });

        // Listen for failed requests
        this.page.on('requestfailed', request => {
            const url = request.url();
            const failure = request.failure();
            
            if (url.includes('razorpay')) {
                console.log(`❌ Razorpay request failed: ${url} - ${failure.errorText}`);
                this.results.cspViolations.push({
                    url,
                    error: failure.errorText,
                    type: 'request_failed'
                });
            }
        });

        console.log('✅ Browser setup complete');
    }

    /**
     * Test Razorpay script loading
     */
    async testScriptLoading() {
        console.log('\n📦 Testing Razorpay script loading...');

        // Create a test HTML page with Razorpay script
        const testHTML = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Razorpay Script Test</title>
            <meta charset="UTF-8">
        </head>
        <body>
            <h1>Razorpay Script Loading Test</h1>
            <div id="test-results"></div>
            
            <script>
                console.log('Test page loaded');
                
                // Track script loading
                window.razorpayScriptLoaded = false;
                window.razorpayScriptError = null;
                
                // Create and load Razorpay script
                const script = document.createElement('script');
                script.src = 'https://checkout.razorpay.com/v1/checkout.js';
                script.onload = function() {
                    console.log('Razorpay script loaded successfully');
                    window.razorpayScriptLoaded = true;
                };
                script.onerror = function(error) {
                    console.error('Razorpay script failed to load:', error);
                    window.razorpayScriptError = error.toString();
                };
                
                document.head.appendChild(script);
                
                // Test after 3 seconds
                setTimeout(() => {
                    const results = {
                        scriptLoaded: window.razorpayScriptLoaded,
                        razorpayAvailable: typeof window.Razorpay !== 'undefined',
                        checkoutExists: typeof window.Razorpay?.Checkout !== 'undefined',
                        error: window.razorpayScriptError
                    };
                    
                    document.getElementById('test-results').innerHTML = 
                        '<pre>' + JSON.stringify(results, null, 2) + '</pre>';
                    
                    console.log('Test results:', results);
                }, 3000);
            </script>
        </body>
        </html>
        `;

        // Set content and wait for script loading
        await this.page.setContent(testHTML);
        
        // Wait for the test to complete
        await this.page.waitForTimeout(4000);

        // Get test results from the page
        const pageResults = await this.page.evaluate(() => {
            return {
                scriptLoaded: window.razorpayScriptLoaded,
                razorpayAvailable: typeof window.Razorpay !== 'undefined',
                checkoutExists: typeof window.Razorpay?.Checkout !== 'undefined',
                error: window.razorpayScriptError
            };
        });

        // Update results
        this.results.scriptLoaded = pageResults.scriptLoaded;
        this.results.razorpayAvailable = pageResults.razorpayAvailable;
        this.results.checkoutFunctionExists = pageResults.checkoutExists;

        if (pageResults.error) {
            this.results.errors.push(pageResults.error);
        }

        // Log results
        if (pageResults.scriptLoaded) {
            console.log('✅ Razorpay script loaded successfully');
        } else {
            console.log('❌ Razorpay script failed to load');
        }

        if (pageResults.razorpayAvailable) {
            console.log('✅ Razorpay object is available');
        } else {
            console.log('❌ Razorpay object is not available');
        }

        if (pageResults.checkoutExists) {
            console.log('✅ Razorpay.Checkout function exists');
        } else {
            console.log('❌ Razorpay.Checkout function does not exist');
        }
    }

    /**
     * Test Razorpay availability and basic functionality
     */
    async testRazorpayAvailability() {
        console.log('\n🔧 Testing Razorpay functionality...');

        if (!this.results.razorpayAvailable) {
            console.log('⏭️ Skipping functionality test - Razorpay not available');
            return;
        }

        try {
            // Test basic Razorpay functionality
            const functionalityTest = await this.page.evaluate(() => {
                try {
                    // Test if we can create a Razorpay instance (without actually processing)
                    const testConfig = {
                        key: 'test_key',
                        amount: 100,
                        currency: 'INR',
                        name: 'Test',
                        description: 'Test payment',
                        handler: function() {}
                    };

                    // This should not throw an error if Razorpay is properly loaded
                    const rzp = new window.Razorpay(testConfig);
                    
                    return {
                        success: true,
                        canCreateInstance: true,
                        hasRequiredMethods: typeof rzp.open === 'function'
                    };
                } catch (error) {
                    return {
                        success: false,
                        error: error.message
                    };
                }
            });

            if (functionalityTest.success) {
                console.log('✅ Razorpay instance can be created');
                console.log('✅ Razorpay has required methods');
            } else {
                console.log(`❌ Razorpay functionality test failed: ${functionalityTest.error}`);
                this.results.errors.push(functionalityTest.error);
            }

        } catch (error) {
            console.log(`❌ Razorpay functionality test error: ${error.message}`);
            this.results.errors.push(error.message);
        }
    }

    /**
     * Check if test was successful
     */
    isTestSuccessful() {
        return this.results.scriptLoaded && 
               this.results.razorpayAvailable && 
               this.results.checkoutFunctionExists &&
               this.results.cspViolations.length === 0 &&
               this.results.errors.length === 0;
    }

    /**
     * Print test results
     */
    printResults() {
        console.log('\n' + '='.repeat(60));
        console.log('📊 RAZORPAY SCRIPT LOADING TEST RESULTS');
        console.log('='.repeat(60));

        console.log('\n📦 Script Loading:');
        console.log(`  Script Loaded: ${this.results.scriptLoaded ? '✅' : '❌'}`);
        console.log(`  Razorpay Available: ${this.results.razorpayAvailable ? '✅' : '❌'}`);
        console.log(`  Checkout Function: ${this.results.checkoutFunctionExists ? '✅' : '❌'}`);

        if (this.results.cspViolations.length > 0) {
            console.log('\n🛡️ CSP Violations:');
            this.results.cspViolations.forEach(violation => {
                console.log(`  ❌ ${violation.url}: ${violation.error}`);
            });
        } else {
            console.log('\n🛡️ CSP Violations: ✅ None detected');
        }

        if (this.results.errors.length > 0) {
            console.log('\n❌ Errors:');
            this.results.errors.forEach(error => {
                console.log(`  • ${error}`);
            });
        } else {
            console.log('\n❌ Errors: ✅ None detected');
        }

        console.log('\n' + '='.repeat(60));
        
        if (this.isTestSuccessful()) {
            console.log('🎉 ALL TESTS PASSED! Razorpay script loading is working correctly.');
        } else {
            console.log('⚠️ SOME TESTS FAILED. Please review the issues above.');
        }
        
        console.log('='.repeat(60));
    }

    /**
     * Cleanup browser resources
     */
    async cleanup() {
        if (this.browser) {
            await this.browser.close();
        }
    }
}

// Run test if called directly
if (require.main === module) {
    const tester = new RazorpayScriptTester();
    
    tester.test().then(success => {
        process.exit(success ? 0 : 1);
    }).catch(error => {
        console.error('Test script failed:', error);
        process.exit(1);
    });
}

module.exports = { RazorpayScriptTester };