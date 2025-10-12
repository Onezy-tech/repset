import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { FeatureDefinition, PlatformPlan } from '@/types/dragDrop';
import { useDraggable } from '@dnd-kit/core';
import { Edit, GripVertical, MoreVertical, Trash2 } from 'lucide-react';
import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { a11yUtils, announcements, ariaLabels } from '../utils/accessibilityHelpers';

export interface AccessibleFeatureCardProps {
    feature: FeatureDefinition;
    isSelected?: boolean;
    isDragging?: boolean;
    isAssigned?: boolean;
    assignedPlans?: PlatformPlan[];
    onSelect?: () => void;
    onEdit?: () => void;
    onRemove?: () => void;
    onKeyboardAssign?: (planId: string) => void;
    className?: string;
    // Accessibility props
    focusProps?: {
        tabIndex: number;
        'aria-selected'?: boolean;
        'data-focused': boolean;
        onFocus: () => void;
        onBlur: () => void;
    };
    announceAction?: (message: string) => void;
    // Keyboard navigation
    availablePlans?: PlatformPlan[];
    enableKeyboardDrag?: boolean;
}

export const AccessibleFeatureCard = forwardRef<HTMLDivElement, AccessibleFeatureCardProps>(({
    feature,
    isSelected = false,
    isDragging = false,
    isAssigned = false,
    assignedPlans = [],
    onSelect,
    onEdit,
    onRemove,
    onKeyboardAssign,
    className,
    focusProps,
    announceAction,
    availablePlans = [],
    enableKeyboardDrag = true,
}, ref) => {
    const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);
    const [showKeyboardActions, setShowKeyboardActions] = useState(false);
    const cardRef = useRef<HTMLDivElement>(null);
    const actionMenuRef = useRef<HTMLDivElement>(null);

    // Draggable setup
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        isDragging: dndIsDragging,
    } = useDraggable({
        id: feature.id,
        data: {
            type: 'feature',
            feature,
        },
    });

    // Combine refs
    const combinedRef = useCallback((node: HTMLDivElement) => {
        setNodeRef(node);
        if (ref) {
            if (typeof ref === 'function') {
                ref(node);
            } else {
                (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
            }
        }
        (cardRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
    }, [setNodeRef, ref]);

    // Generate unique IDs for ARIA relationships
    const cardId = a11yUtils.generateId('feature-card', feature.id);
    const descriptionId = a11yUtils.generateId('feature-description', feature.id);
    const actionsId = a11yUtils.generateId('feature-actions', feature.id);

    // Handle keyboard events
    const handleKeyDown = useCallback((event: KeyboardEvent) => {
        if (!isKeyboardFocused) return;

        const { key, ctrlKey, shiftKey } = event;

        switch (key) {
            case ' ':
                // Space to select/deselect
                event.preventDefault();
                onSelect?.();
                announceAction?.(
                    isSelected
                        ? announcements.featureDeselected(feature.name)
                        : announcements.featureSelected(feature.name)
                );
                break;

            case 'Enter':
                if (shiftKey && availablePlans.length > 0) {
                    // Shift+Enter to assign to first plan
                    event.preventDefault();
                    onKeyboardAssign?.(availablePlans[0]!.id);
                    announceAction?.(announcements.featureAssigned(feature.name, availablePlans[0]!.name));
                } else {
                    // Enter to edit
                    event.preventDefault();
                    onEdit?.();
                    announceAction?.(`Editing ${feature.name}`);
                }
                break;

            case 'Delete':
                // Delete to remove
                if (assignedPlans.length > 0) {
                    event.preventDefault();
                    onRemove?.();
                    announceAction?.(announcements.featureRemoved(feature.name, assignedPlans[0]!.name));
                }
                break;

            case 'e':
            case 'E':
                // E to edit
                if (!ctrlKey) {
                    event.preventDefault();
                    onEdit?.();
                    announceAction?.(`Editing ${feature.name}`);
                }
                break;

            case 'a':
            case 'A':
                // A to show assignment options
                if (!ctrlKey) {
                    event.preventDefault();
                    setShowKeyboardActions(prev => !prev);
                    announceAction?.(
                        showKeyboardActions
                            ? 'Assignment options hidden'
                            : 'Assignment options shown'
                    );
                }
                break;

            case 'Escape':
                // Escape to hide actions
                if (showKeyboardActions) {
                    event.preventDefault();
                    setShowKeyboardActions(false);
                    announceAction?.('Assignment options hidden');
                }
                break;
        }
    }, [
        isKeyboardFocused,
        isSelected,
        feature.name,
        availablePlans,
        assignedPlans,
        showKeyboardActions,
        onSelect,
        onEdit,
        onRemove,
        onKeyboardAssign,
        announceAction,
    ]);

    // Set up keyboard event listener
    useEffect(() => {
        if (isKeyboardFocused) {
            document.addEventListener('keydown', handleKeyDown);
            return () => document.removeEventListener('keydown', handleKeyDown);
        }
        return undefined;
    }, [isKeyboardFocused, handleKeyDown]);

    // Handle focus events
    const handleFocus = useCallback(() => {
        setIsKeyboardFocused(true);
        focusProps?.onFocus();
    }, [focusProps]);

    const handleBlur = useCallback(() => {
        setIsKeyboardFocused(false);
        setShowKeyboardActions(false);
        focusProps?.onBlur();
    }, [focusProps]);

    // Get category color
    const getCategoryColor = (category: string) => {
        const colors = {
            core: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
            analytics: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
            staff: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
            communication: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
            advanced: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
            support: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
        };
        return colors[category as keyof typeof colors] || 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    };

    // Transform for drag animation
    const style = transform ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    } : undefined;

    return (
        <Card
            ref={combinedRef}
            id={cardId}
            className={cn(
                'group relative transition-all duration-200 cursor-pointer',
                'hover:shadow-md hover:border-primary/50',
                'focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2',
                isSelected && 'ring-2 ring-primary bg-primary/5',
                isDragging && 'opacity-50 rotate-2 scale-105',
                dndIsDragging && 'opacity-50',
                isKeyboardFocused && 'ring-2 ring-primary ring-offset-2',
                className
            )}
            style={style}
            aria-selected={isSelected}
            aria-labelledby={`${cardId}-title`}
            onFocus={handleFocus}
            onBlur={handleBlur}
            data-focused={focusProps?.['data-focused'] ?? false}
            {...attributes}
        >
            {/* Drag Handle */}
            {enableKeyboardDrag && (
                <div
                    className={cn(
                        'absolute left-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity',
                        'cursor-grab active:cursor-grabbing',
                        isKeyboardFocused && 'opacity-100'
                    )}
                    {...listeners}
                    aria-label={ariaLabels.draggable(feature.name, 'feature')}
                    role="button"
                    tabIndex={-1}
                >
                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                </div>
            )}

            {/* Selection Indicator */}
            {isSelected && (
                <div className="absolute right-2 top-2">
                    <div className="w-3 h-3 bg-primary rounded-full" />
                </div>
            )}

            <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                        <h3
                            id={`${cardId}-title`}
                            className="font-semibold text-sm truncate"
                        >
                            {feature.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                            <Badge
                                variant="secondary"
                                className={cn('text-xs', getCategoryColor(feature.category))}
                            >
                                {feature.category}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                                Tier {feature.requiredPlanTier}
                            </Badge>
                            {feature.isCore && (
                                <Badge variant="default" className="text-xs">
                                    Core
                                </Badge>
                            )}
                        </div>
                    </div>

                    {/* Action Menu */}
                    <div className="flex items-center gap-1">
                        {onEdit && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onEdit();
                                }}
                                aria-label={ariaLabels.editButton(feature.name)}
                            >
                                <Edit className="h-3 w-3" />
                            </Button>
                        )}
                        {onRemove && assignedPlans.length > 0 && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 text-destructive hover:text-destructive"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onRemove();
                                }}
                                aria-label={ariaLabels.removeButton(feature.name, assignedPlans[0]?.name || 'plan')}
                            >
                                <Trash2 className="h-3 w-3" />
                            </Button>
                        )}
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                            onClick={(e) => {
                                e.stopPropagation();
                                setShowKeyboardActions(prev => !prev);
                            }}
                            aria-label="More actions"
                            aria-expanded={showKeyboardActions}
                            aria-controls={actionsId}
                        >
                            <MoreVertical className="h-3 w-3" />
                        </Button>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="pt-0">
                <div id={descriptionId} className="space-y-2">
                    {feature.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                            {feature.description}
                        </p>
                    )}

                    {/* Assignment Status */}
                    {assignedPlans.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                            {assignedPlans.slice(0, 2).map((plan) => (
                                <Badge key={plan.id} variant="outline" className="text-xs">
                                    {plan.name}
                                </Badge>
                            ))}
                            {assignedPlans.length > 2 && (
                                <Badge variant="outline" className="text-xs">
                                    +{assignedPlans.length - 2} more
                                </Badge>
                            )}
                        </div>
                    )}

                    {/* Keyboard Actions Menu */}
                    {showKeyboardActions && availablePlans.length > 0 && (
                        <div
                            id={actionsId}
                            ref={actionMenuRef}
                            className="mt-2 p-2 bg-background border rounded-md shadow-md"
                            role="menu"
                            aria-label="Feature actions"
                        >
                            <div className="text-xs font-medium mb-2">Assign to Plan:</div>
                            <div className="space-y-1">
                                {availablePlans.slice(0, 3).map((plan) => (
                                    <Button
                                        key={plan.id}
                                        variant="ghost"
                                        size="sm"
                                        className="w-full justify-start text-xs h-6"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onKeyboardAssign?.(plan.id);
                                            setShowKeyboardActions(false);
                                        }}
                                        role="menuitem"
                                    >
                                        {plan.name} (Tier {plan.tier})
                                    </Button>
                                ))}
                                {availablePlans.length > 3 && (
                                    <div className="text-xs text-muted-foreground px-2">
                                        +{availablePlans.length - 3} more plans
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Screen Reader Instructions */}
                <div className="sr-only">
                    {ariaLabels.feature(feature, isSelected, isAssigned)}
                    {isKeyboardFocused && (
                        <div>
                            Press Space to select, Enter to edit, Shift+Enter to assign to first plan,
                            A for assignment options, E to edit, Delete to remove.
                        </div>
                    )}
                </div>
            </CardContent>

            {/* Click handler for selection */}
            <div
                className="absolute inset-0 cursor-pointer"
                onClick={(e) => {
                    e.preventDefault();
                    onSelect?.();
                }}
                aria-hidden="true"
            />
        </Card>
    );
});

AccessibleFeatureCard.displayName = 'AccessibleFeatureCard';