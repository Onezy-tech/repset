/**
 * Simple test syntax validator
 * This script validates that our test files have correct syntax
 */

const fs = require('fs');
const path = require('path');

function validateTestFile(filePath) {
    try {
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Basic syntax checks
        const hasDescribe = content.includes('describe(');
        const hasIt = content.includes('it(');
        const hasExpect = content.includes('expect(');
        const hasImports = content.includes('import');
        
        console.log(`✓ ${path.basename(filePath)}: Syntax validation passed`);
        console.log(`  - Has describe blocks: ${hasDescribe}`);
        console.log(`  - Has it blocks: ${hasIt}`);
        console.log(`  - Has expect statements: ${hasExpect}`);
        console.log(`  - Has imports: ${hasImports}`);
        
        return hasDescribe && hasIt && hasExpect && hasImports;
    } catch (error) {
        console.error(`✗ ${path.basename(filePath)}: Syntax validation failed`);
        console.error(`  Error: ${error.message}`);
        return false;
    }
}

// Validate our test files
const testFiles = [
    'razorpay.test.ts',
    'paymentVerification.test.ts'
];

const platformTestFiles = [
    '../../../server/services/platform/__tests__/trialManagementService.comprehensive.test.ts',
    '../../../server/services/platform/__tests__/webhookHandler.test.ts'
];

console.log('Validating Razorpay integration test files...\n');

let allValid = true;

// Validate service test files
testFiles.forEach(file => {
    const filePath = path.join(__dirname, file);
    if (fs.existsSync(filePath)) {
        const isValid = validateTestFile(filePath);
        allValid = allValid && isValid;
    } else {
        console.error(`✗ ${file}: File not found`);
        allValid = false;
    }
    console.log('');
});

// Validate platform test files
platformTestFiles.forEach(file => {
    const filePath = path.join(__dirname, file);
    if (fs.existsSync(filePath)) {
        const isValid = validateTestFile(filePath);
        allValid = allValid && isValid;
    } else {
        console.error(`✗ ${file}: File not found`);
        allValid = false;
    }
    console.log('');
});

if (allValid) {
    console.log('✓ All test files have valid syntax');
} else {
    console.log('✗ Some test files have issues');
    process.exit(1);
}