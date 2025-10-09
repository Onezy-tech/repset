# Scripts Directory

This directory contains utility scripts for development, testing, and maintenance tasks.

## Available Scripts

### 🧹 clean-console-logs.js
Removes all console.log statements from production code.

```bash
node scripts/clean-console-logs.js
```

**Features:**
- Cleans all TypeScript and JavaScript files
- Preserves console.error statements (makes them conditional)
- Removes console.log, console.info, console.warn, console.debug, console.trace
- Cleans up empty lines left by removed statements
- Excludes node_modules, .git, and other build directories

### 🔍 cron-status-monitor.js
Real-time monitoring of cron job status and health.

```bash
# Continuous monitoring (updates every 10 seconds)
node scripts/cron-status-monitor.js

# Single check and exit
node scripts/cron-status-monitor.js --once
```

**Features:**
- Checks cron job file existence
- Validates environment configuration
- Monitors package dependencies
- Provides health status and recommendations
- Real-time updates with clear status indicators

### 🐛 debug-trpc.js
Simple debug script to test tRPC endpoints.

```bash
node scripts/debug-trpc.js
```

**Features:**
- Tests tRPC endpoint connectivity
- Shows response status and headers
- Displays response body preview
- Detects HTML vs JSON responses

### 🧪 test-cron-jobs.js
Interactive tool for manually testing cron jobs.

```bash
node scripts/test-cron-jobs.js
```

**Features:**
- Interactive menu for selecting jobs
- Individual job testing
- Run all jobs sequentially
- Execution time tracking
- Error handling and reporting

### 🔐 test-permission.js
Simple permission system testing utility.

```bash
node scripts/test-permission.js
```

**Features:**
- Tests permission level imports
- Validates permission system functionality

## Usage Guidelines

### Development Workflow
1. Use `cron-status-monitor.js` to check cron job health
2. Use `test-cron-jobs.js` to manually test individual jobs
3. Use `debug-trpc.js` to troubleshoot API connectivity
4. Use `clean-console-logs.js` before production builds

### Production Preparation
```bash
# Clean console logs before deployment
node scripts/clean-console-logs.js

# Verify cron job status
node scripts/cron-status-monitor.js --once
```

### Troubleshooting
- If cron jobs aren't working, run the status monitor
- If API calls fail, use the debug script
- For permission issues, check the test-permission script

## Script Organization

All utility scripts have been moved from the root directory to maintain a clean project structure:

- ✅ Centralized location for all utility scripts
- ✅ Clear documentation and usage instructions
- ✅ Consistent naming and structure
- ✅ Proper error handling and user feedback

## Adding New Scripts

When adding new utility scripts:

1. Place them in this `scripts/` directory
2. Make them executable with `#!/usr/bin/env node`
3. Add proper error handling and user feedback
4. Document them in this README
5. Follow the existing naming conventions

## Dependencies

Most scripts use only Node.js built-in modules:
- `fs` - File system operations
- `path` - Path utilities
- `child_process` - Process spawning
- `readline` - Interactive CLI

External dependencies are minimal and documented in each script.