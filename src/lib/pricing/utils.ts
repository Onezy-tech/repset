/**
 * Utility functions for pricing data manipulation and calculations
 */

import { BillingCycle, ComparisonFeature, PricingPlan } from "./types";

/**
 * Calculate the effective price for a plan based on billing cycle
 */
export function calculatePrice(plan: PricingPlan, billingCycle: BillingCycle): number | null {
    if (plan.isCustom) {
        return null;
    }

    return billingCycle === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;
}

/**
 * Calculate yearly savings for a plan
 */
export function calculateYearlySavings(plan: PricingPlan): number {
    if (plan.isCustom || !plan.monthlyPrice || !plan.yearlyPrice) {
        return 0;
    }

    const yearlyTotal = plan.monthlyPrice * 12;
    const actualYearlyPrice = plan.yearlyPrice * 12;
    return yearlyTotal - actualYearlyPrice;
}

/**
 * Calculate savings percentage for yearly billing
 */
export function calculateSavingsPercentage(plan: PricingPlan): number {
    if (plan.isCustom || !plan.monthlyPrice || !plan.yearlyPrice) {
        return 0;
    }

    const yearlyTotal = plan.monthlyPrice * 12;
    const actualYearlyPrice = plan.yearlyPrice * 12;
    return Math.round(((yearlyTotal - actualYearlyPrice) / yearlyTotal) * 100);
}

/**
 * Format price for display
 */
export function formatPrice(price: number | null, currency: string = "₹"): string {
    if (price === null) {
        return "Custom";
    }

    return `${currency}${price.toLocaleString()}`;
}

/**
 * Get the most popular plan
 */
export function getPopularPlan(plans: PricingPlan[]): PricingPlan | null {
    return plans.find(plan => plan.popular) || null;
}

/**
 * Get the recommended plan
 */
export function getRecommendedPlan(plans: PricingPlan[]): PricingPlan | null {
    return plans.find(plan => plan.recommended) || null;
}

/**
 * Sort plans by tier
 */
export function sortPlansByTier(plans: PricingPlan[]): PricingPlan[] {
    return [...plans].sort((a, b) => a.tier - b.tier);
}

/**
 * Filter plans by criteria
 */
export function filterPlans(
    plans: PricingPlan[],
    criteria: {
        maxPrice?: number;
        minGymLimit?: number;
        hasFeature?: string;
        excludeCustom?: boolean;
    }
): PricingPlan[] {
    return plans.filter(plan => {
        // Price filter
        if (criteria.maxPrice && plan.monthlyPrice && plan.monthlyPrice > criteria.maxPrice) {
            return false;
        }

        // Gym limit filter
        if (criteria.minGymLimit && plan.gymLimit < criteria.minGymLimit) {
            return false;
        }

        // Feature filter
        if (criteria.hasFeature) {
            const hasFeature = plan.features.some(category =>
                category.items.some(item =>
                    item.toLowerCase().includes(criteria.hasFeature!.toLowerCase())
                )
            );
            if (!hasFeature) {
                return false;
            }
        }

        // Exclude custom plans
        if (criteria.excludeCustom && plan.isCustom) {
            return false;
        }

        return true;
    });
}

/**
 * Get all unique feature categories across plans
 */
export function getAllFeatureCategories(plans: PricingPlan[]): string[] {
    const categories = new Set<string>();
    plans.forEach(plan => {
        plan.features.forEach(category => {
            categories.add(category.category);
        });
    });
    return Array.from(categories);
}

/**
 * Get all features for a specific category across all plans
 */
export function getFeaturesForCategory(plans: PricingPlan[], categoryName: string): string[] {
    const features = new Set<string>();
    plans.forEach(plan => {
        const category = plan.features.find(cat => cat.category === categoryName);
        if (category) {
            category.items.forEach(item => features.add(item));
        }
    });
    return Array.from(features);
}

/**
 * Check if a plan has a specific feature
 */
export function planHasFeature(plan: PricingPlan, featureName: string): boolean {
    return plan.features.some(category =>
        category.items.some(item =>
            item.toLowerCase().includes(featureName.toLowerCase())
        )
    );
}

/**
 * Get comparison value for a plan and feature
 */
export function getComparisonValue(
    plan: PricingPlan,
    featureName: string
): boolean | string | number {
    return plan.comparisonFeatures[featureName] ?? false;
}

/**
 * Create comparison table data from plans
 */
export function createComparisonTableData(plans: PricingPlan[]): ComparisonFeature[] {
    // Get all unique comparison features
    const allFeatures = new Set<string>();
    plans.forEach(plan => {
        Object.keys(plan.comparisonFeatures).forEach(feature => {
            allFeatures.add(feature);
        });
    });

    // Create comparison data
    return Array.from(allFeatures).map(feature => ({
        feature,
        values: plans.map(plan => plan.comparisonFeatures[feature] ?? false)
    }));
}

/**
 * Get plan by ID
 */
export function getPlanById(plans: PricingPlan[], id: string): PricingPlan | null {
    return plans.find(plan => plan.id === id) || null;
}

/**
 * Get plans by tier range
 */
export function getPlansByTierRange(
    plans: PricingPlan[],
    minTier: number,
    maxTier: number
): PricingPlan[] {
    return plans.filter(plan => plan.tier >= minTier && plan.tier <= maxTier);
}

/**
 * Calculate plan upgrade path
 */
export function getUpgradePath(plans: PricingPlan[], currentPlanId: string): PricingPlan[] {
    const currentPlan = getPlanById(plans, currentPlanId);
    if (!currentPlan) {
        return [];
    }

    return plans
        .filter(plan => plan.tier > currentPlan.tier)
        .sort((a, b) => a.tier - b.tier);
}

/**
 * Calculate plan downgrade path
 */
export function getDowngradePath(plans: PricingPlan[], currentPlanId: string): PricingPlan[] {
    const currentPlan = getPlanById(plans, currentPlanId);
    if (!currentPlan) {
        return [];
    }

    return plans
        .filter(plan => plan.tier < currentPlan.tier)
        .sort((a, b) => b.tier - a.tier);
}

/**
 * Format gym limit for display
 */
export function formatGymLimit(gymLimit: number): string {
    if (gymLimit >= 999) {
        return "Unlimited";
    }
    return gymLimit.toString();
}

/**
 * Format trial days for display
 */
export function formatTrialDays(trialDays: number): string {
    if (trialDays === 0) {
        return "Custom Demo";
    }
    return `${trialDays} day${trialDays !== 1 ? 's' : ''} free trial`;
}
