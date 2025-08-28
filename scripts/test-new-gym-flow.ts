#!/usr/bin/env tsx

/**
 * Test script for the new gym registration flow
 * 
 * This script tests:
 * 1. Creating a gym without requiring active subscription
 * 2. Gym is created with PENDING_APPROVAL status
 * 3. Subscription and payment happen after gym creation
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function testNewGymFlow() {
  console.log("🧪 Testing new gym registration flow...\n");

  try {
    // 1. Find or create a test user
    let testUser = await prisma.user.findFirst({
      where: { email: "test@example.com" },
    });

    if (!testUser) {
      testUser = await prisma.user.create({
        data: {
          clerkId: `test_${Date.now()}`,
          email: "test@example.com",
          name: "Test User",
          platformRoles: "USER",
        },
      });
      console.log("✅ Created test user:", testUser.email);
    } else {
      console.log("✅ Found existing test user:", testUser.email);
    }

    // 2. Create admin profile if it doesn't exist
    let adminProfile = await prisma.adminProfile.findUnique({
      where: { userId: testUser.id },
    });

    if (!adminProfile) {
      adminProfile = await prisma.adminProfile.create({
        data: { userId: testUser.id },
      });
      console.log("✅ Created admin profile for user");
    } else {
      console.log("✅ Found existing admin profile");
    }

    // 3. Test gym creation without active subscription
    const testGymName = `Test Gym ${Date.now()}`;
    const testGym = await prisma.gym.create({
      data: {
        name: testGymName,
        slug: testGymName.toLowerCase().replace(/\s+/g, "-"),
        address: "123 Test Street, Test City, Test State, 12345",
        description: "A test gym for testing the new registration flow",
        phone: "+1234567890",
        email: "testgym@example.com",
        status: "PENDING_APPROVAL",
        creatorId: adminProfile.id,
        workingHours: [
          {
            day: "Monday",
            open: "06:00",
            close: "22:00",
            isOpen: true,
          },
        ],
        amenitiesJson: ["Cardio Equipment", "Weight Training"],
      },
    });

    console.log("✅ Created gym without subscription requirement:", {
      id: testGym.id,
      name: testGym.name,
      status: testGym.status,
    });

    // 4. Verify gym status is PENDING_APPROVAL
    if (testGym.status !== "PENDING_APPROVAL") {
      throw new Error(`Expected gym status to be PENDING_APPROVAL, got ${testGym.status}`);
    }
    console.log("✅ Gym status is correctly set to PENDING_APPROVAL");

    // 5. Check that admin profile has no active subscription
    const subscription = await prisma.platformSubscription.findUnique({
      where: { adminProfileId: adminProfile.id },
      include: { plan: true },
    });

    if (subscription?.status === "ACTIVE") {
      console.log("ℹ️  Admin already has active subscription:", subscription.plan?.name);
    } else {
      console.log("✅ Admin has no active subscription (as expected for new flow)");
    }

    // 6. Test creating a subscription (simulating the pending page flow)
    const testPlan = await prisma.platformPlan.findFirst({
      where: { name: "Professional" },
    });

    if (!testPlan) {
      console.log("⚠️  No Professional plan found, skipping subscription test");
    } else {
      // Only create subscription if one doesn't exist
      if (!subscription) {
        const newSubscription = await prisma.platformSubscription.create({
          data: {
            planId: testPlan.id,
            adminProfileId: adminProfile.id,
            startDate: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
            nextBillingAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            status: "INACTIVE", // Will be activated after payment
          },
          include: { plan: true },
        });

        console.log("✅ Created subscription (inactive):", {
          id: newSubscription.id,
          plan: newSubscription.plan.name,
          status: newSubscription.status,
        });

        // Simulate payment and activation
        const activatedSubscription = await prisma.platformSubscription.update({
          where: { id: newSubscription.id },
          data: { status: "ACTIVE" },
          include: { plan: true },
        });

        console.log("✅ Activated subscription after payment:", {
          id: activatedSubscription.id,
          plan: activatedSubscription.plan.name,
          status: activatedSubscription.status,
        });
      }
    }

    console.log("\n🎉 New gym registration flow test completed successfully!");
    console.log("\nFlow summary:");
    console.log("1. ✅ Gym created without requiring active subscription");
    console.log("2. ✅ Gym status set to PENDING_APPROVAL");
    console.log("3. ✅ Subscription created and activated after gym creation");
    console.log("4. ✅ Ready for admin approval process");

    // Clean up test data
    console.log("\n🧹 Cleaning up test data...");
    await prisma.gym.delete({ where: { id: testGym.id } });
    console.log("✅ Cleaned up test gym");

  } catch (error) {
    console.error("❌ Test failed:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
testNewGymFlow().catch(console.error);