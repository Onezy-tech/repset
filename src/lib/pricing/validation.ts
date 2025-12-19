/**
 * Runtime validation utilities for pricing data consistency
 * This file provides comprehensive validation for plan data, feature consistency,
 * and graceful handling of missing or invalid pricing data
 */

import { repairFeatureData, validateEssentialFeatures, validateFeatureConsistency } from './featureMapping';
import { ComparisonFeature, PricingData, PricingPlan, PricingValidationResult } from './types';

/**
 * Comprehensive runtime validation for pricing data
 * Validates all aspects of pricing data and returns detailed results
 */
export function validatePricingData(data: PricingData): PricingValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
        // Validate data structure exists
        if (!data) {
            errors.push('Pricing data is null or undefined');
            return { isValid: false, errors, warnings };
        }

        // Validate plans array
        const planValidation = validatePlansArray(data.plans);
        errors.push(...planValidation.errors);
        warnings.push(...planValidation.warnings);

        // Validate comparison features
        const comparisonValidation = validateComparisonFeatures(data.comparisonFeatures, data.plans);
        errors.push(...comparisonValidation.errors);
        warnings.push(...comparisonValidation.warnings);

        // Validate FAQ items
        const faqValidation = validateFAQItems(data.faqItems);
        errors.push(...faqValidation.errors);
        warnings.push(...faqValidation.warnings);

        // Cross-validate feature consistency
        if (data.plans && data.comparisonFeatures) {
            const consistencyValidation = validateFeatureConsistency(data.plans, data.comparisonFeatures);
            errors.push(...consistencyValidation.errors);
            warnings.push(...consistencyValidation.warnings);
        }

        // Validate essential features
        if (data.plans) {
            const essentialErrors = validateEssentialFeatures(data.plans);
            errors.push(...essentialErrors);
        }

    } catch (error) {
        errors.push(`Validation failed with error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return {
        isValid: errors.length === 0,
        errors,
        warnings
    };
}

/**
 * Validates the plans array structure and individual plan data
 */
export function validatePlansArray(plans: PricingPlan[]): PricingValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!plans) {
        errors.push('Plans array is null or undefined');
        return { isValid: false, errors, warnings };
    }

    if (!Array.isArray(plans)) {
        errors.push('Plans is not an array');
        return { isValid: false, errors, warnings };
    }

    if (plans.length === 0) {
        errors.push('Plans array is empty');
        return { isValid: false, errors, warnings };
    }

    // Validate each individual plan
    plans.forEach((plan, index) => {
        const planValidation = validateIndividualPlan(plan, index);
        errors.push(...planValidation.errors);
        warnings.push(...planValidation.warnings);
    });

    // Validate plan relationships and consistency
    const relationshipValidation = validatePlanRelationships(plans);
    errors.push(...relationshipValidation.errors);
    warnings.push(...relationshipValidation.warnings);

    return { isValid: errors.length === 0, errors, warnings };
}

/**
 * Validates an individual plan's data structure and values
 */
export function validateIndividualPlan(plan: PricingPlan, index: number): PricingValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const planIdentifier = plan?.name || `Plan at index ${index}`;

    if (!plan) {
        errors.push(`${planIdentifier}: Plan is null or undefined`);
        return { isValid: false, errors, warnings };
    }

    // Required string fields
    const requiredStringFields: (keyof PricingPlan)[] = ['id', 'name', 'description', 'tagline'];
    requiredStringFields.forEach(field => {
        if (!plan[field] || typeof plan[field] !== 'string' || (plan[field] as string).trim() === '') {
            errors.push(`${planIdentifier}: Missing or invalid ${field}`);
        }
    });

    // Required number fields (can be null for custom pricing)
    if (plan.monthlyPrice !== null && (typeof plan.monthlyPrice !== 'number' || plan.monthlyPrice < 0)) {
        errors.push(`${planIdentifier}: Invalid monthlyPrice - must be a positive number or null`);
    }

    if (plan.yearlyPrice !== null && (typeof plan.yearlyPrice !== 'number' || plan.yearlyPrice < 0)) {
        errors.push(`${planIdentifier}: Invalid yearlyPrice - must be a positive number or null`);
    }

    // Validate tier
    if (typeof plan.tier !== 'number' || plan.tier < 1 || plan.tier > 10) {
        errors.push(`${planIdentifier}: Invalid tier - must be a number between 1 and 10`);
    }

    // Validate gym limit
    if (typeof plan.gymLimit !== 'number' || plan.gymLimit < 1) {
        errors.push(`${planIdentifier}: Invalid gymLimit - must be a positive number`);
    }

    // Validate trial days
    if (typeof plan.trialDays !== 'number' || plan.trialDays < 0) {
        errors.push(`${planIdentifier}: Invalid trialDays - must be a non-negative number`);
    }

    // Required boolean fields
    const requiredBooleanFields: (keyof PricingPlan)[] = ['popular', 'recommended', 'isCustom'];
    requiredBooleanFields.forEach(field => {
        if (typeof plan[field] !== 'boolean') {
            errors.push(`${planIdentifier}: Missing or invalid ${field} - must be boolean`);
        }
    });

    // Validate features array
    if (!plan.features || !Array.isArray(plan.features)) {
        errors.push(`${planIdentifier}: Missing or invalid features array`);
    } else {
        plan.features.forEach((category, categoryIndex) => {
            if (!category.category || typeof category.category !== 'string') {
                errors.push(`${planIdentifier}: Feature category ${categoryIndex} missing or invalid category name`);
            }
            if (!category.items || !Array.isArray(category.items)) {
                errors.push(`${planIdentifier}: Feature category "${category.category}" missing or invalid items array`);
            } else if (category.items.length === 0) {
                warnings.push(`${planIdentifier}: Feature category "${category.category}" has no items`);
            }
        });
    }

    // Validate limitations array
    if (!Array.isArray(plan.limitations)) {
        errors.push(`${planIdentifier}: Invalid limitations - must be an array`);
    }

    // Validate comparison features
    if (!plan.comparisonFeatures || typeof plan.comparisonFeatures !== 'object') {
        errors.push(`${planIdentifier}: Missing or invalid comparisonFeatures object`);
    } else {
        // Check for null/undefined values in comparison features
        Object.entries(plan.comparisonFeatures).forEach(([featureName, value]) => {
            if (value === null || value === undefined) {
                warnings.push(`${planIdentifier}: Comparison feature "${featureName}" has null/undefined value`);
            }
        });
    }

    // Validate pricing consistency
    if (plan.monthlyPrice !== null && plan.yearlyPrice !== null) {
        const expectedYearlyPrice = plan.monthlyPrice * 12;
        const actualYearlyPrice = plan.yearlyPrice * 12;
        const discountPercentage = ((expectedYearlyPrice - actualYearlyPrice) / expectedYearlyPrice) * 100;

        if (discountPercentage < 0) {
            warnings.push(`${planIdentifier}: Yearly pricing is more expensive than monthly (${discountPercentage.toFixed(1)}% increase)`);
        } else if (discountPercentage > 50) {
            warnings.push(`${planIdentifier}: Yearly discount seems unusually high (${discountPercentage.toFixed(1)}%)`);
        }
    }

    // Validate custom plan logic
    if (plan.isCustom && (plan.monthlyPrice !== null || plan.yearlyPrice !== null)) {
        warnings.push(`${planIdentifier}: Custom plan should typically have null pricing`);
    }

    if (!plan.isCustom && plan.monthlyPrice === null && plan.yearlyPrice === null) {
        warnings.push(`${planIdentifier}: Non-custom plan has no pricing information`);
    }

    return { isValid: errors.length === 0, errors, warnings };
}

/**
 * Validates relationships and consistency between plans
 */
export function validatePlanRelationships(plans: PricingPlan[]): PricingValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check for duplicate IDs
    const ids = plans.map(plan => plan.id);
    const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
    if (duplicateIds.length > 0) {
        errors.push(`Duplicate plan IDs found: ${duplicateIds.join(', ')}`);
    }

    // Check for duplicate names
    const names = plans.map(plan => plan.name);
    const duplicateNames = names.filter((name, index) => names.indexOf(name) !== index);
    if (duplicateNames.length > 0) {
        errors.push(`Duplicate plan names found: ${duplicateNames.join(', ')}`);
    }

    // Validate tier progression
    const sortedPlans = [...plans].sort((a, b) => a.tier - b.tier);
    for (let i = 1; i < sortedPlans.length; i++) {
        const currentPlan = sortedPlans[i]!;
        const previousPlan = sortedPlans[i - 1]!;

        // Check pricing progression (if both have pricing)
        if (currentPlan.monthlyPrice !== null && previousPlan.monthlyPrice !== null) {
            if (currentPlan.monthlyPrice <= previousPlan.monthlyPrice) {
                warnings.push(`Plan "${currentPlan.name}" (tier ${currentPlan.tier}) has lower or equal pricing than "${previousPlan.name}" (tier ${previousPlan.tier})`);
            }
        }

        // Check gym limit progression
        if (currentPlan.gymLimit < previousPlan.gymLimit && currentPlan.gymLimit !== 999) {
            warnings.push(`Plan "${currentPlan.name}" (tier ${currentPlan.tier}) has lower gym limit than "${previousPlan.name}" (tier ${previousPlan.tier})`);
        }
    }

    // Check for popular plan logic
    const popularPlans = plans.filter(plan => plan.popular);
    if (popularPlans.length === 0) {
        warnings.push('No plan is marked as popular');
    } else if (popularPlans.length > 1) {
        warnings.push(`Multiple plans marked as popular: ${popularPlans.map(p => p.name).join(', ')}`);
    }

    // Check for recommended plan logic
    const recommendedPlans = plans.filter(plan => plan.recommended);
    if (recommendedPlans.length > 1) {
        warnings.push(`Multiple plans marked as recommended: ${recommendedPlans.map(p => p.name).join(', ')}`);
    }

    return { isValid: errors.length === 0, errors, warnings };
}

/**
 * Validates comparison features array and its relationship to plans
 */
export function validateComparisonFeatures(
    comparisonFeatures: ComparisonFeature[],
    plans: PricingPlan[]
): PricingValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!comparisonFeatures) {
        errors.push('Comparison features array is null or undefined');
        return { isValid: false, errors, warnings };
    }

    if (!Array.isArray(comparisonFeatures)) {
        errors.push('Comparison features is not an array');
        return { isValid: false, errors, warnings };
    }

    if (comparisonFeatures.length === 0) {
        warnings.push('Comparison features array is empty');
    }

    // Validate each comparison feature
    comparisonFeatures.forEach((feature, index) => {
        if (!feature.feature || typeof feature.feature !== 'string') {
            errors.push(`Comparison feature at index ${index}: Missing or invalid feature name`);
        }

        if (!feature.values || !Array.isArray(feature.values)) {
            errors.push(`Comparison feature "${feature.feature}": Missing or invalid values array`);
        } else {
            // Check if values count matches plans count
            if (plans && feature.values.length !== plans.length) {
                errors.push(`Comparison feature "${feature.feature}": Values count (${feature.values.length}) doesn't match plans count (${plans.length})`);
            }

            // Check for null/undefined values
            feature.values.forEach((value, valueIndex) => {
                if (value === null || value === undefined) {
                    warnings.push(`Comparison feature "${feature.feature}": Value at index ${valueIndex} is null/undefined`);
                }
            });
        }
    });

    return { isValid: errors.length === 0, errors, warnings };
}

/**
 * Validates FAQ items array
 */
export function validateFAQItems(faqItems: any[]): PricingValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!faqItems) {
        errors.push('FAQ items array is null or undefined');
        return { isValid: false, errors, warnings };
    }

    if (!Array.isArray(faqItems)) {
        errors.push('FAQ items is not an array');
        return { isValid: false, errors, warnings };
    }

    if (faqItems.length === 0) {
        warnings.push('FAQ items array is empty');
    }

    // Validate each FAQ item
    faqItems.forEach((item, index) => {
        if (!item.question || typeof item.question !== 'string' || item.question.trim() === '') {
            errors.push(`FAQ item at index ${index}: Missing or invalid question`);
        }

        if (!item.answer || typeof item.answer !== 'string' || item.answer.trim() === '') {
            errors.push(`FAQ item at index ${index}: Missing or invalid answer`);
        }

        // Check for duplicate questions
        const duplicateIndex = faqItems.findIndex((otherItem, otherIndex) =>
            otherIndex !== index && otherItem.question === item.question
        );
        if (duplicateIndex !== -1) {
            warnings.push(`FAQ item at index ${index}: Duplicate question found at index ${duplicateIndex}`);
        }
    });

    return { isValid: errors.length === 0, errors, warnings };
}

/**
 * Handles missing or invalid pricing data gracefully
 * Returns repaired data with fallback values and logs issues
 */
export function handleInvalidPricingData(data: PricingData): PricingData {
    const validation = validatePricingData(data);

    if (validation.isValid) {
        return data;
    }

    console.warn('Invalid pricing data detected, applying repairs:', {
        errors: validation.errors,
        warnings: validation.warnings
    });

    const repairedData: PricingData = {
        plans: [],
        comparisonFeatures: [],
        faqItems: []
    };

    try {
        // Repair plans data
        if (data.plans && Array.isArray(data.plans)) {
            repairedData.plans = repairFeatureData(data.plans.filter(plan => plan && typeof plan === 'object'));
        }

        // Repair comparison features
        if (data.comparisonFeatures && Array.isArray(data.comparisonFeatures)) {
            repairedData.comparisonFeatures = data.comparisonFeatures.filter(
                feature => feature && feature.feature && Array.isArray(feature.values)
            );
        }

        // Repair FAQ items
        if (data.faqItems && Array.isArray(data.faqItems)) {
            repairedData.faqItems = data.faqItems.filter(
                item => item && item.question && item.answer
            );
        }

        // If we still don't have valid data, provide minimal fallback
        if (repairedData.plans.length === 0) {
            repairedData.plans = createFallbackPlans();
        }

        if (repairedData.comparisonFeatures.length === 0) {
            repairedData.comparisonFeatures = createFallbackComparisonFeatures(repairedData.plans);
        }

        if (repairedData.faqItems.length === 0) {
            repairedData.faqItems = createFallbackFAQItems();
        }

    } catch (error) {
        console.error('Failed to repair pricing data:', error);
        return createMinimalFallbackData();
    }

    return repairedData;
}

/**
 * Creates minimal fallback plans when data is completely invalid
 */
function createFallbackPlans(): PricingPlan[] {
    return [
        {
            id: 'basic-fallback',
            name: 'Basic Plan',
            tagline: 'Essential features for your gym',
            description: 'Basic plan with essential features',
            monthlyPrice: 99,
            yearlyPrice: 89,
            tier: 1,
            gymLimit: 1,
            trialDays: 14,
            popular: false,
            recommended: true,
            isCustom: false,
            icon: 'Zap',
            gradient: 'from-blue-600 to-purple-600',
            borderColor: 'border-blue-500',
            buttonStyle: 'bg-blue-600 hover:bg-blue-700 text-white',
            features: [
                {
                    category: 'Essential Features',
                    items: [
                        'Member management',
                        'Payment processing',
                        'Basic reporting'
                    ]
                }
            ],
            limitations: ['Single location only'],
            comparisonFeatures: {
                'Member Management': true,
                'Payment Processing': true,
                'Basic Analytics': true,
                'Advanced Analytics': false,
                'Support': 'Email'
            }
        }
    ];
}

/**
 * Creates fallback comparison features
 */
function createFallbackComparisonFeatures(plans: PricingPlan[]): ComparisonFeature[] {
    return [
        {
            feature: 'Member Management',
            values: plans.map(() => true)
        },
        {
            feature: 'Payment Processing',
            values: plans.map(() => true)
        },
        {
            feature: 'Support',
            values: plans.map(() => 'Email')
        }
    ];
}

/**
 * Creates fallback FAQ items
 */
function createFallbackFAQItems(): any[] {
    return [
        {
            question: 'Can I change plans anytime?',
            answer: 'Yes, you can upgrade or downgrade your plan at any time.'
        },
        {
            question: 'Is there a free trial?',
            answer: 'Yes, we offer a free trial period for all plans.'
        }
    ];
}

/**
 * Creates minimal fallback data when everything fails
 */
function createMinimalFallbackData(): PricingData {
    const fallbackPlans = createFallbackPlans();
    return {
        plans: fallbackPlans,
        comparisonFeatures: createFallbackComparisonFeatures(fallbackPlans),
        faqItems: createFallbackFAQItems()
    };
}

/**
 * Validates pricing data and logs results in development
 * Returns the original data if valid, or repaired data if invalid
 */
export function validateAndRepairPricingData(data: PricingData): PricingData {
    const validation = validatePricingData(data);

    if (process.env.NODE_ENV === 'development') {
        if (!validation.isValid) {
            console.error('Pricing data validation failed:', validation.errors);
        }
        if (validation.warnings.length > 0) {
            console.warn('Pricing data validation warnings:', validation.warnings);
        }
    }

    if (validation.isValid) {
        return data;
    }

    return handleInvalidPricingData(data);
}
