#!/usr/bin/env tsx
/**
 * Manual Platform Plans Seeding Script
 * Run this script to manually seed or update platform plans
 * 
 * Usage:
 *   npm run seed:plans
 *   or
 *   npx tsx scripts/seed-platform-plans.ts
 */

import { getActivePlatformPlans, seedPlatformPlans } from '../src/lib/seed/platformPlans';

async function main() {
    console.log('🌱 Manual Platform Plans Seeding');
    console.log('='.repeat(80));

    try {
        // Run the seeding
        const result = await seedPlatformPlans();

        if (result.success) {
            console.log('\n✅ Seeding completed successfully!');

            // Display current plans
            console.log('\n📋 Current Active Platform Plans:');
            console.log('='.repeat(80));

            const plans = await getActivePlatformPlans();

            for (const plan of plans) {
                console.log(`\n${plan.name} (Tier ${plan.tier})`);
                console.log(`  Price: ₹${plan.price}/month`);
                console.log(`  Gym Limit: ${plan.gymLimit}`);
                console.log(`  Trial: ${plan.trialDuration} days`);
                console.log(`  Status: ${plan.status}`);
            }

            console.log('\n' + '='.repeat(80));
            console.log(`Total Plans: ${plans.length}`);

        } else {
            console.error('\n❌ Seeding completed with errors');
            process.exit(1);
        }

    } catch (error) {
        console.error('\n❌ Fatal error during seeding:', error);
        process.exit(1);
    }
}

main()
    .then(() => {
        console.log('\n✅ Script completed successfully');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n❌ Script failed:', error);
        process.exit(1);
    });
