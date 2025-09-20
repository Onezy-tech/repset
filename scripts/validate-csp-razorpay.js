/**
 * Quick CSP Validation for Razorpay Integration
 * 
 * This script validates CSP configuration without building the app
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
 * Validate CSP configuration for Razorpay
 */
function validateCSPConfiguration() {
    logHeader('Validating CSP Configuration for Razorpay');
    
    try {
        const configPath = path.join(process.cwd(), 'next.config.mjs');
        const configContent = fs.readFileSync(configPath, 'utf8');
        
        // Required Razorpay domains
        const requiredDomains = {
            'https://checkout.razorpay.com': 'Razorpay Checkout Scripts',
            'https://api.razorpay.com': 'Razorpay API Calls'
        };
        
        // Required CSP directives
        const requiredDirectives = {
            'script-src': 'Script loading (checkout.js)',
            'connect-src': 'API connections',
            'frame-src': 'Payment iframe'
        };
        
        let allValid = true;
        
        // Check domains
        logInfo('Checking Razorpay domains in CSP...');
        for (const [domain, purpose] of Object.entries(requiredDomains)) {
            if (configContent.includes(domain)) {
                logSuccess(`${domain} found (${purpose})`);
            } else {
                logError(`${domain} missing (${purpose})`);
                allValid = false;
            }
        }
        
        // Check directives
        logInfo('Checking CSP directives...');
        for (const [directive, purpose] of Object.entries(requiredDirectives)) {
            if (configContent.includes(directive)) {
                logSuccess(`${directive} directive found (${purpose})`);
            } else {
                logError(`${directive} directive missing (${purpose})`);
                allValid = false;
            }
        }
        
        // Check CSP violation reporting
        if (configContent.includes('/api/csp-violation')) {
            logSuccess('CSP violation reporting endpoint configured');
        } else {
            logWarning('CSP violation reporting not configured');
        }
        
        // Extract and display CSP configuration
        logInfo('Extracting CSP configuration...');
        const cspMatch = configContent.match(/Content-Security-Policy['"]\s*,\s*value:\s*\[([\s\S]*?)\]/);
        if (cspMatch) {
            const cspLines = cspMatch[1].split(',').map(line => line.trim().replace(/['"]/g, ''));
            
            log('\nCurrent CSP Configuration:');
            cspLines.forEach(line => {
                if (line.includes('razorpay.com')) {
                    log(`  ${line}`, colors.green);
                } else {
                    log(`  ${line}`);
                }
            });
        }
        
        return allValid;
        
    } catch (error) {
        logError(`Failed to validate CSP configuration: ${error.message}`);
        return false;
    }
}

/**
 * Validate environment variables
 */
function validateEnvironment() {
    logHeader('Validating Environment Variables');
    
    const requiredVars = [
        'NEXT_PUBLIC_ENABLE_PAYMENTS',
        'RAZORPAY_KEY_ID',
        'RAZORPAY_KEY_SECRET'
    ];
    
    const optionalVars = [
        'RAZORPAY_WEBHOOK_SECRET'
    ];
    
    let allValid = true;
    
    // Check required variables
    for (const envVar of requiredVars) {
        if (process.env[envVar]) {
            logSuccess(`${envVar} is configured`);
        } else {
            logError(`${envVar} is missing`);
            allValid = false;
        }
    }
    
    // Check optional variables
    for (const envVar of optionalVars) {
        if (process.env[envVar]) {
            logSuccess(`${envVar} is configured (optional)`);
        } else {
            logWarning(`${envVar} is not set (optional)`);
        }
    }
    
    // Validate Razorpay key format
    if (process.env.RAZORPAY_KEY_ID) {
        if (process.env.RAZORPAY_KEY_ID.startsWith('rzp_test_')) {
            logInfo('Using Razorpay test keys (development mode)');
        } else if (process.env.RAZORPAY_KEY_ID.startsWith('rzp_live_')) {
            logInfo('Using Razorpay live keys (production mode)');
        } else {
            logWarning('Razorpay key format not recognized');
        }
    }
    
    return allValid;
}

/**
 * Check CSP violation handler
 */
function validateCSPHandler() {
    logHeader('Validating CSP Violation Handler');
    
    const handlerPath = path.join(process.cwd(), 'src/lib/csp/csp-violation-handler.ts');
    const apiPath = path.join(process.cwd(), 'src/pages/api/csp-violation.ts');
    
    let allValid = true;
    
    if (fs.existsSync(handlerPath)) {
        logSuccess('CSP violation handler exists');
    } else {
        logError('CSP violation handler not found');
        allValid = false;
    }
    
    if (fs.existsSync(apiPath)) {
        logSuccess('CSP violation API endpoint exists');
    } else {
        logError('CSP violation API endpoint not found');
        allValid = false;
    }
    
    return allValid;
}

/**
 * Generate recommendations
 */
function generateRecommendations(cspValid, envValid, handlerValid) {
    logHeader('Recommendations');
    
    if (cspValid && envValid && handlerValid) {
        logSuccess('✨ All validations passed! Razorpay CSP integration is properly configured.');
        log('\nNext steps:');
        log('1. Test payment flow in development environment');
        log('2. Monitor CSP violation logs');
        log('3. Verify Razorpay scripts load without errors');
        return true;
    } else {
        logWarning('Some issues were found. Please address the following:');
        
        if (!cspValid) {
            log('\n📋 CSP Configuration Issues:');
            log('- Ensure all Razorpay domains are included in CSP directives');
            log('- Check script-src, connect-src, and frame-src directives');
            log('- Verify CSP syntax is correct');
        }
        
        if (!envValid) {
            log('\n🔧 Environment Configuration Issues:');
            log('- Set missing environment variables');
            log('- Verify Razorpay keys are correct');
            log('- Enable payments with NEXT_PUBLIC_ENABLE_PAYMENTS=true');
        }
        
        if (!handlerValid) {
            log('\n🛠️  CSP Handler Issues:');
            log('- Ensure CSP violation handler is implemented');
            log('- Verify API endpoint exists');
            log('- Test violation reporting functionality');
        }
        
        return false;
    }
}

/**
 * Main validation function
 */
function main() {
    log(`${colors.bold}Razorpay CSP Configuration Validator${colors.reset}`, colors.blue);
    log('Validating CSP configuration for Razorpay integration...\n');
    
    const cspValid = validateCSPConfiguration();
    const envValid = validateEnvironment();
    const handlerValid = validateCSPHandler();
    
    const allValid = generateRecommendations(cspValid, envValid, handlerValid);
    
    process.exit(allValid ? 0 : 1);
}

// Run validation
if (require.main === module) {
    main();
}

module.exports = {
    validateCSPConfiguration,
    validateEnvironment,
    validateCSPHandler
};