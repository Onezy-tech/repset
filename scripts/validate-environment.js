#!/usr/bin/env node

/**
 * Environment Validation Script
 * 
 * Validates the current environment configuration and provides
 * detailed feedback and setup instructions.
 */

const { EnvironmentValidator } = require('../src/server/config/environmentValidator.ts');
const { ConfigurationErrorHandler } = require('../src/server/services/config/configurationErrorHandler.ts');

async function validateEnvironment() {
    console.log('🔍 Validating Environment Configuration...\n');

    try {
        const validator = new EnvironmentValidator();
        const errorHandler = new ConfigurationErrorHandler();

        // Run complete validation
        const validation = validator.validateEnvironment();

        // Handle errors with detailed reporting
        const configErrors = errorHandler.handleEnvironmentValidationErrors(validation);

        // Display results
        console.log('📊 Validation Summary:');
        console.log(`   Total Errors: ${validation.summary.totalErrors}`);
        console.log(`   Total Warnings: ${validation.summary.totalWarnings}`);
        console.log(`   Overall Status: ${validation.isValid ? '✅ VALID' : '❌ INVALID'}\n`);

        // Display category results
        console.log('📋 Category Results:');
        const categories = ['redis', 'payment', 'database', 'auth', 'general'];
        categories.forEach(category => {
            const result = validation[category];
            const status = result.isValid ? '✅' : '❌';
            console.log(`   ${status} ${category.toUpperCase()}: ${result.isValid ? 'Valid' : 'Invalid'}`);
            
            if (result.errors.length > 0) {
                result.errors.forEach(error => {
                    console.log(`      ❌ ${error}`);
                });
            }
            
            if (result.warnings.length > 0) {
                result.warnings.forEach(warning => {
                    console.log(`      ⚠️  ${warning}`);
                });
            }
        });

        // Display configuration errors with recovery steps
        if (configErrors.length > 0) {
            console.log('\n🛠️  Configuration Issues Found:');
            configErrors.forEach((error, index) => {
                console.log(`\n${index + 1}. ${error.service} - ${error.severity}`);
                console.log(`   Problem: ${error.message}`);
                console.log(`   Recovery Steps:`);
                error.recoverySteps.forEach((step, stepIndex) => {
                    console.log(`     ${stepIndex + 1}. ${step}`);
                });
                if (error.documentationUrl) {
                    console.log(`   📖 Documentation: ${error.documentationUrl}`);
                }
            });
        }

        // Display setup instructions
        if (validation.summary.setupInstructions.length > 0) {
            console.log('\n📋 Setup Instructions:');
            validation.summary.setupInstructions.forEach((instruction, index) => {
                console.log(`   ${index + 1}. ${instruction}`);
            });
        }

        // Display critical issues
        if (validation.summary.criticalIssues.length > 0) {
            console.log('\n🚨 Critical Issues:');
            validation.summary.criticalIssues.forEach((issue, index) => {
                console.log(`   ${index + 1}. ${issue}`);
            });
        }

        // Production readiness check
        if (process.env.NODE_ENV === 'production') {
            const isReady = validator.isProductionReady();
            console.log(`\n🏭 Production Readiness: ${isReady ? '✅ READY' : '❌ NOT READY'}`);
        }

        // Exit with appropriate code
        process.exit(validation.isValid ? 0 : 1);

    } catch (error) {
        console.error('❌ Validation failed with error:', error.message);
        console.error('Stack trace:', error.stack);
        process.exit(1);
    }
}

// Run validation if script is executed directly
if (require.main === module) {
    validateEnvironment();
}

module.exports = { validateEnvironment };