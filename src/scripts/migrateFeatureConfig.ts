/**
 * Migration Script: Populate Feature Configuration Database
 * 
 * This script migrates hardcoded feature configurations to the database,
 * ensuring a smooth transition from code-based to database-driven configuration.
 */

import { ConsolidatedFeatureCodes, DEFAULT_TIER_LIMITATIONS } from '@/types/consolidated-features';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function migrateFeatureConfiguration() {
    console.log('🚀 Starting feature configuration migration...');

    try {
        // 1. Migrate Core Feature Configurations
        console.log('📋 Migrating core feature configurations...');

        const coreFeatures = [
            {
                featureCode: ConsolidatedFeatureCodes.GYM_MANAGEMENT,
                isCoreFeature: true,
                autoCreateProfile: true,
                defaultTier: 1
            },
            {
                featureCode: ConsolidatedFeatureCodes.MEMBER_MANAGEMENT,
                isCoreFeature: true,
                autoCreateProfile: true,
                defaultTier: 1
            },
            {
                featureCode: ConsolidatedFeatureCodes.STAFF_MANAGEMENT,
                isCoreFeature: true,
                autoCreateProfile: true,
                defaultTier: 1
            },
            {
                featureCode: ConsolidatedFeatureCodes.PAYMENT_PROCESSING,
                isCoreFeature: true,
                autoCreateProfile: true,
                defaultTier: 1
            },
            {
                featureCode: ConsolidatedFeatureCodes.ANALYTICS,
                isCoreFeature: true,
                autoCreateProfile: true,
                defaultTier: 1
            },
            {
                featureCode: 'GYM_CREATION',
                isCoreFeature: true,
                autoCreateProfile: true,
                defaultTier: 1
            }
        ];

        for (const feature of coreFeatures) {
            await prisma.coreFeatureConfig.upsert({
                where: { featureCode: feature.featureCode },
                update: feature,
                create: feature
            });
        }

        console.log(`✅ Migrated ${coreFeatures.length} core feature configurations`);

        // 2. Migrate Plan Tier Mappings
        console.log('🎯 Migrating plan tier mappings...');

        const planMappings = [
            { planName: 'basic', tierLevel: 1 },
            { planName: 'professional', tierLevel: 2 },
            { planName: 'enterprise', tierLevel: 3 },
            { planName: 'tier 1', tierLevel: 1 },
            { planName: 'tier 2', tierLevel: 2 },
            { planName: 'tier 3', tierLevel: 3 },
            { planName: 'starter', tierLevel: 1 },
            { planName: 'premium', tierLevel: 2 },
            { planName: 'ultimate', tierLevel: 3 }
        ];

        for (const mapping of planMappings) {
            await prisma.planTierMapping.upsert({
                where: { planName: mapping.planName },
                update: mapping,
                create: mapping
            });
        }

        console.log(`✅ Migrated ${planMappings.length} plan tier mappings`);

        // 3. Migrate Feature Tier Configurations
        console.log('⚙️ Migrating feature tier configurations...');

        let tierConfigCount = 0;

        for (const [featureCode, tierLimitations] of Object.entries(DEFAULT_TIER_LIMITATIONS)) {
            for (const [tierLevel, limitations] of Object.entries(tierLimitations)) {
                const tierNum = parseInt(tierLevel);

                // Extract limitations (numeric values)
                const limitationsObj: Record<string, any> = {};
                const numericFields = ['maxMembers', 'maxStaff', 'maxLocations', 'maxGyms', 'apiCallsPerMonth', 'customFields', 'documentsPerMember'];

                for (const field of numericFields) {
                    if (limitations[field as keyof typeof limitations] !== undefined) {
                        limitationsObj[field] = limitations[field as keyof typeof limitations];
                    }
                }

                await prisma.featureTier.upsert({
                    where: {
                        featureCode_tierLevel: {
                            featureCode,
                            tierLevel: tierNum
                        }
                    },
                    update: {
                        limitations: limitationsObj,
                        capabilities: limitations.features || [],
                        restrictions: limitations.restrictions || [],
                        isActive: true
                    },
                    create: {
                        featureCode,
                        tierLevel: tierNum,
                        limitations: limitationsObj,
                        capabilities: limitations.features || [],
                        restrictions: limitations.restrictions || [],
                        isActive: true
                    }
                });

                tierConfigCount++;
            }
        }

        console.log(`✅ Migrated ${tierConfigCount} feature tier configurations`);

        // 4. Create Sample Feature Flags
        console.log('🚩 Creating sample feature flags...');

        const sampleFlags = [
            {
                featureCode: ConsolidatedFeatureCodes.API_ACCESS,
                name: 'API Access Beta',
                description: 'Beta rollout of API access functionality',
                isEnabled: true,
                rolloutPercentage: 25,
                targetTiers: [2, 3]
            },
            {
                featureCode: ConsolidatedFeatureCodes.CUSTOM_BRANDING,
                name: 'Custom Branding',
                description: 'Custom branding features for enterprise users',
                isEnabled: true,
                rolloutPercentage: 100,
                targetTiers: [3]
            },
            {
                featureCode: 'MOBILE_APP_INTEGRATION',
                name: 'Mobile App Integration',
                description: 'Integration with mobile applications',
                isEnabled: false,
                rolloutPercentage: 0,
                targetTiers: []
            }
        ];

        for (const flag of sampleFlags) {
            await prisma.featureFlag.upsert({
                where: { featureCode: flag.featureCode },
                update: flag,
                create: flag
            });
        }

        console.log(`✅ Created ${sampleFlags.length} sample feature flags`);

        // 5. Verify Migration
        console.log('🔍 Verifying migration...');

        const stats = {
            coreFeatures: await prisma.coreFeatureConfig.count(),
            planMappings: await prisma.planTierMapping.count(),
            featureTiers: await prisma.featureTier.count(),
            featureFlags: await prisma.featureFlag.count()
        };

        console.log('📊 Migration Statistics:');
        console.log(`   Core Features: ${stats.coreFeatures}`);
        console.log(`   Plan Mappings: ${stats.planMappings}`);
        console.log(`   Feature Tiers: ${stats.featureTiers}`);
        console.log(`   Feature Flags: ${stats.featureFlags}`);

        console.log('✨ Feature configuration migration completed successfully!');

        // 6. Test Database Configuration
        console.log('🧪 Testing database configuration...');

        // Test core feature lookup
        const testCoreFeature = await prisma.coreFeatureConfig.findUnique({
            where: { featureCode: ConsolidatedFeatureCodes.MEMBER_MANAGEMENT }
        });

        if (!testCoreFeature) {
            throw new Error('Core feature test failed');
        }

        // Test plan tier mapping
        const testPlanMapping = await prisma.planTierMapping.findUnique({
            where: { planName: 'professional' }
        });

        if (!testPlanMapping || testPlanMapping.tierLevel !== 2) {
            throw new Error('Plan tier mapping test failed');
        }

        // Test feature tier configuration
        const testFeatureTier = await prisma.featureTier.findUnique({
            where: {
                featureCode_tierLevel: {
                    featureCode: ConsolidatedFeatureCodes.MEMBER_MANAGEMENT,
                    tierLevel: 2
                }
            }
        });

        if (!testFeatureTier) {
            throw new Error('Feature tier configuration test failed');
        }

        console.log('✅ All database configuration tests passed!');

    } catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    } finally {
        await prisma.$disconnect();
    }
}

// Run migration if called directly
if (require.main === module) {
    migrateFeatureConfiguration()
        .then(() => {
            console.log('🎉 Migration completed successfully!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('💥 Migration failed:', error);
            process.exit(1);
        });
}

export { migrateFeatureConfiguration };
