'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import {
    DraggedItem,
    DropTarget,
    FeatureDefinition,
    PlatformPlan,
    PlatformPlanFeature
} from '@/types/dragDrop';
import { useDroppable } from '@dnd-kit/core';
import { PermissionLevel } from '@prisma/client';
import {
    AlertTriangle,
    CheckCircle2,
    Shield,
    Star,
    Users,
    XCircle,
    Zap
} from 'lucide-react';
import React, { useMemo } from 'react';
import {
    tierCompatibility,
    validation,
    visualFeedback
} from '../utils/dragDropHelpers';

export interface PlanCardProps {
    plan: PlatformPlan;
    assignedFeatures: PlatformPlanFeature[];
    allFeatures: FeatureDefinition[];
    draggedItem: DraggedItem | null;
    isDropTarget?: boolean;
    canAcceptDrop?: boolean;
    validationMessage?: string;
    onFeatureDrop?: (featureId: string) => void;
    onFeatureRemove?: (featureId: string) => void;
    className?: string;
}

interface FeaturesByCategory {
    [category: string]: PlatformPlanFeature[];
}

const CATEGORY_ICONS: Record<string, React.ComponentType<any>> = {
    core: Shield,
    analytics: Zap,
    staff: Users,
    communication: Star,
    advanced: AlertTriangle,
    support: CheckCircle2,
};

const PERMISSION_LEVEL_COLORS: Record<PermissionLevel, string> = {
    [PermissionLevel.NONE]: 'bg-gray-100 text-gray-800 border-gray-200',
    [PermissionLevel.READ]: 'bg-blue-100 text-blue-800 border-blue-200',
    [PermissionLevel.LIMITED]: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    [PermissionLevel.FULL]: 'bg-green-100 text-green-800 border-green-200',
};

const TIER_COLORS: Record<number, string> = {
    1: 'border-gray-300 bg-gray-50',
    2: 'border-blue-300 bg-blue-50',
    3: 'border-purple-300 bg-purple-50',
    4: 'border-gold-300 bg-yellow-50',
};

export function PlanCard({
    plan,
    assignedFeatures,
    allFeatures,
    draggedItem,
    isDropTarget = false,
    canAcceptDrop = true,
    validationMessage,
    onFeatureDrop,
    onFeatureRemove,
    className,
}: PlanCardProps) {
    const dropZoneId = `plan-${plan.id}`;

    // Set up droppable
    const { isOver, setNodeRef } = useDroppable({
        id: dropZoneId,
        data: {
            type: 'plan',
            planId: plan.id,
            canAccept: canAcceptDrop,
        },
    });

    // Group features by category
    const featuresByCategory = useMemo((): FeaturesByCategory => {
        const grouped: FeaturesByCategory = {};

        assignedFeatures.forEach(planFeature => {
            const feature = allFeatures.find(f => f.id === planFeature.featureId);
            if (feature) {
                const category = feature.category || 'other';
                if (!grouped[category]) {
                    grouped[category] = [];
                }
                grouped[category]!.push(planFeature);
            }
        });

        // Sort categories by importance
        const sortedCategories: FeaturesByCategory = {};
        const categoryOrder = ['core', 'analytics', 'staff', 'communication', 'advanced', 'support', 'other'];

        categoryOrder.forEach(category => {
            if (grouped[category]) {
                sortedCategories[category] = grouped[category]!.sort((a, b) => {
                    const featureA = allFeatures.find(f => f.id === a.featureId);
                    const featureB = allFeatures.find(f => f.id === b.featureId);
                    return (featureA?.name || '').localeCompare(featureB?.name || '');
                });
            }
        });

        return sortedCategories;
    }, [assignedFeatures, allFeatures]);

    // Validation for current drag operation
    const dropValidation = useMemo(() => {
        if (!draggedItem) return null;

        const target: DropTarget = {
            type: 'plan',
            planId: plan.id,
            canAccept: true,
        };

        return validation.validateDropOperation(
            draggedItem,
            target,
            allFeatures,
            [plan],
            { [plan.id]: assignedFeatures }
        );
    }, [draggedItem, plan, allFeatures, assignedFeatures]);

    // Visual feedback styles
    const dropZoneStyle = useMemo(() => {
        if (!draggedItem) return {};

        const isValid = dropValidation?.canDrop ?? false;
        return visualFeedback.getDropZoneStyle(isValid, isOver);
    }, [draggedItem, dropValidation, isOver]);

    // Get tier display info
    const tierInfo = useMemo(() => {
        const tierNames: Record<number, string> = {
            1: 'Basic',
            2: 'Pro',
            3: 'Premium',
            4: 'Enterprise',
        };

        return {
            name: tierNames[plan.tier] || `Tier ${plan.tier}`,
            color: TIER_COLORS[plan.tier] || 'border-gray-300 bg-gray-50',
        };
    }, [plan.tier]);

    // Compatibility indicators
    const compatibilityInfo = useMemo(() => {
        if (!draggedItem) return null;

        const draggedFeatures = allFeatures.filter(f =>
            draggedItem.featureIds.includes(f.id)
        );

        const compatible = tierCompatibility.areAllFeaturesCompatible(draggedFeatures, plan);
        const incompatibleFeatures = tierCompatibility.getIncompatibleFeatures(draggedFeatures, plan);

        return {
            compatible,
            incompatibleCount: incompatibleFeatures.length,
            totalCount: draggedFeatures.length,
        };
    }, [draggedItem, allFeatures, plan]);

    const renderFeatureItem = (planFeature: PlatformPlanFeature) => {
        const feature = allFeatures.find(f => f.id === planFeature.featureId);
        if (!feature) return null;

        return (
            <div
                key={planFeature.id}
                className="flex items-center justify-between p-2 rounded-md bg-white border border-gray-100 hover:border-gray-200 transition-colors"
            >
                <div className="flex items-center space-x-2 flex-1 min-w-0">
                    {feature.isCore && (
                        <Shield className="h-3 w-3 text-amber-500 flex-shrink-0" />
                    )}
                    <span className="text-sm font-medium text-gray-900 truncate">
                        {feature.name}
                    </span>
                    {feature.description && (
                        <span className="text-xs text-gray-500 truncate">
                            {feature.description}
                        </span>
                    )}
                </div>

                <div className="flex items-center space-x-1 flex-shrink-0">
                    <Badge
                        variant="outline"
                        className={cn(
                            "text-xs px-1.5 py-0.5",
                            PERMISSION_LEVEL_COLORS[planFeature.permissionLevel]
                        )}
                    >
                        {planFeature.permissionLevel.toLowerCase()}
                    </Badge>

                    {planFeature.isEnabled ? (
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                    ) : (
                        <XCircle className="h-3 w-3 text-red-500" />
                    )}
                </div>
            </div>
        );
    };

    const renderCategorySection = (category: string, features: PlatformPlanFeature[]) => {
        const IconComponent = CATEGORY_ICONS[category] || AlertTriangle;
        const categoryName = category.charAt(0).toUpperCase() + category.slice(1);

        return (
            <div key={category} className="space-y-2">
                <div className="flex items-center space-x-2">
                    <IconComponent className="h-4 w-4 text-gray-600" />
                    <h4 className="text-sm font-semibold text-gray-700">
                        {categoryName}
                    </h4>
                    <Badge variant="secondary" className="text-xs">
                        {features.length}
                    </Badge>
                </div>
                <div className="space-y-1 pl-6">
                    {features.map(renderFeatureItem)}
                </div>
            </div>
        );
    };

    return (
        <Card
            ref={setNodeRef}
            className={cn(
                "transition-all duration-300 ease-out hover:shadow-lg hover:-translate-y-1",
                "bg-gray-800 backdrop-blur-sm border-gray-700",
                "hover:border-primary/30 hover:shadow-primary/10",
                isDropTarget && "ring-2 ring-primary/50 shadow-lg shadow-primary/20 scale-105",
                draggedItem && !dropValidation?.canDrop && "opacity-50 grayscale",
                draggedItem && dropValidation?.canDrop && "border-primary/50 bg-primary/5",
                className
            )}
            style={dropZoneStyle}
        >
            <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-xl font-bold text-white">
                        {plan.name}
                    </CardTitle>
                    <div className="flex items-center space-x-2">
                        <Badge
                            variant="outline"
                            className="text-sm font-semibold px-3 py-1 bg-primary/10 text-primary border-primary/30"
                        >
                            {tierInfo.name}
                        </Badge>
                        <Badge variant="outline" className="text-sm font-semibold px-3 py-1 bg-green-500/10 text-green-400 border-green-500/30">
                            ${plan.price}
                        </Badge>
                    </div>
                </div>

                {/* Plan Stats */}
                <div className="flex items-center gap-4 mt-3 text-sm text-gray-400">
                    <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                        <span>{assignedFeatures.length} features</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                        <span>{assignedFeatures.filter(f => f.isEnabled).length} active</span>
                    </div>
                </div>

                {/* Compatibility indicators during drag */}
                {draggedItem && compatibilityInfo && (
                    <div className="mt-2 p-2 rounded-md bg-gray-700 border border-gray-600">
                        <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-300">
                                Compatibility Check:
                            </span>
                            <div className="flex items-center space-x-1">
                                {compatibilityInfo.compatible ? (
                                    <>
                                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                                        <span className="text-green-400 font-medium">
                                            All Compatible
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <XCircle className="h-4 w-4 text-red-500" />
                                        <span className="text-red-400 font-medium">
                                            {compatibilityInfo.incompatibleCount} of {compatibilityInfo.totalCount} incompatible
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>

                        {validationMessage && (
                            <p className="mt-1 text-xs text-gray-400">
                                {validationMessage}
                            </p>
                        )}
                    </div>
                )}
            </CardHeader>

            <CardContent className="pt-0">
                {assignedFeatures.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                        <div className="space-y-2">
                            <div className="text-sm">No features assigned</div>
                            {draggedItem && (
                                <div className="text-xs">
                                    {dropValidation?.canDrop
                                        ? "Drop features here to assign them"
                                        : "Cannot accept these features"
                                    }
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <ScrollArea className="h-64">
                        <div className="space-y-4">
                            {Object.entries(featuresByCategory).map(([category, features]) =>
                                renderCategorySection(category, features)
                            )}
                        </div>
                    </ScrollArea>
                )}

                {/* Drop zone indicator */}
                {draggedItem && isOver && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-5 rounded-lg">
                        <div className={cn(
                            "px-4 py-2 rounded-md text-sm font-medium",
                            dropValidation?.canDrop
                                ? "bg-green-100 text-green-800 border border-green-200"
                                : "bg-red-100 text-red-800 border border-red-200"
                        )}>
                            {dropValidation?.canDrop
                                ? `Assign ${draggedItem.featureIds.length} feature(s)`
                                : dropValidation?.message || "Cannot drop here"
                            }
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}