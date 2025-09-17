#!/usr/bin/env node

/**
 * Next.js CSP Configuration Validation Script
 * This script validates the actual next.config.mjs file to ensure
 * the CSP configuration includes the required Clerk domain.
 */

const fs = require('fs');
const path = require('path');

async function validateNextJsCSPConfig() {
    console.log('🔍 Validating Next.js CSP Configuration...\n');
    
    let allTestsPassed = true;
    const errors = [];

    try {
        // Read the next.config.mjs file
        const configPath = path.join(process.cwd(), 'next.config.mjs');
        
        if (!fs.existsSync(configPath)) {
            errors.push('next.config.mjs file not found');
            allTestsPassed = false;
            return false;
        }

        const configContent = fs.readFileSync(configPath, 'utf8');
        
        // Test 1: Check if CSP configuration exists
        console.log('✅ Test 1: CSP configuration existence');
        if (!configContent.includes('Content-Security-Policy')) {
            errors.push('Content-Security-Policy not found in next.config.mjs');
            allTestsPassed = false;
        } else {
            console.log('   ✓ CSP configuration found');
        }

        // Test 2: Check for required Clerk domain
        console.log('✅ Test 2: Required Clerk domain');
        const requiredDomain = 'https://clerk.repset.onezy.in';
        
        if (!configContent.includes(requiredDomain)) {
            errors.push(`Required domain ${requiredDomain} not found in configuration`);
            allTestsPassed = false;
        } else {
            console.log('   ✓ Custom Clerk domain found in configuration');
        }

        // Test 3: Check for existing Clerk domains (should be preserved)
        console.log('✅ Test 3: Existing Clerk domains preservation');
        const existingDomains = [
            'https://*.clerk.accounts.dev',
            'https://clerk.com'
        ];

        for (const domain of existingDomains) {
            if (!configContent.includes(domain)) {
                errors.push(`Existing domain ${domain} not found - may have been accidentally removed`);
                allTestsPassed = false;
            } else {
                console.log(`   ✓ ${domain} preserved`);
            }
        }

        // Test 4: Check for headers function
        console.log('✅ Test 4: Headers function structure');
        if (!configContent.includes('headers()') && !configContent.includes('headers:')) {
            errors.push('Headers function not found in configuration');
            allTestsPassed = false;
        } else {
            console.log('   ✓ Headers function found');
        }

        // Test 5: Check for security directives
        console.log('✅ Test 5: Security directives');
        const securityDirectives = [
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'"
        ];

        for (const directive of securityDirectives) {
            if (!configContent.includes(directive)) {
                errors.push(`Security directive missing: ${directive}`);
                allTestsPassed = false;
            } else {
                console.log(`   ✓ ${directive} found`);
            }
        }

        // Test 6: Check for proper CSP directive structure
        console.log('✅ Test 6: CSP directive structure');
        const requiredDirectives = [
            'script-src',
            'connect-src',
            'img-src',
            'frame-src'
        ];

        for (const directive of requiredDirectives) {
            // Check if the directive exists and includes the custom domain
            const directiveRegex = new RegExp(`${directive}[^"]*${requiredDomain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
            if (!directiveRegex.test(configContent)) {
                errors.push(`Custom domain not found in ${directive} directive`);
                allTestsPassed = false;
            } else {
                console.log(`   ✓ Custom domain found in ${directive}`);
            }
        }

    } catch (error) {
        errors.push(`Error reading configuration file: ${error.message}`);
        allTestsPassed = false;
    }

    // Print results
    console.log('\n' + '='.repeat(50));
    if (allTestsPassed) {
        console.log('🎉 Next.js CSP configuration validation PASSED!');
        console.log('✅ Configuration file contains required changes');
        console.log('✅ Custom Clerk domain is properly configured');
        console.log('✅ Existing security measures are maintained');
    } else {
        console.log('❌ Next.js CSP configuration validation FAILED:');
        errors.forEach(error => console.log(`   • ${error}`));
    }
    console.log('='.repeat(50));

    return allTestsPassed;
}

// Run validation if this script is executed directly
if (require.main === module) {
    validateNextJsCSPConfig()
        .then(success => {
            process.exit(success ? 0 : 1);
        })
        .catch(error => {
            console.error('Validation script failed:', error);
            process.exit(1);
        });
}

module.exports = { validateNextJsCSPConfig };