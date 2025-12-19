#!/usr/bin/env tsx
/**
 * Check Platform Plans Script
 * Quickly check what platform plans exist in the database
 * 
 * Usage:
 *   npm run check:plans
 *   or
 *   npx tsx scripts/check-platform-plans.ts
 */

import { prisma } from '../src/db';
import { getActivePlatformPlans } from '../src/lib/seed/platformPlans';

async function main() {
    console.log('📋 Checking Platform Plans in Database');
    console.log('='.repeat(80));

    try {
        const plans = await getActivePlatformPlans();

        if (plans.length === 0) {
            console.log('\n⚠️  No active platform plans found in database!');
            console.log('\nRun: npm run seed:plans');
            return;
        }

        console.log(`\n✅ Found ${plans.length} active platform plan(s):\n`);

        for (const plan of plans) {
            console.log(`${plan.name} (Tier ${plan.tier})`);
            console.log(`  ID: ${plan.id}`);
            console.log(`  Price: ₹${plan.price}/month`);
            console.log(`  Gym Limit: ${plan.gymLimit}`);
            console.log(`  Trial: ${plan.trialDuration} days`);
            console.log(`  Status: ${plan.status}`);
            console.log(`  Created: ${plan.createdAt.toISOString()}`);
            console.log(`  Updated: ${plan.updatedAt.toISOString()}`);
            console.log('');
        }

        console.log('='.repeat(80));

        // Check for subscriptions using these plans
        const subscriptionCount = await prisma.platformSubscription.count();
        console.log(`\n📊 Total Platform Subscriptions: ${subscriptionCount}`);

    } catch (error) {
        console.error('\n❌ Error checking plans:', error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

main()
    .then(() => {
        console.log('\n✅ Check completed');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n❌ Check failed:', error);
        process.exit(1);
    });
