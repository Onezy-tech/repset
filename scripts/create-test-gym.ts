import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function createTestGym() {
  console.log("Creating test gym and admin user...");

  try {
    // Create a test user
    const testUser = await prisma.user.upsert({
      where: { email: "admin@testgym.com" },
      update: {},
      create: {
        clerkId: "test_clerk_id_123",
        name: "Test Admin",
        email: "admin@testgym.com",
        platformRoles: "ADMIN",
      },
    });

    console.log("Test user created:", testUser.id);

    // Create admin profile
    const adminProfile = await prisma.adminProfile.upsert({
      where: { userId: testUser.id },
      update: {},
      create: {
        userId: testUser.id,
      },
    });

    console.log("Admin profile created:", adminProfile.id);

    // Create a test gym
    const testGym = await prisma.gym.upsert({
      where: { slug: "test-fitness-center" },
      update: {},
      create: {
        name: "Test Fitness Center",
        slug: "test-fitness-center",
        address: "123 Test Street, Test City, Test State 12345",
        phone: "+1234567890",
        email: "info@testgym.com",
        description: "A test gym for development purposes",
        timezone: "Asia/Kolkata",
        status: "PENDING_APPROVAL",
        creatorId: adminProfile.id,
        workingHours: [
          {
            day: "Monday",
            openTime: "06:00",
            closeTime: "22:00",
            isOpen: true,
          },
          {
            day: "Tuesday",
            openTime: "06:00",
            closeTime: "22:00",
            isOpen: true,
          },
          {
            day: "Wednesday",
            openTime: "06:00",
            closeTime: "22:00",
            isOpen: true,
          },
          {
            day: "Thursday",
            openTime: "06:00",
            closeTime: "22:00",
            isOpen: true,
          },
          {
            day: "Friday",
            openTime: "06:00",
            closeTime: "22:00",
            isOpen: true,
          },
          {
            day: "Saturday",
            openTime: "07:00",
            closeTime: "20:00",
            isOpen: true,
          },
          {
            day: "Sunday",
            openTime: "08:00",
            closeTime: "18:00",
            isOpen: true,
          },
        ],
        amenitiesJson: [
          "Free WiFi",
          "Air Conditioning",
          "Parking",
          "Locker Rooms",
          "Shower Facilities",
        ],
      },
    });

    console.log("Test gym created:", testGym.id);

    // Create user role for the gym
    await prisma.userRole.upsert({
      where: {
        userId_gymId: {
          userId: testUser.id,
          gymId: testGym.id,
        },
      },
      update: {},
      create: {
        userId: testUser.id,
        gymId: testGym.id,
        role: "ADMIN",
      },
    });

    console.log("User role created for gym");

    console.log("\n✅ Test setup complete!");
    console.log(`🏋️ Gym ID: ${testGym.id}`);
    console.log(`👤 User ID: ${testUser.id}`);
    console.log(`📧 Admin Email: ${testUser.email}`);
    console.log(
      `🔗 Test URL: http://localhost:3000/gym/pending?gymId=${testGym.id}`
    );
  } catch (error) {
    console.error("Error creating test data:", error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestGym();
