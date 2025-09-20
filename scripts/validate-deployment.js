/**
 * Deployment Validation Script for Razorpay CSP Integration
 * 
 * This script validates that the deployment is ready for Razorpay integration
 */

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
 * Validate CSP configuration in next.config.mjs
 */
function validateCSPConfiguration() {
    logHeader('Validating CSP Configuration');
    
    try {
        const configPath = path.join(process.cwd(), 'next.config.mjs');
        const configContent = fs.readFileSync(configPath, 'utf8');
        
        // Check for Razorpay domains
        const requiredDomains = [
            'https://checkout.razorpay.com',
            'https://api.razorpay.com'
        ];
        
        let allDomainsFound = true;
        for (const domain of requiredDomains) {
            if (configContent.includes(domain)) {
                logSuccess(`${domain} found in CSP configuration`);
            } else {
                logError(`${domain} missing from CSP configuration`);
                allDomainsFound = false;
            }
        }
        
        // Check for CSP violation reporting
        if (configContent.includes('/api/csp-violation')) {
            logSuccess('CSP violation reporting endpoint configured');
        } else {
            logWarning('CSP violation reporting not configured');
        }
        
        return allDomainsFound;
        
    } catch (error) {
        logError(`Failed to validate CSP configuration: ${error.message}`);
        return false;
    }
}

/**
 * Validate environment file exists and has payment configuration
 */
function validateEnvironmentFile() {
    logHeader('Validating Environment Configuration');
    
    try {
        const envPath = path.join(process.cwd(), '.env');
        
        if (!fs.existsSync(envPath)) {
            logError('.env file not found');
            return false;
        }
        
        const envContent = fs.readFileSync(envPath, 'utf8');
        
        // Check for payment-related environment variables
        const paymentVars = [
            'NEXT_PUBLIC_ENABLE_PAYMENTS',
            'RAZORPAY_KEY_ID',
            'RAZORPAY_KEY_SECRET'
        ];
        
        let allVarsFound = true;
        for (const varName of paymentVars) {
            if (envContent.includes(`${varName}=`)) {
                logSuccess(`${varName} found in .env file`);
            } else {
                logError(`${varName} missing from .env file`);
                allVarsFound = false;
            }
        }
        
        // Check optional variables
        if (envContent.includes('RAZORPAY_WEBHOOK_SECRET=')) {
            logSuccess('RAZORPAY_WEBHOOK_SECRET found in .env file (optional)');
        } else {
            logWarning('RAZORPAY_WEBHOOK_SECRET not found in .env file (optional)');
        }
        
        return allVarsFound;
        
    } catch (error) {
        logError(`Failed to validate environment file: ${error.message}`);
        return false;
    }
}

/**
 * Validate CSP violation handler files exist
 */
function validateCSPHandler() {
    logHeader('Validating CSP Violation Handler');
    
    const requiredFiles = [
        'src/lib/csp/csp-violation-handler.ts',
        'src/pages/api/csp-violation.ts'
    ];
    
    let allFilesExist = true;
    for (const filePath of requiredFiles) {
        const fullPath = path.join(process.cwd(), filePath);
        if (fs.existsSync(fullPath)) {
            logSuccess(`${filePath} exists`);
        } else {
            logError(`${filePath} not found`);
            allFilesExist = false;
        }
    }
    
    return allFilesExist;
}

/**
 * Validate build output exists
 */
function validateBuildOutput() {
    logHeader('Validating Build Output');
    
    const buildPath = path.join(process.cwd(), '.next');
    
    if (fs.existsSync(buildPath)) {
        logSuccess('Build output directory exists');
        
        // Check for some key build files
        const keyFiles = [
            '.next/BUILD_ID',
            '.next/static'
        ];
        
        let allKeyFilesExist = true;
        for (const filePath of keyFiles) {
            const fullPath = path.join(process.cwd(), filePath);
            if (fs.existsSync(fullPath)) {
                logSuccess(`${filePath} exists`);
            } else {
                logWarning(`${filePath} not found`);
                allKeyFilesExist = false;
            }
        }
        
        return allKeyFilesExist;
    } else {
        logError('Build output directory not found - run npm run build first');
        return false;
    }
}

/**
 * Generate deployment readiness report
 */
function generateDeploymentReport(results) {
    logHeader('Deployment Readiness Report');
    
    const totalChecks = Object.keys(results).length;
    const passedChecks = Object.values(results).filter(Boolean).length;
    const failedChecks = totalChecks - passedChecks;
    
    log(`\nTotal Checks: ${totalChecks}`);
    log(`Passed: ${passedChecks}`, colors.green);
    log(`Failed: ${failedChecks}`, failedChecks > 0 ? colors.red : colors.green);
    
    log('\nDetailed Results:');
    for (const [checkName, passed] of Object.entries(results)) {
        const status = passed ? '✅ PASS' : '❌ FAIL';
        const color = passed ? colors.green : colors.red;
        log(`  ${status} ${checkName}`, color);
    }
    
    if (failedChecks === 0) {
        log('\n🎉 Deployment is ready! All checks passed.', colors.green);
        log('\nNext steps:', colors.blue);
        log('1. Deploy the application to your hosting platform');
        log('2. Test payment flow in production environment');
        log('3. Monitor CSP violation logs');
        log('4. Verify Razorpay integration works end-to-end');
    } else {
        log('\n⚠️  Deployment not ready. Please fix the failed checks above.', colors.yellow);
        log('\nRecommendations:', colors.blue);
        
        if (!results['CSP Configuration']) {
            log('- Update next.config.mjs to include Razorpay domains in CSP headers');
        }
        
        if (!results['Environment Configuration']) {
            log('- Set up payment environment variables in .env file');
        }
        
        if (!results['CSP Handler']) {
            log('- Ensure CSP violation handler files are present');
        }
        
        if (!results['Build Output']) {
            log('- Run npm run build to generate production build');
        }
    }
    
    return failedChecks === 0;
}

/**
 * Main validation function
 */
function main() {
    log(`${colors.bold}Razorpay CSP Deployment Validation${colors.reset}`, colors.blue);
    log('Validating deployment readiness for Razorpay CSP integration...\n');
    
    const results = {};
    
    // Run all validation checks
    results['CSP Configuration'] = validateCSPConfiguration();
    results['Environment Configuration'] = validateEnvironmentFile();
    results['CSP Handler'] = validateCSPHandler();
    results['Build Output'] = validateBuildOutput();
    
    // Generate deployment readiness report
    const deploymentReady = generateDeploymentReport(results);
    
    // Exit with appropriate code
    process.exit(deploymentReady ? 0 : 1);
}

// Run validation
if (require.main === module) {
    main();
}

module.exports = {
    validateCSPConfiguration,
    validateEnvironmentFile,
    validateCSPHandler,
    validateBuildOutput
};