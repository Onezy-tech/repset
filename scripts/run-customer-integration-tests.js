#!/usr/bin/env node

/**
 * Customer Integration Test Runner Script
 * 
 * This script runs comprehensive integration tests for the Razorpay customer handling system.
 * It validates complete customer creation flows, error recovery scenarios, API parameter 
 * compliance, and circuit breaker integration.
 * 
 * Usage:
 *   node scripts/run-customer-integration-tests.js [options]
 * 
 * Options:
 *   --verbose    Show detailed test output
 *   --timeout    Set test timeout in milliseconds (default: 30000)
 *   --pattern    Run tests matching pattern
 *   --coverage   Generate coverage report
 * 
 * Requirements: 1.1, 1.2, 2.1, 3.3
 */

const { execSync, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Parse command line arguments
const args = process.argv.slice(2);
const options = {
    verbose: args.includes('--verbose'),
    timeout: args.includes('--timeout') ? parseInt(args[args.indexOf('--timeout') + 1]) || 30000 : 30000,
    pattern: args.includes('--pattern') ? args[args.indexOf('--pattern') + 1] : undefined,
    coverage: args.includes('--coverage'),
    help: args.includes('--help') || args.includes('-h')
};

if (options.help) {
    console.log(`
Customer Integration Test Runner

Usage: node scripts/run-customer-integration-tests.js [options]

Options:
  --verbose     Show detailed test output
  --timeout     Set test timeout in milliseconds (default: 30000)
  --pattern     Run tests matching pattern
  --coverage    Generate coverage report
  --help, -h    Show this help message

Examples:
  node scripts/run-customer-integration-tests.js --verbose
  node scripts/run-customer-integration-tests.js --pattern "customer-creation"
  node scripts/run-customer-integration-tests.js --coverage --timeout 60000
`);
    process.exit(0);
}

console.log('🚀 Starting Razorpay Customer Integration Tests');
console.log('================================================');

// Test configuration
const testConfig = {
    testFiles: [
        'src/lib/services/__tests__/razorpay-customer-comprehensive-integration.test.ts',
        'src/server/api/routers/platform/__tests__/paymentMethod-integration.test.ts',
        'src/lib/services/__tests__/integration-test-runner.ts'
    ],
    timeout: options.timeout,
    verbose: options.verbose,
    coverage: options.coverage,
    pattern: options.pattern
};

console.log('📋 Test Configuration:');
console.log(`   Timeout: ${testConfig.timeout}ms`);
console.log(`   Verbose: ${testConfig.verbose}`);
console.log(`   Coverage: ${testConfig.coverage}`);
console.log(`   Pattern: ${testConfig.pattern || 'all tests'}`);
console.log('');

// Validate test environment
function validateTestEnvironment() {
    console.log('🔍 Validating test environment...');
    
    // Check if vitest is available
    try {
        execSync('npx vitest --version', { stdio: 'pipe' });
        console.log('   ✅ Vitest is available');
    } catch (error) {
        console.error('   ❌ Vitest is not available. Please install it with: npm install --save-dev vitest');
        process.exit(1);
    }
    
    // Check if test files exist
    const missingFiles = testConfig.testFiles.filter(file => !fs.existsSync(file));
    if (missingFiles.length > 0) {
        console.error('   ❌ Missing test files:');
        missingFiles.forEach(file => console.error(`      - ${file}`));
        process.exit(1);
    }
    console.log('   ✅ All test files are present');
    
    // Check if required dependencies are available
    const requiredDeps = ['@trpc/server', '@prisma/client'];
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const allDeps = { ...packageJson.dependencies, ...packageJson.devDependencies };
    
    const missingDeps = requiredDeps.filter(dep => !allDeps[dep]);
    if (missingDeps.length > 0) {
        console.warn('   ⚠️  Some dependencies might be missing:');
        missingDeps.forEach(dep => console.warn(`      - ${dep}`));
    } else {
        console.log('   ✅ Required dependencies are available');
    }
    
    console.log('');
}

// Build vitest command
function buildVitestCommand() {
    const cmd = ['npx', 'vitest'];
    
    // Add test files or pattern
    if (testConfig.pattern) {
        cmd.push('--reporter=verbose');
        cmd.push(`--testNamePattern=${testConfig.pattern}`);
    } else {
        cmd.push(...testConfig.testFiles);
    }
    
    // Add options
    cmd.push('--run'); // Run once, don't watch
    cmd.push(`--testTimeout=${testConfig.timeout}`);
    
    if (testConfig.verbose) {
        cmd.push('--reporter=verbose');
    } else {
        cmd.push('--reporter=default');
    }
    
    if (testConfig.coverage) {
        cmd.push('--coverage');
        cmd.push('--coverage.reporter=text');
        cmd.push('--coverage.reporter=html');
        cmd.push('--coverage.include=src/lib/services/razorpay.ts');
        cmd.push('--coverage.include=src/lib/utils/razorpay-api-validator.ts');
        cmd.push('--coverage.include=src/lib/utils/customer-*.ts');
        cmd.push('--coverage.include=src/server/api/routers/platform/paymentMethod.ts');
    }
    
    return cmd;
}

// Run tests with proper error handling
function runTests() {
    return new Promise((resolve, reject) => {
        console.log('🧪 Running integration tests...');
        console.log('');
        
        const cmd = buildVitestCommand();
        console.log(`Command: ${cmd.join(' ')}`);
        console.log('');
        
        const testProcess = spawn(cmd[0], cmd.slice(1), {
            stdio: 'inherit',
            env: {
                ...process.env,
                NODE_ENV: 'test',
                VITEST_INTEGRATION_TESTS: 'true'
            }
        });
        
        testProcess.on('close', (code) => {
            if (code === 0) {
                resolve(code);
            } else {
                reject(new Error(`Tests failed with exit code ${code}`));
            }
        });
        
        testProcess.on('error', (error) => {
            reject(error);
        });
    });
}

// Generate test report
function generateTestReport(success, error = null) {
    console.log('');
    console.log('📊 Test Report');
    console.log('==============');
    
    if (success) {
        console.log('✅ All integration tests passed!');
        console.log('');
        console.log('✨ Test Coverage Areas:');
        console.log('   • Complete customer creation flows');
        console.log('   • Error recovery scenarios with actual API responses');
        console.log('   • API parameter compliance validation');
        console.log('   • Circuit breaker integration with customer operations');
        console.log('   • Payment method router integration');
        console.log('   • Customer state reconciliation');
        console.log('');
        
        if (testConfig.coverage) {
            console.log('📈 Coverage report generated in coverage/ directory');
        }
        
        console.log('🎉 Integration test suite completed successfully!');
    } else {
        console.log('❌ Integration tests failed');
        if (error) {
            console.log(`   Error: ${error.message}`);
        }
        console.log('');
        console.log('🔧 Troubleshooting:');
        console.log('   • Check that all required dependencies are installed');
        console.log('   • Verify that test environment variables are set');
        console.log('   • Review test output for specific failure details');
        console.log('   • Run with --verbose for more detailed output');
        console.log('');
    }
}

// Main execution
async function main() {
    try {
        validateTestEnvironment();
        await runTests();
        generateTestReport(true);
        process.exit(0);
    } catch (error) {
        generateTestReport(false, error);
        process.exit(1);
    }
}

// Handle process signals
process.on('SIGINT', () => {
    console.log('\n🛑 Test execution interrupted by user');
    process.exit(1);
});

process.on('SIGTERM', () => {
    console.log('\n🛑 Test execution terminated');
    process.exit(1);
});

// Run the main function
main().catch((error) => {
    console.error('💥 Unexpected error:', error);
    process.exit(1);
});