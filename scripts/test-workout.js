#!/usr/bin/env node

/**
 * Workout API Test Runner
 * Runs different types of tests for the workout API optimization
 */

const { execSync } = require('child_process');
const path = require('path');

const TEST_TYPES = {
    unit: {
        pattern: 'src/server/services/workout/__tests__/**/*.test.ts',
        description: 'Unit tests for workout services',
        timeout: 10000,
    },
    integration: {
        pattern: 'src/server/services/workout/__tests__/integration/**/*.test.ts',
        description: 'Integration tests for workout flow',
        timeout: 30000,
    },
    performance: {
        pattern: 'src/server/services/workout/__tests__/performance/**/*.test.ts',
        description: 'Performance tests for concurrent users',
        timeout: 60000,
    },
    cache: {
        pattern: 'src/server/services/workout/__tests__/cache/**/*.test.ts',
        description: 'Cache behavior tests',
        timeout: 20000,
    },
    load: {
        pattern: 'src/server/services/workout/__tests__/load/**/*.test.ts',
        description: 'Load tests for external API',
        timeout: 120000,
    },
    e2e: {
        pattern: 'src/server/api/routers/__tests__/workout.e2e.test.ts',
        description: 'End-to-end tRPC tests',
        timeout: 30000,
    },
    all: {
        pattern: 'src/server/services/workout/__tests__/**/*.test.ts src/server/api/routers/__tests__/workout.e2e.test.ts',
        description: 'All workout-related tests',
        timeout: 180000,
    },
};

function runTests(testType, options = {}) {
    const config = TEST_TYPES[testType];
    if (!config) {
        console.error(`Unknown test type: ${testType}`);
        console.error(`Available types: ${Object.keys(TEST_TYPES).join(', ')}`);
        process.exit(1);
    }

    console.log(`\n🧪 Running ${config.description}...`);
    console.log(`📁 Pattern: ${config.pattern}`);
    console.log(`⏱️  Timeout: ${config.timeout}ms\n`);

    const vitestArgs = [
        'vitest',
        'run',
        '--config', 'vitest.config.ts',
        '--testTimeout', config.timeout.toString(),
    ];

    // Add pattern as positional argument
    if (config.pattern) {
        vitestArgs.push(...config.pattern.split(' '));
    }

    // Add additional options
    if (options.verbose) {
        vitestArgs.push('--reporter=verbose');
    }

    if (options.coverage) {
        vitestArgs.push('--coverage');
    }

    if (options.watch) {
        // Replace 'run' with 'watch' for watch mode
        vitestArgs[1] = 'watch';
    }

    if (options.bail) {
        vitestArgs.push('--bail=1');
    }

    try {
        const command = vitestArgs.join(' ');
        console.log(`🚀 Executing: ${command}\n`);
        
        execSync(command, {
            stdio: 'inherit',
            cwd: process.cwd(),
            env: {
                ...process.env,
                NODE_ENV: 'test',
            },
        });

        console.log(`\n✅ ${config.description} completed successfully!`);
    } catch (error) {
        console.error(`\n❌ ${config.description} failed!`);
        process.exit(error.status || 1);
    }
}

function showHelp() {
    console.log(`
🧪 Workout API Test Runner

Usage: node scripts/test-workout.js [test-type] [options]

Test Types:
${Object.entries(TEST_TYPES).map(([type, config]) => 
    `  ${type.padEnd(12)} - ${config.description}`
).join('\n')}

Options:
  --verbose     Show detailed test output
  --coverage    Generate coverage report
  --watch       Run tests in watch mode
  --bail        Stop on first test failure
  --help        Show this help message

Examples:
  node scripts/test-workout.js unit
  node scripts/test-workout.js integration --verbose
  node scripts/test-workout.js performance --coverage
  node scripts/test-workout.js all --bail
  node scripts/test-workout.js cache --watch
`);
}

function main() {
    const args = process.argv.slice(2);
    
    if (args.includes('--help') || args.includes('-h')) {
        showHelp();
        return;
    }

    const testType = args.find(arg => !arg.startsWith('--')) || 'all';
    const options = {
        verbose: args.includes('--verbose'),
        coverage: args.includes('--coverage'),
        watch: args.includes('--watch'),
        bail: args.includes('--bail'),
    };

    runTests(testType, options);
}

if (require.main === module) {
    main();
}

module.exports = { runTests, TEST_TYPES };