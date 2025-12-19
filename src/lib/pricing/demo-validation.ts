/**
 * Demonstration script for pricing data validation
 * This script shows how the validation works with both valid and invalid data
 */

import { PRICING_DATA } from './data';
import { PricingData } from './types';
import { validateAndRepairPricingData, validatePricingData } from './validation';

// Test with valid data
console.log('=== Testing with valid pricing data ===');
const validationResult = validatePricingData(PRICING_DATA);
console.log('Validation result:', {
    isValid: validationResult.isValid,
    errorCount: validationResult.errors.length,
    warningCount: validationResult.warnings.length
});

if (validationResult.errors.length > 0) {
    console.log('Errors:', validationResult.errors);
}

if (validationResult.warnings.length > 0) {
    console.log('Warnings:', validationResult.warnings);
}

// Test with invalid data
console.log('\n=== Testing with invalid pricing data ===');
const invalidData: PricingData = {
    plans: [
        {
            id: '',  // Invalid: empty ID
            name: '',  // Invalid: empty name
            tagline: 'Test',
            description: 'Test',
            monthlyPrice: -10,  // Invalid: negative price
            yearlyPrice: null,
            tier: 0,  // Invalid: tier must be >= 1
            gymLimit: -1,  // Invalid: negative gym limit
            trialDays: -5,  // Invalid: negative trial days
            popular: 'yes' as any,  // Invalid: should be boolean
            recommended: true,
            isCustom: false,
            icon: 'Zap',
            gradient: 'from-blue-600 to-purple-600',
            borderColor: 'border-blue-500',
            buttonStyle: 'bg-blue-600 hover:bg-blue-700 text-white',
            features: [],  // Invalid: empty features
            limitations: 'none' as any,  // Invalid: should be array
            comparisonFeatures: null as any  // Invalid: should be object
        }
    ],
    comparisonFeatures: null as any,  // Invalid: should be array
    faqItems: [
        {
            question: '',  // Invalid: empty question
            answer: 'Test answer'
        }
    ]
};

const invalidValidationResult = validatePricingData(invalidData);
console.log('Invalid data validation result:', {
    isValid: invalidValidationResult.isValid,
    errorCount: invalidValidationResult.errors.length,
    warningCount: invalidValidationResult.warnings.length
});

console.log('Errors found:', invalidValidationResult.errors.slice(0, 5)); // Show first 5 errors

// Test repair functionality
console.log('\n=== Testing data repair functionality ===');
const repairedData = validateAndRepairPricingData(invalidData);
const repairedValidationResult = validatePricingData(repairedData);

console.log('Repaired data validation result:', {
    isValid: repairedValidationResult.isValid,
    errorCount: repairedValidationResult.errors.length,
    warningCount: repairedValidationResult.warnings.length,
    planCount: repairedData.plans.length,
    comparisonFeatureCount: repairedData.comparisonFeatures.length,
    faqItemCount: repairedData.faqItems.length
});

console.log('\n=== Validation demonstration complete ===');
