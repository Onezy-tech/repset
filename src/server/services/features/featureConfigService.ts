/**
 * Database-Driven Feature Configuration Service
 * 
 * This service manages feature configurations stored in the database,
 * replacing hardcoded feature definitions with dynamic, configurable ones.
 */

import { prisma } from "@/db";

export interface DatabaseFeatureConfig {
    featureCode: string;
    tierLevel: number;
    limitations: Record<string, any>;
    capabilities: string[];
    restrictions: string[];
    isActive: boolean;
}

export interface PlanTierInfo {
    planName: string;
    tierLevel: number;
    isActive: boolean;
}

export interface FeatureFlagInfo {
    featureCode: string;
    name: string;
    isEnabled: boolean;
    rolloutPercentage: number;
    targetUserIds: string[];
    targetTiers: number[];
}

export interface CoreFeatureInfo {
    featureCode: string;
    isCoreFeature: boolean;
    autoCreateProfile: boolean;
    defaultTier: number;
}

export class FeatureConfigService {
    private static instance: FeatureConfigService;
    private cache = new Map<string, any>();
    private cacheExpiry = new Map<string, number>();
    private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

    static getInstance(): FeatureConfigService {
        if (!FeatureConfigService.instance) {
            FeatureConfigService.instance = new FeatureConfigService();
        }
        return FeatureConfigService.instance;
    }

    /**
     * Get feature tier configuration from database
     */
    async getFeatureTierConfig(featureCode: string, tierLevel: number): Promise<DatabaseFeatureConfig | null> {
        const cacheKey = `feature-tier-${featureCode}-${tierLevel}`;

        // Check cache first
        if (this.isCacheValid(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            // Check if prisma is available
            if (!prisma || !prisma.featureTier) {
                console.warn('Database not available, falling back to defaults');
                return null;
            }

            const config = await prisma.featureTier.findUnique({
                where: {
                    featureCode_tierLevel: {
                        featureCode,
                        tierLevel
                    }
                }
            });

            if (!config) return null;

            const result: DatabaseFeatureConfig = {
                featureCode: config.featureCode,
                tierLevel: config.tierLevel,
                limitations: config.limitations as Record<string, any>,
                capabilities: config.capabilities,
                restrictions: config.restrictions,
                isActive: config.isActive
            };

            // Cache the result
            this.setCache(cacheKey, result);
            return result;

        } catch (error) {
            console.error('Error fetching feature tier config:', error);
            return null;
        }
    }

    /**
     * Get all tier configurations for a feature
     */
    async getAllFeatureTiers(featureCode: string): Promise<DatabaseFeatureConfig[]> {
        const cacheKey = `all-tiers-${featureCode}`;

        if (this.isCacheValid(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            const configs = await prisma.featureTier.findMany({
                where: {
                    featureCode,
                    isActive: true
                },
                orderBy: {
                    tierLevel: 'asc'
                }
            });

            const result = configs.map(config => ({
                featureCode: config.featureCode,
                tierLevel: config.tierLevel,
                limitations: config.limitations as Record<string, any>,
                capabilities: config.capabilities,
                restrictions: config.restrictions,
                isActive: config.isActive
            }));

            this.setCache(cacheKey, result);
            return result;

        } catch (error) {
            console.error('Error fetching all feature tiers:', error);
            return [];
        }
    }

    /**
     * Get plan tier mapping
     */
    async getPlanTierMapping(planName: string): Promise<PlanTierInfo | null> {
        const cacheKey = `plan-tier-${planName.toLowerCase()}`;

        if (this.isCacheValid(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            const mapping = await prisma.planTierMapping.findUnique({
                where: {
                    planName: planName.toLowerCase()
                }
            });

            if (!mapping) return null;

            const result: PlanTierInfo = {
                planName: mapping.planName,
                tierLevel: mapping.tierLevel,
                isActive: mapping.isActive
            };

            this.setCache(cacheKey, result);
            return result;

        } catch (error) {
            console.error('Error fetching plan tier mapping:', error);
            return null;
        }
    }

    /**
     * Get all plan tier mappings
     */
    async getAllPlanTierMappings(): Promise<PlanTierInfo[]> {
        const cacheKey = 'all-plan-tiers';

        if (this.isCacheValid(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            const mappings = await prisma.planTierMapping.findMany({
                where: { isActive: true },
                orderBy: { tierLevel: 'asc' }
            });

            const result = mappings.map(mapping => ({
                planName: mapping.planName,
                tierLevel: mapping.tierLevel,
                isActive: mapping.isActive
            }));

            this.setCache(cacheKey, result);
            return result;

        } catch (error) {
            console.error('Error fetching all plan tier mappings:', error);
            return [];
        }
    }

    /**
     * Check if feature flag is enabled for user
     */
    async isFeatureFlagEnabled(featureCode: string, userId?: string, userTier?: number): Promise<boolean> {
        const cacheKey = `feature-flag-${featureCode}-${userId || 'anonymous'}-${userTier || 0}`;

        if (this.isCacheValid(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            const flag = await prisma.featureFlag.findUnique({
                where: { featureCode }
            });

            if (!flag || !flag.isEnabled) {
                this.setCache(cacheKey, false);
                return false;
            }

            // Check specific user targeting
            if (userId && flag.targetUserIds.includes(userId)) {
                this.setCache(cacheKey, true);
                return true;
            }

            // Check tier targeting
            if (userTier && flag.targetTiers.includes(userTier)) {
                this.setCache(cacheKey, true);
                return true;
            }

            // Check rollout percentage
            if (flag.rolloutPercentage > 0) {
                const hash = this.hashUserId(userId || 'anonymous');
                const isInRollout = (hash % 100) < flag.rolloutPercentage;
                this.setCache(cacheKey, isInRollout);
                return isInRollout;
            }

            this.setCache(cacheKey, false);
            return false;

        } catch (error) {
            console.error('Error checking feature flag:', error);
            return false;
        }
    }

    /**
     * Get core feature configuration
     */
    async getCoreFeatureConfig(featureCode: string): Promise<CoreFeatureInfo | null> {
        const cacheKey = `core-feature-${featureCode}`;

        if (this.isCacheValid(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            const config = await prisma.coreFeatureConfig.findUnique({
                where: { featureCode }
            });

            if (!config) return null;

            const result: CoreFeatureInfo = {
                featureCode: config.featureCode,
                isCoreFeature: config.isCoreFeature,
                autoCreateProfile: config.autoCreateProfile,
                defaultTier: config.defaultTier
            };

            this.setCache(cacheKey, result);
            return result;

        } catch (error) {
            console.error('Error fetching core feature config:', error);
            return null;
        }
    }

    /**
     * Get all core features
     */
    async getAllCoreFeatures(): Promise<CoreFeatureInfo[]> {
        const cacheKey = 'all-core-features';

        if (this.isCacheValid(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            const configs = await prisma.coreFeatureConfig.findMany({
                where: { isCoreFeature: true }
            });

            const result = configs.map(config => ({
                featureCode: config.featureCode,
                isCoreFeature: config.isCoreFeature,
                autoCreateProfile: config.autoCreateProfile,
                defaultTier: config.defaultTier
            }));

            this.setCache(cacheKey, result);
            return result;

        } catch (error) {
            console.error('Error fetching all core features:', error);
            return [];
        }
    }

    /**
     * Cache user's feature access for performance
     */
    async cacheUserFeatureAccess(
        userId: string,
        featureCode: string,
        tierLevel: number,
        limitations: Record<string, any>,
        capabilities: string[]
    ): Promise<void> {
        try {
            const expiresAt = new Date(Date.now() + this.CACHE_TTL);

            await prisma.featureAccessCache.upsert({
                where: {
                    userId_featureCode: {
                        userId,
                        featureCode
                    }
                },
                update: {
                    tierLevel,
                    limitations,
                    capabilities,
                    expiresAt,
                    updatedAt: new Date()
                },
                create: {
                    userId,
                    featureCode,
                    tierLevel,
                    limitations,
                    capabilities,
                    expiresAt
                }
            });

        } catch (error) {
            console.error('Error caching user feature access:', error);
        }
    }

    /**
     * Get cached user feature access
     */
    async getCachedUserFeatureAccess(userId: string, featureCode: string): Promise<{
        tierLevel: number;
        limitations: Record<string, any>;
        capabilities: string[];
    } | null> {
        try {
            const cached = await prisma.featureAccessCache.findUnique({
                where: {
                    userId_featureCode: {
                        userId,
                        featureCode
                    }
                }
            });

            if (!cached || cached.expiresAt < new Date()) {
                // Clean up expired cache
                if (cached) {
                    await prisma.featureAccessCache.delete({
                        where: {
                            userId_featureCode: {
                                userId,
                                featureCode
                            }
                        }
                    });
                }
                return null;
            }

            return {
                tierLevel: cached.tierLevel,
                limitations: cached.limitations as Record<string, any>,
                capabilities: cached.capabilities
            };

        } catch (error) {
            console.error('Error getting cached user feature access:', error);
            return null;
        }
    }

    /**
     * Clear all caches
     */
    clearCache(): void {
        this.cache.clear();
        this.cacheExpiry.clear();
    }

    /**
     * Clear cache for specific key pattern
     */
    clearCachePattern(pattern: string): void {
        for (const key of this.cache.keys()) {
            if (key.includes(pattern)) {
                this.cache.delete(key);
                this.cacheExpiry.delete(key);
            }
        }
    }

    // Private helper methods
    private isCacheValid(key: string): boolean {
        const expiry = this.cacheExpiry.get(key);
        if (!expiry || Date.now() > expiry) {
            this.cache.delete(key);
            this.cacheExpiry.delete(key);
            return false;
        }
        return this.cache.has(key);
    }

    private setCache(key: string, value: any): void {
        this.cache.set(key, value);
        this.cacheExpiry.set(key, Date.now() + this.CACHE_TTL);
    }

    private hashUserId(userId: string): number {
        let hash = 0;
        for (let i = 0; i < userId.length; i++) {
            const char = userId.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash);
    }
}

// Singleton instance
export const featureConfigService = FeatureConfigService.getInstance();