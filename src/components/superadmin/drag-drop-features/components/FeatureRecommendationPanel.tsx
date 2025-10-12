'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import {
    FeatureDefinition,
    FeatureRecommendation,
    PlatformPlan,
    RecommendationCriteria,
} from '@/types/dragDrop';
import {
    Brain,
    ChevronRight,
    Lightbulb,
    Plus,
    RefreshCw,
    Target
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

export interface FeatureRecommendationPanelProps {
    plans: PlatformPlan[];
    features: FeatureDefinition[];
    planFeatures: Record<string, any[]>;
    selectedPlanId?: string;
    onPlanSelect: (planId: string) => void;
    onFeatureAssign: (featureId: string, planId: string) => void;
    onRecommendationRefresh: (criteria: RecommendationCriteria) => void;
    className?: string;
}

export function FeatureRecommendationPanel({
    plans,
    features,
    planFeatures,
    selectedPlanId,
    onPlanSelect,
    onFeatureAssign,
    onRecommendationRefresh,
    className,
}: FeatureRecommendationPanelProps) {
    const [criteria, setCriteria] = useState<RecommendationCriteria>({
        planId: selectedPlanId || '',
        includeAssigned: false,
        maxRecommendations: 10,
        minScore: 0.5,
        categories: [],
        excludeFeatures: [],
    });

    const [isRefreshing, setIsRefreshing] = useState(false);

    // Update criteria when selected plan changes
    useMemo(() => {
        if (selectedPlanId && selectedPlanId !== criteria.planId) {
            setCriteria(prev => ({ ...prev, planId: selectedPlanId }));
        }
    }, [selectedPlanId, criteria.planId]);

    // Get selected plan
    const selectedPlan = useMemo(() => {
        return plans.find(p => p.id === criteria.planId);
    }, [plans, criteria.planId]);

    // Generate recommendations based on criteria
    const recommendations = useMemo((): FeatureRecommendation[] => {
        if (!selectedPlan) return [];

        const assignedFeatureIds = new Set(
            (planFeatures[selectedPlan.id] || []).map((pf: any) => pf.featureId)
        );

        const availableFeatures = features.filter(feature => {
            // Skip if already assigned and not including assigned
            if (!criteria.includeAssigned && assignedFeatureIds.has(feature.id)) {
                return false;
            }

            // Skip if in exclude list
            if (criteria.excludeFeatures && criteria.excludeFeatures.includes(feature.id)) {
                return false;
            }

            // Filter by categories if specified
            if (criteria.categories && criteria.categories.length > 0 && !criteria.categories.includes(feature.category)) {
                return false;
            }

            return true;
        });

        // Calculate recommendations with scores
        const recs = availableFeatures.map(feature => {
            const recommendation = calculateRecommendationScore(feature, selectedPlan, plans, features, planFeatures);
            return {
                ...recommendation,
                planId: selectedPlan.id,
                plan: selectedPlan,
            };
        });

        // Filter by minimum score and sort by score
        return recs
            .filter(rec => rec.score >= criteria.minScore)
            .sort((a, b) => b.score - a.score)
            .slice(0, criteria.maxRecommendations);
    }, [selectedPlan, features, planFeatures, criteria, plans]);

    // Handle criteria updates
    const updateCriteria = useCallback((updates: Partial<RecommendationCriteria>) => {
        setCriteria(prev => ({ ...prev, ...updates }));
    }, []);

    // Handle refresh
    const handleRefresh = useCallback(async () => {
        setIsRefreshing(true);
        try {
            await onRecommendationRefresh(criteria);
        } finally {
            setIsRefreshing(false);
        }
    }, [criteria, onRecommendationRefresh]);

    // Get score color
    const getScoreColor = (score: number) => {
        if (score >= 0.8) return 'text-green-500';
        if (score >= 0.6) return 'text-yellow-500';
        return 'text-gray-500';
    };

    // Get score badge variant
    const getScoreBadgeVariant = (score: number) => {
        if (score >= 0.8) return 'default';
        if (score >= 0.6) return 'secondary';
        return 'outline';
    };

    return (
        <Card className={cn('w-80 h-full flex flex-col', className)}>
            <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Brain className="h-5 w-5" />
                    Feature Recommendations
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                    AI-powered suggestions for plan optimization
                </p>
            </CardHeader>

            <CardContent className="flex-1 overflow-hidden">
                <div className="h-full flex flex-col space-y-4">
                    {/* Configuration */}
                    <div className="space-y-4">
                        {/* Plan Selection */}
                        <div className="space-y-2">
                            <Label className="text-sm font-medium">Target Plan</Label>
                            <Select
                                value={criteria.planId}
                                onValueChange={(value) => {
                                    updateCriteria({ planId: value });
                                    onPlanSelect(value);
                                }}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a plan..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {plans.map((plan) => (
                                        <SelectItem key={plan.id} value={plan.id}>
                                            {plan.name} (Tier {plan.tier})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Options */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <Label className="text-sm">Include Assigned Features</Label>
                                <Switch
                                    checked={criteria.includeAssigned}
                                    onCheckedChange={(checked) => updateCriteria({ includeAssigned: checked })}
                                />
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm">Max Recommendations</Label>
                                    <span className="text-sm text-muted-foreground">{criteria.maxRecommendations}</span>
                                </div>
                                <Slider
                                    value={[criteria.maxRecommendations]}
                                    onValueChange={([value]) => updateCriteria({ maxRecommendations: value })}
                                    min={5}
                                    max={20}
                                    step={1}
                                />
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm">Minimum Score</Label>
                                    <span className="text-sm text-muted-foreground">{criteria.minScore.toFixed(1)}</span>
                                </div>
                                <Slider
                                    value={[criteria.minScore]}
                                    onValueChange={([value]) => updateCriteria({ minScore: value })}
                                    min={0.1}
                                    max={1.0}
                                    step={0.1}
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleRefresh}
                                disabled={isRefreshing || !selectedPlan}
                                className="flex-1"
                            >
                                <RefreshCw className={cn('h-4 w-4 mr-2', isRefreshing && 'animate-spin')} />
                                Refresh
                            </Button>
                        </div>
                    </div>

                    <Separator />

                    {/* Recommendations List */}
                    <div className="flex-1 overflow-y-auto">
                        {!selectedPlan ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                <p className="text-sm">Select a plan to see recommendations</p>
                            </div>
                        ) : recommendations.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <Lightbulb className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                <p className="text-sm">No recommendations found</p>
                                <p className="text-xs mt-1">Try adjusting the criteria</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {recommendations.map((rec) => (
                                    <RecommendationCard
                                        key={rec.featureId}
                                        recommendation={rec}
                                        onAssign={() => onFeatureAssign(rec.featureId, rec.planId)}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

interface RecommendationCardProps {
    recommendation: FeatureRecommendation;
    onAssign: () => void;
}

function RecommendationCard({ recommendation, onAssign }: RecommendationCardProps) {
    const [showDetails, setShowDetails] = useState(false);

    const getScoreColor = (score: number) => {
        if (score >= 0.8) return 'text-green-500';
        if (score >= 0.6) return 'text-yellow-500';
        return 'text-gray-500';
    };

    const getScoreBadgeVariant = (score: number) => {
        if (score >= 0.8) return 'default';
        if (score >= 0.6) return 'secondary';
        return 'outline';
    };

    return (
        <div className="p-3 border rounded-lg space-y-2">
            <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium text-sm truncate">{recommendation.feature.name}</h4>
                        <Badge variant={getScoreBadgeVariant(recommendation.score)} className="text-xs">
                            {Math.round(recommendation.score * 100)}%
                        </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                        {recommendation.feature.description}
                    </p>
                    <div className="flex items-center gap-2 text-xs">
                        <Badge variant="outline" className="text-xs">
                            {recommendation.feature.category}
                        </Badge>
                        <span className="text-muted-foreground">
                            Tier {recommendation.feature.requiredPlanTier}
                        </span>
                    </div>
                </div>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onAssign}
                    className="h-8 px-2 ml-2"
                >
                    <Plus className="h-4 w-4" />
                </Button>
            </div>

            {/* Reasons */}
            <div className="space-y-1">
                {recommendation.reasons.slice(0, showDetails ? undefined : 2).map((reason, index) => (
                    <div key={index} className="flex items-center gap-2 text-xs">
                        <div className="w-1 h-1 bg-muted-foreground rounded-full" />
                        <span className="text-muted-foreground">{reason.description}</span>
                        <Badge variant="outline" className="text-xs ml-auto">
                            {Math.round(reason.confidence * 100)}%
                        </Badge>
                    </div>
                ))}
                {recommendation.reasons.length > 2 && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowDetails(!showDetails)}
                        className="h-6 px-2 text-xs"
                    >
                        {showDetails ? 'Show Less' : `Show ${recommendation.reasons.length - 2} More`}
                        <ChevronRight className={cn('h-3 w-3 ml-1 transition-transform', showDetails && 'rotate-90')} />
                    </Button>
                )}
            </div>
        </div>
    );
}

// Helper function to calculate recommendation score
function calculateRecommendationScore(
    feature: FeatureDefinition,
    targetPlan: PlatformPlan,
    allPlans: PlatformPlan[],
    allFeatures: FeatureDefinition[],
    planFeatures: Record<string, any[]>
): FeatureRecommendation {
    const reasons: any[] = [];
    let totalScore = 0;
    let totalWeight = 0;

    // Tier compatibility (high weight)
    const tierWeight = 0.4;
    const tierCompatible = feature.requiredPlanTier <= targetPlan.tier;
    const tierScore = tierCompatible ? 1.0 : Math.max(0, 1 - (feature.requiredPlanTier - targetPlan.tier) * 0.3);

    totalScore += tierScore * tierWeight;
    totalWeight += tierWeight;

    if (tierCompatible) {
        reasons.push({
            type: 'tier_match',
            description: `Perfect tier match for ${targetPlan.name}`,
            weight: tierWeight,
            confidence: 0.9,
        });
    } else {
        reasons.push({
            type: 'tier_match',
            description: `Requires tier ${feature.requiredPlanTier}, plan is tier ${targetPlan.tier}`,
            weight: tierWeight,
            confidence: 0.7,
        });
    }

    // Category similarity (medium weight)
    const categoryWeight = 0.3;
    const planFeatureList = planFeatures[targetPlan.id] || [];
    const planCategories = new Set(
        planFeatureList.map((pf: any) => {
            const f = allFeatures.find(af => af.id === pf.featureId);
            return f?.category;
        }).filter(Boolean)
    );

    const categoryScore = planCategories.has(feature.category) ? 0.8 : 0.4;
    totalScore += categoryScore * categoryWeight;
    totalWeight += categoryWeight;

    reasons.push({
        type: 'category_similarity',
        description: planCategories.has(feature.category)
            ? `Matches existing ${feature.category} features in plan`
            : `Adds new ${feature.category} capability to plan`,
        weight: categoryWeight,
        confidence: planCategories.has(feature.category) ? 0.8 : 0.6,
    });

    // Core feature bonus (medium weight)
    if (feature.isCore) {
        const coreWeight = 0.2;
        totalScore += 1.0 * coreWeight;
        totalWeight += coreWeight;

        reasons.push({
            type: 'business_rule',
            description: 'Core feature - essential for platform functionality',
            weight: coreWeight,
            confidence: 0.95,
        });
    }

    // Usage pattern (low weight - placeholder)
    const usageWeight = 0.1;
    const usageScore = 0.6; // Placeholder - would come from actual usage data
    totalScore += usageScore * usageWeight;
    totalWeight += usageWeight;

    reasons.push({
        type: 'usage_pattern',
        description: 'Based on similar plan usage patterns',
        weight: usageWeight,
        confidence: 0.5,
    });

    const finalScore = totalWeight > 0 ? totalScore / totalWeight : 0;

    return {
        featureId: feature.id,
        feature,
        score: Math.min(1.0, Math.max(0, finalScore)),
        reasons,
        planId: targetPlan.id,
        plan: targetPlan,
    };
}