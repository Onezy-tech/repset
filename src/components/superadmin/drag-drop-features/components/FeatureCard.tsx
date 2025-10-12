"use client"

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { FeatureDefinition, PlatformPlan } from '@/types/dragDrop';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Edit, GripVertical, Info, MoreVertical, Trash2 } from 'lucide-react';
import React, { useState } from 'react';

export interface FeatureCardProps {
    feature: FeatureDefinition;
    isSelected?: boolean;
    isDragging?: boolean;
    isAssigned?: boolean;
    assignedPlans?: PlatformPlan[];
    onSelect?: () => void;
    onEdit?: () => void;
    onRemove?: () => void;
    onToggleDetails?: () => void;
    showDetails?: boolean;
    disabled?: boolean;
}

export function FeatureCard({
    feature,
    isSelected = false,
    isDragging = false,
    isAssigned = false,
    assignedPlans = [],
    onSelect,
    onEdit,
    onRemove,
    onToggleDetails,
    showDetails = false,
    disabled = false,
}: FeatureCardProps) {
    const [isHovered, setIsHovered] = useState(false);

    // Set up draggable functionality
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        isDragging: dndIsDragging,
    } = useDraggable({
        id: feature.id,
        disabled,
        data: {
            type: 'feature',
            featureIds: [feature.id],
            sourceType: 'pool',
            features: [feature],
        },
    });

    const style = {
        transform: CSS.Translate.toString(transform),
    };

    // Get tier badge variant based on tier level
    const getTierBadgeVariant = (tier: number) => {
        if (tier <= 1) return 'secondary';
        if (tier <= 2) return 'default';
        if (tier <= 3) return 'success';
        return 'destructive';
    };

    // Get category color
    const getCategoryColor = (category: string) => {
        const colors = {
            core: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
            analytics: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
            staff: 'bg-green-500/10 text-green-400 border-green-500/20',
            communication: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
            advanced: 'bg-red-500/10 text-red-400 border-red-500/20',
            support: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
        };
        return colors[category as keyof typeof colors] || 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    };

    const handleCardClick = (e: React.MouseEvent) => {
        // Prevent selection when clicking on interactive elements
        if (
            e.target instanceof Element &&
            (e.target.closest('[data-dropdown-trigger]') ||
                e.target.closest('[data-drag-handle]'))
        ) {
            return;
        }
        onSelect?.();
    };

    const handleDoubleClick = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        onEdit?.();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        // Handle keyboard shortcuts
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            onEdit?.();
        } else if (e.key === 'Delete' && !feature.isCore) {
            e.preventDefault();
            onRemove?.();
        }
    };

    const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        // The context menu is handled by the DropdownMenu component
        // This prevents the browser's default context menu
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={cn(
                'group relative transition-all duration-300 ease-out',
                dndIsDragging && 'opacity-60 scale-105 rotate-1 z-50 shadow-2xl',
                disabled && 'opacity-50 cursor-not-allowed'
            )}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <Card
                className={cn(
                    'cursor-pointer transition-all duration-300 ease-out',
                    'border border-gray-700 bg-gray-800 backdrop-blur-sm',
                    'hover:shadow-lg hover:shadow-primary/10 hover:border-primary/30',
                    'hover:bg-gray-750 hover:-translate-y-1',
                    isSelected && 'border-primary bg-primary/10 shadow-lg shadow-primary/20',
                    isHovered && !isSelected && 'border-gray-600 shadow-md',
                    feature.isCore && 'ring-1 ring-blue-500/30 bg-blue-500/5',
                    dndIsDragging && 'shadow-2xl border-primary/50 bg-primary/5'
                )}
                onClick={handleCardClick}
                onDoubleClick={handleDoubleClick}
                onKeyDown={handleKeyDown}
                onContextMenu={handleContextMenu}
                tabIndex={0}
            >
                {/* Drag Handle */}
                <div
                    {...attributes}
                    {...listeners}
                    data-drag-handle
                    className={cn(
                        'absolute top-3 left-3 p-1.5 rounded-md opacity-0 group-hover:opacity-100',
                        'transition-all duration-200 cursor-grab active:cursor-grabbing',
                        'hover:bg-muted/80 hover:scale-110',
                        'bg-background/80 backdrop-blur-sm border border-border/50',
                        disabled && 'cursor-not-allowed opacity-0'
                    )}
                >
                    <GripVertical className="h-3 w-3 text-muted-foreground" />
                </div>

                {/* Selection Indicator */}
                {isSelected && (
                    <div className="absolute top-3 right-3 w-3 h-3 bg-primary rounded-full animate-pulse shadow-lg shadow-primary/50" />
                )}

                {/* Core Feature Indicator */}
                {feature.isCore && (
                    <div className="absolute top-3 right-8 w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                )}

                <CardHeader className="pb-3 pt-4">
                    <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0 ml-8">
                            <CardTitle className="text-base font-semibold truncate mb-2 text-white">
                                {feature.name}
                            </CardTitle>
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <Badge
                                    variant="outline"
                                    className={cn(
                                        "text-xs px-2 py-0.5 font-medium border-gray-600",
                                        getCategoryColor(feature.category)
                                    )}
                                >
                                    {feature.category}
                                </Badge>
                                <Badge
                                    variant="outline"
                                    className="text-xs px-2 py-0.5 font-medium border-primary/30 text-primary bg-primary/10"
                                >
                                    Tier {feature.requiredPlanTier}
                                </Badge>
                                {feature.isCore && (
                                    <Badge variant="outline" className="text-xs px-2 py-0.5 bg-blue-500/10 text-blue-400 border-blue-500/30">
                                        Core
                                    </Badge>
                                )}
                            </div>
                        </div>

                        {/* Context Menu */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild data-dropdown-trigger>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className={cn(
                                        'h-8 w-8 opacity-0 group-hover:opacity-100 transition-all duration-200',
                                        'hover:bg-muted/80 hover:scale-110',
                                        'bg-background/80 backdrop-blur-sm border border-border/50 rounded-md',
                                        isSelected && 'opacity-100'
                                    )}
                                >
                                    <MoreVertical className="h-3 w-3" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48 bg-gray-800 backdrop-blur-sm border-gray-700">
                                <DropdownMenuItem onClick={onEdit} disabled={!onEdit} className="cursor-pointer">
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit Feature
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={onToggleDetails} disabled={!onToggleDetails} className="cursor-pointer">
                                    <Info className="h-4 w-4 mr-2" />
                                    {showDetails ? 'Hide Details' : 'Show Details'}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onClick={onRemove}
                                    disabled={!onRemove || feature.isCore}
                                    className="text-destructive focus:text-destructive cursor-pointer"
                                >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Remove
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </CardHeader>

                <CardContent className="pt-0 pb-4">
                    {/* Feature Description */}
                    {feature.description && (
                        <p className="text-sm text-gray-400 mb-4 line-clamp-2 leading-relaxed">
                            {feature.description}
                        </p>
                    )}

                    {/* Assignment Status */}
                    {isAssigned && assignedPlans.length > 0 && (
                        <div className="mb-4 p-3 bg-gray-700/30 rounded-lg border border-gray-600/30">
                            <p className="text-xs font-medium text-gray-400 mb-2">
                                Assigned to {assignedPlans.length} plan{assignedPlans.length > 1 ? 's' : ''}:
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                                {assignedPlans.slice(0, 2).map((plan) => (
                                    <Badge
                                        key={plan.id}
                                        variant="outline"
                                        className="text-xs px-2 py-1 bg-primary/10 text-primary border-primary/30"
                                    >
                                        {plan.name}
                                    </Badge>
                                ))}
                                {assignedPlans.length > 2 && (
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger>
                                                <Badge variant="outline" className="text-xs px-2 py-1 cursor-help border-gray-600 text-gray-300">
                                                    +{assignedPlans.length - 2} more
                                                </Badge>
                                            </TooltipTrigger>
                                            <TooltipContent className="bg-gray-800 backdrop-blur-sm border-gray-700">
                                                <div className="space-y-1 max-w-48">
                                                    {assignedPlans.slice(2).map((plan) => (
                                                        <div key={plan.id} className="text-xs py-0.5 text-gray-300">
                                                            {plan.name}
                                                        </div>
                                                    ))}
                                                </div>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Expanded Details */}
                    {showDetails && (
                        <div className="space-y-2 pt-2 border-t border-gray-700/50">
                            <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>
                                    <span className="text-muted-foreground">Code:</span>
                                    <span className="ml-1 font-mono">{feature.code}</span>
                                </div>
                                <div>
                                    <span className="text-muted-foreground">Created:</span>
                                    <span className="ml-1">
                                        {new Date(feature.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                            </div>
                            {feature.metadata && (
                                <div className="text-xs">
                                    <span className="text-muted-foreground">Metadata:</span>
                                    <pre className="mt-1 p-2 bg-gray-800/50 rounded text-xs overflow-x-auto">
                                        {JSON.stringify(feature.metadata, null, 2)}
                                    </pre>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Feature Code Footer */}
                    <div className="mt-3 pt-3 border-t border-gray-600/30 flex items-center justify-between">
                        <span className="text-xs text-gray-400 font-mono bg-gray-700/50 px-2 py-1 rounded">
                            {feature.code}
                        </span>
                        <div className="flex items-center gap-1">
                            {feature.isCore && (
                                <div className="w-1.5 h-1.5 bg-blue-400 rounded-full" />
                            )}
                            {isAssigned && (
                                <div className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}