#!/usr/bin/env tsx

import { PrismaClient, PermissionLevel } from "@prisma/client";

const prisma = new PrismaClient();

async function initializePlanFeatures() {
  console.log("🚀 Initializing platform plan features...");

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
    });

    console.log(`📊 Found ${plans.length} platform plans`);

    // Get all feature definitions
    const features = await prisma.featureDefinition.findMany();
    console.log(`📊 Found ${features.length} feature definitions`);

    for (const plan of plans) {
      console.log(`\n🔄 Processing plan: ${plan.name} (Tier ${plan.tier})`);
      
      // Get features that should be available for this plan tier
      const availableFeatures = features.filter(feature => 
        feature.isCore || feature.requiredPlanTier <= plan.tier
      );
      
      console.log(`   • Available features: ${availableFeatures.length}`);
      console.log(`   • Current assigned features: ${plan.platformPlanFeatures.length}`);

      // Check which features are missing
      const existingFeatureIds = new Set(plan.platformPlanFeatures.map(pf => pf.featureId));
      const missingFeatures = availableFeatures.filter(feature => 
        !existingFeatureIds.has(feature.id)
      );

      if (missingFeatures.length > 0) {
        console.log(`   • Missing features: ${missingFeatures.length}`);
        
        // Create missing feature assignments
        for (const feature of missingFeatures) {
          const permissionLevel = feature.isCore ? PermissionLevel.FULL :
            plan.tier >= feature.requiredPlanTier ? PermissionLevel.FULL : PermissionLevel.READ;

          await prisma.platformPlanFeature.create({
            data: {
              planId: plan.id,
              featureId: feature.id,
              isEnabled: feature.isCore || plan.tier >= feature.requiredPlanTier,
              permissionLevel,
              limitations: {}
            }
          });
          
          console.log(`     ✓ Added: ${feature.name} (${permissionLevel})`);
        }
      } else {
        console.log(`   ✅ All features already assigned`);
      }
    }

    // Final verification
    console.log("\n📊 Final statistics:");
    for (const plan of plans) {
      const updatedPlan = await prisma.platformPlan.findUnique({
        where: { id: plan.id },
        include: {
          platformPlanFeatures: {
            where: { isEnabled: true },
            include: { feature: true }
          }
        }
      });
      
      console.log(`   • ${updatedPlan?.name}: ${updatedPlan?.platformPlanFeatures.length} enabled features`);
    }

    console.log("\n✅ Platform plan features initialization completed!");

  } catch (error) {
    console.error("❌ Error initializing platform plan features:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
if (import.meta.url === `file://${process.argv[1]}`) {
  initializePlanFeatures()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

export { initializePlanFeatures };