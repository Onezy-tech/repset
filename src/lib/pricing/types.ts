/**
 * Centralized pricing data types and interfaces
 * This file defines the TypeScript interfaces for plan data and feature mapping
 */


export interface PricingPlan {
    id: string;
    name: string;
    tagline: string;
    description: string;
    monthlyPrice: number | null; // null for custom pricing
    yearlyPrice: number | null; // null for custom pricing
    tier: number;
    gymLimit: number; // 999 represents unlimited
    trialDays: number;
    popular: boolean;
    recommended: boolean;
    isCustom: boolean; // true for enterprise/custom plans
    features: PlanFeatureCategory[];
    limitations: string[];
    icon: string; // Icon name for lucide-react
    gradient: string;
    borderColor: string;
    buttonStyle: string;
    comparisonFeatures: Record<string, boolean | string | number>;
}

export interface PlanFeatureCategory {
    category: string;
    items: string[];
}

export interface ComparisonFeature {
    feature: string;
    values: (string | boolean | number)[];
}

export interface PricingData {
    plans: PricingPlan[];
    comparisonFeatures: ComparisonFeature[];
    faqItems: FAQItem[];
}

export interface FAQItem {
    question: string;
    answer: string;
}

export type BillingCycle = "monthly" | "yearly";

export interface PricingPageProps {
    showComparison?: boolean;
    defaultBillingCycle?: BillingCycle;
}

// Feature mapping for consistency between plan cards and comparison table
export interface FeatureMapping {
    planFeatureName: string;
    comparisonFeatureName: string;
    category: string;
}

// Validation schema for pricing data
export interface PricingValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
}
