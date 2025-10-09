import { PermissionLevel, PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function validateAndFixPlanFeatures() {
    console.log('🔍 Starting plan feature validation...')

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

        console.log(`📋 Found ${plans.length} platform plans`)

        let plansFixed = 0
        let plansAlreadyValid = 0

        for (const plan of plans) {
            console.log(`\n🔍 Checking plan: ${plan.name} (Tier ${plan.tier})`)

            // Get all features that should be available for this plan tier
            const availableFeatures = await prisma.featureDefinition.findMany({
                where: {
                    requiredPlanTier: {
                        lte: plan.tier
                    }
                }
            })

            console.log(`  📊 Plan should have ${availableFeatures.length} features available`)
            console.log(`  📊 Plan currently has ${plan.platformPlanFeatures.length} features assigned`)

            // Check if plan has missing features
            const assignedFeatureIds = new Set(plan.platformPlanFeatures.map(pf => pf.featureId))
            const missingFeatures = availableFeatures.filter(f => !assignedFeatureIds.has(f.id))

            if (missingFeatures.length > 0) {
                console.log(`  ⚠️  Plan is missing ${missingFeatures.length} features:`)
                missingFeatures.forEach(f => {
                    console.log(`    - ${f.name} (${f.code})`)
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
                    console.log(`  ✅ Features assigned for plan: ${plan.name}`)
                    plansFixed++
                } catch (error) {
                    console.error(`  ❌ Failed to assign features for plan ${plan.name}:`, error)
                }
            } else {
                console.log(`  ✅ Plan has all required features`)
                plansAlreadyValid++
            }

            // Validate existing feature assignments
            let invalidAssignments = 0
            for (const planFeature of plan.platformPlanFeatures) {
                const feature = planFeature.feature
                if (!feature) continue

                // Check if feature tier requirement is met
                if (feature.requiredPlanTier > plan.tier && planFeature.isEnabled) {
                    console.log(`  ⚠️  Feature "${feature.name}" requires tier ${feature.requiredPlanTier} but plan is tier ${plan.tier}`)
                    invalidAssignments++
                }

                // Check if core features are properly enabled
                if (feature.isCore && !planFeature.isEnabled) {
                    console.log(`  ⚠️  Core feature "${feature.name}" should be enabled`)
                    invalidAssignments++
                }
            }

            if (invalidAssignments > 0) {
                console.log(`  ⚠️  Found ${invalidAssignments} invalid feature assignments`)
            }
        }

        console.log('\n📊 Validation Summary:')
        console.log(`  ✅ Plans already valid: ${plansAlreadyValid}`)
        console.log(`  🔧 Plans fixed: ${plansFixed}`)
        console.log(`  📋 Total plans processed: ${plans.length}`)

        // Validate that all plans now have proper feature assignments
        console.log('\n🔍 Final validation check...')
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
                console.log(`❌ Plan ${plan.name} still missing ${missingFeatures.length} features`)
                allValid = false
            }
        }

        if (allValid) {
            console.log('✅ All plans now have proper feature assignments!')
        } else {
            console.log('⚠️  Some plans still have missing features')
        }

    } catch (error) {
        console.error('❌ Error during validation:', error)
        throw error
    } finally {
        await prisma.$disconnect()
    }
}

// Run the validation if this script is executed directly
if (require.main === module) {
    validateAndFixPlanFeatures()
        .then(() => {
            console.log('✅ Plan feature validation completed successfully!')
            process.exit(0)
        })
        .catch((error) => {
            console.error('❌ Plan feature validation failed:', error)
            process.exit(1)
        })
}

export { validateAndFixPlanFeatures }

