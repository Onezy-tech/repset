/**
 * Consolidated Feature Architecture Types
 * 
 * This file defines the type structure for the consolidated feature system
 * that replaces the basic/advanced feature separation with a single-feature-with-limitations approach.
 */

import { PermissionLevel } from "@prisma/client";

/**
 * Tier-based limitations for a specific plan tier
 */
export interface TierLimitation {
    /** Maximum number of members allowed */
    maxMembers?: number;
    /** Maximum number of staff allowed */
    maxStaff?: number;
    /** Maximum number of gym locations allowed */
    maxLocations?: number;
    /** Available sub-features at this tier */
    features: string[];
    /** Disabled capabilities at this tier */
    restrictions: string[];
    /** Additional tier-specific configuration */
    config?: Record<string, any>;
}

/**
 * Definition of a specific capability within a feature
 */
export interface CapabilityDefinition {
    /** Minimum tier required to access this capability */
    requiredTier: number;
    /** Human-readable description of the capability */
    description: string;
    /** Other capabilities this one depends on */
    dependsOn?: string[];
    /** Whether this capability is enabled by default */
    isDefault?: boolean;
}

/**
 * Legacy feature mapping for migration purposes
 */
export interface LegacyFeatureMapping {
    /** Original basic feature code (if applicable) */
    basicFeatureCode?: string;
    /** Original advanced feature code (if applicable) */
    advancedFeatureCode?: string;
    /** Migration notes */
    migrationNotes?: string;
}

/**
 * Enhanced metadata structure for consolidated features
 */
export interface ConsolidatedFeatureMetadata {
    /** Tier-based limitations mapping */
    tierLimitations: Record<number, TierLimitation>;
    /** Feature capabilities mapping */
    capabilities: Record<string, CapabilityDefinition>;
    /** Legacy feature mapping for migration */
    legacyMapping?: LegacyFeatureMapping;
    /** Feature-specific configuration */
    config?: {
        /** Whether this feature supports multi-tenancy */
        supportsMultiTenant?: boolean;
        /** Default permission level for new users */
        defaultPermissionLevel?: PermissionLevel;
        /** Feature category for grouping */
        category?: string;
        /** Whether this feature requires external integrations */
        requiresIntegration?: boolean;
    };
}

/**
 * Consolidated feature definition structure
 */
export interface ConsolidatedFeatureDefinition {
    id: string;
    /** Consolidated feature code (e.g., "MEMBER_MANAGEMENT") */
    code: string;
    /** Human-readable feature name */
    name: string;
    /** Feature description */
    description?: string;
    /** Feature category (core, analytics, staff, etc.) */
    category: string;
    /** Whether this is a core feature (always included) */
    isCore: boolean;
    /** Minimum plan tier required for basic access */
    requiredPlanTier: number;
    /** Enhanced metadata for tier-based capabilities */
    metadata: ConsolidatedFeatureMetadata;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Result of consolidated feature access check
 */
export interface ConsolidatedFeatureAccess {
    /** Whether the user has access to the feature */
    hasAccess: boolean;
    /** Permission level granted */
    permissionLevel: PermissionLevel;
    /** Available capabilities for the user's tier */
    availableCapabilities: string[];
    /** Restricted capabilities for the user's tier */
    restrictedCapabilities: string[];
    /** Current limitations applied */
    limitations: Record<string, any>;
    /** Tier information */
    tierInfo: {
        /** User's current tier */
        currentTier: number;
        /** Required tier for full access */
        requiredTierForFullAccess: number;
    };
    /** Reason for access denial (if applicable) */
    reason?: string;
    /** Upgrade information (if access denied) */
    upgradeRequired?: {
        currentPlan: string;
        requiredPlan: string;
        upgradeUrl: string;
    };
}

/**
 * Plan feature assignment with consolidated structure
 */
export interface ConsolidatedPlanFeatureAssignment {
    planId: string;
    featureCode: string;
    isEnabled: boolean;
    permissionLevel: PermissionLevel;
    /** Tier-specific limitations for this plan */
    limitations: Record<string, any>;
    /** Plan tier for this assignment */
    planTier: number;
}

/**
 * Feature consolidation mapping for migration
 */
export interface FeatureConsolidationMap {
    /** Original feature codes that map to this consolidated feature */
    originalCodes: string[];
    /** New consolidated feature code */
    consolidatedCode: string;
    /** Migration strategy */
    migrationStrategy: 'merge' | 'replace' | 'upgrade';
    /** Data migration notes */
    migrationNotes?: string;
}

/**
 * Validation result for consolidated feature metadata
 */
export interface ConsolidatedFeatureValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
    /** Affected users count */
    affectedUsers?: number;
    /** Affected plans count */
    affectedPlans?: number;
}

/**
 * Consolidated feature codes enum
 */
export enum ConsolidatedFeatureCodes {
    // Core Management Features
    MEMBER_MANAGEMENT = "MEMBER_MANAGEMENT",
    STAFF_MANAGEMENT = "STAFF_MANAGEMENT",
    GYM_MANAGEMENT = "GYM_MANAGEMENT",

    // Operational Features
    ATTENDANCE_TRACKING = "ATTENDANCE_TRACKING",
    PAYMENT_PROCESSING = "PAYMENT_PROCESSING",
    CLASS_MANAGEMENT = "CLASS_MANAGEMENT",

    // Analytics Features
    ANALYTICS = "ANALYTICS",
    REPORTING = "REPORTING",

    // Communication Features
    NOTIFICATIONS = "NOTIFICATIONS",
    MESSAGING = "MESSAGING",

    // Advanced Features
    API_ACCESS = "API_ACCESS",
    CUSTOM_BRANDING = "CUSTOM_BRANDING",
    INTEGRATIONS = "INTEGRATIONS",
}

/**
 * Default tier limitations for common features
 */
export const DEFAULT_TIER_LIMITATIONS: Record<string, Record<number, TierLimitation>> = {
    [ConsolidatedFeatureCodes.MEMBER_MANAGEMENT]: {
        1: {
            maxMembers: 100,
            features: ["basic_profiles", "contact_management", "membership_tracking"],
            restrictions: ["measurements", "custom_fields", "document_upload", "photo_support", "advanced_search"],
        },
        2: {
            maxMembers: 1000,
            features: ["basic_profiles", "contact_management", "membership_tracking", "measurements", "custom_fields", "document_upload", "photo_support"],
            restrictions: ["advanced_search", "bulk_operations", "api_access"],
        },
        3: {
            maxMembers: -1, // Unlimited
            features: ["basic_profiles", "contact_management", "membership_tracking", "measurements", "custom_fields", "document_upload", "photo_support", "advanced_search", "bulk_operations", "api_access"],
            restrictions: [],
        },
    },
    [ConsolidatedFeatureCodes.ATTENDANCE_TRACKING]: {
        1: {
            features: ["manual_checkin", "basic_reports"],
            restrictions: ["staff_attendance", "automated_tracking", "advanced_analytics", "pattern_analysis"],
        },
        2: {
            features: ["manual_checkin", "basic_reports", "staff_attendance", "automated_tracking", "qr_code_scanning"],
            restrictions: ["advanced_analytics", "pattern_analysis", "predictive_insights"],
        },
        3: {
            features: ["manual_checkin", "basic_reports", "staff_attendance", "automated_tracking", "qr_code_scanning", "advanced_analytics", "pattern_analysis", "predictive_insights"],
            restrictions: [],
        },
    },
    [ConsolidatedFeatureCodes.PAYMENT_PROCESSING]: {
        1: {
            features: ["manual_payments", "basic_receipts", "payment_tracking"],
            restrictions: ["automated_billing", "recurring_payments", "payment_analytics", "refund_management"],
        },
        2: {
            features: ["manual_payments", "basic_receipts", "payment_tracking", "automated_billing", "recurring_payments"],
            restrictions: ["payment_analytics", "refund_management", "advanced_reporting"],
        },
        3: {
            features: ["manual_payments", "basic_receipts", "payment_tracking", "automated_billing", "recurring_payments", "payment_analytics", "refund_management", "advanced_reporting"],
            restrictions: [],
        },
    },
    [ConsolidatedFeatureCodes.ANALYTICS]: {
        1: {
            features: ["basic", "basic_reports", "dashboard_view"],
            restrictions: ["advanced", "member_analytics", "financial_reports", "predictive_analytics", "custom_reports"],
        },
        2: {
            features: ["basic", "basic_reports", "dashboard_view", "advanced", "member_analytics", "financial_reports"],
            restrictions: ["predictive_analytics", "custom_reports", "data_export"],
        },
        3: {
            features: ["basic", "basic_reports", "dashboard_view", "advanced", "member_analytics", "financial_reports", "predictive_analytics", "custom_reports", "data_export"],
            restrictions: [],
        },
    },
};

/**
 * Default capability definitions for common features
 */
export const DEFAULT_CAPABILITIES: Record<string, Record<string, CapabilityDefinition>> = {
    [ConsolidatedFeatureCodes.MEMBER_MANAGEMENT]: {
        basic_profiles: {
            requiredTier: 1,
            description: "Create and manage basic member profiles",
            isDefault: true,
        },
        contact_management: {
            requiredTier: 1,
            description: "Manage member contact information",
            dependsOn: ["basic_profiles"],
            isDefault: true,
        },
        measurements: {
            requiredTier: 2,
            description: "Track and manage member measurements and progress",
            dependsOn: ["basic_profiles"],
        },
        custom_fields: {
            requiredTier: 2,
            description: "Add custom fields to member profiles",
            dependsOn: ["basic_profiles"],
        },
        document_upload: {
            requiredTier: 2,
            description: "Upload and manage member documents",
            dependsOn: ["basic_profiles"],
        },
        advanced_search: {
            requiredTier: 3,
            description: "Advanced search and filtering capabilities",
            dependsOn: ["basic_profiles"],
        },
    },
    [ConsolidatedFeatureCodes.ATTENDANCE_TRACKING]: {
        manual_checkin: {
            requiredTier: 1,
            description: "Manual check-in/check-out functionality",
            isDefault: true,
        },
        automated_tracking: {
            requiredTier: 2,
            description: "Automated attendance tracking",
            dependsOn: ["manual_checkin"],
        },
        staff_attendance: {
            requiredTier: 2,
            description: "Staff attendance tracking and management",
            dependsOn: ["manual_checkin"],
        },
        advanced_analytics: {
            requiredTier: 3,
            description: "Advanced attendance analytics and insights",
            dependsOn: ["automated_tracking"],
        },
    },
    [ConsolidatedFeatureCodes.PAYMENT_PROCESSING]: {
        manual_payments: {
            requiredTier: 1,
            description: "Manual payment recording and tracking",
            isDefault: true,
        },
        automated_billing: {
            requiredTier: 2,
            description: "Automated billing and payment collection",
            dependsOn: ["manual_payments"],
        },
        payment_analytics: {
            requiredTier: 3,
            description: "Advanced payment analytics and reporting",
            dependsOn: ["automated_billing"],
        },
    },
    [ConsolidatedFeatureCodes.ANALYTICS]: {
        basic: {
            requiredTier: 1,
            description: "Basic analytics and reporting",
            isDefault: true,
        },
        advanced: {
            requiredTier: 2,
            description: "Advanced analytics with detailed insights",
            dependsOn: ["basic"],
        },
        member_analytics: {
            requiredTier: 2,
            description: "Member-specific analytics and insights",
            dependsOn: ["basic"],
        },
        financial_reports: {
            requiredTier: 2,
            description: "Financial reporting and revenue analytics",
            dependsOn: ["basic"],
        },
        predictive_analytics: {
            requiredTier: 3,
            description: "Predictive analytics and forecasting",
            dependsOn: ["advanced"],
        },
    },
};

