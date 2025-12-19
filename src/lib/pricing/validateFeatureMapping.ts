/**
 * Feature mapping validation script
 * Tests the feature mapping consistency implementation
 */

import { COMPARISON_FEATURES, PRICING_PLANS } from './data';
import {
    FEATURE_DEFAULTS,
    FEATURE_MAPPING,
    generateFeatureConsistencyReport,
    handleMissingFeatureData,
    mapPlanFeatureToComparison,
    normalizeFeatureValue,
    repairFeatureData,
    synchronizeComparisonFeatures,
    validateFeatureConsistency,
    validateFeatureMapping
} from './featureMapping';

/**
 * Runs comprehensive validation of feature mapping consistency
 */
export function runFeatureMappingValidation(): {
    success: boolean;
    results: Record<string, any>;
    errors: string[];
} {
    const results: Record<string, any> = {};
    const errors: string[] = [];

    try {
        console.log('🔍 Running Feature Mapping Validation...\n');

        // Test 1: Basic validation
        console.log('1. Testing basic feature consistency validation...');
        const basicValidation = validateFeatureConsistency(PRICING_PLANS, COMPARISON_FEATURES);
        results.basicValidation = basicValidation;

        if (basicValidation.isValid) {
            console.log('✅ Basic validation passed');
        } else {
            console.log('❌ Basic validation failed:', basicValidation.errors);
            errors.push(...basicValidation.errors);
        }

        if (basicValidation.warnings.length > 0) {
            console.log('⚠️  Warnings:', basicValidation.warnings);
        }

        // Test 2: Feature mapping coverage
        console.log('\n2. Testing feature mapping coverage...');
        const mappingValidation = validateFeatureMapping(PRICING_PLANS);
        results.mappingValidation = mappingValidation;

        console.log(`📊 Mapping coverage: ${mappingValidation.coverage.toFixed(1)}%`);
        console.log(`🔍 Unmapped features: ${mappingValidation.unmappedFeatures.length}`);

        if (mappingValidation.unmappedFeatures.length > 0) {
            console.log('📝 Unmapped features:', mappingValidation.unmappedFeatures.slice(0, 5));
        }

        // Test 3: Feature mapping function
        console.log('\n3. Testing feature mapping function...');
        const testMappings = [
            'Streamlined member onboarding system',
            'Instant attendance tracking & insights',
            'Unknown feature that should not map'
        ];

        testMappings.forEach(feature => {
            const mapped = mapPlanFeatureToComparison(feature);
            console.log(`   "${feature}" → ${mapped || 'null'}`);
        });

        // Test 4: Missing data handling
        console.log('\n4. Testing missing data handling...');
        const missingDataTests = [
            { feature: 'Member Management', plan: 'test-plan' },
            { feature: 'Unknown Feature', plan: 'test-plan' }
        ];

        missingDataTests.forEach(test => {
            const fallback = handleMissingFeatureData(test.feature, test.plan);
            console.log(`   Missing "${test.feature}" → ${fallback}`);
        });

        // Test 5: Value normalization
        console.log('\n5. Testing value normalization...');
        const normalizationTests = [
            true, false, 'true', 'false', '✅', '❌', 42, 'Custom', null, undefined
        ];

        normalizationTests.forEach(value => {
            const normalized = normalizeFeatureValue(value as any);
            console.log(`   ${JSON.stringify(value)} → ${JSON.stringify(normalized)}`);
        });

        // Test 6: Synchronization
        console.log('\n6. Testing feature synchronization...');
        const synchronized = synchronizeComparisonFeatures(PRICING_PLANS);
        results.synchronized = synchronized;
        console.log(`📋 Synchronized ${synchronized.length} features`);

        // Test 7: Data repair
        console.log('\n7. Testing data repair functionality...');
        const testPlans = PRICING_PLANS.map(plan => ({
            ...plan,
            comparisonFeatures: { ...plan.comparisonFeatures }
        }));

        // Remove some features to test repair
        if (testPlans[0]?.comparisonFeatures) {
            delete testPlans[0].comparisonFeatures['Member Management'];
        }

        const repaired = repairFeatureData(testPlans);
        const repairedFeature = repaired[0]?.comparisonFeatures?.['Member Management'];
        console.log(`🔧 Repaired missing "Member Management": ${repairedFeature}`);

        // Test 8: Comprehensive report
        console.log('\n8. Generating comprehensive report...');
        const report = generateFeatureConsistencyReport(PRICING_PLANS, COMPARISON_FEATURES);
        results.report = report;

        console.log(`📊 Report summary:`);
        console.log(`   - Valid: ${report.validation.isValid}`);
        console.log(`   - Errors: ${report.validation.errors.length}`);
        console.log(`   - Warnings: ${report.validation.warnings.length}`);
        console.log(`   - Coverage: ${report.mapping.coverage.toFixed(1)}%`);
        console.log(`   - Recommendations: ${report.recommendations.length}`);

        if (report.recommendations.length > 0) {
            console.log('\n💡 Recommendations:');
            report.recommendations.forEach((rec, index) => {
                console.log(`   ${index + 1}. ${rec}`);
            });
        }

        // Test 9: Configuration validation
        console.log('\n9. Validating configuration objects...');

        const mappingKeys = Object.keys(FEATURE_MAPPING);
        const defaultKeys = Object.keys(FEATURE_DEFAULTS);

        console.log(`🔧 Feature mapping entries: ${mappingKeys.length}`);
        console.log(`⚙️  Feature defaults entries: ${defaultKeys.length}`);

        // Validate mapping configuration
        let mappingValid = true;
        Object.entries(FEATURE_MAPPING).forEach(([planFeature, comparisonFeature]) => {
            if (!planFeature || !comparisonFeature) {
                errors.push(`Invalid mapping entry: "${planFeature}" → "${comparisonFeature}"`);
                mappingValid = false;
            }
        });

        if (mappingValid) {
            console.log('✅ Feature mapping configuration is valid');
        } else {
            console.log('❌ Feature mapping configuration has issues');
        }

        // Validate defaults configuration
        let defaultsValid = true;
        Object.entries(FEATURE_DEFAULTS).forEach(([featureName, defaultValue]) => {
            if (!featureName || (defaultValue !== false && defaultValue !== true && defaultValue !== 0 && !defaultValue)) {
                errors.push(`Invalid default entry: "${featureName}" → ${JSON.stringify(defaultValue)}`);
                defaultsValid = false;
            }
        });

        if (defaultsValid) {
            console.log('✅ Feature defaults configuration is valid');
        } else {
            console.log('❌ Feature defaults configuration has issues');
        }

        console.log('\n🎉 Feature mapping validation completed!');

        return {
            success: errors.length === 0,
            results,
            errors
        };

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        errors.push(`Validation failed with error: ${errorMessage}`);
        console.error('❌ Validation failed:', error);

        return {
            success: false,
            results,
            errors
        };
    }
}

// Export for use in other files
export default runFeatureMappingValidation;
