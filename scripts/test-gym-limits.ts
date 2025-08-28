import { PrismaClient } from '@prisma/client';
import { checkGymLimit } from '../src/server/services/platform/subscriptionService';

const prisma = new PrismaClient();

async function testGymLimits() {
  console.log('Testing gym limits functionality...\n');

  try {
    // Get all platform plans
    const plans = await prisma.platformPlan.findMany({
      orderBy: { price: 'asc' }
    });

    console.log('Available Platform Plans:');
    plans.forEach(plan => {
      console.log(`- ${plan.name}: ${plan.gymLimit === -1 ? 'Unlimited' : plan.gymLimit} gym${plan.gymLimit === 1 ? '' : 's'} (₹${plan.price}/month)`);
    });

    // Create a test admin profile if it doesn't exist
    const testUser = await prisma.user.upsert({
      where: { email: 'test-admin@example.com' },
      update: {},
      create: {
        clerkId: 'test-clerk-id-123',
        email: 'test-admin@example.com',
        name: 'Test Admin',
        platformRoles: 'ADMIN',
      },
    });

    const testAdminProfile = await prisma.adminProfile.upsert({
      where: { userId: testUser.id },
      update: {},
      create: {
        userId: testUser.id,
      },
    });

    console.log(`\nTest admin profile created: ${testAdminProfile.id}`);

    // Create a test subscription to the Starter plan (1 gym limit)
    const starterPlan = plans.find(p => p.name === 'Starter');
    if (!starterPlan) {
      throw new Error('Starter plan not found');
    }

    const testSubscription = await prisma.platformSubscription.upsert({
      where: { adminProfileId: testAdminProfile.id },
      update: {
        planId: starterPlan.id,
        status: 'ACTIVE',
      },
      create: {
        planId: starterPlan.id,
        adminProfileId: testAdminProfile.id,
        startDate: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        status: 'ACTIVE',
      },
    });

    console.log(`Test subscription created for ${starterPlan.name} plan`);

    // Test gym limit check with no gyms
    console.log('\n--- Testing gym limit with 0 gyms ---');
    let limitCheck = await checkGymLimit({ prisma }, testAdminProfile.id);
    console.log(`Can create gym: ${limitCheck.canCreateGym}`);
    console.log(`Current count: ${limitCheck.currentCount}`);
    console.log(`Limit: ${limitCheck.limit === -1 ? 'Unlimited' : limitCheck.limit}`);
    console.log(`Plan: ${limitCheck.planName}`);

    // Create a test gym
    const testGym = await prisma.gym.create({
      data: {
        name: 'Test Gym 1',
        slug: 'test-gym-1',
        address: '123 Test Street, Test City',
        timezone: 'Asia/Kolkata',
        status: 'ACTIVE',
        creatorId: testAdminProfile.id,
      },
    });

    console.log(`\nTest gym created: ${testGym.name}`);

    // Test gym limit check with 1 gym (should reach limit for Starter plan)
    console.log('\n--- Testing gym limit with 1 gym (Starter plan limit) ---');
    limitCheck = await checkGymLimit({ prisma }, testAdminProfile.id);
    console.log(`Can create gym: ${limitCheck.canCreateGym}`);
    console.log(`Current count: ${limitCheck.currentCount}`);
    console.log(`Limit: ${limitCheck.limit === -1 ? 'Unlimited' : limitCheck.limit}`);
    console.log(`Plan: ${limitCheck.planName}`);

    // Upgrade to Professional plan (4 gym limit)
    const professionalPlan = plans.find(p => p.name === 'Professional');
    if (professionalPlan) {
      await prisma.platformSubscription.update({
        where: { adminProfileId: testAdminProfile.id },
        data: { planId: professionalPlan.id },
      });

      console.log(`\nUpgraded to ${professionalPlan.name} plan`);

      // Test gym limit check after upgrade
      console.log('\n--- Testing gym limit after upgrade to Professional ---');
      limitCheck = await checkGymLimit({ prisma }, testAdminProfile.id);
      console.log(`Can create gym: ${limitCheck.canCreateGym}`);
      console.log(`Current count: ${limitCheck.currentCount}`);
      console.log(`Limit: ${limitCheck.limit === -1 ? 'Unlimited' : limitCheck.limit}`);
      console.log(`Plan: ${limitCheck.planName}`);
    }

    // Upgrade to Enterprise plan (unlimited gyms)
    const enterprisePlan = plans.find(p => p.name === 'Enterprise');
    if (enterprisePlan) {
      await prisma.platformSubscription.update({
        where: { adminProfileId: testAdminProfile.id },
        data: { planId: enterprisePlan.id },
      });

      console.log(`\nUpgraded to ${enterprisePlan.name} plan`);

      // Test gym limit check after upgrade to unlimited
      console.log('\n--- Testing gym limit after upgrade to Enterprise (Unlimited) ---');
      limitCheck = await checkGymLimit({ prisma }, testAdminProfile.id);
      console.log(`Can create gym: ${limitCheck.canCreateGym}`);
      console.log(`Current count: ${limitCheck.currentCount}`);
      console.log(`Limit: ${limitCheck.limit === -1 ? 'Unlimited' : limitCheck.limit}`);
      console.log(`Plan: ${limitCheck.planName}`);
    }

    console.log('\n✅ Gym limits functionality test completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testGymLimits();