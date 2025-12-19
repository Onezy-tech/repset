import {  PermissionLevel  } from "@/lib/prisma/generated/client";

// Core drag and drop types
export interface DraggedItem {
    type: 'feature' | 'feature-group';
    featureIds: string[];
    sourceType: 'pool' | 'plan';
    sourcePlanId?: string;
    features?: FeatureDefinition[];
}

export interface DropTarget {
    type: 'plan' | 'removal';
    planId?: string;
    canAccept: boolean;
    validationMessage?: string;
}

export interface DropResult {
    success: boolean;
    item: DraggedItem;
    target: DropTarget;
    operation: 'assign' | 'move' | 'remove';
    error?: string;
}

// Feature and plan types (extending existing types)
export interface FeatureDefinition {
    id: string;
    code: string;
    name: string;
    description?: string;
    category: string;
    isCore: boolean;
    requiredPlanTier: number;
    metadata?: any;
    createdAt: Date;
    updatedAt: Date;
    platformPlanFeatures?: PlatformPlanFeature[];
}

export interface PlatformPlan {
    id: string;
    name: string;
    tier: number;
    price: number;
    status: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface PlatformPlanFeature {
    id: string;
    planId: string;
    featureId: string;
    isEnabled: boolean;
    permissionLevel: PermissionLevel;
    limitations?: any;
    createdAt: Date;
    updatedAt: Date;
    feature: FeatureDefinition;
    plan: PlatformPlan;
}

// Filter and search types
export interface FeatureFilters {
    categories: string[];
    tiers: number[];
    assignmentStatus: 'all' | 'assigned' | 'unassigned';
    coreOnly: boolean;
}

// Advanced filter types
export interface AdvancedFeatureFilters extends FeatureFilters {
    searchCriteria: SearchCriteria;
    dateRange?: DateRange;
    usageStats?: UsageStatsFilter;
    dependencies?: DependencyFilter;
    customFields?: Record<string, any>;
}

export interface SearchCriteria {
    query: string;
    fields: SearchField[];
    matchType: 'any' | 'all' | 'exact';
    caseSensitive: boolean;
    useRegex: boolean;
}

export interface SearchField {
    field: 'name' | 'description' | 'code' | 'category' | 'metadata';
    weight: number;
    enabled: boolean;
}

export interface DateRange {
    from?: Date;
    to?: Date;
    field: 'createdAt' | 'updatedAt';
}

export interface UsageStatsFilter {
    minUsage?: number;
    maxUsage?: number;
    sortBy: 'usage' | 'adoption' | 'performance';
}

export interface DependencyFilter {
    hasDependencies: boolean;
    dependsOn?: string[];
    requiredBy?: string[];
}

// Filter preset types
export interface FilterPreset {
    id: string;
    name: string;
    description?: string;
    filters: AdvancedFeatureFilters;
    isDefault: boolean;
    isSystem: boolean;
    createdAt: Date;
    updatedAt: Date;
    userId?: string;
    usageCount: number;
}

// Feature recommendation types
export interface FeatureRecommendation {
    featureId: string;
    feature: FeatureDefinition;
    score: number;
    reasons: RecommendationReason[];
    planId: string;
    plan: PlatformPlan;
}

export interface RecommendationReason {
    type: 'tier_match' | 'category_similarity' | 'usage_pattern' | 'dependency' | 'business_rule';
    description: string;
    weight: number;
    confidence: number;
}

export interface RecommendationCriteria {
    planId: string;
    includeAssigned: boolean;
    maxRecommendations: number;
    minScore: number;
    categories?: string[];
    excludeFeatures?: string[];
}

// Validation types
export interface ValidationResult {
    isValid: boolean;
    canDrop: boolean;
    message: string;
    tierCompatible: boolean;
    isCoreFeature: boolean;
    currentlyAssigned: boolean;
}

// Real-time update types
export interface ConflictResolution {
    conflictId: string;
    type: 'assignment' | 'removal' | 'update';
    resolution: 'accept' | 'reject' | 'merge';
    data: any;
}

// Drag state types
export interface DragState {
    isDragging: boolean;
    draggedItem: DraggedItem | null;
    dropTargets: DropTarget[];
    validDropZones: string[];
    invalidDropZones: string[];
}

// Visual feedback types
export interface VisualFeedback {
    showDropZones: boolean;
    highlightValidTargets: boolean;
    showInvalidTargets: boolean;
    animateTransitions: boolean;
}

// Bulk operation types
export interface BulkOperation {
    type: 'assign' | 'remove' | 'move';
    featureIds: string[];
    targetPlanId?: string;
    sourcePlanId?: string;
    permissionLevel?: PermissionLevel;
}

export interface BulkOperationResult {
    successful: string[];
    failed: Array<{
        featureId: string;
        reason: string;
    }>;
    summary: {
        total: number;
        successful: number;
        failed: number;
    };
}
