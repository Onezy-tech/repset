#!/usr/bin/env node

/**
 * Test runner for Platform Subscription Integration Tests
 * 
 * This script runs all integration tests for the platform subscription flow
 * including trial management, payment processing, and webhook handling.
 */

const { execSync } = require('child_process');
const path = require('path');

// Test configuration
const TEST_TYPES = {
    api: {
        pattern: 'src/server/api/routers/__tests__/platform-subscription.integration.test.ts',
        description: 'API integration tests for subscription flow',
        timeout: 30000,
    },
    service: {
        pattern: 'src/server/services/platform/__tests__/subscription-flow.integration.test.ts',
        description: 'Service integration tests for subscription management',
        timeout: 30000,
    },
    webhook: {
        pattern: 'src/server/services/platform/__tests__/webhook-integration.test.ts',
        description: 'Webhook processing integration tests',
        timeout: 20000,
    },
    all: {
        pattern: 'src/server/api/routers/__tests__/platform-subscription.integration.test.ts src/server/services/platform/__tests__/subscription-flow.integration.test.ts src/server/services/platform/__tests__/webhook-integration.test.ts',
        description: 'All platform subscription integration tests',
        timeout: 60000,
    },
};

// Colors for console output
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
};

function colorize(text, color) {
    return `${colors[color]}${text}${colors.reset}`;
}

function printHeader() {
    console.log(colorize('\n🧪 Platform Subscription Integration Test Runner', 'cyan'));
    console.log(colorize('=' .repeat(50), 'blue'));
}

function printTestTypes() {
    console.log(colorize('\nAvailable test types:', 'yellow'));
    Object.entries(TEST_TYPES).forEach(([key, config]) => {
        console.log(`  ${colorize(key.padEnd(10), 'green')}: ${config.description}`);
    });
    console.log();
}

function runTests(testType) {
    const config = TEST_TYPES[testType];
    if (!config) {
        console.error(colorize(`❌ Unknown test type: ${testType}`, 'red'));
        printTestTypes();
        process.exit(1);
    }

    console.log(colorize(`\n🚀 Running ${testType} tests...`, 'green'));
    console.log(colorize(`📝 ${config.description}`, 'blue'));
    console.log(colorize(`⏱️  Timeout: ${config.timeout}ms`, 'blue'));
    console.log(colorize('-'.repeat(50), 'blue'));

    try {
        const startTime = Date.now();
        
        // Set environment variables for testing
        const env = {
            ...process.env,
            NODE_ENV: 'test',
            // Use test database if available
            DATABASE_URL: process.env.TEST_DATABASE_URL || process.env.DATABASE_URL,
        };

        // Run vitest with the specific pattern
        const command = `npx vitest run ${config.pattern} --reporter=verbose --timeout=${config.timeout}`;
        
        console.log(colorize(`\n📋 Command: ${command}`, 'magenta'));
        console.log();

        execSync(command, {
            stdio: 'inherit',
            cwd: process.cwd(),
            env,
        });

        const duration = Date.now() - startTime;
        console.log(colorize(`\n✅ ${testType} tests completed successfully in ${duration}ms`, 'green'));
        
    } catch (error) {
        console.error(colorize(`\n❌ ${testType} tests failed`, 'red'));
        console.error(colorize(`Error: ${error.message}`, 'red'));
        process.exit(1);
    }
}

function validateEnvironment() {
    console.log(colorize('\n🔍 Validating test environment...', 'yellow'));
    
    const requiredEnvVars = ['DATABASE_URL'];
    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
    
    if (missingVars.length > 0) {
        console.error(colorize(`❌ Missing required environment variables: ${missingVars.join(', ')}`, 'red'));
        console.error(colorize('Please set these variables before running tests.', 'red'));
        process.exit(1);
    }

    // Check if test database is configured
    if (process.env.TEST_DATABASE_URL) {
        console.log(colorize('✅ Using dedicated test database', 'green'));
    } else {
        console.log(colorize('⚠️  Using main database for tests (consider setting TEST_DATABASE_URL)', 'yellow'));
    }

    // Verify test files exist
    const testFiles = [
        'src/server/api/routers/__tests__/platform-subscription.integration.test.ts',
        'src/server/services/platform/__tests__/subscription-flow.integration.test.ts',
        'src/server/services/platform/__tests__/webhook-integration.test.ts',
    ];

    const fs = require('fs');
    const missingFiles = testFiles.filter(file => !fs.existsSync(file));
    
    if (missingFiles.length > 0) {
        console.error(colorize(`❌ Missing test files: ${missingFiles.join(', ')}`, 'red'));
        process.exit(1);
    }

    console.log(colorize('✅ Environment validation passed', 'green'));
}

function printUsage() {
    console.log(colorize('\nUsage:', 'yellow'));
    console.log('  node scripts/test-platform-subscription-integration.js <test-type>');
    console.log();
    console.log(colorize('Examples:', 'yellow'));
    console.log('  node scripts/test-platform-subscription-integration.js api');
    console.log('  node scripts/test-platform-subscription-integration.js service');
    console.log('  node scripts/test-platform-subscription-integration.js webhook');
    console.log('  node scripts/test-platform-subscription-integration.js all');
}

function main() {
    printHeader();
    
    const testType = process.argv[2];
    
    if (!testType) {
        console.log(colorize('❌ Please specify a test type', 'red'));
        printTestTypes();
        printUsage();
        process.exit(1);
    }

    if (testType === '--help' || testType === '-h') {
        printTestTypes();
        printUsage();
        process.exit(0);
    }

    validateEnvironment();
    runTests(testType);
    
    console.log(colorize('\n🎉 All tests completed successfully!', 'green'));
    console.log(colorize('📊 Integration test coverage for platform subscriptions is complete.', 'blue'));
}

// Handle process termination
process.on('SIGINT', () => {
    console.log(colorize('\n\n⚠️  Test execution interrupted by user', 'yellow'));
    process.exit(1);
});

process.on('SIGTERM', () => {
    console.log(colorize('\n\n⚠️  Test execution terminated', 'yellow'));
    process.exit(1);
});

// Run the main function
if (require.main === module) {
    main();
}

module.exports = {
    TEST_TYPES,
    runTests,
    validateEnvironment,
};