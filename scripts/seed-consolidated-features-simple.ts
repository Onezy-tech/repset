/**
 * Simple consolidated features seeding script
 * 
 * This script creates consolidated feature definitions with
 * tier-based limitations and capabilities.
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Use any for Prisma JSON compatibility
type ConsolidatedFeatureMetadata = any;

const CONSOLIDATED_FEATURES = [
    {
        code: 'MEMBER_MANAGEMENT',
        name: 'Member Management',
        description: 'Complete member management system with tier-based capabilities',
        category: 'core',
        isCore: true,
        requiredPlanTier: 1,
        metadata: {
            tierLimitations: {
                "1": {
                    maxMembers: 100,
                    features: ['basic_profiles', 'contact_management', 'member_search'],
                    restrictions: ['custom_fields', 'document_upload', 'photo_support', 'bulk_import']
                },
                "2": {
                    maxMembers: 1000,
                    features: ['basic_profiles', 'contact_management', 'member_search', 'custom_fields', 'document_upload', 'photo_support', 'bulk_import'],
                    restrictions: ['member_transfer', 'advanced_analytics']
                },
                "3": {
                    maxMembers: 5000,
                    features: ['basic_profiles', 'contact_management', 'member_search', 'custom_fields', 'document_upload', 'photo_support', 'bulk_import', 'member_transfer', 'advanced_analytics'],
                    restrictions: []
                }
            },
            capabilities: {
                'basic_profiles': {
                    requiredTier: 1,
                    description: 'Basic member profile management',
                    isDefault: true
                },
                'custom_fields': {
                    requiredTier: 2,
                    description: 'Custom profile fields',
                    dependsOn: ['basic_profiles']
                },
                'member_transfer': {
                    requiredTier: 3,
                    description: 'Transfer members between locations',
                    dependsOn: ['basic_profiles']
                }
            },
            config: {
                supportsMultiTenant: true,
                defaultPermissionLevel: 'FULL',
                category: 'core',
                requiresIntegration: false
            }
        }
    },
    {
        code: 'ATTENDANCE_TRACKING',
        name: 'Attendance Tracking',
        description: 'Comprehensive attendance tracking with tier-based features',
        category: 'core',
        isCore: true,
        requiredPlanTier: 1,
        metadata: {
            tierLimitations: {
                "1": {
                    features: ['manual_checkin', 'basic_reports', 'attendance_history'],
                    restrictions: ['qr_code_support', 'mobile_checkin', 'attendance_analytics', 'automated_tracking']
                },
                "2": {
                    features: ['manual_checkin', 'basic_reports', 'attendance_history', 'qr_code_support', 'mobile_checkin', 'attendance_analytics'],
                    restrictions: ['automated_tracking', 'multi_location_tracking']
                },
                "3": {
                    features: ['manual_checkin', 'basic_reports', 'attendance_history', 'qr_code_support', 'mobile_checkin', 'attendance_analytics', 'automated_tracking', 'multi_location_tracking'],
                    restrictions: []
                }
            },
            capabilities: {
                'manual_checkin': {
                    requiredTier: 1,
                    description: 'Manual check-in/check-out',
                    isDefault: true
                },
                'qr_code_support': {
                    requiredTier: 2,
                    description: 'QR code check-in',
                    dependsOn: ['manual_checkin']
                },
                'automated_tracking': {
                    requiredTier: 3,
                    description: 'Automated attendance tracking',
                    dependsOn: ['qr_code_support']
                }
            },
            config: {
                supportsMultiTenant: true,
                defaultPermissionLevel: 'FULL',
                category: 'core',
                requiresIntegration: false
            }
        }
    },
    {
        code: 'PAYMENT_PROCESSING',
        name: 'Payment Processing',
        description: 'Complete payment processing system with manual and automated capabilities',
        category: 'core',
        isCore: true,
        requiredPlanTier: 1,
        metadata: {
            tierLimitations: {
                "1": {
                    features: ['manual_payment_entry', 'basic_receipts', 'payment_history'],
                    restrictions: ['recurring_payments', 'online_gateway', 'payment_reminders', 'automated_processing']
                },
                "2": {
                    features: ['manual_payment_entry', 'basic_receipts', 'payment_history', 'recurring_payments', 'online_gateway', 'payment_reminders'],
                    restrictions: ['automated_processing', 'multi_location_payments']
                },
                "3": {
                    features: ['manual_payment_entry', 'basic_receipts', 'payment_history', 'recurring_payments', 'online_gateway', 'payment_reminders', 'automated_processing', 'multi_location_payments'],
                    restrictions: []
                }
            },
            capabilities: {
                'manual_payment_entry': {
                    requiredTier: 1,
                    description: 'Manual payment recording',
                    isDefault: true
                },
                'recurring_payments': {
                    requiredTier: 2,
                    description: 'Automated recurring payments',
                    dependsOn: ['manual_payment_entry']
                },
                'automated_processing': {
                    requiredTier: 3,
                    description: 'Automated payment processing',
                    dependsOn: ['recurring_payments']
                }
            },
            config: {
                supportsMultiTenant: true,
                defaultPermissionLevel: 'FULL',
                category: 'core',
                requiresIntegration: false
            }
        }
    },
    {
        code: 'STAFF_MANAGEMENT',
        name: 'Staff Management',
        description: 'Comprehensive staff management and scheduling system',
        category: 'staff',
        isCore: false,
        requiredPlanTier: 2,
        metadata: {
            tierLimitations: {
                "2": {
                    maxStaff: 25,
                    features: ['staff_profiles', 'role_management', 'basic_scheduling'],
                    restrictions: ['payroll_management', 'advanced_scheduling', 'performance_analytics']
                },
                "3": {
                    maxStaff: 100,
                    features: ['staff_profiles', 'role_management', 'basic_scheduling', 'payroll_management', 'advanced_scheduling', 'performance_analytics'],
                    restrictions: []
                }
            },
            capabilities: {
                'staff_profiles': {
                    requiredTier: 2,
                    description: 'Create and manage staff profiles',
                    isDefault: true
                },
                'payroll_management': {
                    requiredTier: 3,
                    description: 'Staff payroll and compensation management',
                    dependsOn: ['staff_profiles']
                }
            },
            config: {
                supportsMultiTenant: true,
                defaultPermissionLevel: 'LIMITED',
                category: 'staff',
                requiresIntegration: false
            }
        }
    },
    {
        code: 'ANALYTICS',
        name: 'Analytics & Reporting',
        description: 'Advanced analytics and business intelligence',
        category: 'analytics',
        isCore: false,
        requiredPlanTier: 2,
        metadata: {
            tierLimitations: {
                "1": {
                    features: ['basic_reports'],
                    restrictions: ['advanced_analytics', 'custom_dashboards', 'data_export', 'predictive_insights']
                },
                "2": {
                    features: ['basic_reports', 'advanced_analytics', 'custom_dashboards'],
                    restrictions: ['data_export', 'predictive_insights', 'api_access']
                },
                "3": {
                    features: ['basic_reports', 'advanced_analytics', 'custom_dashboards', 'data_export', 'predictive_insights', 'api_access'],
                    restrictions: []
                }
            },
            capabilities: {
                'basic_reports': {
                    requiredTier: 1,
                    description: 'Basic reporting and statistics',
                    isDefault: true
                },
                'advanced_analytics': {
                    requiredTier: 2,
                    description: 'Advanced analytics and insights',
                    dependsOn: ['basic_reports']
                },
                'predictive_insights': {
                    requiredTier: 3,
                    description: 'AI-powered predictive insights',
                    dependsOn: ['advanced_analytics']
                }
            },
            config: {
                supportsMultiTenant: true,
                defaultPermissionLevel: 'READ',
                category: 'analytics',
                requiresIntegration: false
            }
        }
    }
];

async function seedConsolidatedFeatures() {
    console.log('🌱 Starting consolidated features seeding...');

    try {
        // Create consolidated features
        console.log('🌱 Creating consolidated feature definitions...');
        let createdCount = 0;
        for (const feature of CONSOLIDATED_FEATURES) {
            const created = await prisma.featureDefinition.upsert({
                where: { code: feature.code },
                update: {
                    name: feature.name,
                    description: feature.description,
                    category: feature.category,
                    isCore: feature.isCore,
                    requiredPlanTier: feature.requiredPlanTier,
                    metadata: feature.metadata
                },
                create: feature
            });

            if (created) {
                createdCount++;
                console.log(`✅ Created/updated consolidated feature: ${feature.code}`);
            }
        }

        // Create performance indexes
        console.log('🔍 Creating performance indexes...');
        try {
            await prisma.$executeRaw`
                CREATE INDEX IF NOT EXISTS "idx_feature_definition_metadata_tier" 
                ON "FeatureDefinition" USING GIN ((metadata->'tierLimitations'));
            `;

            await prisma.$executeRaw`
                CREATE INDEX IF NOT EXISTS "idx_feature_definition_metadata_capabilities" 
                ON "FeatureDefinition" USING GIN ((metadata->'capabilities'));
            `;

            console.log('✅ Performance indexes created');
        } catch (error) {
            console.warn('⚠️ Some indexes may already exist');
        }

        console.log(`🎉 Consolidated features seeding completed! Created/updated ${createdCount} features`);
        return { success: true, createdCount };

    } catch (error) {
        console.error('❌ Seeding failed:', error);
        throw error;
    }
}

// Run if called directly
if (require.main === module) {
    seedConsolidatedFeatures()
        .then((result) => {
            console.log('✅ Seeding completed successfully!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('💥 Seeding failed:', error);
            process.exit(1);
        })
        .finally(() => {
            prisma.$disconnect();
        });
}

export { seedConsolidatedFeatures };

