// Simple test to verify capability definitions
const { DEFAULT_CAPABILITIES, DEFAULT_TIER_LIMITATIONS, ConsolidatedFeatureCodes } = require('./src/types/consolidated-features.ts');

console.log('Testing capability definitions...');

// Test ANALYTICS capabilities
const analyticsCapabilities = DEFAULT_CAPABILITIES[ConsolidatedFeatureCodes.ANALYTICS];
console.log('ANALYTICS capabilities:', Object.keys(analyticsCapabilities || {}));

const analyticsTier1 = DEFAULT_TIER_LIMITATIONS[ConsolidatedFeatureCodes.ANALYTICS]?.[1];
console.log('ANALYTICS tier 1 features:', analyticsTier1?.features || []);

// Test if 'basic' and 'advanced' capabilities are available
const hasBasic = analyticsCapabilities?.basic;
const hasAdvanced = analyticsCapabilities?.advanced;

console.log('Has basic capability:', !!hasBasic);
console.log('Has advanced capability:', !!hasAdvanced);

if (hasBasic) {
    console.log('Basic capability tier requirement:', hasBasic.requiredTier);
}

if (hasAdvanced) {
    console.log('Advanced capability tier requirement:', hasAdvanced.requiredTier);
}

// Test MEMBER_MANAGEMENT measurements capability
const memberCapabilities = DEFAULT_CAPABILITIES[ConsolidatedFeatureCodes.MEMBER_MANAGEMENT];
const hasMeasurements = memberCapabilities?.measurements;
console.log('Has measurements capability:', !!hasMeasurements);

// Test ATTENDANCE_TRACKING staff_attendance capability
const attendanceCapabilities = DEFAULT_CAPABILITIES[ConsolidatedFeatureCodes.ATTENDANCE_TRACKING];
const hasStaffAttendance = attendanceCapabilities?.staff_attendance;
console.log('Has staff_attendance capability:', !!hasStaffAttendance);

console.log('Test completed!');