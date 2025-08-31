import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function seedAttendanceData() {
  console.log("Seeding attendance data...");

  // Get the first gym and some users for testing
  const gym = await prisma.gym.findFirst({
    include: {
      userRoles: {
        include: {
          user: true,
        },
        where: {
          role: "MEMBER",
        },
      },
    },
  });

  if (!gym || gym.userRoles.length === 0) {
    console.log("No gym or members found. Please create a gym and members first.");
    return;
  }

  console.log(`Found gym: ${gym.name} with ${gym.userRoles.length} members`);

  // Generate attendance data for the last 30 days
  const today = new Date();
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

  const attendanceRecords = [];

  // Generate random attendance for each day
  for (let day = 0; day < 30; day++) {
    const currentDate = new Date(thirtyDaysAgo.getTime() + day * 24 * 60 * 60 * 1000);
    
    // Skip some days randomly to make it more realistic
    if (Math.random() < 0.1) continue;

    // Generate 5-20 random check-ins per day
    const checkinsToday = Math.floor(Math.random() * 16) + 5;

    for (let i = 0; i < checkinsToday; i++) {
      // Pick a random member
      const randomMember = gym.userRoles[Math.floor(Math.random() * gym.userRoles.length)];
      
      // Generate random check-in time between 6 AM and 10 PM
      const checkInHour = Math.floor(Math.random() * 16) + 6; // 6-22 hours
      const checkInMinute = Math.floor(Math.random() * 60);
      
      const checkInTime = new Date(currentDate);
      checkInTime.setHours(checkInHour, checkInMinute, 0, 0);

      // 70% chance of having a check-out time
      let checkOutTime = null;
      if (Math.random() < 0.7) {
        const sessionDuration = Math.floor(Math.random() * 120) + 30; // 30-150 minutes
        checkOutTime = new Date(checkInTime.getTime() + sessionDuration * 60 * 1000);
      }

      attendanceRecords.push({
        userId: randomMember!.user.id,
        gymId: gym.id,
        checkInAt: checkInTime,
        checkOutAt: checkOutTime,
        source: "MANUAL" as const,
      });
    }
  }

  // Insert attendance records in batches
  console.log(`Creating ${attendanceRecords.length} attendance records...`);
  
  for (let i = 0; i < attendanceRecords.length; i += 100) {
    const batch = attendanceRecords.slice(i, i + 100);
    await prisma.attendance.createMany({
      data: batch,
      skipDuplicates: true,
    });
  }

  console.log("Attendance data seeded successfully!");
}

seedAttendanceData()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });