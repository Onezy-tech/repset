#!/usr/bin/env tsx

/**
 * Script to fix subscription inconsistencies
 * Run this to fix outstanding amounts and subscription statuses
 * 
 * Usage:
 * npx tsx scripts/fix-subscription-inconsistencies.ts [subscriptionId]
 * 
 * If no subscriptionId provided, it will fix all subscriptions
 */

import { PrismaClient } from '@prisma/client';
import { fixAllGymSubscriptions, fixSubscriptionInconsistencies } from '../src/server/services/gym/subscription/paymentProcessingService';

const prisma = new PrismaClient();

async function main() {
    const subscriptionId = process.argv[2];

    try {
        if (subscriptionId) {
            console.log(`🔧 Fixing subscription: ${subscriptionId}`);
            await fixSubscriptionInconsistencies(prisma, subscriptionId);
            console.log('✅ Done!');
        } else {
            console.log('🔧 Fixing all subscriptions...');

            // Get all gyms
            const gyms = await prisma.gym.findMany({
                select: { id: true, name: true }
            });

            let totalFixed = 0;
            let totalProcessed = 0;

            for (const gym of gyms) {
                console.log(`\n📍 Processing gym: ${gym.name} (${gym.id})`);
                const result = await fixAllGymSubscriptions(prisma, gym.id);
                totalFixed += result.fixed;
                totalProcessed += result.total;
            }

            console.log(`\n✅ Summary: Fixed ${totalFixed} out of ${totalProcessed} total subscriptions`);
        }
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

main();