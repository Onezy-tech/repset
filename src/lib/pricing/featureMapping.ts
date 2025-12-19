/**
 * Feature mapping utilities for consistency between plan features and comparison features
 * This file provides functions to map, validate, and ensure consistency across components
 */

import { ComparisonFeature, PricingPlan, PricingValidationResult } from './types';

/**
 * Feature mapping configuration for consistency between plan features and comparison features
 * Maps plan feature names to their corresponding comparison feature names
 */
export const FEATURE_MAPPING: Record<string, string> = {
    // Core Features
    'Streamlined member onboarding system': 'Member Management',
    'Instant attendance tracking & insights': 'Attendance Tracking',
    'Automated payment collection & receipts': 'Payment Processing',
    'Professional email communication suite': 'Email Communication',
    'Essential business intelligence reports': 'Basic Analytics',

    // Advanced Features
    'AI-powered member retention system': 'Advanced Analytics',
    'Complete staff productivity tracking': 'Staff Management',
    'Multi-location empire management': 'Multi-location',
    'Branded mobile app for member loyalty': 'Mobile App',
    'Custom integrations with existing systems': 'API Access',
    'Complete platform rebranding': 'Custom Branding',

    // Support Features
    'Priority email support': 'Support',
    'Dedicated success manager': 'Support',
    'Dedicated development team': 'Support',

    // Capacity Features
    'Support for up to 100 active members': 'Member Limit',
    'Up to 3 gym locations': 'Gym Locations',
    'Multi-location empire management (5 gyms)': 'Gym Locations',
    'Unlimited member acquisition system': 'Member Limit'
};

/**
 * Default fallback values for missing feature data
 * Provides safe defaults when feature data is missing or inconsistent
 */
export const FEATURE_DEFAULTS: Record<string, boolean | string | number> = {
    'Member Management': true,
    'Payment Processing': true,
    'Attendance Tracking': true,
    'Email Communication': true,
    'Basic Analytics': false,
    'Advanced Analytics': false,
    'Staff Management': false,
    'Multi-location': false,
    'Custom Branding': false,
    'API Access': false,
    'Mobile App': false,
    'Member Limit': 0,
    'Gym Locations': 1,
    'Support': 'Email',
    'Branding': 'RepSet',
    'Feature Set': 'Standard',
    'Development': false,
    'Integrations': 'Standard',
    'Implementation': 'Self-service'
};

/**
 * Maps plan features to comparison table format
 * Ensures consistency between PricingPlans and PlanComparator components
 */
export function mapPlanFeaturesToComparison(plans: PricingPlan[]): ComparisonFeature[] {
    if (!plans || plans.length === 0) {
        return [];
    }

    // Get all unique comparison feature keys from all plans
    const allFeatureKeys = new Set<string>();
    plans.forEach(plan => {
        if (plan.comparisonFeatures) {
            Object.keys(plan.comparisonFeatures).forEach(key => allFeatureKeys.add(key));
        }
    });

    // Create comparison features array
    const comparisonFeatures: ComparisonFeature[] = [];

    allFeatureKeys.forEach(featureKey => {
        const values = plans.map(plan => {
            const value = plan.comparisonFeatures?.[featureKey];
            return value !== undefined ? value : false;
        });

        comparisonFeatures.push({
            feature: featureKey,
            values: values
        });
    });

    return comparisonFeatures;
}

/**
 * Validates feature data consistency across components
 * Checks for missing features, inconsistent data types, and other issues
 */
export function validateFeatureConsistency(
    plans: PricingPlan[],
    comparisonFeatures: ComparisonFeature[]
): PricingValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate plans array
    if (!plans || plans.length === 0) {
        errors.push('No pricing plans provided');
        return { isValid: false, errors, warnings };
    }

    // Validate comparison features array
    if (!comparisonFeatures || comparisonFeatures.length === 0) {
        errors.push('No comparison features provided');
        return { isValid: false, errors, warnings };
    }

    // Check if number of values matches number of plans for each feature
    comparisonFeatures.forEach((feature, index) => {
        if (!feature.feature) {
            errors.push(`Comparison feature at index ${index} is missing feature name`);
        }

        if (!feature.values || !Array.isArray(feature.values)) {
            errors.push(`Comparison feature "${feature.feature}" is missing values array`);
            return;
        }

        if (feature.values.length !== plans.length) {
            errors.push(
                `Comparison feature "${feature.feature}" has ${feature.values.length} values but there are ${plans.length} plans`
            );
        }

        // Validate data type consistency within feature values
        const valueTypes = feature.values.map(value => typeof value);
        const uniqueTypes = new Set(valueTypes);

        if (uniqueTypes.size > 2) { // Allow boolean and string/number mix
            warnings.push(
                `Feature "${feature.feature}" has inconsistent data types: ${Array.from(uniqueTypes).join(', ')}`
            );
        }
    });

    // Check if all plans have comparison features
    plans.forEach((plan, index) => {
        if (!plan.comparisonFeatures) {
            warnings.push(`Plan "${plan.name}" (index ${index}) is missing comparisonFeatures`);
            return;
        }

        // Validate individual plan comparison features
        Object.entries(plan.comparisonFeatures).forEach(([featureName, value]) => {
            if (value === null || value === undefined) {
                warnings.push(`Plan "${plan.name}" has null/undefined value for feature "${featureName}"`);
            }
        });
    });

    // Check for missing features in plan comparison data
    const featureKeysFromComparison = new Set(comparisonFeatures.map(f => f.feature));
    const featureKeysFromPlans = new Set<string>();

    plans.forEach(plan => {
        if (plan.comparisonFeatures) {
            Object.keys(plan.comparisonFeatures).forEach(key => featureKeysFromPlans.add(key));
        }
    });

    // Check for features in plans but not in comparison
    featureKeysFromPlans.forEach(key => {
        if (!featureKeysFromComparison.has(key)) {
            warnings.push(`Feature "${key}" exists in plan data but not in comparison features`);
        }
    });

    // Check for features in comparison but not in plans
    featureKeysFromComparison.forEach(key => {
        if (!featureKeysFromPlans.has(key)) {
            warnings.push(`Feature "${key}" exists in comparison features but not in plan data`);
        }
    });

    // Validate essential features are present
    const essentialFeatureErrors = validateEssentialFeatures(plans);
    errors.push(...essentialFeatureErrors);

    // Check feature mapping coverage
    const mappingValidation = validateFeatureMapping(plans);
    if (mappingValidation.coverage < 80) {
        warnings.push(
            `Low feature mapping coverage: ${mappingValidation.coverage.toFixed(1)}%. ` +
            `${mappingValidation.unmappedFeatures.length} features are not mapped to comparison features.`
        );
    }

    return {
        isValid: errors.length === 0,
        errors,
        warnings
    };
}

/**
 * Handles missing or inconsistent feature data gracefully
 * Returns a safe fallback value for missing features
 */
export function handleMissingFeatureData(
    featureName: string,
    planId: string,
    fallbackValue?: boolean | string | number
): boolean | string | number {
    // Use predefined default if available, otherwise use provided fallback or false
    const defaultValue = FEATURE_DEFAULTS[featureName] ?? fallbackValue ?? false;

    if (process.env.NODE_ENV === 'development') {
        console.warn(`Missing feature data: "${featureName}" for plan "${planId}". Using default value:`, defaultValue);
    }

    return defaultValue;
}

/**
 * Maps plan feature text to comparison feature name
 * Uses the FEATURE_MAPPING configuration to find corresponding comparison features
 */
export function mapPlanFeatureToComparison(planFeatureText: string): string | null {
    // Direct mapping lookup
    if (FEATURE_MAPPING[planFeatureText]) {
        return FEATURE_MAPPING[planFeatureText] || null;
    }

    // Fuzzy matching for partial matches
    const normalizedInput = planFeatureText.toLowerCase().trim();

    for (const [planFeature, comparisonFeature] of Object.entries(FEATURE_MAPPING)) {
        const normalizedPlanFeature = planFeature.toLowerCase().trim();

        // Check if the input contains key words from the mapped feature
        if (normalizedInput.includes(normalizedPlanFeature) ||
            normalizedPlanFeature.includes(normalizedInput)) {
            return comparisonFeature;
        }
    }

    return null;
}

/**
 * Validates that plan features are properly mapped to comparison features
 * Identifies unmapped features and suggests mappings
 */
export function validateFeatureMapping(plans: PricingPlan[]): {
    unmappedFeatures: string[];
    suggestions: Record<string, string[]>;
    coverage: number;
} {
    const unmappedFeatures: string[] = [];
    const suggestions: Record<string, string[]> = {};
    const allPlanFeatures = new Set<string>();

    // Collect all unique plan features
    plans.forEach(plan => {
        plan.features.forEach(category => {
            category.items.forEach(feature => {
                allPlanFeatures.add(feature);
            });
        });
    });

    // Check mapping coverage
    allPlanFeatures.forEach(feature => {
        const mappedFeature = mapPlanFeatureToComparison(feature);
        if (!mappedFeature) {
            unmappedFeatures.push(feature);

            // Suggest potential mappings based on keywords
            const potentialMappings = Object.values(FEATURE_MAPPING).filter(comparisonFeature => {
                const featureLower = feature.toLowerCase();
                const comparisonLower = comparisonFeature.toLowerCase();

                const featureFirstWord = featureLower.split(' ')[0] || '';
                const comparisonFirstWord = comparisonLower.split(' ')[0] || '';

                return featureLower.includes(comparisonFirstWord) ||
                    comparisonLower.includes(featureFirstWord);
            });

            if (potentialMappings.length > 0) {
                suggestions[feature] = potentialMappings;
            }
        }
    });

    const coverage = ((allPlanFeatures.size - unmappedFeatures.length) / allPlanFeatures.size) * 100;

    return {
        unmappedFeatures,
        suggestions,
        coverage
    };
}

/**
 * Normalizes feature values for consistent display
 * Converts various value types to standardized display format
 */
export function normalizeFeatureValue(value: boolean | string | number): string | boolean | number {
    // Handle null/undefined
    if (value === null || value === undefined) {
        return false;
    }

    // Handle boolean values
    if (typeof value === 'boolean') {
        return value;
    }

    // Handle string values
    if (typeof value === 'string') {
        // Convert string booleans to actual booleans
        if (value.toLowerCase() === 'true') return true;
        if (value.toLowerCase() === 'false') return false;

        // Handle emoji/symbol representations
        if (value === '✅' || value === '✓') return true;
        if (value === '❌' || value === '✗' || value === '×') return false;

        // Return string as-is for other cases
        return value;
    }

    // Handle numeric values
    if (typeof value === 'number') {
        return value;
    }

    // Fallback for unknown types
    return false;
}

/**
 * Creates a mapping between plan feature categories and comparison features
 * Helps maintain consistency when features are reorganized
 */
export function createFeatureCategoryMapping(plans: PricingPlan[]): Record<string, string[]> {
    const categoryMapping: Record<string, string[]> = {};

    plans.forEach(plan => {
        plan.features.forEach(category => {
            if (!categoryMapping[category.category]) {
                categoryMapping[category.category] = [];
            }

            category.items.forEach(item => {
                if (!categoryMapping[category.category]!.includes(item)) {
                    categoryMapping[category.category]!.push(item);
                }
            });
        });
    });

    return categoryMapping;
}

/**
 * Validates that essential features are present in all plans
 * Ensures core functionality features are not missing
 */
export function validateEssentialFeatures(plans: PricingPlan[]): string[] {
    const essentialFeatures = [
        'Member Management',
        'Payment Processing',
        'Attendance Tracking'
    ];

    const missingFeatures: string[] = [];

    essentialFeatures.forEach(feature => {
        const plansWithFeature = plans.filter(plan =>
            plan.comparisonFeatures?.[feature] === true
        );

        if (plansWithFeature.length === 0) {
            missingFeatures.push(`Essential feature "${feature}" is not enabled in any plan`);
        }
    });

    return missingFeatures;
}

/**
 * Synchronizes comparison features with plan data
 * Ensures comparison features array matches the data in plan.comparisonFeatures
 */
export function synchronizeComparisonFeatures(plans: PricingPlan[]): ComparisonFeature[] {
    if (!plans || plans.length === 0) {
        return [];
    }

    // Get all unique feature keys from all plans
    const allFeatureKeys = new Set<string>();
    plans.forEach(plan => {
        if (plan.comparisonFeatures) {
            Object.keys(plan.comparisonFeatures).forEach(key => allFeatureKeys.add(key));
        }
    });

    // Create synchronized comparison features
    const synchronizedFeatures: ComparisonFeature[] = [];

    allFeatureKeys.forEach(featureKey => {
        const values: (string | boolean | number)[] = plans.map(plan => {
            const value = plan.comparisonFeatures?.[featureKey];

            // Handle missing data gracefully
            if (value === undefined || value === null) {
                return handleMissingFeatureData(featureKey, plan.id);
            }

            return value;
        });

        synchronizedFeatures.push({
            feature: featureKey,
            values: values
        });
    });

    // Sort features by importance (essential features first)
    const featureOrder = [
        'Member Management',
        'Payment Processing',
        'Attendance Tracking',
        'Email Communication',
        'Basic Analytics',
        'Advanced Analytics',
        'Staff Management',
        'Multi-location',
        'Custom Branding',
        'API Access',
        'Mobile App',
        'Member Limit',
        'Gym Locations',
        'Support',
        'Branding',
        'Feature Set',
        'Development',
        'Integrations',
        'Implementation'
    ];

    return synchronizedFeatures.sort((a, b) => {
        const aIndex = featureOrder.indexOf(a.feature);
        const bIndex = featureOrder.indexOf(b.feature);

        // If both features are in the order array, sort by their position
        if (aIndex !== -1 && bIndex !== -1) {
            return aIndex - bIndex;
        }

        // If only one is in the order array, prioritize it
        if (aIndex !== -1) return -1;
        if (bIndex !== -1) return 1;

        // If neither is in the order array, sort alphabetically
        return a.feature.localeCompare(b.feature);
    });
}

/**
 * Repairs inconsistent feature data by applying fallback values
 * Fixes common data inconsistencies and missing values
 */
export function repairFeatureData(plans: PricingPlan[]): PricingPlan[] {
    return plans.map(plan => {
        const repairedPlan = { ...plan };

        // Ensure comparisonFeatures exists
        if (!repairedPlan.comparisonFeatures) {
            repairedPlan.comparisonFeatures = {};
        }

        // Apply defaults for missing essential features
        Object.entries(FEATURE_DEFAULTS).forEach(([featureName, defaultValue]) => {
            if (repairedPlan.comparisonFeatures![featureName] === undefined ||
                repairedPlan.comparisonFeatures![featureName] === null) {

                // Apply intelligent defaults based on plan tier
                let smartDefault = defaultValue;

                // Customize defaults based on plan characteristics
                if (featureName === 'Advanced Analytics' && plan.tier >= 2) {
                    smartDefault = true;
                }
                if (featureName === 'Staff Management' && plan.tier >= 2) {
                    smartDefault = true;
                }
                if (featureName === 'Multi-location' && plan.gymLimit > 1) {
                    smartDefault = true;
                }
                if (featureName === 'Custom Branding' && plan.isCustom) {
                    smartDefault = true;
                }
                if (featureName === 'API Access' && plan.tier >= 3) {
                    smartDefault = 'Premium';
                }

                repairedPlan.comparisonFeatures![featureName] = smartDefault;
            }
        });

        return repairedPlan;
    });
}

/**
 * Generates a feature consistency report
 * Provides detailed analysis of feature mapping and data consistency
 */
export function generateFeatureConsistencyReport(
    plans: PricingPlan[],
    comparisonFeatures: ComparisonFeature[]
): {
    validation: PricingValidationResult;
    mapping: ReturnType<typeof validateFeatureMapping>;
    recommendations: string[];
} {
    const validation = validateFeatureConsistency(plans, comparisonFeatures);
    const mapping = validateFeatureMapping(plans);
    const recommendations: string[] = [];

    // Generate recommendations based on findings
    if (mapping.coverage < 90) {
        recommendations.push(
            `Consider improving feature mapping coverage (currently ${mapping.coverage.toFixed(1)}%)`
        );
    }

    if (mapping.unmappedFeatures.length > 0) {
        recommendations.push(
            `Map the following features to comparison features: ${mapping.unmappedFeatures.slice(0, 3).join(', ')}${mapping.unmappedFeatures.length > 3 ? '...' : ''}`
        );
    }

    if (validation.warnings.length > 5) {
        recommendations.push(
            'Consider running the repairFeatureData function to fix common data inconsistencies'
        );
    }

    if (validation.errors.length > 0) {
        recommendations.push(
            'Critical errors found in feature data - immediate attention required'
        );
    }

    return {
        validation,
        mapping,
        recommendations
    };
}
