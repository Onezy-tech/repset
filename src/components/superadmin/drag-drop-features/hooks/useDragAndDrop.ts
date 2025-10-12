"use client"

import {
    DragState,
    DraggedItem,
    DropResult,
    DropTarget,
    FeatureDefinition,
    PlatformPlan,
    ValidationResult,
} from '@/types/dragDrop';
import {
    CollisionDetection,
    DragEndEvent,
    DragOverEvent,
    DragStartEvent,
    KeyboardSensor,
    PointerSensor,
    closestCenter,
    useSensor,
    useSensors
} from '@dnd-kit/core';
import {
    sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { useCallback, useRef, useState } from 'react';

export interface UseDragAndDropProps {
    features: FeatureDefinition[];
    plans: PlatformPlan[];
    onFeatureAssign: (featureId: string, planId: string) => Promise<void>;
    onFeatureMove: (featureId: string, fromPlanId: string, toPlanId: string) => Promise<void>;
    onFeatureRemove: (featureId: string, planId: string) => Promise<void>;
    onBulkAssign?: (featureIds: string[], planId: string) => Promise<void>;
    validateDrop?: (item: DraggedItem, target: DropTarget) => ValidationResult;
}

export interface UseDragAndDropReturn {
    // Drag state
    dragState: DragState;

    // Event handlers for DndContext
    handleDragStart: (event: DragStartEvent) => void;
    handleDragOver: (event: DragOverEvent) => void;
    handleDragEnd: (event: DragEndEvent) => void;

    // Validation functions
    canDrop: (item: DraggedItem, target: DropTarget) => boolean;
    validateDropOperation: (item: DraggedItem, target: DropTarget) => ValidationResult;

    // Utility functions
    isValidDropZone: (dropZoneId: string) => boolean;
    getDropTargetInfo: (dropZoneId: string) => DropTarget | null;

    // DndKit sensors and collision detection
    sensors: ReturnType<typeof useSensors>;
    collisionDetection: CollisionDetection;
}

export function useDragAndDrop({
    features,
    plans,
    onFeatureAssign,
    onFeatureMove,
    onFeatureRemove,
    onBulkAssign,
    validateDrop,
}: UseDragAndDropProps): UseDragAndDropReturn {

    // Drag state management
    const [dragState, setDragState] = useState<DragState>({
        isDragging: false,
        draggedItem: null,
        dropTargets: [],
        validDropZones: [],
        invalidDropZones: [],
    });

    // Refs for tracking drag operations
    const dragStartTimeRef = useRef<number>(0);
    const lastDropResultRef = useRef<DropResult | null>(null);

    // Configure sensors for drag operations
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8, // Minimum distance before drag starts
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    // Collision detection algorithm
    const collisionDetection = closestCenter;

    // Validation function with fallback
    const validateDropOperation = useCallback((item: DraggedItem, target: DropTarget): ValidationResult => {
        if (validateDrop) {
            return validateDrop(item, target);
        }

        // Default validation logic
        const defaultValidation: ValidationResult = {
            isValid: true,
            canDrop: true,
            message: 'Drop operation is valid',
            tierCompatible: true,
            isCoreFeature: false,
            currentlyAssigned: false,
        };

        // Check for core features being removed
        if (target.type === 'removal') {
            for (const featureId of item.featureIds) {
                const feature = features.find(f => f.id === featureId);
                if (feature && feature.isCore) {
                    return {
                        ...defaultValidation,
                        isValid: false,
                        canDrop: false,
                        isCoreFeature: true,
                        message: `Cannot remove core feature "${feature.name}"`,
                    };
                }
            }
        }

        // Basic validation for plan drops
        if (target.type === 'plan' && target.planId) {
            const plan = plans.find(p => p.id === target.planId);
            if (!plan) {
                return {
                    ...defaultValidation,
                    isValid: false,
                    canDrop: false,
                    message: 'Target plan not found',
                };
            }

            // Check each feature in the dragged item
            for (const featureId of item.featureIds) {
                const feature = features.find(f => f.id === featureId);
                if (!feature) continue;

                // Check tier compatibility
                if (plan.tier < feature.requiredPlanTier) {
                    return {
                        ...defaultValidation,
                        isValid: false,
                        canDrop: false,
                        tierCompatible: false,
                        message: `Feature "${feature.name}" requires tier ${feature.requiredPlanTier}, but plan is tier ${plan.tier}`,
                    };
                }


            }
        }

        return defaultValidation;
    }, [validateDrop, features, plans]);

    // Check if drop is allowed
    const canDrop = useCallback((item: DraggedItem, target: DropTarget): boolean => {
        const validation = validateDropOperation(item, target);
        return validation.canDrop;
    }, [validateDropOperation]);

    // Get drop target information
    const getDropTargetInfo = useCallback((dropZoneId: string): DropTarget | null => {
        if (dropZoneId.startsWith('plan-')) {
            const planId = dropZoneId.replace('plan-', '');
            const plan = plans.find(p => p.id === planId);

            return {
                type: 'plan',
                planId,
                canAccept: !!plan,
                validationMessage: plan ? undefined : 'Plan not found',
            };
        }

        if (dropZoneId === 'removal-zone') {
            return {
                type: 'removal',
                canAccept: true,
            };
        }

        return null;
    }, [plans]);

    // Check if drop zone is valid
    const isValidDropZone = useCallback((dropZoneId: string): boolean => {
        return dragState.validDropZones.includes(dropZoneId);
    }, [dragState.validDropZones]);

    // Update drop targets based on dragged item
    const updateDropTargets = useCallback((item: DraggedItem | null) => {
        if (!item) {
            setDragState(prev => ({
                ...prev,
                dropTargets: [],
                validDropZones: [],
                invalidDropZones: [],
            }));
            return;
        }

        const validDropZones: string[] = [];
        const invalidDropZones: string[] = [];
        const dropTargets: DropTarget[] = [];

        // Check plan drop zones
        plans.forEach(plan => {
            const dropZoneId = `plan-${plan.id}`;
            const target: DropTarget = {
                type: 'plan',
                planId: plan.id,
                canAccept: true,
            };

            const validation = validateDropOperation(item, target);
            target.canAccept = validation.canDrop;
            target.validationMessage = validation.message;

            dropTargets.push(target);

            if (validation.canDrop) {
                validDropZones.push(dropZoneId);
            } else {
                invalidDropZones.push(dropZoneId);
            }
        });

        // Check removal zone (only if not moving from pool and not core features)
        const hasNonCoreFeatures = item.featureIds.some(featureId => {
            const feature = features.find(f => f.id === featureId);
            return feature && !feature.isCore;
        });

        if (item.sourceType === 'plan' && hasNonCoreFeatures) {
            const removalTarget: DropTarget = {
                type: 'removal',
                canAccept: true,
            };

            const validation = validateDropOperation(item, removalTarget);
            removalTarget.canAccept = validation.canDrop;
            removalTarget.validationMessage = validation.message;

            dropTargets.push(removalTarget);

            if (validation.canDrop) {
                validDropZones.push('removal-zone');
            } else {
                invalidDropZones.push('removal-zone');
            }
        }

        setDragState(prev => ({
            ...prev,
            dropTargets,
            validDropZones,
            invalidDropZones,
        }));
    }, [plans, features, validateDropOperation]);

    // Handle drag start
    const handleDragStart = useCallback((event: DragStartEvent) => {
        const { active } = event;
        dragStartTimeRef.current = Date.now();

        // Parse the active item data
        const activeData = active.data.current;
        if (!activeData) return;

        const draggedItem: DraggedItem = {
            type: activeData.type || 'feature',
            featureIds: activeData.featureIds || [active.id as string],
            sourceType: activeData.sourceType || 'pool',
            sourcePlanId: activeData.sourcePlanId,
            features: activeData.features,
        };

        setDragState(prev => ({
            ...prev,
            isDragging: true,
            draggedItem,
        }));

        // Update drop targets
        updateDropTargets(draggedItem);
    }, [updateDropTargets]);

    // Handle drag over
    const handleDragOver = useCallback((event: DragOverEvent) => {
        const { over } = event;

        if (!over || !dragState.draggedItem) return;

        const dropZoneId = over.id as string;
        const target = getDropTargetInfo(dropZoneId);

        if (!target) return;

        // Update target validation in real-time
        const validation = validateDropOperation(dragState.draggedItem, target);
        target.canAccept = validation.canDrop;
        target.validationMessage = validation.message;
    }, [dragState.draggedItem, getDropTargetInfo, validateDropOperation]);

    // Handle drag end
    const handleDragEnd = useCallback(async (event: DragEndEvent) => {
        const { active, over } = event;
        const dragDuration = Date.now() - dragStartTimeRef.current;

        // Reset drag state
        setDragState(prev => ({
            ...prev,
            isDragging: false,
            draggedItem: null,
            dropTargets: [],
            validDropZones: [],
            invalidDropZones: [],
        }));

        // If no drop target or no dragged item, exit
        if (!over || !dragState.draggedItem) {
            return;
        }

        const dropZoneId = over.id as string;
        const target = getDropTargetInfo(dropZoneId);

        if (!target) {
            console.warn('Invalid drop target:', dropZoneId);
            return;
        }

        // Validate the drop operation
        const validation = validateDropOperation(dragState.draggedItem, target);
        if (!validation.canDrop) {
            console.warn('Drop operation not allowed:', validation.message);
            return;
        }

        // Prepare drop result
        const dropResult: DropResult = {
            success: false,
            item: dragState.draggedItem,
            target,
            operation: 'assign', // Will be updated based on actual operation
        };

        try {
            // Execute the appropriate operation based on target type
            if (target.type === 'plan' && target.planId) {
                if (dragState.draggedItem.sourceType === 'pool') {
                    // Assign features from pool to plan
                    dropResult.operation = 'assign';

                    if (dragState.draggedItem.featureIds.length === 1) {
                        await onFeatureAssign(dragState.draggedItem.featureIds[0]!, target.planId);
                    } else if (onBulkAssign) {
                        await onBulkAssign(dragState.draggedItem.featureIds, target.planId);
                    } else {
                        // Fallback to individual assignments
                        for (const featureId of dragState.draggedItem.featureIds) {
                            await onFeatureAssign(featureId, target.planId);
                        }
                    }
                } else if (dragState.draggedItem.sourceType === 'plan' && dragState.draggedItem.sourcePlanId) {
                    // Move features between plans
                    dropResult.operation = 'move';

                    for (const featureId of dragState.draggedItem.featureIds) {
                        await onFeatureMove(featureId, dragState.draggedItem.sourcePlanId, target.planId);
                    }
                }
            } else if (target.type === 'removal' && dragState.draggedItem.sourcePlanId) {
                // Remove features from plan
                dropResult.operation = 'remove';

                for (const featureId of dragState.draggedItem.featureIds) {
                    await onFeatureRemove(featureId, dragState.draggedItem.sourcePlanId);
                }
            }

            dropResult.success = true;
            lastDropResultRef.current = dropResult;

        } catch (error) {
            dropResult.success = false;
            dropResult.error = error instanceof Error ? error.message : 'Unknown error occurred';
            lastDropResultRef.current = dropResult;

            console.error('Drop operation failed:', error);
        }
    }, [
        dragState.draggedItem,
        getDropTargetInfo,
        validateDropOperation,
        onFeatureAssign,
        onFeatureMove,
        onFeatureRemove,
        onBulkAssign,
    ]);

    return {
        dragState,
        handleDragStart,
        handleDragOver,
        handleDragEnd,
        canDrop,
        validateDropOperation,
        isValidDropZone,
        getDropTargetInfo,
        sensors,
        collisionDetection,
    };
}