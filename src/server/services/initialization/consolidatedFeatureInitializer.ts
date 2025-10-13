/**
 * Consolidated Feature Initializer
 * 
 * This service ensures that the consolidated feature architecture is properly
 * initialized when the server starts up. It handles:
 * - Verifying consolidated features exist
 * - Setting up proper plan-feature assignments with tier-based limitations
 */

import { PermissionLevel, PrismaClient } from '@prisma/client';

export interface InitializationResult {
    success: boolean;
    message: string;
    details: {
        consolidatedFeaturesFound: number;
        planAssignmentsUpdated: number;
        errors: string[];
        warnings: string[];
    };
}

export class ConsolidatedFeatureInitializer {
    constructor(private prisma: PrismaClient) { }

    /**
     * Initialize consolidated feature architecture
     */
    async initialize(): Promise<InitializationResult> {
        const result: InitializationResult = {
            success: false,
            message: '',
            details: {
                consolidatedFeaturesFound: 0,
                planAssignmentsUpdated: 0,
                errors: [],
                warnings: []
            }
        };

        try {
            console.log('🚀 Initializing consolidated feature architecture...');

            // Step 1: Check for consolidated features
            await this.verifyConsolidatedFeatures(result);

            // Step 2: Update plan assignments with tier-based limitations
            await this.updatePlanAssignments(result);

            // Step 4: Verify system integrity
            await this.verifySystemIntegrity(result);

            result.success = true;
            result.message = 'Consolidated feature architecture initialized successfully';

            console.log('✅ Consolidated feature initialization completed');
            return result;

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            result.details.errors.push(errorMessage);
            result.message = `Initialization failed: ${errorMessage}`;

            console.error('❌ Consolidated feature initialization failed:', error);
            return result;
        }
    }

    /**
     * Verify that consolidated features exist and have proper metadata
     */
    private async verifyConsolidatedFeatures(result: InitializationResult): Promise<void> {
        const expectedConsolidatedFeatures = [
            'MEMBER_MANAGEMENT',
            'ATTENDANCE_TRACKING',
            'PAYMENT_PROCESSING',
            'STAFF_MANAGEMENT',
            'ANALYTICS'
        ];

        const existingFeatures = await this.prisma.featureDefinition.findMany({
            where: {
                code: {
                    in: expectedConsolidatedFeatures
                }
            }
        });

        result.details.consolidatedFeaturesFound = existingFeatures.length;

        // Check if each feature has proper consolidated metadata
        for (const feature of existingFeatures) {
            if (!this.hasValidConsolidatedMetadata(feature.metadata)) {
                result.details.warnings.push(
                    `Feature ${feature.code} exists but lacks proper consolidated metadata`
                );
            }
        }

        // Check for missing core features
        const missingFeatures = expectedConsolidatedFeatures.filter(
            code => !existingFeatures.some(f => f.code === code)
        );

        if (missingFeatures.length > 0) {
            result.details.warnings.push(
                `Missing consolidated features: ${missingFeatures.join(', ')}. Run database seeding.`
            );
        }

        console.log(`📋 Found ${existingFeatures.length} consolidated features`);
    }



    /**
     * Update plan assignments to use consolidated features with tier-based limitations
     */
    private async updatePlanAssignments(result: InitializationResult): Promise<void> {
        const plans = await this.prisma.platformPlan.findMany({
            include: {
                platformPlanFeatures: {
                    include: {
                        feature: true
                    }
                }
            }
        });

        let updatedAssignments = 0;

        for (const plan of plans) {
            console.log(`🔄 Processing plan: ${plan.name} (Tier ${plan.tier})`);

            // Get consolidated features available for this tier
            const availableFeatures = await this.prisma.featureDefinition.findMany({
                where: {
                    requiredPlanTier: {
                        lte: plan.tier
                    }
                }
            });

            for (const feature of availableFeatures) {
                // Check if assignment already exists
                const existingAssignment = plan.platformPlanFeatures.find(
                    pf => pf.featureId === feature.id
                );

                if (existingAssignment) {
                    // Update existing assignment with tier-based limitations
                    const tierLimitations = this.generateTierBasedLimitations(feature, plan.tier);

                    await this.prisma.platformPlanFeature.update({
                        where: {
                            planId_featureId: {
                                planId: plan.id,
                                featureId: feature.id
                            }
                        },
                        data: {
                            limitations: tierLimitations
                        }
                    });

                    updatedAssignments++;
                } else {
                    // Create new assignment
                    const tierLimitations = this.generateTierBasedLimitations(feature, plan.tier);
                    const permissionLevel = feature.isCore ? PermissionLevel.FULL : PermissionLevel.LIMITED;

                    await this.prisma.platformPlanFeature.create({
                        data: {
                            planId: plan.id,
                            featureId: feature.id,
                            isEnabled: true,
                            permissionLevel,
                            limitations: tierLimitations
                        }
                    });

                    updatedAssignments++;
                }
            }
        }

        result.details.planAssignmentsUpdated = updatedAssignments;
        console.log(`🔗 Updated ${updatedAssignments} plan-feature assignments`);
    }

    /**
     * Verify system integrity after initialization
     */
    private async verifySystemIntegrity(result: InitializationResult): Promise<void> {
        // Check that all plans have proper feature assignments
        const plansWithoutFeatures = await this.prisma.platformPlan.findMany({
            where: {
                platformPlanFeatures: {
                    none: {}
                }
            }
        });

        if (plansWithoutFeatures.length > 0) {
            result.details.warnings.push(
                `Plans without features: ${plansWithoutFeatures.map(p => p.name).join(', ')}`
            );
        }

        // Check for orphaned plan-feature assignments
        const allFeatureIds = await this.prisma.featureDefinition.findMany({
            select: { id: true }
        }).then(features => features.map(f => f.id));

        const orphanedAssignments = await this.prisma.platformPlanFeature.findMany({
            where: {
                featureId: {
                    notIn: allFeatureIds
                }
            }
        });

        if (orphanedAssignments.length > 0) {
            result.details.warnings.push(
                `Found ${orphanedAssignments.length} orphaned plan-feature assignments`
            );
        }

        console.log('🔍 System integrity verification completed');
    }

    /**
     * Check if feature metadata has valid consolidated structure
     */
    private hasValidConsolidatedMetadata(metadata: any): boolean {
        if (!metadata || typeof metadata !== 'object') return false;

        return (
            metadata.tierLimitations &&
            typeof metadata.tierLimitations === 'object' &&
            metadata.capabilities &&
            typeof metadata.capabilities === 'object'
        );
    }

    /**
     * Generate tier-based limitations from feature metadata
     */
    private generateTierBasedLimitations(feature: any, planTier: number): any {
        if (!feature.metadata || !feature.metadata.tierLimitations) {
            return { tier: planTier };
        }

        const metadata = feature.metadata;
        const tierLimitation = metadata.tierLimitations[planTier];

        if (!tierLimitation) {
            // Use the highest available tier that's <= planTier
            const availableTiers = Object.keys(metadata.tierLimitations)
                .map(Number)
                .filter(tier => tier <= planTier)
                .sort((a, b) => b - a);

            if (availableTiers.length > 0) {
                const fallbackTier = availableTiers[0];
                if (fallbackTier !== undefined) {
                    return {
                        tier: planTier,
                        appliedTierConfig: fallbackTier,
                        ...(metadata.tierLimitations[fallbackTier.toString()] || {}),
                        availableCapabilities: this.getAvailableCapabilitiesForTier(metadata.capabilities, planTier)
                    };
                }
            }

            return { tier: planTier };
        }

        return {
            tier: planTier,
            appliedTierConfig: planTier,
            ...tierLimitation,
            availableCapabilities: this.getAvailableCapabilitiesForTier(metadata.capabilities, planTier)
        };
    }

    /**
     * Get available capabilities for a specific tier
     */
    private getAvailableCapabilitiesForTier(capabilities: any, tier: number): string[] {
        if (!capabilities || typeof capabilities !== 'object') return [];

        return Object.entries(capabilities)
            .filter(([_, capability]: [string, any]) => capability.requiredTier <= tier)
            .map(([capabilityName, _]) => capabilityName);
    }
}

/**
 * Factory function to create initializer
 */
export function createConsolidatedFeatureInitializer(prisma: PrismaClient) {
    return new ConsolidatedFeatureInitializer(prisma);
}

/**
 * Initialize consolidated features (can be called from server startup)
 */
export async function initializeConsolidatedFeatures(prisma: PrismaClient): Promise<InitializationResult> {
    const initializer = createConsolidatedFeatureInitializer(prisma);
    return initializer.initialize();
}