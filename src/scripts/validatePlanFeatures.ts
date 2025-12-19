import { PermissionLevel } from "@/lib/prisma/generated/client";
import { db } from "@/server/db";

const prisma = db

async function validateAndFixPlanFeatures() {
    try {
        // Get all platform plans
        const plans = await prisma.platformPlan.findMany({
            include: {
                platformPlanFeatures: {
                    include: {
                        feature: true
                    }
                }
            }
        })

        let plansFixed = 0
        let plansAlreadyValid = 0

        for (const plan of plans) {
            console.log(`🔍 Validating plan: ${plan.name} (Tier: ${plan.tier})`)

            // Get all features that should be available for this plan tier
            const availableFeatures = await prisma.featureDefinition.findMany({
                where: {
                    requiredPlanTier: {
                        lte: plan.tier
                    }
                }
            })

            // Check if plan has missing features
            const assignedFeatureIds = new Set(plan.platformPlanFeatures.map(pf => pf.featureId))
            const missingFeatures = availableFeatures.filter(f => !assignedFeatureIds.has(f.id))

            if (missingFeatures.length > 0) {
                console.log(`  ⚠️  Found ${missingFeatures.length} missing features for plan ${plan.name}`)
                missingFeatures.forEach(f => {
                    console.log(`    - ${f.name} (required tier: ${f.requiredPlanTier})`)
                })

                try {
                    // Manual feature assignment using direct database operations
                    const featureAssignments = missingFeatures.map(feature => ({
                        planId: plan.id,
                        featureId: feature.id,
                        isEnabled: feature.isCore || plan.tier >= feature.requiredPlanTier,
                        permissionLevel: feature.isCore ? PermissionLevel.FULL : (plan.tier >= feature.requiredPlanTier ? PermissionLevel.FULL : PermissionLevel.READ),
                        limitations: feature.metadata && typeof feature.metadata === 'object' &&
                            (feature.metadata as any).limitations &&
                            (feature.metadata as any).limitations[plan.tier]
                            ? (feature.metadata as any).limitations[plan.tier]
                            : {}
                    }))

                    await prisma.platformPlanFeature.createMany({
                        data: featureAssignments,
                        skipDuplicates: true
                    })
                    plansFixed++
                } catch (error) {
                    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`  ❌ Failed to assign features for plan ${plan.name}:`, error)
                }
            } else {
                plansAlreadyValid++
            }

            // Validate existing feature assignments
            let invalidAssignments = 0
            for (const planFeature of plan.platformPlanFeatures) {
                const feature = planFeature.feature
                if (!feature) continue

                // Check if feature tier requirement is met
                if (feature.requiredPlanTier > plan.tier && planFeature.isEnabled) {
                    invalidAssignments++
                }

                // Check if core features are properly enabled
                if (feature.isCore && !planFeature.isEnabled) {
                    invalidAssignments++
                }
            }

            if (invalidAssignments > 0) {
                console.log(`  ⚠️  Found ${invalidAssignments} invalid feature assignments for plan ${plan.name}`)
            }
        }

        // Validate that all plans now have proper feature assignments
        const updatedPlans = await prisma.platformPlan.findMany({
            include: {
                platformPlanFeatures: {
                    include: {
                        feature: true
                    }
                }
            }
        })

        let allValid = true
        for (const plan of updatedPlans) {
            const availableFeatures = await prisma.featureDefinition.findMany({
                where: {
                    requiredPlanTier: {
                        lte: plan.tier
                    }
                }
            })

            const assignedFeatureIds = new Set(plan.platformPlanFeatures.map(pf => pf.featureId))
            const missingFeatures = availableFeatures.filter(f => !assignedFeatureIds.has(f.id))

            if (missingFeatures.length > 0) {
                allValid = false
            }
        }

        if (allValid) {
            console.log(`✅ All plans are now valid! Fixed: ${plansFixed}, Already valid: ${plansAlreadyValid}`)
        } else {
            console.log(`❌ Some plans still have missing features after validation attempt`)
        }

    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('❌ Error during validation:', error)
        throw error
    } finally {
        await prisma.$disconnect()
    }
}

// Run the validation if this script is executed directly
if (require.main === module) {
    validateAndFixPlanFeatures()
        .then(() => {
            process.exit(0)
        })
        .catch((error) => {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('❌ Plan feature validation failed:', error)
            process.exit(1)
        })
}

export { validateAndFixPlanFeatures };

