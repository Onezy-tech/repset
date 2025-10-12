import {
    DraggedItem,
    DropTarget,
    FeatureDefinition,
    PlatformPlan,
    PlatformPlanFeature,
    ValidationResult,
    VisualFeedback,
} from '@/types/dragDrop';

/**
 * Tier compatibility checking utilities
 */
export const tierCompatibility = {
    /**
     * Check if a feature is compatible with a plan's tier
     */
    isFeatureCompatibleWithPlan: (feature: FeatureDefinition, plan: PlatformPlan): boolean => {
        return plan.tier >= feature.requiredPlanTier;
    },

    /**
     * Check if multiple features are compatible with a plan's tier
     */
    areAllFeaturesCompatible: (features: FeatureDefinition[], plan: PlatformPlan): boolean => {
        return features.every(feature => tierCompatibility.isFeatureCompatibleWithPlan(feature, plan));
    },

    /**
     * Get incompatible features for a plan
     */
    getIncompatibleFeatures: (features: FeatureDefinition[], plan: PlatformPlan): FeatureDefinition[] => {
        return features.filter(feature => !tierCompatibility.isFeatureCompatibleWithPlan(feature, plan));
    },

    /**
     * Get the minimum tier required for a set of features
     */
    getMinimumTierRequired: (features: FeatureDefinition[]): number => {
        return Math.max(...features.map(feature => feature.requiredPlanTier));
    },

    /**
     * Get tier compatibility message
     */
    getTierCompatibilityMessage: (feature: FeatureDefinition, plan: PlatformPlan): string => {
        if (tierCompatibility.isFeatureCompatibleWithPlan(feature, plan)) {
            return `Feature "${feature.name}" is compatible with plan "${plan.name}" (tier ${plan.tier})`;
        }
        return `Feature "${feature.name}" requires tier ${feature.requiredPlanTier} but plan "${plan.name}" is tier ${plan.tier}`;
    },
};

/**
 * Core feature protection utilities
 */
export const coreFeatureProtection = {
    /**
     * Check if a feature is a core feature
     */
    isCoreFeature: (feature: FeatureDefinition): boolean => {
        return feature.isCore;
    },

    /**
     * Check if any features in a list are core features
     */
    hasAnyCore: (features: FeatureDefinition[]): boolean => {
        return features.some(feature => coreFeatureProtection.isCoreFeature(feature));
    },

    /**
     * Get core features from a list
     */
    getCoreFeatures: (features: FeatureDefinition[]): FeatureDefinition[] => {
        return features.filter(feature => coreFeatureProtection.isCoreFeature(feature));
    },

    /**
     * Get non-core features from a list
     */
    getNonCoreFeatures: (features: FeatureDefinition[]): FeatureDefinition[] => {
        return features.filter(feature => !coreFeatureProtection.isCoreFeature(feature));
    },

    /**
     * Check if core features can be removed (they can't)
     */
    canRemoveCoreFeatures: (): boolean => {
        return false;
    },

    /**
     * Get core feature protection message
     */
    getCoreFeatureMessage: (features: FeatureDefinition[], operation: 'remove' | 'move'): string => {
        const coreFeatures = coreFeatureProtection.getCoreFeatures(features);
        if (coreFeatures.length === 0) {
            return '';
        }

        const featureNames = coreFeatures.map(f => f.name).join(', ');
        const verb = operation === 'remove' ? 'removed' : 'moved';

        if (coreFeatures.length === 1) {
            return `Core feature "${featureNames}" cannot be ${verb}`;
        }
        return `Core features "${featureNames}" cannot be ${verb}`;
    },
};

/**
 * Visual feedback helper functions
 */
export const visualFeedback = {
    /**
     * Get CSS classes for drag state
     */
    getDragStateClasses: (isDragging: boolean, isValidTarget: boolean, isOver: boolean): string => {
        const classes: string[] = [];

        if (isDragging) {
            classes.push('drag-active');
        }

        if (isValidTarget) {
            classes.push('drop-target-valid');
        } else {
            classes.push('drop-target-invalid');
        }

        if (isOver) {
            classes.push('drop-target-hover');
        }

        return classes.join(' ');
    },

    /**
     * Get visual feedback configuration
     */
    getVisualFeedbackConfig: (draggedItem: DraggedItem | null): VisualFeedback => {
        return {
            showDropZones: !!draggedItem,
            highlightValidTargets: !!draggedItem,
            showInvalidTargets: !!draggedItem,
            animateTransitions: true,
        };
    },

    /**
     * Get drop zone indicator style
     */
    getDropZoneStyle: (isValid: boolean, isActive: boolean): React.CSSProperties => {
        const baseStyle: React.CSSProperties = {
            transition: 'all 0.2s ease-in-out',
            border: '2px dashed transparent',
        };

        if (isActive) {
            if (isValid) {
                return {
                    ...baseStyle,
                    borderColor: '#10b981', // green-500
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                };
            } else {
                return {
                    ...baseStyle,
                    borderColor: '#ef4444', // red-500
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                };
            }
        }

        return baseStyle;
    },

    /**
     * Get feature card drag style
     */
    getFeatureCardDragStyle: (isDragging: boolean, isSelected: boolean): React.CSSProperties => {
        const baseStyle: React.CSSProperties = {
            transition: 'all 0.2s ease-in-out',
            cursor: 'grab',
        };

        if (isDragging) {
            return {
                ...baseStyle,
                opacity: 0.5,
                transform: 'rotate(5deg)',
                cursor: 'grabbing',
            };
        }

        if (isSelected) {
            return {
                ...baseStyle,
                backgroundColor: 'rgba(59, 130, 246, 0.1)', // blue-500 with opacity
                borderColor: '#3b82f6', // blue-500
            };
        }

        return baseStyle;
    },
};

/**
 * Validation utilities
 */
export const validation = {
    /**
     * Validate a drop operation comprehensively
     */
    validateDropOperation: (
        draggedItem: DraggedItem,
        target: DropTarget,
        features: FeatureDefinition[],
        plans: PlatformPlan[],
        planFeatures: Record<string, PlatformPlanFeature[]>
    ): ValidationResult => {
        // Get the features being dragged
        const draggedFeatures = features.filter(f => draggedItem.featureIds.includes(f.id));

        if (draggedFeatures.length === 0) {
            return {
                isValid: false,
                canDrop: false,
                message: 'No valid features found',
                tierCompatible: false,
                isCoreFeature: false,
                currentlyAssigned: false,
            };
        }

        // Validate based on target type
        if (target.type === 'plan' && target.planId) {
            return validation.validatePlanDrop(draggedItem, target, draggedFeatures, plans, planFeatures);
        }

        if (target.type === 'removal') {
            return validation.validateRemovalDrop(draggedItem, draggedFeatures);
        }

        return {
            isValid: false,
            canDrop: false,
            message: 'Invalid drop target',
            tierCompatible: false,
            isCoreFeature: false,
            currentlyAssigned: false,
        };
    },

    /**
     * Validate dropping features on a plan
     */
    validatePlanDrop: (
        draggedItem: DraggedItem,
        target: DropTarget,
        draggedFeatures: FeatureDefinition[],
        plans: PlatformPlan[],
        planFeatures: Record<string, PlatformPlanFeature[]>
    ): ValidationResult => {
        const plan = plans.find(p => p.id === target.planId);

        if (!plan) {
            return {
                isValid: false,
                canDrop: false,
                message: 'Target plan not found',
                tierCompatible: false,
                isCoreFeature: false,
                currentlyAssigned: false,
            };
        }

        // Check tier compatibility
        const incompatibleFeatures = tierCompatibility.getIncompatibleFeatures(draggedFeatures, plan);
        if (incompatibleFeatures.length > 0) {
            const featureNames = incompatibleFeatures.map(f => f.name).join(', ');
            return {
                isValid: false,
                canDrop: false,
                message: `Features ${featureNames} require higher tier than plan ${plan.name} (tier ${plan.tier})`,
                tierCompatible: false,
                isCoreFeature: false,
                currentlyAssigned: false,
            };
        }

        // Check if features are already assigned to this plan
        const currentPlanFeatures = planFeatures[plan.id] || [];
        const alreadyAssigned = draggedFeatures.filter(feature =>
            currentPlanFeatures.some(pf => pf.featureId === feature.id)
        );

        if (alreadyAssigned.length > 0 && draggedItem.sourceType === 'pool') {
            const featureNames = alreadyAssigned.map(f => f.name).join(', ');
            return {
                isValid: false,
                canDrop: false,
                message: `Features ${featureNames} are already assigned to plan ${plan.name}`,
                tierCompatible: true,
                isCoreFeature: false,
                currentlyAssigned: true,
            };
        }

        // Check if moving from the same plan
        if (draggedItem.sourceType === 'plan' && draggedItem.sourcePlanId === plan.id) {
            return {
                isValid: false,
                canDrop: false,
                message: 'Cannot move features to the same plan',
                tierCompatible: true,
                isCoreFeature: false,
                currentlyAssigned: true,
            };
        }

        return {
            isValid: true,
            canDrop: true,
            message: `Can assign ${draggedFeatures.length} feature(s) to plan ${plan.name}`,
            tierCompatible: true,
            isCoreFeature: false,
            currentlyAssigned: false,
        };
    },

    /**
     * Validate removing features (dropping on removal zone)
     */
    validateRemovalDrop: (
        draggedItem: DraggedItem,
        draggedFeatures: FeatureDefinition[]
    ): ValidationResult => {
        // Can only remove from plans, not from pool
        if (draggedItem.sourceType !== 'plan') {
            return {
                isValid: false,
                canDrop: false,
                message: 'Can only remove features that are assigned to plans',
                tierCompatible: true,
                isCoreFeature: false,
                currentlyAssigned: false,
            };
        }

        // Check for core features
        const coreFeatures = coreFeatureProtection.getCoreFeatures(draggedFeatures);
        if (coreFeatures.length > 0) {
            return {
                isValid: false,
                canDrop: false,
                message: coreFeatureProtection.getCoreFeatureMessage(coreFeatures, 'remove'),
                tierCompatible: true,
                isCoreFeature: true,
                currentlyAssigned: true,
            };
        }

        return {
            isValid: true,
            canDrop: true,
            message: `Can remove ${draggedFeatures.length} feature(s) from plan`,
            tierCompatible: true,
            isCoreFeature: false,
            currentlyAssigned: true,
        };
    },
};

/**
 * Utility functions for drag and drop operations
 */
export const dragDropUtils = {
    /**
     * Create a dragged item from feature data
     */
    createDraggedItem: (
        featureIds: string[],
        sourceType: 'pool' | 'plan',
        sourcePlanId?: string,
        features?: FeatureDefinition[]
    ): DraggedItem => {
        return {
            type: featureIds.length > 1 ? 'feature-group' : 'feature',
            featureIds,
            sourceType,
            sourcePlanId,
            features,
        };
    },

    /**
     * Create a drop target from zone data
     */
    createDropTarget: (
        type: 'plan' | 'removal',
        planId?: string,
        canAccept: boolean = true,
        validationMessage?: string
    ): DropTarget => {
        return {
            type,
            planId,
            canAccept,
            validationMessage,
        };
    },

    /**
     * Parse drop zone ID to get target information
     */
    parseDropZoneId: (dropZoneId: string): { type: string; id?: string } => {
        if (dropZoneId.startsWith('plan-')) {
            return {
                type: 'plan',
                id: dropZoneId.replace('plan-', ''),
            };
        }

        if (dropZoneId === 'removal-zone') {
            return {
                type: 'removal',
            };
        }

        return {
            type: 'unknown',
        };
    },

    /**
     * Generate drop zone ID from target information
     */
    generateDropZoneId: (type: 'plan' | 'removal', planId?: string): string => {
        if (type === 'plan' && planId) {
            return `plan-${planId}`;
        }

        if (type === 'removal') {
            return 'removal-zone';
        }

        return 'unknown-zone';
    },

    /**
     * Check if two drag items are equivalent
     */
    areDragItemsEqual: (item1: DraggedItem, item2: DraggedItem): boolean => {
        return (
            item1.type === item2.type &&
            item1.sourceType === item2.sourceType &&
            item1.sourcePlanId === item2.sourcePlanId &&
            item1.featureIds.length === item2.featureIds.length &&
            item1.featureIds.every(id => item2.featureIds.includes(id))
        );
    },

    /**
     * Get feature names from feature IDs
     */
    getFeatureNames: (featureIds: string[], features: FeatureDefinition[]): string[] => {
        return featureIds
            .map(id => features.find(f => f.id === id)?.name)
            .filter((name): name is string => !!name);
    },

    /**
     * Format feature list for display
     */
    formatFeatureList: (featureIds: string[], features: FeatureDefinition[], maxDisplay: number = 3): string => {
        const names = dragDropUtils.getFeatureNames(featureIds, features);

        if (names.length <= maxDisplay) {
            return names.join(', ');
        }

        const displayed = names.slice(0, maxDisplay);
        const remaining = names.length - maxDisplay;

        return `${displayed.join(', ')} and ${remaining} more`;
    },
};

/**
 * Animation and transition utilities
 */
export const animations = {
    /**
     * Get transition duration based on operation type
     */
    getTransitionDuration: (operation: 'drag' | 'drop' | 'hover'): number => {
        switch (operation) {
            case 'drag':
                return 200;
            case 'drop':
                return 300;
            case 'hover':
                return 150;
            default:
                return 200;
        }
    },

    /**
     * Get animation easing function
     */
    getEasingFunction: (type: 'ease-in' | 'ease-out' | 'ease-in-out'): string => {
        switch (type) {
            case 'ease-in':
                return 'cubic-bezier(0.4, 0, 1, 1)';
            case 'ease-out':
                return 'cubic-bezier(0, 0, 0.2, 1)';
            case 'ease-in-out':
                return 'cubic-bezier(0.4, 0, 0.2, 1)';
            default:
                return 'cubic-bezier(0.4, 0, 0.2, 1)';
        }
    },

    /**
     * Create CSS transition string
     */
    createTransition: (
        properties: string[],
        duration: number,
        easing: 'ease-in' | 'ease-out' | 'ease-in-out' = 'ease-in-out'
    ): string => {
        const easingFunction = animations.getEasingFunction(easing);
        return properties
            .map(prop => `${prop} ${duration}ms ${easingFunction}`)
            .join(', ');
    },
};