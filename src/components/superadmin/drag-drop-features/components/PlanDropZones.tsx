"use client"

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import {
    DraggedItem,
    FeatureDefinition,
    PlatformPlan,
    PlatformPlanFeature
} from '@/types/dragDrop';
import {
    ChevronDown,
    ChevronUp,
    Grid3X3,
    List
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { PlanCard } from './PlanCard';

export interface PlanDropZonesProps {
    plans: PlatformPlan[];
    planFeatures: Record<string, PlatformPlanFeature[]>;
    allFeatures: FeatureDefinition[];
    draggedItem: DraggedItem | null;
    onFeatureDrop?: (featureId: string, planId: string) => void;
    onFeatureMove?: (featureId: string, fromPlanId: string, toPlanId: string) => void;
    onFeatureRemove?: (featureId: string, planId: string) => void;
    className?: string;
}

type ViewMode = 'grid' | 'list';
type SortMode = 'tier-asc' | 'tier-desc' | 'name-asc' | 'name-desc' | 'features-asc' | 'features-desc';

interface TierGroup {
    tier: number;
    tierName: string;
    plans: PlatformPlan[];
    totalFeatures: number;
    isCollapsed: boolean;
}

const TIER_NAMES: Record<number, string> = {
    1: 'Basic',
    2: 'Pro',
    3: 'Premium',
    4: 'Enterprise',
};

const TIER_COLORS: Record<number, string> = {
    1: 'border-gray-300 bg-gray-50',
    2: 'border-blue-300 bg-blue-50',
    3: 'border-purple-300 bg-purple-50',
    4: 'border-yellow-300 bg-yellow-50',
};

export function PlanDropZones({
    plans,
    planFeatures,
    allFeatures,
    draggedItem,
    onFeatureDrop,
    onFeatureMove,
    onFeatureRemove,
    className,
}: PlanDropZonesProps) {
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [sortMode, setSortMode] = useState<SortMode>('tier-asc');
    const [collapsedTiers, setCollapsedTiers] = useState<Set<number>>(new Set());
    const [hiddenPlans, setHiddenPlans] = useState<Set<string>>(new Set());

    // Group plans by tier and sort
    const tierGroups = useMemo((): TierGroup[] => {
        // First, sort plans based on sort mode
        const sortedPlans = [...plans].sort((a, b) => {
            switch (sortMode) {
                case 'tier-asc':
                    return a.tier - b.tier || a.name.localeCompare(b.name);
                case 'tier-desc':
                    return b.tier - a.tier || a.name.localeCompare(b.name);
                case 'name-asc':
                    return a.name.localeCompare(b.name);
                case 'name-desc':
                    return b.name.localeCompare(a.name);
                case 'features-asc':
                    return (planFeatures[a.id]?.length || 0) - (planFeatures[b.id]?.length || 0);
                case 'features-desc':
                    return (planFeatures[b.id]?.length || 0) - (planFeatures[a.id]?.length || 0);
                default:
                    return 0;
            }
        });

        // Group by tier
        const tierMap = new Map<number, PlatformPlan[]>();
        sortedPlans.forEach(plan => {
            if (!tierMap.has(plan.tier)) {
                tierMap.set(plan.tier, []);
            }
            tierMap.get(plan.tier)!.push(plan);
        });

        // Convert to tier groups
        const groups: TierGroup[] = [];
        const sortedTiers = Array.from(tierMap.keys()).sort((a, b) =>
            sortMode.startsWith('tier-desc') ? b - a : a - b
        );

        sortedTiers.forEach(tier => {
            const tierPlans = tierMap.get(tier)!;
            const totalFeatures = tierPlans.reduce((sum, plan) =>
                sum + (planFeatures[plan.id]?.length || 0), 0
            );

            groups.push({
                tier,
                tierName: TIER_NAMES[tier] || `Tier ${tier}`,
                plans: tierPlans,
                totalFeatures,
                isCollapsed: collapsedTiers.has(tier),
            });
        });

        return groups;
    }, [plans, planFeatures, sortMode, collapsedTiers]);

    // Filter visible plans
    const visiblePlans = useMemo(() => {
        return plans.filter(plan => !hiddenPlans.has(plan.id));
    }, [plans, hiddenPlans]);

    // Toggle tier collapse
    const toggleTierCollapse = (tier: number) => {
        setCollapsedTiers(prev => {
            const newSet = new Set(prev);
            if (newSet.has(tier)) {
                newSet.delete(tier);
            } else {
                newSet.add(tier);
            }
            return newSet;
        });
    };

    // Toggle plan visibility
    const togglePlanVisibility = (planId: string) => {
        setHiddenPlans(prev => {
            const newSet = new Set(prev);
            if (newSet.has(planId)) {
                newSet.delete(planId);
            } else {
                newSet.add(planId);
            }
            return newSet;
        });
    };

    // Handle feature drop on plan
    const handleFeatureDrop = (planId: string) => {
        if (!draggedItem || !onFeatureDrop) return;

        // Handle single or multiple features
        draggedItem.featureIds.forEach(featureId => {
            if (draggedItem.sourceType === 'pool') {
                onFeatureDrop(featureId, planId);
            } else if (draggedItem.sourceType === 'plan' && draggedItem.sourcePlanId && onFeatureMove) {
                onFeatureMove(featureId, draggedItem.sourcePlanId, planId);
            }
        });
    };

    // Handle feature removal from plan
    const handleFeatureRemove = (featureId: string, planId: string) => {
        if (onFeatureRemove) {
            onFeatureRemove(featureId, planId);
        }
    };

    // Render tier header
    const renderTierHeader = (tierGroup: TierGroup) => (
        <div
            key={`tier-${tierGroup.tier}`}
            className="flex items-center justify-between bg-gray-600 p-3 rounded-t-lg"
        >
            <div className="flex items-center space-x-3">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleTierCollapse(tierGroup.tier)}
                    className="p-1 h-6 w-6"
                >
                    {tierGroup.isCollapsed ? (
                        <ChevronDown className="h-4 w-4" />
                    ) : (
                        <ChevronUp className="h-4 w-4" />
                    )}
                </Button>

                <h3 className="text-lg font-semibold text-white">
                    {tierGroup.tierName} Plans
                </h3>

                <Badge variant="secondary" className="text-sm">
                    {tierGroup.plans.length} plan{tierGroup.plans.length !== 1 ? 's' : ''}
                </Badge>

                <Badge variant="outline" className="text-sm">
                    {tierGroup.totalFeatures} feature{tierGroup.totalFeatures !== 1 ? 's' : ''}
                </Badge>
            </div>

            <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-500">
                    Tier {tierGroup.tier}
                </span>
            </div>
        </div>
    );

    // Render plans in grid mode
    const renderGridView = () => (
        <div className="space-y-6">
            {tierGroups.map(tierGroup => (
                <Card key={`tier-${tierGroup.tier}`} className="overflow-hidden">
                    {renderTierHeader(tierGroup)}

                    {!tierGroup.isCollapsed && (
                        <CardContent className="p-4">
                            <div className="gap-4">
                                {tierGroup.plans
                                    .filter(plan => !hiddenPlans.has(plan.id))
                                    .map(plan => (
                                        <PlanCard
                                            key={plan.id}
                                            plan={plan}
                                            assignedFeatures={planFeatures[plan.id] || []}
                                            allFeatures={allFeatures}
                                            draggedItem={draggedItem}
                                            onFeatureDrop={() => handleFeatureDrop(plan.id)}
                                            onFeatureRemove={(featureId) => handleFeatureRemove(featureId, plan.id)}
                                        />
                                    ))
                                }
                            </div>
                        </CardContent>
                    )}
                </Card>
            ))}
        </div>
    );

    // Render plans in list mode
    const renderListView = () => (
        <div className="space-y-4">
            {tierGroups.map(tierGroup => (
                <Card key={`tier-${tierGroup.tier}`} className="overflow-hidden">
                    {renderTierHeader(tierGroup)}

                    {!tierGroup.isCollapsed && (
                        <CardContent className="p-4">
                            <div className="space-y-3">
                                {tierGroup.plans
                                    .filter(plan => !hiddenPlans.has(plan.id))
                                    .map(plan => (
                                        <PlanCard
                                            key={plan.id}
                                            plan={plan}
                                            assignedFeatures={planFeatures[plan.id] || []}
                                            allFeatures={allFeatures}
                                            draggedItem={draggedItem}
                                            onFeatureDrop={() => handleFeatureDrop(plan.id)}
                                            onFeatureRemove={(featureId) => handleFeatureRemove(featureId, plan.id)}
                                            className="w-full"
                                        />
                                    ))
                                }
                            </div>
                        </CardContent>
                    )}
                </Card>
            ))}
        </div>
    );

    // Render controls
    const renderControls = () => (
        <div className="flex items-center justify-between mb-6 p-4 bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium text-gray-700">View:</span>
                    <div className="flex border border-gray-300 rounded-md">
                        <Button
                            variant={viewMode === 'grid' ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => setViewMode('grid')}
                            className="rounded-r-none"
                        >
                            <Grid3X3 className="h-4 w-4" />
                        </Button>
                        <Button
                            variant={viewMode === 'list' ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => setViewMode('list')}
                            className="rounded-l-none border-l"
                        >
                            <List className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                <Separator orientation="vertical" className="h-6" />

                <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium text-gray-700">Sort:</span>
                    <select
                        value={sortMode}
                        onChange={(e) => setSortMode(e.target.value as SortMode)}
                        className="text-sm border border-gray-300 rounded-md px-2 py-1 bg-white"
                    >
                        <option value="tier-asc">Tier (Low to High)</option>
                        <option value="tier-desc">Tier (High to Low)</option>
                        <option value="name-asc">Name (A to Z)</option>
                        <option value="name-desc">Name (Z to A)</option>
                        <option value="features-asc">Features (Least to Most)</option>
                        <option value="features-desc">Features (Most to Least)</option>
                    </select>
                </div>
            </div>

            <div className="flex items-center space-x-4">
                <div className="text-sm text-gray-600">
                    {visiblePlans.length} of {plans.length} plans visible
                </div>

                {draggedItem && (
                    <div className="flex items-center space-x-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-md">
                        <span className="text-sm font-medium text-blue-800">
                            Dragging {draggedItem.featureIds.length} feature{draggedItem.featureIds.length !== 1 ? 's' : ''}
                        </span>
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className={cn("space-y-4", className)}>
            {renderControls()}

            {plans.length === 0 ? (
                <Card className="p-8">
                    <div className="text-center text-gray-500">
                        <div className="text-lg font-medium mb-2">No Plans Available</div>
                        <div className="text-sm">
                            Create some subscription plans to start managing features.
                        </div>
                    </div>
                </Card>
            ) : (
                <>
                    {viewMode === 'grid' ? renderGridView() : renderListView()}

                    {visiblePlans.length === 0 && (
                        <Card className="p-8">
                            <div className="text-center text-gray-500">
                                <div className="text-lg font-medium mb-2">All Plans Hidden</div>
                                <div className="text-sm">
                                    Use the visibility controls to show plans.
                                </div>
                            </div>
                        </Card>
                    )}
                </>
            )}

            {/* Drop zone animations and visual feedback */}
            {draggedItem && (
                <div className="fixed inset-0 pointer-events-none z-10">
                    <div className="absolute inset-0 bg-blue-500 bg-opacity-5 animate-pulse" />
                </div>
            )}
        </div>
    );
}