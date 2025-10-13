/**
 * Seed script for consolidated features
 * 
 * This script creates the initial consolidated feature definitions
 * for new installations or clean database setups.
 */

import { PermissionLevel, PrismaClient } from '@prisma/client';
import { validateConsolidatedFeatureMetadata } from '../src/lib/features/consolidatedFeatureValidation';
import {
    ConsolidatedFeatureCodes,
    ConsolidatedFeatureMetadata,
    DEFAULT_CAPABILITIES,
    DEFAULT_TIER_LIMITATIONS,
} from '../src/types/consolidated-features';

const prisma = new PrismaClient();

interface SeedResult {
    success: boolean;
    createdFeatures: number;
    errors: string[];
    warnings: string[];
}

/**
 * Consolidated feature definitions for seeding
 */
const CONSOLIDATED_FEATURE_SEEDS: Array<{
    code: ConsolidatedFeatureCodes;
    name: string;
    description: string;
    category: string;
    isCore: boolean;
    requiredPlanTier: number;
    metadata: ConsolidatedFeatureMetadata;
}> = [
        {
            code: ConsolidatedFeatureCodes.MEMBER_MANAGEMENT,
            name: 'Member Management',
            description: 'Complete member management system with tier-based capabilities',
            category: 'core',
            isCore: true,
            requiredPlanTier: 1,
            metadata: {
                tierLimitations: DEFAULT_TIER_LIMITATIONS[ConsolidatedFeatureCodes.MEMBER_MANAGEMENT]!,
                capabilities: DEFAULT_CAPABILITIES[ConsolidatedFeatureCodes.MEMBER_MANAGEMENT]!,
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: PermissionLevel.FULL,
                    category: 'core',
                    requiresIntegration: false,
                },
            },
        },
        {
            code: ConsolidatedFeatureCodes.ATTENDANCE_TRACKING,
            name: 'Attendance Tracking',
            description: 'Comprehensive attendance tracking with smart analytics',
            category: 'core',
            isCore: true,
            requiredPlanTier: 1,
            metadata: {
                tierLimitations: DEFAULT_TIER_LIMITATIONS[ConsolidatedFeatureCodes.ATTENDANCE_TRACKING]!,
                capabilities: DEFAULT_CAPABILITIES[ConsolidatedFeatureCodes.ATTENDANCE_TRACKING]!,
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: PermissionLevel.FULL,
                    category: 'core',
                    requiresIntegration: false,
                },
            },
        },
        {
            code: ConsolidatedFeatureCodes.PAYMENT_PROCESSING,
            name: 'Payment Processing',
            description: 'Complete payment processing and billing system',
            category: 'core',
            isCore: true,
            requiredPlanTier: 1,
            metadata: {
                tierLimitations: DEFAULT_TIER_LIMITATIONS[ConsolidatedFeatureCodes.PAYMENT_PROCESSING]!,
                capabilities: DEFAULT_CAPABILITIES[ConsolidatedFeatureCodes.PAYMENT_PROCESSING]!,
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: PermissionLevel.FULL,
                    category: 'core',
                    requiresIntegration: false,
                },
            },
        },
        {
            code: ConsolidatedFeatureCodes.STAFF_MANAGEMENT,
            name: 'Staff Management',
            description: 'Comprehensive staff management and scheduling system',
            category: 'staff',
            isCore: false,
            requiredPlanTier: 2,
            metadata: {
                tierLimitations: {
                    1: {
                        maxStaff: 5,
                        features: ['basic_staff_profiles', 'role_assignment'],
                        restrictions: ['attendance_tracking', 'payroll_management', 'advanced_scheduling'],
                    },
                    2: {
                        maxStaff: 25,
                        features: ['basic_staff_profiles', 'role_assignment', 'attendance_tracking', 'basic_scheduling'],
                        restrictions: ['payroll_management', 'advanced_scheduling', 'performance_analytics'],
                    },
                    3: {
                        maxStaff: -1,
                        features: ['basic_staff_profiles', 'role_assignment', 'attendance_tracking', 'basic_scheduling', 'payroll_management', 'advanced_scheduling', 'performance_analytics'],
                        restrictions: [],
                    },
                },
                capabilities: {
                    basic_staff_profiles: {
                        requiredTier: 1,
                        description: 'Create and manage basic staff profiles',
                        isDefault: true,
                    },
                    attendance_tracking: {
                        requiredTier: 2,
                        description: 'Track staff attendance and working hours',
                        dependsOn: ['basic_staff_profiles'],
                    },
                    payroll_management: {
                        requiredTier: 3,
                        description: 'Manage staff payroll and compensation',
                        dependsOn: ['attendance_tracking'],
                    },
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: PermissionLevel.LIMITED,
                    category: 'staff',
                    requiresIntegration: false,
                },
            },
        },
        {
            code: ConsolidatedFeatureCodes.GYM_MANAGEMENT,
            name: 'Gym Management',
            description: 'Multi-location gym management and administration',
            category: 'core',
            isCore: true,
            requiredPlanTier: 1,
            metadata: {
                tierLimitations: {
                    1: {
                        maxLocations: 1,
                        features: ['basic_gym_profile', 'operating_hours', 'amenities_management'],
                        restrictions: ['multi_location', 'advanced_analytics', 'custom_branding'],
                    },
                    2: {
                        maxLocations: 3,
                        features: ['basic_gym_profile', 'operating_hours', 'amenities_management', 'multi_location', 'basic_analytics'],
                        restrictions: ['advanced_analytics', 'custom_branding', 'api_access'],
                    },
                    3: {
                        maxLocations: -1,
                        features: ['basic_gym_profile', 'operating_hours', 'amenities_management', 'multi_location', 'basic_analytics', 'advanced_analytics', 'custom_branding', 'api_access'],
                        restrictions: [],
                    },
                },
                capabilities: {
                    basic_gym_profile: {
                        requiredTier: 1,
                        description: 'Create and manage basic gym profile information',
                        isDefault: true,
                    },
                    multi_location: {
                        requiredTier: 2,
                        description: 'Manage multiple gym locations',
                        dependsOn: ['basic_gym_profile'],
                    },
                    custom_branding: {
                        requiredTier: 3,
                        description: 'Custom branding and white-label options',
                        dependsOn: ['basic_gym_profile'],
                    },
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: PermissionLevel.FULL,
                    category: 'core',
                    requiresIntegration: false,
                },
            },
        },
        {
            code: ConsolidatedFeatureCodes.ANALYTICS,
            name: 'Analytics',
            description: 'Advanced analytics and business intelligence',
            category: 'analytics',
            isCore: false,
            requiredPlanTier: 2,
            metadata: {
                tierLimitations: {
                    1: {
                        features: ['basic_reports'],
                        restrictions: ['advanced_analytics', 'custom_dashboards', 'data_export', 'predictive_insights'],
                    },
                    2: {
                        features: ['basic_reports', 'advanced_analytics', 'custom_dashboards'],
                        restrictions: ['data_export', 'predictive_insights', 'api_access'],
                    },
                    3: {
                        features: ['basic_reports', 'advanced_analytics', 'custom_dashboards', 'data_export', 'predictive_insights', 'api_access'],
                        restrictions: [],
                    },
                },
                capabilities: {
                    basic_reports: {
                        requiredTier: 1,
                        description: 'Basic reporting and statistics',
                        isDefault: true,
                    },
                    advanced_analytics: {
                        requiredTier: 2,
                        description: 'Advanced analytics and insights',
                        dependsOn: ['basic_reports'],
                    },
                    predictive_insights: {
                        requiredTier: 3,
                        description: 'AI-powered predictive insights and recommendations',
                        dependsOn: ['advanced_analytics'],
                    },
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: PermissionLevel.READ,
                    category: 'analytics',
                    requiresIntegration: false,
                },
            },
        },
        {
            code: ConsolidatedFeatureCodes.NOTIFICATIONS,
            name: 'Notifications',
            description: 'Multi-channel notification and communication system',
            category: 'communication',
            isCore: false,
            requiredPlanTier: 1,
            metadata: {
                tierLimitations: {
                    1: {
                        features: ['email_notifications', 'basic_templates'],
                        restrictions: ['sms_notifications', 'push_notifications', 'custom_templates', 'automation'],
                    },
                    2: {
                        features: ['email_notifications', 'basic_templates', 'sms_notifications', 'push_notifications'],
                        restrictions: ['custom_templates', 'automation', 'advanced_targeting'],
                    },
                    3: {
                        features: ['email_notifications', 'basic_templates', 'sms_notifications', 'push_notifications', 'custom_templates', 'automation', 'advanced_targeting'],
                        restrictions: [],
                    },
                },
                capabilities: {
                    email_notifications: {
                        requiredTier: 1,
                        description: 'Send email notifications to members and staff',
                        isDefault: true,
                    },
                    sms_notifications: {
                        requiredTier: 2,
                        description: 'Send SMS notifications',
                        dependsOn: ['email_notifications'],
                    },
                    automation: {
                        requiredTier: 3,
                        description: 'Automated notification workflows and triggers',
                        dependsOn: ['email_notifications'],
                    },
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: PermissionLevel.LIMITED,
                    category: 'communication',
                    requiresIntegration: true,
                },
            },
        },
        {
            code: ConsolidatedFeatureCodes.API_ACCESS,
            name: 'API Access',
            description: 'RESTful API access for integrations and custom development',
            category: 'integration',
            isCore: false,
            requiredPlanTier: 3,
            metadata: {
                tierLimitations: {
                    1: {
                        features: [],
                        restrictions: ['api_access', 'webhooks', 'custom_integrations'],
                    },
                    2: {
                        features: ['basic_api_access'],
                        restrictions: ['webhooks', 'custom_integrations', 'unlimited_requests'],
                    },
                    3: {
                        features: ['basic_api_access', 'webhooks', 'custom_integrations', 'unlimited_requests'],
                        restrictions: [],
                    },
                },
                capabilities: {
                    basic_api_access: {
                        requiredTier: 2,
                        description: 'Basic API access with rate limiting',
                        isDefault: false,
                    },
                    webhooks: {
                        requiredTier: 3,
                        description: 'Webhook support for real-time integrations',
                        dependsOn: ['basic_api_access'],
                    },
                    unlimited_requests: {
                        requiredTier: 3,
                        description: 'Unlimited API requests',
                        dependsOn: ['basic_api_access'],
                    },
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: PermissionLevel.NONE,
                    category: 'integration',
                    requiresIntegration: false,
                },
            },
        },
    ];

/**
 * Main seeding function
 */
async function seedConsolidatedFeatures(): Promise<SeedResult> {
    const result: SeedResult = {
        success: false,
        createdFeatures: 0,
        errors: [],
        warnings: [],
    };

    try {
        console.log('🌱 Starting consolidated features seeding...');

        // Check if features already exist
        const existingFeatures = await prisma.featureDefinition.findMany({
            where: {
                code: {
                    in: CONSOLIDATED_FEATURE_SEEDS.map(seed => seed.code),
                },
            },
        });

        if (existingFeatures.length > 0) {
            result.warnings.push(`Some features already exist: ${existingFeatures.map(f => f.code).join(', ')}`);
            console.log(`⚠️ Found ${existingFeatures.length} existing features`);
        }

        // Create features that don't exist
        for (const seed of CONSOLIDATED_FEATURE_SEEDS) {
            const exists = existingFeatures.some(f => f.code === seed.code);
            if (exists) {
                console.log(`⏭️ Skipping existing feature: ${seed.code}`);
                continue;
            }

            // Validate metadata
            const validation = validateConsolidatedFeatureMetadata(seed.metadata, seed.code);
            if (!validation.isValid) {
                result.errors.push(`Invalid metadata for ${seed.code}: ${validation.errors.join(', ')}`);
                continue;
            }

            result.warnings.push(...validation.warnings);

            // Create the feature
            await prisma.featureDefinition.create({
                data: {
                    code: seed.code,
                    name: seed.name,
                    description: seed.description,
                    category: seed.category,
                    isCore: seed.isCore,
                    requiredPlanTier: seed.requiredPlanTier,
                    metadata: seed.metadata as any, // Prisma JSON type
                },
            });

            result.createdFeatures++;
            console.log(`✅ Created feature: ${seed.code}`);
        }

        // Create database indexes for better performance
        await createPerformanceIndexes();

        result.success = true;
        console.log(`🎉 Seeding completed! Created ${result.createdFeatures} features`);

    } catch (error) {
        console.error('💥 Seeding failed:', error);
        result.errors.push(`Seeding failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return result;
}

/**
 * Create database indexes for better performance
 */
async function createPerformanceIndexes(): Promise<void> {
    try {
        // Create GIN indexes for JSON metadata queries
        await prisma.$executeRaw`
      CREATE INDEX IF NOT EXISTS "idx_feature_definition_metadata_tier" 
      ON "FeatureDefinition" USING GIN ((metadata->'tierLimitations'));
    `;

        await prisma.$executeRaw`
      CREATE INDEX IF NOT EXISTS "idx_feature_definition_metadata_capabilities" 
      ON "FeatureDefinition" USING GIN ((metadata->'capabilities'));
    `;

        await prisma.$executeRaw`
      CREATE INDEX IF NOT EXISTS "idx_feature_definition_category_tier" 
      ON "FeatureDefinition" (category, "requiredPlanTier");
    `;

        console.log('✅ Performance indexes created');
    } catch (error) {
        console.warn('⚠️ Failed to create some indexes:', error);
    }
}

/**
 * Update existing plan-feature assignments to use consolidated features
 */
async function updatePlanAssignments(): Promise<void> {
    console.log('🔄 Updating plan assignments...');

    // Get all platform plans
    const plans = await prisma.platformPlan.findMany({
        include: {
            platformPlanFeatures: {
                include: {
                    feature: true,
                },
            },
        },
    });

    for (const plan of plans) {
        console.log(`📋 Processing plan: ${plan.name} (Tier ${plan.tier})`);

        // Get consolidated features that should be available for this plan tier
        const availableFeatures = await prisma.featureDefinition.findMany({
            where: {
                code: {
                    in: CONSOLIDATED_FEATURE_SEEDS.map(seed => seed.code),
                },
                requiredPlanTier: {
                    lte: plan.tier,
                },
            },
        });

        for (const feature of availableFeatures) {
            // Check if assignment already exists
            const existingAssignment = await prisma.platformPlanFeature.findUnique({
                where: {
                    planId_featureId: {
                        planId: plan.id,
                        featureId: feature.id,
                    },
                },
            });

            if (existingAssignment) {
                console.log(`⏭️ Assignment already exists for ${feature.code} on ${plan.name}`);
                continue;
            }

            // Create assignment with appropriate permission level
            const permissionLevel = feature.isCore ? PermissionLevel.FULL : PermissionLevel.LIMITED;

            await prisma.platformPlanFeature.create({
                data: {
                    planId: plan.id,
                    featureId: feature.id,
                    isEnabled: true,
                    permissionLevel,
                    limitations: {
                        planTier: plan.tier,
                    },
                },
            });

            console.log(`✅ Created assignment: ${feature.code} -> ${plan.name}`);
        }
    }
}

// Main execution
if (require.main === module) {
    seedConsolidatedFeatures()
        .then(async (result) => {
            if (result.success) {
                console.log('🎉 Seeding completed successfully!');

                // Optionally update plan assignments
                const shouldUpdatePlans = process.argv.includes('--update-plans');
                if (shouldUpdatePlans) {
                    await updatePlanAssignments();
                }

                process.exit(0);
            } else {
                console.error('❌ Seeding failed:', result.errors);
                process.exit(1);
            }
        })
        .catch((error) => {
            console.error('💥 Seeding crashed:', error);
            process.exit(1);
        })
        .finally(() => {
            prisma.$disconnect();
        });
}

export { seedConsolidatedFeatures, updatePlanAssignments };
