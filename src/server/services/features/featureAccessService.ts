/**
 * Optimized Feature Access Service
 * 
 * OPTIMIZATION CHANGES:
 * 1. Removed hardcoded feature arrays - moved to centralized FEATURE_CONFIG
 * 2. Eliminated duplicate logic between legacy and consolidated approaches
 * 3. Added helper methods for better code organization and reusability
 * 4. Simplified tier extraction with configurable mapping
 * 5. Deprecated legacy methods while maintaining backward compatibility
 * 6. Improved error handling and performance with sync methods where possible
 * 
 * WHY HARDCODED FEATURES EXISTED:
 * - Basic/Professional/Enterprise features were hardcoded for rapid prototyping
 * - Tier limitations were embedded in code for simplicity during development
 * - This approach doesn't scale and makes feature management inflexible
 * 
 * RECOMMENDED NEXT STEPS:
 * 1. Move FEATURE_CONFIG to database tables for runtime configuration
 * 2. Create admin UI for managing feature tiers and limitations
 * 3. Implement feature flag system for gradual rollouts
 * 4. Add caching layer for frequently accessed feature definitions
 */

import { prisma } from "@/db";
import {
    CapabilityDefinition,
    ConsolidatedFeatureAccess,
    ConsolidatedFeatureCodes,
    ConsolidatedFeatureDefinition,
    DEFAULT_CAPABILITIES,
    DEFAULT_TIER_LIMITATIONS,
    TierLimitation
} from "@/types/consolidated-features";
import { PermissionLevel } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { featureConfigService } from "./featureConfigService";

export interface FeatureAccessResult {
    hasAccess: boolean;
    permissionLevel?: PermissionLevel;
    limitations?: any;
    reason?: string;
    upgradeRequired?: {
        currentPlan: string;
        requiredPlan: string;
        upgradeUrl: string;
    };
}

export interface LimitCheckResult {
    withinLimit: boolean;
    current: number;
    limit: number;
    resourceType: string;
}

export class FeatureAccessError extends TRPCError {
    constructor(
        public featureCode: string,
        public reason: string,
        public upgradeRequired?: {
            currentPlan: string;
            requiredPlan: string;
            upgradeUrl: string;
        }
    ) {
        super({
            code: "FORBIDDEN",
            message: `Access denied to feature '${featureCode}': ${reason}`,
        });
    }
}

export class FeatureLimitExceededError extends TRPCError {
    constructor(
        public featureCode: string,
        public resourceType: string,
        public limit: number,
        public current: number
    ) {
        super({
            code: "FORBIDDEN",
            message: `Feature limit exceeded for '${featureCode}': ${current}/${limit} ${resourceType}`,
        });
    }
}

export class ConsolidatedFeatureError extends TRPCError {
    constructor(
        public featureCode: string,
        public requestedCapability: string,
        public userTier: number,
        public requiredTier: number
    ) {
        super({
            code: "FORBIDDEN",
            message: `Capability '${requestedCapability}' requires tier ${requiredTier} (current: ${userTier})`,
        });
    }
}

export class CapabilityAccessError extends TRPCError {
    constructor(
        public featureCode: string,
        public capability: string,
        public reason: string
    ) {
        super({
            code: "FORBIDDEN",
            message: `Access denied to capability '${capability}' in feature '${featureCode}': ${reason}`,
        });
    }
}


/**
 * Feature configuration constants (fallback values)
 * Primary configuration now comes from database via featureConfigService
 */
const FEATURE_CONFIG = {
    // Default tier for new users
    DEFAULT_TIER: 1,

    // Superadmin tier (unlimited access)
    SUPERADMIN_TIER: 999,

    // Fallback core features (used when database is unavailable)
    FALLBACK_CORE_FEATURES: [
        ConsolidatedFeatureCodes.GYM_MANAGEMENT,
        ConsolidatedFeatureCodes.MEMBER_MANAGEMENT,
        ConsolidatedFeatureCodes.STAFF_MANAGEMENT,
        ConsolidatedFeatureCodes.PAYMENT_PROCESSING,
        ConsolidatedFeatureCodes.ANALYTICS,
        'GYM_CREATION'
    ]
} as const;

export class FeatureAccessService {
    /**
     * Check consolidated feature access with tier-based capability checking
     */
    async checkConsolidatedFeatureAccess(
        adminId: string,
        featureCode: string,
        requestedCapability?: string
    ): Promise<ConsolidatedFeatureAccess> {
        try {
            // Check if user is superadmin - superadmins have access to all features
            const user = await prisma.user.findUnique({
                where: { id: adminId },
                select: { platformRoles: true }
            });

            if (user?.platformRoles === "SUPERADMIN") {
                const allCapabilities = await this.getAllCapabilitiesForFeature(featureCode);
                return {
                    hasAccess: true,
                    permissionLevel: PermissionLevel.FULL,
                    availableCapabilities: allCapabilities,
                    restrictedCapabilities: [],
                    limitations: {},
                    tierInfo: {
                        currentTier: 999, // Superadmin tier
                        requiredTierForFullAccess: 1
                    }
                };
            }

            // Get admin profile and plan information
            let adminProfile = await prisma.adminProfile.findUnique({
                where: { userId: adminId },
                include: {
                    createdGyms: {
                        select: { id: true, name: true }
                    },
                    managedGyms: {
                        select: { id: true, name: true }
                    },
                    platformSubscription: {
                        include: {
                            plan: {
                                include: {
                                    platformPlanFeatures: {
                                        include: {
                                            feature: true
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            });

            // Get feature definition early to use in error handling
            const featureDefinition = await this.getConsolidatedFeatureDefinition(featureCode);

            if (!adminProfile) {
                // Auto-create admin profile for core features
                if (await this.isCoreFeature(featureCode)) {
                    adminProfile = await this.createAdminProfile(adminId);
                } else {
                    return this.createAccessDeniedResult(
                        "Admin profile not found",
                        0,
                        featureDefinition?.requiredPlanTier || 1
                    );
                }
            }
            if (!featureDefinition) {
                return {
                    hasAccess: false,
                    permissionLevel: PermissionLevel.NONE,
                    availableCapabilities: [],
                    restrictedCapabilities: [],
                    limitations: {},
                    tierInfo: {
                        currentTier: 0,
                        requiredTierForFullAccess: 1
                    },
                    reason: "Feature not found"
                };
            }

            // Determine user's current tier (simplified - using first gym's plan)
            const currentTier = await this.getUserCurrentTier(adminProfile);

            // Check if user meets minimum tier requirement
            if (currentTier < featureDefinition.requiredPlanTier) {
                return {
                    hasAccess: false,
                    permissionLevel: PermissionLevel.NONE,
                    availableCapabilities: [],
                    restrictedCapabilities: await this.getAllCapabilitiesForFeature(featureCode),
                    limitations: {},
                    tierInfo: {
                        currentTier,
                        requiredTierForFullAccess: featureDefinition.requiredPlanTier
                    },
                    reason: `Feature requires tier ${featureDefinition.requiredPlanTier} (current: ${currentTier})`,
                    upgradeRequired: {
                        currentPlan: `Tier ${currentTier}`,
                        requiredPlan: `Tier ${featureDefinition.requiredPlanTier}`,
                        upgradeUrl: this.generateUpgradeUrl(featureCode, `tier-${currentTier}`, `tier-${featureDefinition.requiredPlanTier}`)
                    }
                };
            }

            // Get tier-based limitations and capabilities
            const tierLimitations = await this.getTierLimitations(featureCode, currentTier);
            const availableCapabilities = await this.getAvailableCapabilitiesForTier(featureCode, currentTier);
            const restrictedCapabilities = await this.getRestrictedCapabilitiesForTier(featureCode, currentTier);

            // Check specific capability access if requested
            if (requestedCapability && !availableCapabilities.includes(requestedCapability)) {
                const capabilityDef = this.getCapabilityDefinition(featureCode, requestedCapability);
                const requiredTier = capabilityDef?.requiredTier || featureDefinition.requiredPlanTier;

                return {
                    hasAccess: false,
                    permissionLevel: PermissionLevel.READ,
                    availableCapabilities,
                    restrictedCapabilities,
                    limitations: tierLimitations,
                    tierInfo: {
                        currentTier,
                        requiredTierForFullAccess: requiredTier
                    },
                    reason: `Capability '${requestedCapability}' requires tier ${requiredTier} (current: ${currentTier})`,
                    upgradeRequired: {
                        currentPlan: `Tier ${currentTier}`,
                        requiredPlan: `Tier ${requiredTier}`,
                        upgradeUrl: this.generateUpgradeUrl(featureCode, `tier-${currentTier}`, `tier-${requiredTier}`)
                    }
                };
            }

            return {
                hasAccess: true,
                permissionLevel: PermissionLevel.FULL,
                availableCapabilities,
                restrictedCapabilities,
                limitations: tierLimitations,
                tierInfo: {
                    currentTier,
                    requiredTierForFullAccess: featureDefinition.requiredPlanTier
                }
            };

        } catch (error) {
            console.error('Error checking consolidated feature access:', error);
            return {
                hasAccess: false,
                permissionLevel: PermissionLevel.NONE,
                availableCapabilities: [],
                restrictedCapabilities: [],
                limitations: {},
                tierInfo: {
                    currentTier: 0,
                    requiredTierForFullAccess: 1
                },
                reason: "Error checking feature access"
            };
        }
    }

    /**
     * Get available capabilities for a feature based on user's tier
     */
    async getAvailableCapabilities(
        adminId: string,
        featureCode: string
    ): Promise<string[]> {
        const accessResult = await this.checkConsolidatedFeatureAccess(adminId, featureCode);
        return accessResult.availableCapabilities;
    }

    /**
     * Check if user has access to a specific capability within a feature
     */
    async checkCapabilityAccess(
        adminId: string,
        featureCode: string,
        capability: string
    ): Promise<boolean> {
        const accessResult = await this.checkConsolidatedFeatureAccess(adminId, featureCode, capability);
        return accessResult.hasAccess && accessResult.availableCapabilities.includes(capability);
    }

    /**
     * Get consolidated feature definition from database or defaults
     */
    private async getConsolidatedFeatureDefinition(featureCode: string): Promise<ConsolidatedFeatureDefinition | null> {
        try {
            // Try to get from database first
            const dbFeature = await prisma.featureDefinition.findUnique({
                where: { code: featureCode }
            });

            if (dbFeature && dbFeature.metadata) {
                return {
                    id: dbFeature.id,
                    code: dbFeature.code,
                    name: dbFeature.name,
                    description: dbFeature.description || undefined,
                    category: dbFeature.category,
                    isCore: dbFeature.isCore,
                    requiredPlanTier: dbFeature.requiredPlanTier,
                    metadata: dbFeature.metadata as any,
                    createdAt: dbFeature.createdAt,
                    updatedAt: dbFeature.updatedAt
                };
            }

            // Fall back to default definitions for known features
            return this.getDefaultFeatureDefinition(featureCode);
        } catch (error) {
            console.error('Error getting feature definition:', error);
            return this.getDefaultFeatureDefinition(featureCode);
        }
    }

    /**
     * Get default feature definition for known consolidated features
     */
    private getDefaultFeatureDefinition(featureCode: string): ConsolidatedFeatureDefinition | null {
        const defaultDefinitions: Record<string, Partial<ConsolidatedFeatureDefinition>> = {
            [ConsolidatedFeatureCodes.MEMBER_MANAGEMENT]: {
                code: ConsolidatedFeatureCodes.MEMBER_MANAGEMENT,
                name: "Member Management",
                description: "Complete member management system with tier-based capabilities",
                category: "core",
                isCore: true,
                requiredPlanTier: 1
            },
            [ConsolidatedFeatureCodes.ATTENDANCE_TRACKING]: {
                code: ConsolidatedFeatureCodes.ATTENDANCE_TRACKING,
                name: "Attendance Tracking",
                description: "Member attendance tracking with advanced analytics",
                category: "operational",
                isCore: false,
                requiredPlanTier: 1
            },
            [ConsolidatedFeatureCodes.PAYMENT_PROCESSING]: {
                code: ConsolidatedFeatureCodes.PAYMENT_PROCESSING,
                name: "Payment Processing",
                description: "Payment collection and processing system",
                category: "financial",
                isCore: false,
                requiredPlanTier: 1
            },
            'GYM_CREATION': {
                code: 'GYM_CREATION',
                name: "Gym Creation",
                description: "Create and set up new gym locations",
                category: "core",
                isCore: true,
                requiredPlanTier: 1
            }
        };

        const baseDef = defaultDefinitions[featureCode];
        if (!baseDef) return null;

        return {
            id: `default-${featureCode}`,
            code: baseDef.code!,
            name: baseDef.name!,
            description: baseDef.description,
            category: baseDef.category!,
            isCore: baseDef.isCore!,
            requiredPlanTier: baseDef.requiredPlanTier!,
            metadata: {
                tierLimitations: DEFAULT_TIER_LIMITATIONS[featureCode] || {},
                capabilities: DEFAULT_CAPABILITIES[featureCode] || {},
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: PermissionLevel.READ,
                    category: baseDef.category
                }
            },
            createdAt: new Date(),
            updatedAt: new Date()
        };
    }

    /**
     * Helper methods for better code organization
     */
    private async isCoreFeature(featureCode: string): Promise<boolean> {
        try {
            const coreConfig = await featureConfigService.getCoreFeatureConfig(featureCode);
            if (coreConfig) {
                return coreConfig.isCoreFeature;
            }

            // Fallback to hardcoded list
            return FEATURE_CONFIG.FALLBACK_CORE_FEATURES.includes(featureCode as any);
        } catch (error) {
            console.error('Error checking core feature:', error);
            return FEATURE_CONFIG.FALLBACK_CORE_FEATURES.includes(featureCode as any);
        }
    }

    private async createAdminProfile(adminId: string) {
        await prisma.adminProfile.create({
            data: { userId: adminId }
        });

        return await prisma.adminProfile.findUnique({
            where: { userId: adminId },
            include: {
                createdGyms: { select: { id: true, name: true } },
                managedGyms: { select: { id: true, name: true } },
                platformSubscription: {
                    include: {
                        plan: {
                            include: {
                                platformPlanFeatures: {
                                    include: { feature: true }
                                }
                            }
                        }
                    }
                }
            }
        });
    }

    private createAccessDeniedResult(
        reason: string,
        currentTier: number,
        requiredTier: number,
        featureCode?: string
    ): ConsolidatedFeatureAccess {
        return {
            hasAccess: false,
            permissionLevel: PermissionLevel.NONE,
            availableCapabilities: [],
            restrictedCapabilities: featureCode ? this.getAllCapabilitiesForFeatureSync(featureCode) : [],
            limitations: {},
            tierInfo: { currentTier, requiredTierForFullAccess: requiredTier },
            reason,
            ...(featureCode && currentTier < requiredTier && {
                upgradeRequired: {
                    currentPlan: `Tier ${currentTier}`,
                    requiredPlan: `Tier ${requiredTier}`,
                    upgradeUrl: this.generateUpgradeUrl(featureCode, `tier-${currentTier}`, `tier-${requiredTier}`)
                }
            })
        };
    }

    /**
     * Get user's current tier based on their subscription
     */
    private async getUserCurrentTier(adminProfile: any): Promise<number> {
        if (adminProfile?.platformSubscription?.plan?.tier) {
            return adminProfile.platformSubscription.plan.tier;
        }

        // Fallback to extracting from plan name
        if (adminProfile?.platformSubscription?.plan?.name) {
            return await this.extractTierFromPlan(adminProfile.platformSubscription.plan);
        }

        return FEATURE_CONFIG.DEFAULT_TIER;
    }

    /**
     * Extract tier number from plan information using configurable mapping
     */
    private async extractTierFromPlan(plan: any): Promise<number> {
        if (!plan?.name) return FEATURE_CONFIG.DEFAULT_TIER;

        const planName = plan.name.toLowerCase();

        try {
            // Check database mapping first
            const mapping = await featureConfigService.getPlanTierMapping(planName);
            if (mapping && mapping.isActive) {
                return mapping.tierLevel;
            }

            // Check partial matches in all mappings
            const allMappings = await featureConfigService.getAllPlanTierMappings();
            for (const mapping of allMappings) {
                if (planName.includes(mapping.planName)) {
                    return mapping.tierLevel;
                }
            }

            return FEATURE_CONFIG.DEFAULT_TIER;
        } catch (error) {
            console.error('Error extracting tier from plan:', error);
            return FEATURE_CONFIG.DEFAULT_TIER;
        }
    }

    /**
     * Get tier-based limitations for a feature (optimized)
     */
    private async getTierLimitations(featureCode: string, tier: number): Promise<Record<string, any>> {
        try {
            // Try database first
            const dbConfig = await featureConfigService.getFeatureTierConfig(featureCode, tier);
            if (dbConfig && dbConfig.isActive) {
                return dbConfig.limitations;
            }

            // Fallback to default limitations
            const tierLimitations = DEFAULT_TIER_LIMITATIONS[featureCode]?.[tier];
            if (!tierLimitations) return {};

            // Extract numeric limitations, filtering out non-numeric properties
            const limitations: Record<string, any> = {};
            const numericFields = ['maxMembers', 'maxStaff', 'maxLocations', 'maxGyms', 'apiCallsPerMonth', 'customFields', 'documentsPerMember'];

            for (const field of numericFields) {
                if (tierLimitations[field as keyof TierLimitation] !== undefined) {
                    limitations[field] = tierLimitations[field as keyof TierLimitation];
                }
            }

            return limitations;
        } catch (error) {
            console.error('Error getting tier limitations:', error);
            return {};
        }
    }

    /**
     * Get available capabilities for a specific tier (database-driven)
     */
    private async getAvailableCapabilitiesForTier(featureCode: string, tier: number): Promise<string[]> {
        try {
            // Try database first
            const dbConfig = await featureConfigService.getFeatureTierConfig(featureCode, tier);
            if (dbConfig && dbConfig.isActive) {
                return dbConfig.capabilities;
            }
        } catch (error) {
            console.error('Error getting available capabilities from database:', error);
        }

        // Fallback to default capabilities
        return DEFAULT_TIER_LIMITATIONS[featureCode]?.[tier]?.features || [];
    }

    /**
     * Get restricted capabilities for a specific tier (database-driven)
     */
    private async getRestrictedCapabilitiesForTier(featureCode: string, tier: number): Promise<string[]> {
        try {
            // Try database first
            const dbConfig = await featureConfigService.getFeatureTierConfig(featureCode, tier);
            if (dbConfig && dbConfig.isActive) {
                return dbConfig.restrictions;
            }
        } catch (error) {
            console.error('Error getting restricted capabilities from database:', error);
        }

        // Fallback to default restrictions
        return DEFAULT_TIER_LIMITATIONS[featureCode]?.[tier]?.restrictions || [];
    }

    /**
     * Get all possible capabilities for a feature (async version)
     */
    private async getAllCapabilitiesForFeature(featureCode: string): Promise<string[]> {
        return this.getAllCapabilitiesForFeatureSync(featureCode);
    }

    /**
     * Get all possible capabilities for a feature (sync version for better performance)
     */
    private getAllCapabilitiesForFeatureSync(featureCode: string): string[] {
        return Object.keys(DEFAULT_CAPABILITIES[featureCode] || {});
    }

    /**
     * Get capability definition
     */
    private getCapabilityDefinition(featureCode: string, capability: string): CapabilityDefinition | null {
        const capabilities = DEFAULT_CAPABILITIES[featureCode];
        if (!capabilities || !capabilities[capability]) {
            return null;
        }

        const capability_def = capabilities[capability];
        return capability_def ? capability_def : null;
    }

    /**
     * Legacy method - delegates to consolidated feature access
     * @deprecated Use checkConsolidatedFeatureAccess instead
     */
    async checkFeatureAccess(
        adminId: string,
        featureCode: string,
        minimumLevel: PermissionLevel = PermissionLevel.READ
    ): Promise<FeatureAccessResult> {
        const consolidatedResult = await this.checkConsolidatedFeatureAccess(adminId, featureCode);

        return {
            hasAccess: consolidatedResult.hasAccess,
            permissionLevel: consolidatedResult.permissionLevel,
            limitations: consolidatedResult.limitations,
            reason: consolidatedResult.reason,
            upgradeRequired: consolidatedResult.upgradeRequired
        };
    }

    /**
     * Require feature access - throws error if access is denied
     */
    async requireFeatureAccess(
        adminId: string,
        featureCode: string,
        minimumLevel: PermissionLevel = PermissionLevel.READ
    ): Promise<void> {
        const result = await this.checkConsolidatedFeatureAccess(adminId, featureCode);

        if (!result.hasAccess) {
            throw new FeatureAccessError(featureCode, result.reason || "Access denied", result.upgradeRequired);
        }
    }

    /**
     * Check if current usage is within feature limits
     * @deprecated Use checkConsolidatedResourceLimit instead
     */
    async checkResourceLimit(
        adminId: string,
        featureCode: string,
        resourceType: string,
        currentCount: number
    ): Promise<LimitCheckResult> {
        return await this.checkConsolidatedResourceLimit(
            adminId,
            featureCode,
            resourceType,
            currentCount
        );
    }

    /**
     * Require resource limit check - throws error if limit exceeded
     * @deprecated Use requireConsolidatedResourceLimit instead
     */
    async requireResourceLimit(
        adminId: string,
        featureCode: string,
        resourceType: string,
        currentCount: number
    ): Promise<void> {
        return await this.requireConsolidatedResourceLimit(
            adminId,
            featureCode,
            resourceType,
            currentCount
        );
    }

    /**
     * Get current resource count for limitation checking (updated for consolidated features)
     */
    async getCurrentResourceCount(
        adminId: string,
        resourceType: string,
        gymId?: string,
        featureCode?: string
    ): Promise<number> {
        try {
            switch (resourceType) {
                case 'maxMembers':
                    if (!gymId) {
                        // Count across all gyms for the admin
                        const adminProfile = await prisma.adminProfile.findUnique({
                            where: { userId: adminId },
                            include: {
                                createdGyms: {
                                    select: { id: true }
                                },
                                managedGyms: {
                                    select: { id: true }
                                }
                            }
                        });

                        if (!adminProfile) return 0;

                        const allGyms = [...(adminProfile.createdGyms || []), ...(adminProfile.managedGyms || [])];
                        if (!allGyms.length) return 0;

                        const gymIds = allGyms.map(gym => gym.id);
                        return await prisma.memberProfile.count({
                            where: {
                                gymSubscriptions: {
                                    some: {
                                        plan: {
                                            gymId: { in: gymIds }
                                        }
                                    }
                                }
                            }
                        });
                    }

                    return await prisma.memberProfile.count({
                        where: {
                            gymSubscriptions: {
                                some: {
                                    plan: {
                                        gymId: gymId
                                    }
                                }
                            }
                        }
                    });

                case 'maxStaff':
                    if (!gymId) {
                        // Count across all gyms for the admin
                        const adminProfile = await prisma.adminProfile.findUnique({
                            where: { userId: adminId },
                            include: {
                                createdGyms: {
                                    select: { id: true }
                                },
                                managedGyms: {
                                    select: { id: true }
                                }
                            }
                        });

                        if (!adminProfile) return 0;

                        const allGyms = [...(adminProfile.createdGyms || []), ...(adminProfile.managedGyms || [])];
                        if (!allGyms.length) return 0;

                        const gymIds = allGyms.map(gym => gym.id);
                        return await prisma.userRole.count({
                            where: {
                                gymId: { in: gymIds },
                                role: { in: ['STAFF', 'ADMIN'] }
                            }
                        });
                    }

                    return await prisma.userRole.count({
                        where: {
                            gymId,
                            role: { in: ['STAFF', 'ADMIN'] }
                        }
                    });

                case 'maxLocations':
                case 'maxGyms':
                    const adminProfile = await prisma.adminProfile.findUnique({
                        where: { userId: adminId }
                    });
                    if (!adminProfile) return 0;

                    return await prisma.gym.count({
                        where: {
                            creatorId: adminProfile.id
                        }
                    });

                case 'apiCallsPerMonth':
                    // This would require API usage tracking - placeholder for now
                    // In a real implementation, you'd track API calls in a separate table
                    return 0;

                case 'customFields':
                    // Count custom fields for member management
                    if (featureCode === ConsolidatedFeatureCodes.MEMBER_MANAGEMENT && gymId) {
                        // This would count custom fields defined for the gym
                        // Placeholder implementation
                        return 0;
                    }
                    return 0;

                case 'documentsPerMember':
                    // Count documents per member for document upload capability
                    if (featureCode === ConsolidatedFeatureCodes.MEMBER_MANAGEMENT && gymId) {
                        // This would count average documents per member
                        // Placeholder implementation
                        return 0;
                    }
                    return 0;

                default:
                    return 0;
            }
        } catch (error) {
            console.error('Error getting resource count:', error);
            return 0;
        }
    }

    /**
     * Check resource limit with consolidated feature metadata
     */
    async checkConsolidatedResourceLimit(
        adminId: string,
        featureCode: string,
        resourceType: string,
        currentCount?: number,
        gymId?: string
    ): Promise<LimitCheckResult> {
        try {
            // Get consolidated feature access to determine limitations
            const accessResult = await this.checkConsolidatedFeatureAccess(adminId, featureCode);

            if (!accessResult.hasAccess) {
                return {
                    withinLimit: false,
                    current: currentCount || 0,
                    limit: 0,
                    resourceType
                };
            }

            // Get current count if not provided
            const actualCurrentCount = currentCount !== undefined
                ? currentCount
                : await this.getCurrentResourceCount(adminId, resourceType, gymId, featureCode);

            // Check if there's a limit for this resource type
            const limit = accessResult.limitations[resourceType];

            if (limit === undefined || limit === null || limit === -1) {
                // No limit defined or unlimited
                return {
                    withinLimit: true,
                    current: actualCurrentCount,
                    limit: -1, // -1 indicates unlimited
                    resourceType
                };
            }

            return {
                withinLimit: actualCurrentCount < limit,
                current: actualCurrentCount,
                limit: limit,
                resourceType
            };

        } catch (error) {
            console.error('Error checking consolidated resource limit:', error);
            return {
                withinLimit: false,
                current: currentCount || 0,
                limit: 0,
                resourceType
            };
        }
    }

    /**
     * Require consolidated resource limit check - throws error if limit exceeded
     */
    async requireConsolidatedResourceLimit(
        adminId: string,
        featureCode: string,
        resourceType: string,
        currentCount?: number,
        gymId?: string
    ): Promise<void> {
        const result = await this.checkConsolidatedResourceLimit(
            adminId,
            featureCode,
            resourceType,
            currentCount,
            gymId
        );

        if (!result.withinLimit && result.limit !== -1) {
            throw new FeatureLimitExceededError(featureCode, resourceType, result.limit, result.current);
        }
    }

    /**
     * Validate tier-based limitations for a feature
     */
    async validateTierLimitations(
        adminId: string,
        featureCode: string,
        gymId?: string
    ): Promise<{
        isValid: boolean;
        violations: Array<{
            resourceType: string;
            current: number;
            limit: number;
            exceeded: boolean;
        }>;
    }> {
        try {
            const accessResult = await this.checkConsolidatedFeatureAccess(adminId, featureCode);

            if (!accessResult.hasAccess) {
                return {
                    isValid: false,
                    violations: [{
                        resourceType: 'feature_access',
                        current: 0,
                        limit: 1,
                        exceeded: true
                    }]
                };
            }

            const violations: Array<{
                resourceType: string;
                current: number;
                limit: number;
                exceeded: boolean;
            }> = [];

            // Check each limitation
            for (const [resourceType, limit] of Object.entries(accessResult.limitations)) {
                if (limit === -1 || limit === undefined || limit === null) {
                    continue; // Skip unlimited resources
                }

                const currentCount = await this.getCurrentResourceCount(adminId, resourceType, gymId, featureCode);
                const exceeded = currentCount >= limit;

                violations.push({
                    resourceType,
                    current: currentCount,
                    limit: limit as number,
                    exceeded
                });
            }

            const hasViolations = violations.some(v => v.exceeded);

            return {
                isValid: !hasViolations,
                violations
            };

        } catch (error) {
            console.error('Error validating tier limitations:', error);
            return {
                isValid: false,
                violations: [{
                    resourceType: 'validation_error',
                    current: 0,
                    limit: 0,
                    exceeded: true
                }]
            };
        }
    }

    /**
     * Get user-friendly feature name
     */
    private getFeatureDisplayName(featureCode: string): string {
        const displayNames: Record<string, string> = {
            'ADVANCED_STAFF_MANAGEMENT': 'Advanced Staff Management',
            'STAFF_ATTENDANCE_TRACKING': 'Staff Attendance Tracking',
            'STAFF_PAYROLL_MANAGEMENT': 'Staff Payroll Management',
            'ADVANCED_MEMBER_MANAGEMENT': 'Advanced Member Management',
            'MEMBER_ANALYTICS': 'Member Analytics',
            'MEMBER_MEASUREMENT_TRACKING': 'Member Measurement Tracking',
            'BASIC_ANALYTICS': 'Basic Analytics',
            'ADVANCED_ANALYTICS': 'Advanced Analytics',
            'FINANCIAL_REPORTS': 'Financial Reports',
            'ATTENDANCE_ANALYTICS': 'Attendance Analytics',
            'EMAIL_NOTIFICATIONS': 'Email Notifications',
            'SMS_NOTIFICATIONS': 'SMS Notifications',
            'WHATSAPP_INTEGRATION': 'WhatsApp Integration',
            'API_ACCESS': 'API Access',
            'CUSTOM_BRANDING': 'Custom Branding',
        };

        return displayNames[featureCode] || featureCode;
    }



    /**
     * Generate upgrade URL for better user experience
     */
    private generateUpgradeUrl(featureCode: string, currentPlan: string, requiredPlan: string): string {
        const baseUrl = '/admin/subscription/upgrade';
        const params = new URLSearchParams({
            feature: featureCode,
            from: currentPlan,
            to: requiredPlan.toLowerCase(),
        });

        return `${baseUrl}?${params.toString()}`;
    }
}

// Singleton instance
export const featureAccessService = new FeatureAccessService();