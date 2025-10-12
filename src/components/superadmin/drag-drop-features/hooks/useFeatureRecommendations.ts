import {
    FeatureDefinition,
    FeatureRecommendation,
    PlatformPlan,
    PlatformPlanFeature,
    RecommendationCriteria,
    RecommendationReason,
} from '@/types/dragDrop';
import { useCallback, useMemo } from 'react';

export interface UseFeatureRecommendationsProps {
    features: FeatureDefinition[];
    plans: PlatformPlan[];
    planFeatures: Record<string, PlatformPlanFeature[]>;
}

export interface UseFeatureRecommendationsReturn {
    getRecommendationsForPlan: (criteria: RecommendationCriteria) => FeatureRecommendation[];
    getRecommendationScore: (featureId: string, planId: string) => number;
    getRecommendationReasons: (featureId: string, planId: string) => RecommendationReason[];
    getBulkRecommendations: (planIds: string[], maxPerPlan?: number) => Record<string, FeatureRecommendation[]>;
    getPopularFeatures: (limit?: number) => FeatureDefinition[];
    getUnderutilizedFeatures: (limit?: number) => FeatureDefinition[];
    getCategoryRecommendations: (planId: string, category: string) => FeatureRecommendation[];
}

// Weights for different recommendation factors
const RECOMMENDATION_WEIGHTS = {
    TIER_MATCH: 0.3,
    CATEGORY_SIMILARITY: 0.25,
    USAGE_PATTERN: 0.2,
    DEPENDENCY: 0.15,
    BUSINESS_RULE: 0.1,
};

// Category relationships for similarity scoring
const CATEGORY_RELATIONSHIPS: Record<string, Record<string, number>> = {
    core: {
        core: 1.0,
        staff: 0.7,
        analytics: 0.5,
        communication: 0.6,
        advanced: 0.4,
        support: 0.8,
    },
    analytics: {
        analytics: 1.0,
        core: 0.5,
        staff: 0.8,
        communication: 0.4,
        advanced: 0.9,
        support: 0.3,
    },
    staff: {
        staff: 1.0,
        core: 0.7,
        analytics: 0.8,
        communication: 0.6,
        advanced: 0.5,
        support: 0.4,
    },
    communication: {
        communication: 1.0,
        core: 0.6,
        staff: 0.6,
        analytics: 0.4,
        advanced: 0.7,
        support: 0.9,
    },
    advanced: {
        advanced: 1.0,
        analytics: 0.9,
        core: 0.4,
        staff: 0.5,
        communication: 0.7,
        support: 0.3,
    },
    support: {
        support: 1.0,
        communication: 0.9,
        core: 0.8,
        staff: 0.4,
        analytics: 0.3,
        advanced: 0.3,
    },
};

export function useFeatureRecommendations({
    features,
    plans,
    planFeatures,
}: UseFeatureRecommendationsProps): UseFeatureRecommendationsReturn {

    // Calculate feature usage statistics
    const featureUsageStats = useMemo(() => {
        const stats: Record<string, {
            assignmentCount: number;
            planTiers: number[];
            categories: string[];
            avgTier: number;
        }> = {};

        features.forEach(feature => {
            const assignments = Object.values(planFeatures).flat()
                .filter(pf => pf.featureId === feature.id);

            const assignedPlans = assignments.map(pf =>
                plans.find(p => p.id === pf.planId)
            ).filter(Boolean) as PlatformPlan[];

            const planTiers = assignedPlans.map(p => p.tier);
            const avgTier = planTiers.length > 0
                ? planTiers.reduce((sum, tier) => sum + tier, 0) / planTiers.length
                : 0;

            stats[feature.id] = {
                assignmentCount: assignments.length,
                planTiers,
                categories: [feature.category],
                avgTier,
            };
        });

        return stats;
    }, [features, plans, planFeatures]);

    // Get tier compatibility score
    const getTierCompatibilityScore = useCallback((feature: FeatureDefinition, plan: PlatformPlan): number => {
        if (feature.requiredPlanTier > plan.tier) {
            return 0; // Incompatible
        }

        // Perfect match gets highest score
        if (feature.requiredPlanTier === plan.tier) {
            return 1.0;
        }

        // Lower tier requirements get decreasing scores
        const tierDifference = plan.tier - feature.requiredPlanTier;
        return Math.max(0.1, 1.0 - (tierDifference * 0.2));
    }, []);

    // Get category similarity score
    const getCategorySimilarityScore = useCallback((
        feature: FeatureDefinition,
        planId: string
    ): number => {
        const planFeatureList = planFeatures[planId] || [];
        if (planFeatureList.length === 0) return 0.5; // Neutral score for empty plans

        const planCategories = planFeatureList.map(pf => {
            const f = features.find(feat => feat.id === pf.featureId);
            return f?.category;
        }).filter(Boolean) as string[];

        const categoryScores = planCategories.map(planCategory => {
            const relationship = CATEGORY_RELATIONSHIPS[planCategory];
            return relationship?.[feature.category] || 0.1;
        });

        return categoryScores.length > 0
            ? categoryScores.reduce((sum, score) => sum + score, 0) / categoryScores.length
            : 0.5;
    }, [features, planFeatures]);

    // Get usage pattern score
    const getUsagePatternScore = useCallback((feature: FeatureDefinition, plan: PlatformPlan): number => {
        const stats = featureUsageStats[feature.id];
        if (!stats) return 0.3; // Default score for new features

        // Features commonly used in similar tier plans get higher scores
        const tierMatches = stats.planTiers.filter(tier => Math.abs(tier - plan.tier) <= 1).length;
        const tierScore = stats.planTiers.length > 0
            ? tierMatches / stats.planTiers.length
            : 0.3;

        // Popular features get bonus points
        const popularityScore = Math.min(1.0, stats.assignmentCount / plans.length);

        return (tierScore * 0.7) + (popularityScore * 0.3);
    }, [featureUsageStats, plans.length]);

    // Get dependency score
    const getDependencyScore = useCallback((feature: FeatureDefinition, planId: string): number => {
        // This is a simplified dependency check
        // In a real implementation, you'd have actual dependency data

        const planFeatureList = planFeatures[planId] || [];
        const assignedFeatureIds = planFeatureList.map(pf => pf.featureId);

        // Core features get higher scores if plan has few features
        if (feature.isCore && planFeatureList.length < 5) {
            return 0.9;
        }

        // Advanced features get higher scores if plan has many core features
        if (feature.category === 'advanced') {
            const coreFeatureCount = assignedFeatureIds.filter(id => {
                const f = features.find(feat => feat.id === id);
                return f?.isCore;
            }).length;

            return coreFeatureCount > 3 ? 0.8 : 0.2;
        }

        return 0.5; // Neutral score
    }, [features, planFeatures]);

    // Get business rule score
    const getBusinessRuleScore = useCallback((feature: FeatureDefinition, plan: PlatformPlan): number => {
        // Business rules for feature recommendations

        // Core features should be in all plans
        if (feature.isCore) {
            return 0.9;
        }

        // Analytics features are more valuable for higher tier plans
        if (feature.category === 'analytics' && plan.tier >= 3) {
            return 0.8;
        }

        // Support features are valuable for all tiers
        if (feature.category === 'support') {
            return 0.7;
        }

        // Advanced features only for high tier plans
        if (feature.category === 'advanced' && plan.tier < 3) {
            return 0.1;
        }

        return 0.5; // Default score
    }, []);

    // Calculate overall recommendation score
    const getRecommendationScore = useCallback((featureId: string, planId: string): number => {
        const feature = features.find(f => f.id === featureId);
        const plan = plans.find(p => p.id === planId);

        if (!feature || !plan) return 0;

        // Check if already assigned
        const planFeatureList = planFeatures[planId] || [];
        const isAlreadyAssigned = planFeatureList.some(pf => pf.featureId === featureId);
        if (isAlreadyAssigned) return 0;

        const tierScore = getTierCompatibilityScore(feature, plan);
        const categoryScore = getCategorySimilarityScore(feature, planId);
        const usageScore = getUsagePatternScore(feature, plan);
        const dependencyScore = getDependencyScore(feature, planId);
        const businessScore = getBusinessRuleScore(feature, plan);

        const totalScore =
            (tierScore * RECOMMENDATION_WEIGHTS.TIER_MATCH) +
            (categoryScore * RECOMMENDATION_WEIGHTS.CATEGORY_SIMILARITY) +
            (usageScore * RECOMMENDATION_WEIGHTS.USAGE_PATTERN) +
            (dependencyScore * RECOMMENDATION_WEIGHTS.DEPENDENCY) +
            (businessScore * RECOMMENDATION_WEIGHTS.BUSINESS_RULE);

        return Math.min(1.0, Math.max(0, totalScore));
    }, [
        features,
        plans,
        planFeatures,
        getTierCompatibilityScore,
        getCategorySimilarityScore,
        getUsagePatternScore,
        getDependencyScore,
        getBusinessRuleScore,
    ]);

    // Get recommendation reasons
    const getRecommendationReasons = useCallback((featureId: string, planId: string): RecommendationReason[] => {
        const feature = features.find(f => f.id === featureId);
        const plan = plans.find(p => p.id === planId);

        if (!feature || !plan) return [];

        const reasons: RecommendationReason[] = [];

        // Tier compatibility
        const tierScore = getTierCompatibilityScore(feature, plan);
        if (tierScore > 0.7) {
            reasons.push({
                type: 'tier_match',
                description: `Perfect tier match - feature requires tier ${feature.requiredPlanTier}, plan is tier ${plan.tier}`,
                weight: RECOMMENDATION_WEIGHTS.TIER_MATCH,
                confidence: tierScore,
            });
        }

        // Category similarity
        const categoryScore = getCategorySimilarityScore(feature, planId);
        if (categoryScore > 0.6) {
            reasons.push({
                type: 'category_similarity',
                description: `Complements existing ${feature.category} features in this plan`,
                weight: RECOMMENDATION_WEIGHTS.CATEGORY_SIMILARITY,
                confidence: categoryScore,
            });
        }

        // Usage patterns
        const usageScore = getUsagePatternScore(feature, plan);
        if (usageScore > 0.6) {
            reasons.push({
                type: 'usage_pattern',
                description: 'Commonly used in similar tier plans',
                weight: RECOMMENDATION_WEIGHTS.USAGE_PATTERN,
                confidence: usageScore,
            });
        }

        // Business rules
        if (feature.isCore) {
            reasons.push({
                type: 'business_rule',
                description: 'Core feature recommended for all plans',
                weight: RECOMMENDATION_WEIGHTS.BUSINESS_RULE,
                confidence: 0.9,
            });
        }

        return reasons.sort((a, b) => (b.confidence * b.weight) - (a.confidence * a.weight));
    }, [
        features,
        plans,
        getTierCompatibilityScore,
        getCategorySimilarityScore,
        getUsagePatternScore,
    ]);

    // Get recommendations for a specific plan
    const getRecommendationsForPlan = useCallback((criteria: RecommendationCriteria): FeatureRecommendation[] => {
        const plan = plans.find(p => p.id === criteria.planId);
        if (!plan) return [];

        let candidateFeatures = features;

        // Apply filters
        if (criteria.categories && criteria.categories.length > 0) {
            candidateFeatures = candidateFeatures.filter(f =>
                criteria.categories!.includes(f.category)
            );
        }

        if (criteria.excludeFeatures && criteria.excludeFeatures.length > 0) {
            candidateFeatures = candidateFeatures.filter(f =>
                !criteria.excludeFeatures!.includes(f.id)
            );
        }

        // Filter out already assigned features unless explicitly included
        if (!criteria.includeAssigned) {
            const assignedFeatureIds = (planFeatures[criteria.planId] || []).map(pf => pf.featureId);
            candidateFeatures = candidateFeatures.filter(f =>
                !assignedFeatureIds.includes(f.id)
            );
        }

        // Calculate scores and create recommendations
        const recommendations: FeatureRecommendation[] = candidateFeatures
            .map(feature => {
                const score = getRecommendationScore(feature.id, criteria.planId);
                const reasons = getRecommendationReasons(feature.id, criteria.planId);

                return {
                    featureId: feature.id,
                    feature,
                    score,
                    reasons,
                    planId: criteria.planId,
                    plan,
                };
            })
            .filter(rec => rec.score >= criteria.minScore)
            .sort((a, b) => b.score - a.score)
            .slice(0, criteria.maxRecommendations);

        return recommendations;
    }, [features, plans, planFeatures, getRecommendationScore, getRecommendationReasons]);

    // Get bulk recommendations for multiple plans
    const getBulkRecommendations = useCallback((
        planIds: string[],
        maxPerPlan: number = 5
    ): Record<string, FeatureRecommendation[]> => {
        const result: Record<string, FeatureRecommendation[]> = {};

        planIds.forEach(planId => {
            const criteria: RecommendationCriteria = {
                planId,
                includeAssigned: false,
                maxRecommendations: maxPerPlan,
                minScore: 0.3,
            };
            result[planId] = getRecommendationsForPlan(criteria);
        });

        return result;
    }, [getRecommendationsForPlan]);

    // Get popular features across all plans
    const getPopularFeatures = useCallback((limit: number = 10): FeatureDefinition[] => {
        return features
            .map(feature => ({
                feature,
                assignmentCount: featureUsageStats[feature.id]?.assignmentCount || 0,
            }))
            .sort((a, b) => b.assignmentCount - a.assignmentCount)
            .slice(0, limit)
            .map(item => item.feature);
    }, [features, featureUsageStats]);

    // Get underutilized features
    const getUnderutilizedFeatures = useCallback((limit: number = 10): FeatureDefinition[] => {
        return features
            .map(feature => ({
                feature,
                assignmentCount: featureUsageStats[feature.id]?.assignmentCount || 0,
                expectedUsage: feature.isCore ? plans.length * 0.8 : plans.length * 0.3,
            }))
            .filter(item => item.assignmentCount < item.expectedUsage)
            .sort((a, b) => (a.expectedUsage - a.assignmentCount) - (b.expectedUsage - b.assignmentCount))
            .slice(0, limit)
            .map(item => item.feature);
    }, [features, featureUsageStats, plans.length]);

    // Get category-specific recommendations
    const getCategoryRecommendations = useCallback((
        planId: string,
        category: string
    ): FeatureRecommendation[] => {
        const criteria: RecommendationCriteria = {
            planId,
            includeAssigned: false,
            maxRecommendations: 10,
            minScore: 0.2,
            categories: [category],
        };
        return getRecommendationsForPlan(criteria);
    }, [getRecommendationsForPlan]);

    return {
        getRecommendationsForPlan,
        getRecommendationScore,
        getRecommendationReasons,
        getBulkRecommendations,
        getPopularFeatures,
        getUnderutilizedFeatures,
        getCategoryRecommendations,
    };
}