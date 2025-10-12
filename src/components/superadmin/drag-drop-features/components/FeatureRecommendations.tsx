'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import {
    FeatureDefinition,
    FeatureRecommendation,
    PlatformPlan,
    PlatformPlanFeature
} from '@/types/dragDrop';
import {
    ChevronRight,
    Info,
    Lightbulb,
    Plus,
    Shield,
    Star,
    Target,
    TrendingUp,
    Users,
    Zap
} from 'lucide-react';
import { useMemo } from 'react';

export interface FeatureRecommendationsProps {
    planId: string;
    plan: PlatformPlan;
    features: FeatureDefinition[];
    plans: PlatformPlan[];
    planFeatures: Record<string, PlatformPlanFeature[]>;
    recommendations: FeatureRecommendation[];
    onFeatureSelect?: (featureId: string) => void;
    onAssignFeature?: (featureId: string, planId: string) => void;
    className?: string;
    maxRecommendations?: number;
}

interface RecommendationGroup {
    category: string;
    recommendations: FeatureRecommendation[];
    averageScore: number;
}

export function FeatureRecommendations({
    planId,
    plan,
    features,
    plans,
    planFeatures,
    recommendations,
    onFeatureSelect,
    onAssignFeature,
    className,
    maxRecommendations = 10,
}: FeatureRecommendationsProps) {
    // Group recommendations by category
    const groupedRecommendations = useMemo((): RecommendationGroup[] => {
        const groups: Record<string, FeatureRecommendation[]> = {};

        recommendations.slice(0, maxRecommendations).forEach(rec => {
            const category = rec.feature.category;
            if (!groups[category]) {
                groups[category] = [];
            }
            groups[category]?.push(rec);
        });

        return Object.entries(groups).map(([category, recs]) => ({
            category,
            recommendations: recs.sort((a, b) => b.score - a.score),
            averageScore: recs.reduce((sum, rec) => sum + rec.score, 0) / recs.length,
        })).sort((a, b) => b.averageScore - a.averageScore);
    }, [recommendations, maxRecommendations]);

    // Get recommendation icon based on type
    const getRecommendationIcon = (type: string) => {
        switch (type) {
            case 'tier_match':
                return <Target className="h-3 w-3" />;
            case 'category_similarity':
                return <Users className="h-3 w-3" />;
            case 'usage_pattern':
                return <TrendingUp className="h-3 w-3" />;
            case 'business_rule':
                return <Shield className="h-3 w-3" />;
            case 'dependency':
                return <Zap className="h-3 w-3" />;
            default:
                return <Star className="h-3 w-3" />;
        }
    };

    // Get score color
    const getScoreColor = (score: number) => {
        if (score >= 80) return 'text-green-600';
        if (score >= 60) return 'text-yellow-600';
        if (score >= 40) return 'text-orange-600';
        return 'text-red-600';
    };

    // Get score background color
    const getScoreBgColor = (score: number) => {
        if (score >= 80) return 'bg-green-100';
        if (score >= 60) return 'bg-yellow-100';
        if (score >= 40) return 'bg-orange-100';
        return 'bg-red-100';
    };

    if (recommendations.length === 0) {
        return (
            <Card className={cn('w-full', className)}>
                <CardHeader>
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        <Lightbulb className="h-5 w-5" />
                        Feature Recommendations
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8 text-muted-foreground">
                        <Lightbulb className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p className="text-sm">No recommendations available for this plan.</p>
                        <p className="text-xs mt-2">
                            All compatible features may already be assigned.
                        </p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className={cn('w-full', className)}>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        <Lightbulb className="h-5 w-5" />
                        Feature Recommendations
                    </CardTitle>
                    <Badge variant="secondary" className="text-xs">
                        {recommendations.length} suggestions
                    </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                    Suggested features for <span className="font-medium">{plan.name}</span> (Tier {plan.tier})
                </p>
            </CardHeader>

            <CardContent className="space-y-6">
                {groupedRecommendations.map((group) => (
                    <div key={group.category} className="space-y-3">
                        {/* Category Header */}
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <h3 className="font-medium text-sm capitalize">{group.category}</h3>
                                <Badge variant="outline" className="text-xs">
                                    {group.recommendations.length} features
                                </Badge>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">Avg Score:</span>
                                <Badge
                                    variant="outline"
                                    className={cn('text-xs', getScoreColor(group.averageScore))}
                                >
                                    {Math.round(group.averageScore)}
                                </Badge>
                            </div>
                        </div>

                        {/* Recommendations in Category */}
                        <div className="space-y-3">
                            {group.recommendations.map((recommendation) => (
                                <Card
                                    key={recommendation.featureId}
                                    className="p-4 hover:shadow-md transition-shadow cursor-pointer"
                                    onClick={() => onFeatureSelect?.(recommendation.featureId)}
                                >
                                    <div className="space-y-3">
                                        {/* Feature Header */}
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h4 className="font-medium text-sm truncate">
                                                        {recommendation.feature.name}
                                                    </h4>
                                                    {recommendation.feature.isCore && (
                                                        <Badge variant="secondary" className="text-xs">
                                                            Core
                                                        </Badge>
                                                    )}
                                                    <Badge variant="outline" className="text-xs">
                                                        Tier {recommendation.feature.requiredPlanTier}
                                                    </Badge>
                                                </div>
                                                {recommendation.feature.description && (
                                                    <p className="text-xs text-muted-foreground line-clamp-2">
                                                        {recommendation.feature.description}
                                                    </p>
                                                )}
                                            </div>

                                            {/* Score and Actions */}
                                            <div className="flex items-center gap-2 ml-4">
                                                <TooltipProvider>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <div className={cn(
                                                                'px-2 py-1 rounded text-xs font-medium',
                                                                getScoreBgColor(recommendation.score),
                                                                getScoreColor(recommendation.score)
                                                            )}>
                                                                {Math.round(recommendation.score)}
                                                            </div>
                                                        </TooltipTrigger>
                                                        <TooltipContent>
                                                            <p>Recommendation Score</p>
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>

                                                {onAssignFeature && (
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onAssignFeature(recommendation.featureId, planId);
                                                        }}
                                                        className="h-7 px-2"
                                                    >
                                                        <Plus className="h-3 w-3 mr-1" />
                                                        Add
                                                    </Button>
                                                )}
                                            </div>
                                        </div>

                                        {/* Recommendation Reasons */}
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2">
                                                <Info className="h-3 w-3 text-muted-foreground" />
                                                <span className="text-xs text-muted-foreground">Why recommended:</span>
                                            </div>
                                            <div className="space-y-1 ml-5">
                                                {recommendation.reasons.slice(0, 3).map((reason, index) => (
                                                    <div key={index} className="flex items-center gap-2">
                                                        <div className="text-muted-foreground">
                                                            {getRecommendationIcon(reason.type)}
                                                        </div>
                                                        <span className="text-xs text-muted-foreground">
                                                            {reason.description}
                                                        </span>
                                                        <TooltipProvider>
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <div className="ml-auto">
                                                                        <Progress
                                                                            value={reason.confidence * 100}
                                                                            className="w-12 h-1"
                                                                        />
                                                                    </div>
                                                                </TooltipTrigger>
                                                                <TooltipContent>
                                                                    <p>Confidence: {Math.round(reason.confidence * 100)}%</p>
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        </TooltipProvider>
                                                    </div>
                                                ))}
                                                {recommendation.reasons.length > 3 && (
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        <ChevronRight className="h-3 w-3" />
                                                        <span>+{recommendation.reasons.length - 3} more reasons</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </Card>
                            ))}
                        </div>

                        {group !== groupedRecommendations[groupedRecommendations.length - 1] && (
                            <Separator />
                        )}
                    </div>
                ))}

                {/* Show More Button */}
                {recommendations.length > maxRecommendations && (
                    <div className="text-center pt-4">
                        <Button variant="outline" size="sm">
                            Show {recommendations.length - maxRecommendations} More Recommendations
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// Standalone recommendation card for use in other contexts
export interface RecommendationCardProps {
    recommendation: FeatureRecommendation;
    onSelect?: () => void;
    onAssign?: () => void;
    showReasons?: boolean;
    compact?: boolean;
}

export function RecommendationCard({
    recommendation,
    onSelect,
    onAssign,
    showReasons = true,
    compact = false,
}: RecommendationCardProps) {
    const getScoreColor = (score: number) => {
        if (score >= 80) return 'text-green-600';
        if (score >= 60) return 'text-yellow-600';
        if (score >= 40) return 'text-orange-600';
        return 'text-red-600';
    };

    const getScoreBgColor = (score: number) => {
        if (score >= 80) return 'bg-green-100';
        if (score >= 60) return 'bg-yellow-100';
        if (score >= 40) return 'bg-orange-100';
        return 'bg-red-100';
    };

    return (
        <Card
            className={cn(
                'hover:shadow-md transition-shadow cursor-pointer',
                compact ? 'p-3' : 'p-4'
            )}
            onClick={onSelect}
        >
            <div className="space-y-2">
                {/* Header */}
                <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <h4 className={cn(
                                'font-medium truncate',
                                compact ? 'text-sm' : 'text-base'
                            )}>
                                {recommendation.feature.name}
                            </h4>
                            {recommendation.feature.isCore && (
                                <Badge variant="secondary" className="text-xs">
                                    Core
                                </Badge>
                            )}
                        </div>
                        {!compact && recommendation.feature.description && (
                            <p className="text-xs text-muted-foreground line-clamp-2">
                                {recommendation.feature.description}
                            </p>
                        )}
                    </div>

                    <div className="flex items-center gap-2 ml-4">
                        <div className={cn(
                            'px-2 py-1 rounded text-xs font-medium',
                            getScoreBgColor(recommendation.score),
                            getScoreColor(recommendation.score)
                        )}>
                            {Math.round(recommendation.score)}
                        </div>

                        {onAssign && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onAssign();
                                }}
                                className="h-7 px-2"
                            >
                                <Plus className="h-3 w-3" />
                            </Button>
                        )}
                    </div>
                </div>

                {/* Reasons */}
                {showReasons && !compact && recommendation.reasons.length > 0 && (
                    <div className="space-y-1">
                        <div className="text-xs text-muted-foreground">
                            {recommendation.reasons[0]?.description}
                        </div>
                        {recommendation.reasons.length > 1 && (
                            <div className="text-xs text-muted-foreground opacity-75">
                                +{recommendation.reasons.length - 1} more reasons
                            </div>
                        )}
                    </div>
                )}
            </div>
        </Card>
    );
}