/**
 * Migration script for consolidating feature architecture
 * 
 * This script safely migrates from basic/advanced feature variants
 * to the new consolidated feature structure with tier-based limitations.
 */

import { PermissionLevel, PrismaClient } from '@prisma/client';
import { validateConsolidatedFeatureMetadata } from '../src/lib/features/consolidatedFeatureValidation';
import {
    ConsolidatedFeatureCodes,
    ConsolidatedFeatureMetadata,
    DEFAULT_CAPABILITIES,
    DEFAULT_TIER_LIMITATIONS,
    FEATURE_CONSOLIDATION_MAPPING,
} from '../src/types/consolidated-features';

const prisma = new PrismaClient();

interface MigrationResult {
    success: boolean;
    migratedFeatures: number;
    migratedPlanAssignments: number;
    errors: string[];
    warnings: string[];
}

/**
 * Main migration function
 */
async function migrateConsolidatedFeatures(): Promise<MigrationResult> {
    const result: MigrationResult = {
        success: false,
        migratedFeatures: 0,
        migratedPlanAssignments: 0,
        errors: [],
        warnings: [],
    };

    try {
        console.log('🚀 Starting consolidated feature migration...');

        // Step 1: Backup existing data
        console.log('📦 Creating backups...');
        await createBackups();

        // Step 2: Validate existing data
        console.log('🔍 Validating existing data...');
        const validationResult = await validateExistingData();
        if (!validationResult.isValid) {
            result.errors.push(...validationResult.errors);
            return result;
        }

        // Step 3: Create consolidated features
        console.log('🏗️ Creating consolidated features...');
        const createdFeatures = await createConsolidatedFeatures();
        result.migratedFeatures = createdFeatures.length;

        // Step 4: Migrate plan-feature assignments
        console.log('🔄 Migrating plan-feature assignments...');
        const migratedAssignments = await migratePlanFeatureAssignments();
        result.migratedPlanAssignments = migratedAssignments;

        // Step 5: Remove legacy features
        console.log('🧹 Cleaning up legacy features...');
        await removeLegacyFeatures();

        // Step 6: Validate migration
        console.log('✅ Validating migration results...');
        const postMigrationValidation = await validateMigrationResults();
        result.warnings.push(...postMigrationValidation.warnings);

        if (postMigrationValidation.errors.length > 0) {
            result.errors.push(...postMigrationValidation.errors);
            console.error('❌ Migration validation failed');
            return result;
        }

        result.success = true;
        console.log('🎉 Migration completed successfully!');
        console.log(`✨ Migrated ${result.migratedFeatures} features and ${result.migratedPlanAssignments} plan assignments`);

    } catch (error) {
        console.error('💥 Migration failed:', error);
        result.errors.push(`Migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return result;
}

/**
 * Create backups of existing data
 */
async function createBackups(): Promise<void> {
    // Create backup tables if they don't exist
    await prisma.$executeRaw`
    CREATE TABLE IF NOT EXISTS feature_definition_backup AS 
    SELECT * FROM "FeatureDefinition" WHERE 1=0;
  `;

    await prisma.$executeRaw`
    CREATE TABLE IF NOT EXISTS platform_plan_feature_backup AS 
    SELECT * FROM "PlatformPlanFeature" WHERE 1=0;
  `;

    // Insert current data into backup tables
    await prisma.$executeRaw`
    INSERT INTO feature_definition_backup 
    SELECT * FROM "FeatureDefinition";
  `;

    await prisma.$executeRaw`
    INSERT INTO platform_plan_feature_backup 
    SELECT * FROM "PlatformPlanFeature";
  `;

    console.log('✅ Backups created successfully');
}

/**
 * Validate existing data before migration
 */
async function validateExistingData(): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];

    // Check for existing consolidated features
    const existingConsolidated = await prisma.featureDefinition.findMany({
        where: {
            code: {
                in: Object.values(ConsolidatedFeatureCodes),
            },
        },
    });

    if (existingConsolidated.length > 0) {
        errors.push(`Consolidated features already exist: ${existingConsolidated.map(f => f.code).join(', ')}`);
    }

    // Check for legacy features to migrate
    const legacyFeatures = await prisma.featureDefinition.findMany({
        where: {
            code: {
                in: Object.values(FEATURE_CONSOLIDATION_MAPPING).flatMap(mapping => mapping.originalCodes),
            },
        },
    });

    if (legacyFeatures.length === 0) {
        errors.push('No legacy features found to migrate');
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

/**
 * Create consolidated feature definitions
 */
async function createConsolidatedFeatures(): Promise<string[]> {
    const createdFeatures: string[] = [];

    for (const [consolidatedCode, mapping] of Object.entries(FEATURE_CONSOLIDATION_MAPPING)) {
        // Check if any of the original features exist
        const existingLegacyFeatures = await prisma.featureDefinition.findMany({
            where: {
                code: {
                    in: mapping.originalCodes,
                },
            },
        });

        if (existingLegacyFeatures.length === 0) {
            console.log(`⚠️ No legacy features found for ${consolidatedCode}, skipping...`);
            continue;
        }

        // Create consolidated feature metadata
        const metadata: ConsolidatedFeatureMetadata = {
            tierLimitations: DEFAULT_TIER_LIMITATIONS[consolidatedCode] || {
                1: { features: ['basic'], restrictions: ['advanced'] },
                2: { features: ['basic', 'advanced'], restrictions: [] },
            },
            capabilities: DEFAULT_CAPABILITIES[consolidatedCode] || {
                basic: {
                    requiredTier: 1,
                    description: 'Basic functionality',
                    isDefault: true,
                },
            },
            legacyMapping: {
                basicFeatureCode: mapping.originalCodes.find(code => code.includes('BASIC')),
                advancedFeatureCode: mapping.originalCodes.find(code => code.includes('ADVANCED') || code.includes('SMART') || code.includes('AUTOMATED')),
                migrationNotes: mapping.migrationNotes,
            },
            config: {
                supportsMultiTenant: true,
                defaultPermissionLevel: PermissionLevel.FULL,
                category: 'core',
                requiresIntegration: false,
            },
        };

        // Validate metadata
        const validation = validateConsolidatedFeatureMetadata(metadata, consolidatedCode);
        if (!validation.isValid) {
            console.error(`❌ Invalid metadata for ${consolidatedCode}:`, validation.errors);
            continue;
        }

        // Create the consolidated feature
        const consolidatedFeature = await prisma.featureDefinition.create({
            data: {
                code: consolidatedCode,
                name: getFeatureDisplayName(consolidatedCode),
                description: getFeatureDescription(consolidatedCode),
                category: 'core',
                isCore: true,
                requiredPlanTier: 1,
                metadata: metadata as any, // Prisma JSON type
            },
        });

        createdFeatures.push(consolidatedFeature.code);
        console.log(`✅ Created consolidated feature: ${consolidatedCode}`);
    }

    return createdFeatures;
}

/**
 * Migrate existing plan-feature assignments to use consolidated features
 */
async function migratePlanFeatureAssignments(): Promise<number> {
    let migratedCount = 0;

    for (const [consolidatedCode, mapping] of Object.entries(FEATURE_CONSOLIDATION_MAPPING)) {
        // Find the consolidated feature
        const consolidatedFeature = await prisma.featureDefinition.findUnique({
            where: { code: consolidatedCode },
        });

        if (!consolidatedFeature) {
            console.log(`⚠️ Consolidated feature ${consolidatedCode} not found, skipping assignments...`);
            continue;
        }

        // Find existing assignments for legacy features
        const legacyAssignments = await prisma.platformPlanFeature.findMany({
            where: {
                feature: {
                    code: {
                        in: mapping.originalCodes,
                    },
                },
            },
            include: {
                plan: true,
                feature: true,
            },
        });

        // Group assignments by plan
        const planAssignments = new Map<string, typeof legacyAssignments>();
        legacyAssignments.forEach(assignment => {
            const planId = assignment.planId;
            if (!planAssignments.has(planId)) {
                planAssignments.set(planId, []);
            }
            planAssignments.get(planId)!.push(assignment);
        });

        // Create consolidated assignments for each plan
        for (const [planId, assignments] of planAssignments) {
            // Determine the highest permission level from legacy assignments
            const highestPermissionLevel = assignments.reduce((highest: PermissionLevel, assignment) => {
                const levels = [PermissionLevel.NONE, PermissionLevel.READ, PermissionLevel.LIMITED, PermissionLevel.FULL];
                const currentIndex = levels.indexOf(assignment.permissionLevel);
                const highestIndex = levels.indexOf(highest);
                return currentIndex > highestIndex ? assignment.permissionLevel : highest;
            }, PermissionLevel.NONE);

            // Merge limitations from all legacy assignments
            const mergedLimitations = assignments.reduce((merged: Record<string, any>, assignment) => {
                if (assignment.limitations) {
                    return { ...merged, ...(assignment.limitations as any) };
                }
                return merged;
            }, {});

            // Create consolidated assignment
            await prisma.platformPlanFeature.create({
                data: {
                    planId,
                    featureId: consolidatedFeature.id,
                    isEnabled: true,
                    permissionLevel: highestPermissionLevel,
                    limitations: mergedLimitations,
                },
            });

            migratedCount++;
            console.log(`✅ Migrated plan assignment for ${consolidatedCode} on plan ${planId}`);
        }
    }

    return migratedCount;
}

/**
 * Remove legacy feature definitions and their assignments
 */
async function removeLegacyFeatures(): Promise<void> {
    const allLegacyCodes = Object.values(FEATURE_CONSOLIDATION_MAPPING).flatMap(mapping => mapping.originalCodes);

    // Remove plan-feature assignments first (due to foreign key constraints)
    await prisma.platformPlanFeature.deleteMany({
        where: {
            feature: {
                code: {
                    in: allLegacyCodes,
                },
            },
        },
    });

    // Remove legacy feature definitions
    const deletedFeatures = await prisma.featureDefinition.deleteMany({
        where: {
            code: {
                in: allLegacyCodes,
            },
        },
    });

    console.log(`🧹 Removed ${deletedFeatures.count} legacy features`);
}

/**
 * Validate migration results
 */
async function validateMigrationResults(): Promise<{ errors: string[]; warnings: string[] }> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check that all consolidated features were created
    const consolidatedFeatures = await prisma.featureDefinition.findMany({
        where: {
            code: {
                in: Object.keys(FEATURE_CONSOLIDATION_MAPPING),
            },
        },
    });

    const expectedCount = Object.keys(FEATURE_CONSOLIDATION_MAPPING).length;
    if (consolidatedFeatures.length !== expectedCount) {
        errors.push(`Expected ${expectedCount} consolidated features, found ${consolidatedFeatures.length}`);
    }

    // Check that no legacy features remain
    const remainingLegacyFeatures = await prisma.featureDefinition.findMany({
        where: {
            code: {
                in: Object.values(FEATURE_CONSOLIDATION_MAPPING).flatMap(mapping => mapping.originalCodes),
            },
        },
    });

    if (remainingLegacyFeatures.length > 0) {
        errors.push(`Legacy features still exist: ${remainingLegacyFeatures.map(f => f.code).join(', ')}`);
    }

    // Validate metadata structure for each consolidated feature
    for (const feature of consolidatedFeatures) {
        try {
            const validation = validateConsolidatedFeatureMetadata(feature.metadata as unknown as ConsolidatedFeatureMetadata, feature.code);
            if (!validation.isValid) {
                errors.push(`Invalid metadata for ${feature.code}: ${validation.errors.join(', ')}`);
            }
            warnings.push(...validation.warnings);
        } catch (error) {
            errors.push(`Failed to validate metadata for ${feature.code}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    return { errors, warnings };
}

/**
 * Get display name for a feature code
 */
function getFeatureDisplayName(code: string): string {
    const displayNames: Record<string, string> = {
        [ConsolidatedFeatureCodes.MEMBER_MANAGEMENT]: 'Member Management',
        [ConsolidatedFeatureCodes.ATTENDANCE_TRACKING]: 'Attendance Tracking',
        [ConsolidatedFeatureCodes.PAYMENT_PROCESSING]: 'Payment Processing',
        [ConsolidatedFeatureCodes.STAFF_MANAGEMENT]: 'Staff Management',
        [ConsolidatedFeatureCodes.GYM_MANAGEMENT]: 'Gym Management',
        [ConsolidatedFeatureCodes.ANALYTICS]: 'Analytics',
        [ConsolidatedFeatureCodes.NOTIFICATIONS]: 'Notifications',
    };

    return displayNames[code] || code.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
}

/**
 * Get description for a feature code
 */
function getFeatureDescription(code: string): string {
    const descriptions: Record<string, string> = {
        [ConsolidatedFeatureCodes.MEMBER_MANAGEMENT]: 'Complete member management system with tier-based capabilities',
        [ConsolidatedFeatureCodes.ATTENDANCE_TRACKING]: 'Comprehensive attendance tracking with smart analytics',
        [ConsolidatedFeatureCodes.PAYMENT_PROCESSING]: 'Complete payment processing and billing system',
        [ConsolidatedFeatureCodes.STAFF_MANAGEMENT]: 'Comprehensive staff management and scheduling system',
        [ConsolidatedFeatureCodes.GYM_MANAGEMENT]: 'Multi-location gym management and administration',
        [ConsolidatedFeatureCodes.ANALYTICS]: 'Advanced analytics and business intelligence',
        [ConsolidatedFeatureCodes.NOTIFICATIONS]: 'Multi-channel notification and communication system',
    };

    return descriptions[code] || `${getFeatureDisplayName(code)} functionality`;
}

/**
 * Rollback migration (in case of issues)
 */
async function rollbackMigration(): Promise<void> {
    console.log('🔄 Rolling back migration...');

    try {
        // Remove consolidated features
        await prisma.platformPlanFeature.deleteMany({
            where: {
                feature: {
                    code: {
                        in: Object.keys(FEATURE_CONSOLIDATION_MAPPING),
                    },
                },
            },
        });

        await prisma.featureDefinition.deleteMany({
            where: {
                code: {
                    in: Object.keys(FEATURE_CONSOLIDATION_MAPPING),
                },
            },
        });

        // Restore from backups
        await prisma.$executeRaw`
      INSERT INTO "FeatureDefinition" 
      SELECT * FROM feature_definition_backup;
    `;

        await prisma.$executeRaw`
      INSERT INTO "PlatformPlanFeature" 
      SELECT * FROM platform_plan_feature_backup;
    `;

        console.log('✅ Migration rolled back successfully');
    } catch (error) {
        console.error('❌ Rollback failed:', error);
        throw error;
    }
}

// Main execution
if (require.main === module) {
    migrateConsolidatedFeatures()
        .then((result) => {
            if (result.success) {
                console.log('🎉 Migration completed successfully!');
                process.exit(0);
            } else {
                console.error('❌ Migration failed:', result.errors);
                process.exit(1);
            }
        })
        .catch((error) => {
            console.error('💥 Migration crashed:', error);
            process.exit(1);
        })
        .finally(() => {
            prisma.$disconnect();
        });
}

export { migrateConsolidatedFeatures, rollbackMigration };

