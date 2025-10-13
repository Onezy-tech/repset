/**
 * SuperAdmin API for Feature Configuration Management
 * 
 * This router provides endpoints for managing feature configurations,
 * tier mappings, and feature flags through the superadmin interface.
 */

import { prisma } from "@/db";
import { featureConfigService } from "@/server/services/features/featureConfigService";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { router, superAdminProcedure } from "../../trpc";

// Input validation schemas
const featureTierSchema = z.object({
    featureCode: z.string().min(1),
    tierLevel: z.number().int().min(1).max(10),
    limitations: z.record(z.any()).default({}),
    capabilities: z.array(z.string()).default([]),
    restrictions: z.array(z.string()).default([]),
    isActive: z.boolean().default(true)
});

const planTierMappingSchema = z.object({
    planName: z.string().min(1).toLowerCase(),
    tierLevel: z.number().int().min(1).max(10),
    isActive: z.boolean().default(true)
});

const featureFlagSchema = z.object({
    featureCode: z.string().min(1),
    name: z.string().min(1),
    description: z.string().optional(),
    isEnabled: z.boolean().default(false),
    rolloutPercentage: z.number().int().min(0).max(100).default(0),
    targetUserIds: z.array(z.string()).default([]),
    targetTiers: z.array(z.number().int()).default([])
});

const coreFeatureConfigSchema = z.object({
    featureCode: z.string().min(1),
    isCoreFeature: z.boolean().default(false),
    autoCreateProfile: z.boolean().default(false),
    defaultTier: z.number().int().min(1).max(10).default(1)
});

export const featureConfigRouter = router({
    // ========================================
    // FEATURE TIER MANAGEMENT
    // ========================================

    /**
     * Get all feature tiers for a specific feature
     */
    getFeatureTiers: superAdminProcedure
        .input(z.object({
            featureCode: z.string().min(1)
        }))
        .query(async ({ input }) => {
            return await featureConfigService.getAllFeatureTiers(input.featureCode);
        }),

    /**
     * Create or update a feature tier configuration
     */
    upsertFeatureTier: superAdminProcedure
        .input(featureTierSchema.extend({
            id: z.string().optional()
        }))
        .mutation(async ({ input }) => {
            const { id, ...data } = input;

            const result = await prisma.featureTier.upsert({
                where: {
                    id: id || "new",
                    featureCode_tierLevel: {
                        featureCode: data.featureCode,
                        tierLevel: data.tierLevel
                    }
                },
                update: {
                    limitations: data.limitations,
                    capabilities: data.capabilities,
                    restrictions: data.restrictions,
                    isActive: data.isActive,
                    updatedAt: new Date()
                },
                create: {
                    featureCode: data.featureCode,
                    tierLevel: data.tierLevel,
                    limitations: data.limitations,
                    capabilities: data.capabilities,
                    restrictions: data.restrictions,
                    isActive: data.isActive
                }
            });

            // Clear cache for this feature
            featureConfigService.clearCachePattern(data.featureCode);

            return result;
        }),

    /**
     * Delete a feature tier configuration
     */
    deleteFeatureTier: superAdminProcedure
        .input(z.object({
            id: z.string().min(1)
        }))
        .mutation(async ({ input }) => {
            const featureTier = await prisma.featureTier.findUnique({
                where: { id: input.id }
            });

            if (!featureTier) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Feature tier not found"
                });
            }

            await prisma.featureTier.delete({
                where: { id: input.id }
            });

            // Clear cache for this feature
            featureConfigService.clearCachePattern(featureTier.featureCode);

            return { success: true };
        }),

    // ========================================
    // PLAN TIER MAPPING MANAGEMENT
    // ========================================

    /**
     * Get all plan tier mappings
     */
    getPlanTierMappings: superAdminProcedure
        .query(async () => {
            return await featureConfigService.getAllPlanTierMappings();
        }),

    /**
     * Create or update a plan tier mapping
     */
    upsertPlanTierMapping: superAdminProcedure
        .input(planTierMappingSchema.extend({
            id: z.string().optional()
        }))
        .mutation(async ({ input }) => {
            const { id, ...data } = input;

            const result = await prisma.planTierMapping.upsert({
                where: {
                    id: id || "new",
                    planName: data.planName
                },
                update: {
                    tierLevel: data.tierLevel,
                    isActive: data.isActive,
                    updatedAt: new Date()
                },
                create: {
                    planName: data.planName,
                    tierLevel: data.tierLevel,
                    isActive: data.isActive
                }
            });

            // Clear cache for plan mappings
            featureConfigService.clearCachePattern('plan-tier');

            return result;
        }),

    /**
     * Delete a plan tier mapping
     */
    deletePlanTierMapping: superAdminProcedure
        .input(z.object({
            id: z.string().min(1)
        }))
        .mutation(async ({ input }) => {
            await prisma.planTierMapping.delete({
                where: { id: input.id }
            });

            // Clear cache for plan mappings
            featureConfigService.clearCachePattern('plan-tier');

            return { success: true };
        }),

    // ========================================
    // FEATURE FLAG MANAGEMENT
    // ========================================

    /**
     * Get all feature flags
     */
    getFeatureFlags: superAdminProcedure
        .query(async () => {
            return await prisma.featureFlag.findMany({
                orderBy: { createdAt: 'desc' }
            });
        }),

    /**
     * Create or update a feature flag
     */
    upsertFeatureFlag: superAdminProcedure
        .input(featureFlagSchema.extend({
            id: z.string().optional()
        }))
        .mutation(async ({ input }) => {
            const { id, ...data } = input;

            const result = await prisma.featureFlag.upsert({
                where: {
                    id: id || "new",
                    featureCode: data.featureCode
                },
                update: {
                    name: data.name,
                    description: data.description,
                    isEnabled: data.isEnabled,
                    rolloutPercentage: data.rolloutPercentage,
                    targetUserIds: data.targetUserIds,
                    targetTiers: data.targetTiers,
                    updatedAt: new Date()
                },
                create: {
                    featureCode: data.featureCode,
                    name: data.name,
                    description: data.description,
                    isEnabled: data.isEnabled,
                    rolloutPercentage: data.rolloutPercentage,
                    targetUserIds: data.targetUserIds,
                    targetTiers: data.targetTiers
                }
            });

            // Clear cache for feature flags
            featureConfigService.clearCachePattern('feature-flag');

            return result;
        }),

    /**
     * Delete a feature flag
     */
    deleteFeatureFlag: superAdminProcedure
        .input(z.object({
            id: z.string().min(1)
        }))
        .mutation(async ({ input }) => {
            await prisma.featureFlag.delete({
                where: { id: input.id }
            });

            // Clear cache for feature flags
            featureConfigService.clearCachePattern('feature-flag');

            return { success: true };
        }),

    // ========================================
    // CORE FEATURE CONFIGURATION
    // ========================================

    /**
     * Get all core feature configurations
     */
    getCoreFeatureConfigs: superAdminProcedure
        .query(async () => {
            return await featureConfigService.getAllCoreFeatures();
        }),

    /**
     * Create or update a core feature configuration
     */
    upsertCoreFeatureConfig: superAdminProcedure
        .input(coreFeatureConfigSchema.extend({
            id: z.string().optional()
        }))
        .mutation(async ({ input }) => {
            const { id, ...data } = input;

            const result = await prisma.coreFeatureConfig.upsert({
                where: {
                    id: id || "new",
                    featureCode: data.featureCode
                },
                update: {
                    isCoreFeature: data.isCoreFeature,
                    autoCreateProfile: data.autoCreateProfile,
                    defaultTier: data.defaultTier,
                    updatedAt: new Date()
                },
                create: {
                    featureCode: data.featureCode,
                    isCoreFeature: data.isCoreFeature,
                    autoCreateProfile: data.autoCreateProfile,
                    defaultTier: data.defaultTier
                }
            });

            // Clear cache for core features
            featureConfigService.clearCachePattern('core-feature');

            return result;
        }),

    // ========================================
    // CACHE MANAGEMENT
    // ========================================

    /**
     * Clear all feature configuration caches
     */
    clearAllCaches: superAdminProcedure
        .mutation(async () => {
            featureConfigService.clearCache();

            // Also clear database cache
            await prisma.featureAccessCache.deleteMany({
                where: {
                    expiresAt: {
                        lt: new Date(Date.now() + 24 * 60 * 60 * 1000) // Clear all cache entries
                    }
                }
            });

            return { success: true, message: "All caches cleared successfully" };
        }),

    // ========================================
    // ADVANCED EDITOR ENDPOINTS
    // ========================================

    /**
     * Bulk update feature tiers
     */
    bulkUpdateFeatureTiers: superAdminProcedure
        .input(z.object({
            featureCode: z.string().min(1),
            tiers: z.array(featureTierSchema.extend({
                id: z.string().optional()
            }))
        }))
        .mutation(async ({ input }) => {
            const results = [];

            for (const tierData of input.tiers) {
                const { id, ...data } = tierData;

                const result = await prisma.featureTier.upsert({
                    where: {
                        id: id || "new",
                        featureCode_tierLevel: {
                            featureCode: data.featureCode,
                            tierLevel: data.tierLevel
                        }
                    },
                    update: {
                        limitations: data.limitations,
                        capabilities: data.capabilities,
                        restrictions: data.restrictions,
                        isActive: data.isActive,
                        updatedAt: new Date()
                    },
                    create: {
                        featureCode: data.featureCode,
                        tierLevel: data.tierLevel,
                        limitations: data.limitations,
                        capabilities: data.capabilities,
                        restrictions: data.restrictions,
                        isActive: data.isActive
                    }
                });

                results.push(result);
            }

            // Clear cache for this feature
            featureConfigService.clearCachePattern(input.featureCode);

            return results;
        }),

    /**
     * Import feature configuration from JSON
     */
    importFeatureConfig: superAdminProcedure
        .input(z.object({
            config: z.any(), // JSON configuration
            overwrite: z.boolean().default(false)
        }))
        .mutation(async ({ input }) => {
            const { config, overwrite } = input;

            // Validate configuration structure
            if (!config.code || !config.name || !config.tiers) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: "Invalid configuration format"
                });
            }

            // Check if feature exists
            const existingFeature = await prisma.featureDefinition.findUnique({
                where: { code: config.code }
            });

            if (existingFeature && !overwrite) {
                throw new TRPCError({
                    code: "CONFLICT",
                    message: "Feature already exists. Use overwrite option to replace."
                });
            }

            // Import feature definition (if using the existing feature management system)
            // This would integrate with the existing featureManagementRouter

            // Import tiers
            for (const tier of config.tiers) {
                await prisma.featureTier.upsert({
                    where: {
                        featureCode_tierLevel: {
                            featureCode: config.code,
                            tierLevel: tier.tierLevel
                        }
                    },
                    update: {
                        limitations: tier.limitations,
                        capabilities: tier.capabilities,
                        restrictions: tier.restrictions,
                        isActive: tier.isActive,
                        updatedAt: new Date()
                    },
                    create: {
                        featureCode: config.code,
                        tierLevel: tier.tierLevel,
                        limitations: tier.limitations,
                        capabilities: tier.capabilities,
                        restrictions: tier.restrictions,
                        isActive: tier.isActive
                    }
                });
            }

            // Clear cache
            featureConfigService.clearCachePattern(config.code);

            return { success: true, message: "Feature configuration imported successfully" };
        }),

    /**
     * Export feature configuration as JSON
     */
    exportFeatureConfig: superAdminProcedure
        .input(z.object({
            featureCode: z.string().min(1)
        }))
        .query(async ({ input }) => {
            const tiers = await featureConfigService.getAllFeatureTiers(input.featureCode);

            // Get feature definition if it exists
            const featureDefinition = await prisma.featureDefinition.findUnique({
                where: { code: input.featureCode }
            });

            return {
                code: input.featureCode,
                name: featureDefinition?.name || input.featureCode,
                description: featureDefinition?.description,
                category: featureDefinition?.category || 'core',
                isCore: featureDefinition?.isCore || false,
                requiredPlanTier: featureDefinition?.requiredPlanTier || 1,
                tiers: tiers,
                exportedAt: new Date().toISOString(),
                version: "1.0"
            };
        }),

    /**
     * Validate feature configuration
     */
    validateFeatureConfig: superAdminProcedure
        .input(z.object({
            config: z.any()
        }))
        .query(async ({ input }) => {
            const { config } = input;
            const errors: string[] = [];
            const warnings: string[] = [];

            // Basic validation
            if (!config.code) errors.push("Feature code is required");
            if (!config.name) errors.push("Feature name is required");
            if (!config.tiers || !Array.isArray(config.tiers)) {
                errors.push("Tiers array is required");
            } else {
                // Validate tiers
                const tierLevels = new Set();
                config.tiers.forEach((tier: any, index: number) => {
                    if (!tier.tierLevel) {
                        errors.push(`Tier ${index + 1}: tierLevel is required`);
                    } else if (tierLevels.has(tier.tierLevel)) {
                        errors.push(`Duplicate tier level: ${tier.tierLevel}`);
                    } else {
                        tierLevels.add(tier.tierLevel);
                    }

                    if (!Array.isArray(tier.capabilities)) {
                        errors.push(`Tier ${tier.tierLevel}: capabilities must be an array`);
                    }

                    if (!Array.isArray(tier.restrictions)) {
                        errors.push(`Tier ${tier.tierLevel}: restrictions must be an array`);
                    }

                    if (typeof tier.limitations !== 'object') {
                        errors.push(`Tier ${tier.tierLevel}: limitations must be an object`);
                    }
                });

                // Check for logical issues
                if (config.tiers.length > 1) {
                    const sortedTiers = [...config.tiers].sort((a, b) => a.tierLevel - b.tierLevel);
                    for (let i = 1; i < sortedTiers.length; i++) {
                        const prevTier = sortedTiers[i - 1];
                        const currentTier = sortedTiers[i];

                        // Check if higher tiers have more capabilities
                        if (currentTier.capabilities.length < prevTier.capabilities.length) {
                            warnings.push(`Tier ${currentTier.tierLevel} has fewer capabilities than Tier ${prevTier.tierLevel}`);
                        }
                    }
                }
            }

            return {
                isValid: errors.length === 0,
                errors,
                warnings,
                summary: {
                    totalTiers: config.tiers?.length || 0,
                    totalCapabilities: config.tiers?.reduce((sum: number, tier: any) => sum + (tier.capabilities?.length || 0), 0) || 0,
                    totalLimitations: config.tiers?.reduce((sum: number, tier: any) => sum + Object.keys(tier.limitations || {}).length, 0) || 0
                }
            };
        }),

    /**
     * Clone feature configuration
     */
    cloneFeatureConfig: superAdminProcedure
        .input(z.object({
            sourceFeatureCode: z.string().min(1),
            targetFeatureCode: z.string().min(1),
            targetName: z.string().min(1)
        }))
        .mutation(async ({ input }) => {
            const { sourceFeatureCode, targetFeatureCode, targetName } = input;

            // Check if target already exists
            const existingTiers = await prisma.featureTier.findMany({
                where: { featureCode: targetFeatureCode }
            });

            if (existingTiers.length > 0) {
                throw new TRPCError({
                    code: "CONFLICT",
                    message: "Target feature already has tier configurations"
                });
            }

            // Get source tiers
            const sourceTiers = await featureConfigService.getAllFeatureTiers(sourceFeatureCode);

            // Clone tiers
            const clonedTiers = [];
            for (const tier of sourceTiers) {
                const cloned = await prisma.featureTier.create({
                    data: {
                        featureCode: targetFeatureCode,
                        tierLevel: tier.tierLevel,
                        limitations: tier.limitations,
                        capabilities: tier.capabilities,
                        restrictions: tier.restrictions,
                        isActive: tier.isActive
                    }
                });
                clonedTiers.push(cloned);
            }

            return {
                success: true,
                message: `Cloned ${clonedTiers.length} tiers from ${sourceFeatureCode} to ${targetFeatureCode}`,
                clonedTiers
            };
        }),

    // ========================================
    // ANALYTICS AND MONITORING
    // ========================================

    /**
     * Get feature usage analytics
     */
    getFeatureUsageAnalytics: superAdminProcedure
        .input(z.object({
            featureCode: z.string().optional(),
            days: z.number().int().min(1).max(90).default(30)
        }))
        .query(async ({ input }) => {
            const startDate = new Date(Date.now() - input.days * 24 * 60 * 60 * 1000);

            // Get cache access patterns
            const cacheStats = await prisma.featureAccessCache.groupBy({
                by: ['featureCode'],
                where: {
                    ...(input.featureCode && { featureCode: input.featureCode }),
                    createdAt: { gte: startDate }
                },
                _count: {
                    userId: true
                },
                orderBy: {
                    _count: {
                        userId: 'desc'
                    }
                }
            });

            return {
                cacheStats,
                totalUsers: cacheStats.reduce((sum, stat) => sum + stat._count.userId, 0),
                period: `${input.days} days`
            };
        })
});