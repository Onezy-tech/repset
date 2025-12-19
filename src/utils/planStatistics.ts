import { GymPlan } from "@/types/types";

export interface PlanStatistics {
    totalRevenue: number;
    activeSubscriptions: number;
    averageRevenue: number;
    topPerformingPlan: GymPlan | null;
    totalPlans: number;
}

/**
 * Calculate total revenue from all plans
 */
export function calculateTotalRevenue(plans: GymPlan[]): number {
    return plans.reduce((total, plan) => {
        // Assuming each plan has a totalRevenue field or we calculate it from activeSubscriptions * price
        const planRevenue = (plan as any).totalRevenue || (plan as any).activeSubscriptions * plan.price || 0;
        return total + planRevenue;
    }, 0);
}

/**
 * Calculate total active subscriptions across all plans
 */
export function calculateActiveSubscriptions(plans: GymPlan[]): number {
    return plans.reduce((total, plan) => {
        const activeSubscriptions = (plan as any).activeSubscriptions || 0;
        return total + activeSubscriptions;
    }, 0);
}

/**
 * Calculate average revenue per plan
 */
export function calculateAverageRevenue(plans: GymPlan[]): number {
    if (plans.length === 0) return 0;

    const totalRevenue = calculateTotalRevenue(plans);
    return totalRevenue / plans.length;
}

/**
 * Identify the top performing plan based on revenue
 */
export function getTopPerformingPlan(plans: GymPlan[]): GymPlan | null {
    if (plans.length === 0) return null;

    return plans.reduce((topPlan, currentPlan) => {
        const currentRevenue = (currentPlan as any).totalRevenue || (currentPlan as any).activeSubscriptions * currentPlan.price || 0;
        const topRevenue = (topPlan as any).totalRevenue || (topPlan as any).activeSubscriptions * topPlan.price || 0;

        return currentRevenue > topRevenue ? currentPlan : topPlan;
    });
}

/**
 * Calculate comprehensive plan statistics
 */
export function calculatePlanStatistics(plans: GymPlan[]): PlanStatistics {
    return {
        totalRevenue: calculateTotalRevenue(plans),
        activeSubscriptions: calculateActiveSubscriptions(plans),
        averageRevenue: calculateAverageRevenue(plans),
        topPerformingPlan: getTopPerformingPlan(plans),
        totalPlans: plans.length,
    };
}

/**
 * Format currency for display
 */
export function formatCurrency(amount: number, currency: string = 'INR'): string {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(amount);
}

/**
 * Format large numbers with appropriate suffixes (K, M, etc.)
 */
export function formatNumber(num: number): string {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}

/**
 * Format revenue with Indian numbering system (K for thousands, L for lakhs)
 * - Less than 1000: shows as is (₹500)
 * - 1000 to 99,999: shows in thousands with K (₹5K, ₹50K)
 * - 100,000 and above: shows in lakhs with L (₹1L, ₹5L)
 */
export function formatRevenue(amount: number): string {
    if (amount >= 100000) {
        // Format in lakhs (L) - only for amounts >= 1 lakh
        return `₹${(amount / 100000).toFixed(1)}L`;
    }
    if (amount >= 1000) {
        // Format in thousands (K)
        return `₹${(amount / 1000).toFixed(1)}K`;
    }
    // For amounts less than 1000, show as is
    return `₹${amount}`;
}
