#!/usr/bin/env node

/**
 * Custom Gym Seed Runner
 * 
 * This script runs the custom gym seed for a specific gym ID
 * Usage: node deme-data-seed/run-custom-seed.js
 */

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Custom Gym Seed Process...\n');

const seedScript = path.join(__dirname, 'custom-gym-seed.ts');

const seedProcess = spawn('npx', ['tsx', seedScript], {
  stdio: 'inherit',
  cwd: process.cwd(),
  shell: true
});

seedProcess.on('close', (code) => {
  if (code === 0) {
    console.log('\n✅ Seed process completed successfully!');
  } else {
    console.error(`\n❌ Seed process exited with code ${code}`);
    process.exit(code);
  }
});

seedProcess.on('error', (error) => {
  console.error('❌ Failed to start seed process:', error);
  process.exit(1);
});
