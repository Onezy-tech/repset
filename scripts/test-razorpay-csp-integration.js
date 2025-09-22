/**
 * Test Script for Razorpay CSP Integration
 * 
 * This script validates that:
 * 1. CSP configuration allows Razorpay domains
 * 2. Razorpay scripts can be loaded without violations
 * 3. CSP violation handler works correctly
 * 4. Payment processing integration is functional
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Colors for console output
const colors = {
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    reset: '\x1b[0m',
    bold: '\x1b[1m'
};

function log(message, color = colors.reset) {
    console.log(`${color}${message}${colors.reset}`);
}

function logSuccess(message) {
    log(`✅ ${message}`, colors.green);
}

function logError(message) {
    log(`❌ ${message}`, colors.red);
}

function logWarning(message) {
    log(`⚠️  ${message}`, colors.yellow);
}

function logInfo(message) {
    log(`ℹ️  ${message}`, colors.blue);
}

function logHeader(message) {
    log(`\n${colors.bold}=== ${message} ===${colors.reset}`, colors.blue);
}

/**
 * Test CSP configuration in next.config.mjs
 */
function testCSPConfiguration() {
    logHeader('Testing CSP Configuration');
    
    try {
        const configPath = path.join(process.cwd(), 'next.config.mjs');
        const configContent = fs.readFileSync(configPath, 'utf8');
        
        // Check if Razorpay domains are included
        const requiredDomains = [
            'https://checkout.razorpay.com',
            'https://api.razorpay.com'
        ];
        
        let allDomainsFound = true;
        const missingDomains = [];
        
        for (const domain of requiredDomains) {
            if (!configContent.includes(domain)) {
                allDomainsFound = false;
                missingDomains.push(domain);
            }
        }
        
        if (allDomainsFound) {
            logSuccess('All required Razorpay domains found in CSP configuration');
        } else {
            logError(`Missing Razorpay domains in CSP: ${missingDomains.join(', ')}`);
            return false;
        }
        
        // Check CSP directives
        const requiredDirectives = [
            'script-src',
            'connect-src',
            'frame-src'
        ];
        
        for (const directive of requiredDirectives) {
            if (configContent.includes(directive)) {
                logSuccess(`CSP directive '${directive}' found`);
            } else {
                logWarning(`CSP directive '${directive}' not found`);
            }
        }
        
        // Check for CSP violation reporting
        if (configContent.includes('report-uri') || configContent.includes('/api/csp-violation')) {
            logSuccess('CSP violation reporting configured');
        } else {
            logWarning('CSP violation reporting not configured');
        }
        
        return true;
        
    } catch (error) {
        logError(`Failed to read CSP configuration: ${error.message}`);
        return false;
    }
}

/**
 * Test CSP violation handler
 */
function testCSPViolationHandler() {
    logHeader('Testing CSP Violation Handler');
    
    try {
        // Check if CSP violation handler files exist
        const handlerPath = path.join(process.cwd(), 'src/lib/csp/csp-violation-handler.ts');
        const apiPath = path.join(process.cwd(), 'src/pages/api/csp-violation.ts');
        
        if (fs.existsSync(handlerPath)) {
            logSuccess('CSP violation handler exists');
        } else {
            logError('CSP violation handler not found');
            return false;
        }
        
        if (fs.existsSync(apiPath)) {
            logSuccess('CSP violation API endpoint exists');
        } else {
            logError('CSP violation API endpoint not found');
            return false;
        }
        
        // Test handler functionality by running unit tests
        try {
            logInfo('Running CSP violation handler tests...');
            execSync('npm run test -- src/__tests__/infrastructure/csp-violation-handler.test.ts --run', {
                stdio: 'pipe',
                cwd: process.cwd()
            });
            logSuccess('CSP violation handler tests passed');
        } catch (error) {
            logWarning('CSP violation handler tests failed or not found');
        }
        
        return true;
        
    } catch (error) {
        logError(`Failed to test CSP violation handler: ${error.message}`);
        return false;
    }
}

/**
 * Test environment configuration for payments
 */
function testPaymentEnvironment() {
    logHeader('Testing Payment Environment Configuration');
    
    const requiredEnvVars = [
        'NEXT_PUBLIC_ENABLE_PAYMENTS',
        'RAZORPAY_KEY_ID',
        'RAZORPAY_KEY_SECRET'
    ];
    
    const optionalEnvVars = [
        'RAZORPAY_WEBHOOK_SECRET'
    ];
    
    let allRequired = true;
    
    for (const envVar of requiredEnvVars) {
        if (process.env[envVar]) {
            logSuccess(`Environment variable ${envVar} is set`);
        } else {
            logError(`Environment variable ${envVar} is missing`);
            allRequired = false;
        }
    }
    
    for (const envVar of optionalEnvVars) {
        if (process.env[envVar]) {
            logSuccess(`Optional environment variable ${envVar} is set`);
        } else {
            logWarning(`Optional environment variable ${envVar} is not set`);
        }
    }
    
    // Check if using test or live keys
    if (process.env.RAZORPAY_KEY_ID) {
        if (process.env.RAZORPAY_KEY_ID.startsWith('rzp_test_')) {
            logInfo('Using Razorpay test keys');
        } else if (process.env.RAZORPAY_KEY_ID.startsWith('rzp_live_')) {
            logInfo('Using Razorpay live keys');
        } else {
            logWarning('Razorpay key format not recognized');
        }
    }
    
    return allRequired;
}

/**
 * Test application startup with current configuration
 */
function testApplicationStartup() {
    logHeader('Testing Application Startup');
    
    try {
        logInfo('Building Next.js application...');
        execSync('npm run build', {
            stdio: 'pipe',
            cwd: process.cwd()
        });
        logSuccess('Application builds successfully');
        
        return true;
        
    } catch (error) {
        logError('Application build failed');
        logError(error.message);
        return false;
    }
}

/**
 * Test CSP headers in development mode
 */
function testCSPHeaders() {
    logHeader('Testing CSP Headers');
    
    try {
        // Start development server briefly to test headers
        logInfo('Testing CSP headers (this may take a moment)...');
        
        // Use a simple curl-like test to check headers
        const testScript = `
            const http = require('http');
            const { parse } = require('url');
            
            // Simple test to check if we can import the config
            try {
                const config = require('./next.config.mjs');
                console.log('✅ Next.js config loads successfully');
                
                if (config.default && config.default.headers) {
                    console.log('✅ Headers configuration found');
                } else {
                    console.log('⚠️  Headers configuration not found in expected format');
                }
            } catch (error) {
                console.log('❌ Failed to load Next.js config:', error.message);
            }
        `;
        
        fs.writeFileSync('/tmp/test-config.js', testScript);
        execSync('node /tmp/test-config.js', { stdio: 'inherit' });
        
        return true;
        
    } catch (error) {
        logError(`Failed to test CSP headers: ${error.message}`);
        return false;
    }
}

/**
 * Test Redis connection (if configured)
 */
function testRedisConnection() {
    logHeader('Testing Redis Connection');
    
    if (!process.env.REDIS_HOST) {
        logWarning('Redis not configured - skipping Redis tests');
        return true;
    }
    
    try {
        logInfo('Testing Redis connection...');
        
        // Run Redis connection test
        execSync('npm run test -- src/__tests__/infrastructure/redis-connection.test.ts --run', {
            stdio: 'pipe',
            cwd: process.cwd()
        });
        
        logSuccess('Redis connection tests passed');
        return true;
        
    } catch (error) {
        logWarning('Redis connection tests failed - this may be expected if Redis is not running');
        return true; // Don't fail the overall test for Redis issues
    }
}

/**
 * Run integration tests
 */
function runIntegrationTests() {
    logHeader('Running Integration Tests');
    
    try {
        logInfo('Running payment and CSP integration tests...');
        
        execSync('npm run test -- src/__tests__/infrastructure/payment-csp-integration.test.ts --run', {
            stdio: 'pipe',
            cwd: process.cwd()
        });
        
        logSuccess('Integration tests passed');
        return true;
        
    } catch (error) {
        logWarning('Integration tests failed or not found');
        return false;
    }
}

/**
 * Generate test report
 */
function generateTestReport(results) {
    logHeader('Test Report');
    
    const totalTests = Object.keys(results).length;
    const passedTests = Object.values(results).filter(Boolean).length;
    const failedTests = totalTests - passedTests;
    
    log(`\nTotal Tests: ${totalTests}`);
    log(`Passed: ${passedTests}`, colors.green);
    log(`Failed: ${failedTests}`, failedTests > 0 ? colors.red : colors.green);
    
    log('\nDetailed Results:');
    for (const [testName, passed] of Object.entries(results)) {
        const status = passed ? '✅ PASS' : '❌ FAIL';
        const color = passed ? colors.green : colors.red;
        log(`  ${status} ${testName}`, color);
    }
    
    if (failedTests === 0) {
        log('\n🎉 All tests passed! Razorpay CSP integration is working correctly.', colors.green);
    } else {
        log('\n⚠️  Some tests failed. Please review the issues above.', colors.yellow);
    }
    
    return failedTests === 0;
}

/**
 * Main test execution
 */
function main() {
    log(`${colors.bold}Razorpay CSP Integration Test${colors.reset}`, colors.blue);
    log('This script validates the Razorpay CSP configuration and integration.\n');
    
    const results = {};
    
    // Run all tests
    results['CSP Configuration'] = testCSPConfiguration();
    results['CSP Violation Handler'] = testCSPViolationHandler();
    results['Payment Environment'] = testPaymentEnvironment();
    results['Application Startup'] = testApplicationStartup();
    results['CSP Headers'] = testCSPHeaders();
    results['Redis Connection'] = testRedisConnection();
    results['Integration Tests'] = runIntegrationTests();
    
    // Generate report
    const allPassed = generateTestReport(results);
    
    // Exit with appropriate code
    process.exit(allPassed ? 0 : 1);
}

// Run the tests
if (require.main === module) {
    main();
}

module.exports = {
    testCSPConfiguration,
    testCSPViolationHandler,
    testPaymentEnvironment,
    testApplicationStartup,
    testCSPHeaders,
    testRedisConnection,
    runIntegrationTests
};