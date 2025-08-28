#!/usr/bin/env node

// Script to check UploadThing configuration
const fs = require('fs');
const path = require('path');

console.log('🔍 Checking UploadThing configuration...\n');

// Check environment variables
const envPath = path.join(process.cwd(), '.env');
let envContent = '';

try {
  envContent = fs.readFileSync(envPath, 'utf8');
} catch (error) {
  console.error('❌ .env file not found');
  process.exit(1);
}

const requiredVars = ['UPLOADTHING_SECRET', 'UPLOADTHING_TOKEN'];
const foundVars = {};

requiredVars.forEach(varName => {
  const regex = new RegExp(`^${varName}=(.+)$`, 'm');
  const match = envContent.match(regex);
  foundVars[varName] = match ? match[1].trim() : null;
});

// Check results
let allGood = true;

console.log('Environment Variables:');
requiredVars.forEach(varName => {
  const value = foundVars[varName];
  if (value) {
    console.log(`✅ ${varName}: ${value.substring(0, 10)}...`);
  } else {
    console.log(`❌ ${varName}: Missing`);
    allGood = false;
  }
});

// Check core files
console.log('\nCore Files:');
const coreFiles = [
  'src/app/api/uploadthing/core.ts',
  'src/app/api/uploadthing/route.ts',
  'src/lib/uploadthing.ts'
];

coreFiles.forEach(filePath => {
  if (fs.existsSync(path.join(process.cwd(), filePath))) {
    console.log(`✅ ${filePath}`);
  } else {
    console.log(`❌ ${filePath}: Missing`);
    allGood = false;
  }
});

// Check package.json dependencies
console.log('\nDependencies:');
const packageJsonPath = path.join(process.cwd(), 'package.json');
try {
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };
  
  const requiredDeps = ['uploadthing', '@uploadthing/react'];
  requiredDeps.forEach(dep => {
    if (deps[dep]) {
      console.log(`✅ ${dep}: ${deps[dep]}`);
    } else {
      console.log(`❌ ${dep}: Missing`);
      allGood = false;
    }
  });
} catch (error) {
  console.error('❌ Could not read package.json');
  allGood = false;
}

console.log('\n' + '='.repeat(50));

if (allGood) {
  console.log('🎉 UploadThing configuration looks good!');
  console.log('\nNext steps:');
  console.log('1. Start your development server: npm run dev');
  console.log('2. Test uploads at: http://localhost:3000/test-upload');
  console.log('3. Check the gym registration form: http://localhost:3000/gym/register');
} else {
  console.log('❌ UploadThing configuration has issues. Please fix the above problems.');
  process.exit(1);
}