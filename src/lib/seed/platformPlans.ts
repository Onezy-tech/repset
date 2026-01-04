/**
 * Platform Plans Auto-Seeding System
 * Automatically seeds platform plans on application startup
 * Ensures plans are available in development, preview, and production
 */

import { prisma } from "@/db";
import { logger } from "@/lib/logger";
import { PRICING_PLANS } from "@/lib/pricing/data";
import { Prisma } from "@/lib/prisma/generated/client";

interface SeedResult {
    success: boolean;
    created: number;
    updated: number;
    skipped: number;
    errors: string[];
}

// Cache to prevent repeated checks with timestamp
let plansChecked = false;
let plansExist = false;
let lastCheckTime = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache

/**
 * Check if platform plans exist in the database
 */
export async function checkPlatformPlansExist(): Promise<boolean> {
    const now = Date.now();

    // Return cached result if checked recently (within cache duration)
    if (plansChecked && (now - lastCheckTime) < CACHE_DURATION) {
        return plansExist;
    }

    try {
        // Skip during build time
        if (process.env.NEXT_PHASE === 'phase-production-build') {
            plansChecked = true;
            plansExist = true;
            lastCheckTime = now;
            return true; // Assume plans exist during build
        }

        const count = await prisma.platformPlan.count({
            where: { status: "ACTIVE" }
        });
        // If there's even one plan present, don't seed
        plansExist = count > 0;
        plansChecked = true;
        lastCheckTime = now;
        return plansExist;
    } catch (error) {
        // Log only if not a connection error during build
        const errorMessage = error instanceof Error ? error.message : String(error);
        if (!errorMessage.includes("Can't reach database")) {
            logger.error("Error checking platform plans:", error);
        }
        // Don't update cache on error
        return false;
    }
}

/**
 * Seed platform plans from pricing data
 */
export async function seedPlatformPlans(): Promise<SeedResult> {
    const result: SeedResult = {
        success: true,
        created: 0,
        updated: 0,
        skipped: 0,
        errors: []
    };

    logger.info("🌱 Starting platform plans seeding...");

    try {
        for (const plan of PRICING_PLANS) {
            try {
                // Skip custom/enterprise plans that don't have pricing
                if (plan.isCustom || !plan.monthlyPrice) {
                    logger.info(`⏭️  Skipping custom plan: ${plan.name}`);
                    result.skipped++;
                    continue;
                }

                // Check if plan already exists
                const existingPlan = await prisma.platformPlan.findFirst({
                    where: {
                        name: plan.name,
                        tier: plan.tier
                    }
                });

                const planData: Prisma.PlatformPlanCreateInput = {
                    name: plan.name,
                    description: plan.description,
                    price: new Prisma.Decimal(plan.monthlyPrice),
                    duration: 30, // Monthly billing cycle
                    trialDuration: plan.trialDays,
                    gymLimit: plan.gymLimit,
                    tier: plan.tier,
                    status: "ACTIVE"
                };

                if (existingPlan) {
                    // Update existing plan
                    await prisma.platformPlan.update({
                        where: { id: existingPlan.id },
                        data: {
                            description: planData.description,
                            price: planData.price,
                            duration: planData.duration,
                            trialDuration: planData.trialDuration,
                            gymLimit: planData.gymLimit,
                            tier: planData.tier,
                            status: planData.status
                        }
                    });
                    logger.info(`✅ Updated plan: ${plan.name} (Tier ${plan.tier})`);
                    result.updated++;
                } else {
                    // Create new plan
                    await prisma.platformPlan.create({
                        data: planData
                    });
                    logger.info(`✨ Created plan: ${plan.name} (Tier ${plan.tier}) - ₹${plan.monthlyPrice}/month`);
                    result.created++;
                }
            } catch (error) {
                const errorMsg = `Failed to seed plan ${plan.name}: ${error instanceof Error ? error.message : String(error)}`;
                logger.error(errorMsg);
                result.errors.push(errorMsg);
                result.success = false;
            }
        }

        // Summary
        logger.info("=".repeat(80));
        logger.info("🌱 Platform Plans Seeding Complete:");
        logger.info(`  ✨ Created: ${result.created}`);
        logger.info(`  ✅ Updated: ${result.updated}`);
        logger.info(`  ⏭️  Skipped: ${result.skipped}`);
        if (result.errors.length > 0) {
            logger.error(`  ❌ Errors: ${result.errors.length}`);
            result.errors.forEach(err => logger.error(`     - ${err}`));
        }
        logger.info("=".repeat(80));

    } catch (error) {
        logger.error("Fatal error during platform plans seeding:", error);
        result.success = false;
        result.errors.push(error instanceof Error ? error.message : String(error));
    }

    return result;
}

/**
 * Auto-seed platform plans if they don't exist
 * This runs on application startup
 */
export async function autoSeedPlatformPlans(): Promise<void> {
    try {
        // Skip during build time
        if (process.env.NEXT_PHASE === 'phase-production-build') {
            return;
        }

        const plansExist = await checkPlatformPlansExist();

        if (plansExist) {
            // Only log once when first checked
            if (!plansChecked || (Date.now() - lastCheckTime) > CACHE_DURATION) {
                logger.info("✅ Platform plans already exist. Skipping seeding.");
            }
            return;
        }

        logger.info("🔍 Platform plans not found. Starting auto-seed...");
        const result = await seedPlatformPlans();

        if (result.success) {
            logger.info("✅ Platform plans auto-seeding completed successfully!");
        } else {
            logger.error("⚠️  Platform plans auto-seeding completed with errors");
        }
    } catch (error) {
        // Silently skip connection errors during build
        const errorMessage = error instanceof Error ? error.message : String(error);
        if (!errorMessage.includes("Can't reach database")) {
            logger.error("❌ Error during platform plans auto-seed:", error);
        }
        // Don't throw - we don't want to crash the app if seeding fails
    }
}

/**
 * Get all active platform plans
 */
export async function getActivePlatformPlans() {
    return await prisma.platformPlan.findMany({
        where: { status: "ACTIVE" },
        orderBy: { tier: "asc" }
    });
}

/**
 * Get platform plan by tier
 */
export async function getPlatformPlanByTier(tier: number) {
    return await prisma.platformPlan.findFirst({
        where: {
            tier,
            status: "ACTIVE"
        }
    });
}

/**
 * Get platform plan by name
 */
export async function getPlatformPlanByName(name: string) {
    return await prisma.platformPlan.findFirst({
        where: {
            name,
            status: "ACTIVE"
        }
    });
}
