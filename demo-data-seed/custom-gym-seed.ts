import { faker } from '@faker-js/faker';
import { PrismaPg } from "@prisma/adapter-pg";
import * as dotenv from 'dotenv';
import { Pool } from "pg";
import { PrismaClient } from '../src/lib/prisma/generated/client';

// Load environment variables
dotenv.config();

// Create PostgreSQL connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Create Prisma adapter
const adapter = new PrismaPg(pool);

// Initialize Prisma Client
const prisma = new PrismaClient({
  adapter,
  log: ['error', 'warn'],
});

// Your specific gym ID
const CUSTOM_GYM_ID = 'cmjqx6lr9000304jwphge4igd';

// Realistic Indian names
const INDIAN_NAMES = {
  male: [
    'Arjun Sharma', 'Vikram Singh', 'Rohit Patel', 'Amit Kumar', 'Suresh Reddy',
    'Karthik Iyer', 'Ankit Jain', 'Deepak Verma', 'Manoj Agarwal', 'Ravi Nair',
    'Nitin Shah', 'Akshay Mehta', 'Sanjay Kulkarni', 'Pradeep Rao', 'Rajesh Gupta'
  ],
  female: [
    'Priya Sharma', 'Kavya Reddy', 'Anita Patel', 'Sneha Gupta', 'Meera Singh',
    'Divya Iyer', 'Pooja Kumar', 'Ritu Agarwal', 'Sunita Verma', 'Neha Jain',
    'Shweta Nair', 'Komal Shah', 'Aarti Mehta', 'Swati Kulkarni', 'Rekha Rao'
  ]
};

// Utility functions
const generatePhoneNumber = () => {
  const prefixes = ['98', '97', '96', '95', '94', '93', '92', '91', '90'];
  const prefix = faker.helpers.arrayElement(prefixes);
  const number = faker.string.numeric(8);
  return `${prefix}${number}`;
};

const generateAddress = () => {
  const areas = ['Arera Colony', 'New Market', 'MP Nagar', 'TT Nagar', 'Shahpura', 'Indrapuri'];
  const area = faker.helpers.arrayElement(areas);
  const houseNo = faker.number.int({ min: 1, max: 999 });
  return `${houseNo}, ${area}, Bhopal, Madhya Pradesh, 462042, India`;
};

const createDateInRange = (startDate: Date, endDate: Date) => {
  return new Date(startDate.getTime() + Math.random() * (endDate.getTime() - startDate.getTime()));
};

const generateEmployeeId = () => {
  return `EMP${faker.string.numeric(6)}`;
};

const generateReceiptNumber = () => {
  return `RCP${faker.string.numeric(8)}`;
};

const generateBiometricId = () => {
  // Generate a biometric ID as string (can be any format)
  // Format: timestamp-based string for uniqueness
  return (Date.now() + faker.number.int({ min: 0, max: 999 })).toString();
};

async function main() {
  console.log('🚀 Starting custom gym seed for gym ID:', CUSTOM_GYM_ID);

  try {
    // Verify gym exists
    const gym = await prisma.gym.findUnique({
      where: { id: CUSTOM_GYM_ID }
    });

    if (!gym) {
      throw new Error(`Gym with ID ${CUSTOM_GYM_ID} not found!`);
    }

    console.log(`✅ Found gym: ${gym.name}\n`);

    // Get admin profile for recording payments
    const adminProfile = await prisma.adminProfile.findFirst({
      where: {
        managedGyms: {
          some: { id: CUSTOM_GYM_ID }
        }
      }
    });

    if (!adminProfile) {
      console.log('⚠️  No admin profile found for this gym. Some features may be limited.');
    }

    // 1. Create membership plans
    console.log('💳 Creating membership plans...');
    const membershipPlans = [
      {
        name: 'Basic Monthly',
        price: 1499,
        days: 30,
        benefits: ['Gym Access', 'Locker Facility', 'Basic Equipment'],
        description: 'Perfect for beginners'
      },
      {
        name: 'Premium Monthly',
        price: 2499,
        days: 30,
        benefits: ['Gym Access', 'Group Classes', 'Locker', 'Nutrition Consultation'],
        description: 'Complete fitness package'
      },
      {
        name: 'Quarterly Plan',
        price: 5999,
        days: 90,
        benefits: ['All Access', 'Personal Training', 'Diet Chart'],
        description: '3-month comprehensive program'
      },
      {
        name: 'Annual VIP',
        price: 19999,
        days: 365,
        benefits: ['All Access', 'Unlimited Training', 'Priority Booking'],
        description: 'Annual VIP membership'
      }
    ];

    const createdPlans = [];
    for (const plan of membershipPlans) {
      const gymPlan = await prisma.gymPlan.upsert({
        where: {
          gymId_name: {
            gymId: CUSTOM_GYM_ID,
            name: plan.name
          }
        },
        update: {
          price: plan.price,
          benefits: plan.benefits,
          description: plan.description
        },
        create: {
          gymId: CUSTOM_GYM_ID,
          name: plan.name,
          description: plan.description,
          benefits: plan.benefits,
          price: plan.price,
          durationDays: plan.days
        }
      });
      createdPlans.push(gymPlan);
    }
    console.log(`✅ Created ${createdPlans.length} membership plans\n`);

    // 2. Create staff members
    console.log('👥 Creating staff members...');
    const staffRoles = [
      { name: 'Personal Trainer', salary: 35000, department: 'Fitness' },
      { name: 'Yoga Instructor', salary: 28000, department: 'Wellness' },
      { name: 'Nutritionist', salary: 40000, department: 'Health' },
      { name: 'Front Desk', salary: 18000, department: 'Administration' },
      { name: 'Gym Manager', salary: 50000, department: 'Management' }
    ];

    const createdStaff = [];
    for (let i = 0; i < 8; i++) {
      await new Promise(resolve => setTimeout(resolve, 10));

      const isMale = faker.datatype.boolean();
      const staffName = faker.helpers.arrayElement(isMale ? INDIAN_NAMES.male : INDIAN_NAMES.female);
      const role = faker.helpers.arrayElement(staffRoles);
      const joinDate = createDateInRange(new Date(2023, 6, 1), new Date(2024, 8, 1));

      const timestamp = Date.now();
      const randomSuffix = faker.string.alphanumeric(6);
      const staffEmail = `${staffName.toLowerCase().replace(/\s+/g, '.')}.${timestamp}.${randomSuffix}@gym.com`;
      const clerkId = `staff_${Date.now()}_${i}_${faker.string.alphanumeric(8)}`;

      // Create user
      const staffUser = await prisma.user.create({
        data: {
          clerkId: clerkId,
          name: staffName,
          email: staffEmail,
          phone: generatePhoneNumber(),
          platformRoles: 'USER',
          biometricId: generateBiometricId(),
          createdAt: joinDate,
          updatedAt: joinDate
        }
      });

      // Create staff profile
      const staffProfile = await prisma.staffProfile.create({
        data: {
          userId: staffUser.id,
          startDate: joinDate,
          salary: role.salary,
          employeeId: generateEmployeeId(),
          status: 'ACTIVE',
          roleType: role.name,
          department: role.department,
          createdAt: joinDate,
          updatedAt: joinDate
        }
      });

      // Add to gym as staff
      await prisma.userRole.create({
        data: {
          userId: staffUser.id,
          gymId: CUSTOM_GYM_ID,
          role: 'STAFF',
          createdAt: joinDate
        }
      });

      createdStaff.push({ user: staffUser, profile: staffProfile, role: role.name });
      console.log(`   ✓ Created staff: ${staffName} (${role.name})`);
    }
    console.log(`✅ Created ${createdStaff.length} staff members\n`);

    // 3. Create gym members
    console.log('👤 Creating gym members...');
    const createdMembers = [];

    for (let i = 0; i < 25; i++) {
      await new Promise(resolve => setTimeout(resolve, 10));

      const isMale = faker.datatype.boolean();
      const memberName = faker.helpers.arrayElement(isMale ? INDIAN_NAMES.male : INDIAN_NAMES.female);
      const joinDate = createDateInRange(new Date(2024, 0, 1), new Date(2024, 10, 1));

      const timestamp = Date.now();
      const randomSuffix = faker.string.alphanumeric(6);
      const memberEmail = `${memberName.toLowerCase().replace(/\s+/g, '.')}.${timestamp}.${randomSuffix}@gmail.com`;
      const clerkId = `member_${Date.now()}_${i}_${faker.string.alphanumeric(8)}`;

      // Create user
      const memberUser = await prisma.user.create({
        data: {
          clerkId: clerkId,
          name: memberName,
          email: memberEmail,
          phone: generatePhoneNumber(),
          platformRoles: 'USER',
          biometricId: generateBiometricId(),
          createdAt: joinDate,
          updatedAt: joinDate
        }
      });

      // Create member profile
      const age = faker.number.int({ min: 18, max: 55 });
      const memberProfile = await prisma.memberProfile.create({
        data: {
          userId: memberUser.id,
          firstName: memberName.split(' ')[0],
          lastName: memberName.split(' ')[1] || '',
          dateOfBirth: new Date(new Date().getFullYear() - age, faker.number.int({ min: 0, max: 11 }), faker.number.int({ min: 1, max: 28 })),
          gender: isMale ? 'MALE' : 'FEMALE',
          address: generateAddress(),
          emergencyContact: faker.helpers.arrayElement(isMale ? INDIAN_NAMES.female : INDIAN_NAMES.male),
          emergencyPhone: generatePhoneNumber(),
          fitnessGoals: faker.helpers.arrayElements(['Weight Loss', 'Muscle Gain', 'Strength Training', 'General Fitness'], 2),
          occupation: faker.helpers.arrayElement(['Software Engineer', 'Teacher', 'Doctor', 'Business Owner', 'Engineer']),
          preferredWorkoutTime: faker.helpers.arrayElement(['Morning', 'Evening', 'Afternoon']),
          sleepHours: faker.helpers.arrayElement(['SIX_TO_SEVEN', 'SEVEN_TO_EIGHT', 'EIGHT_PLUS']),
          stressLevel: faker.helpers.arrayElement(['LOW', 'MODERATE', 'HIGH']),
          availableDays: faker.helpers.arrayElements(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], 5),
          primaryGoal: 'Improve overall fitness and health',
          targetTimeline: faker.helpers.arrayElement(['THREE_MONTHS', 'SIX_MONTHS', 'TWELVE_MONTHS']),
          createdAt: joinDate,
          updatedAt: joinDate
        }
      });

      // Create subscription
      const selectedPlan = faker.helpers.arrayElement(createdPlans);
      const subscriptionStartDate = createDateInRange(joinDate, new Date());
      const subscriptionEndDate = new Date(subscriptionStartDate.getTime() + (selectedPlan.durationDays * 24 * 60 * 60 * 1000));

      let subscriptionStatus: 'ACTIVE' | 'EXPIRED' = 'ACTIVE';
      if (subscriptionEndDate < new Date()) {
        subscriptionStatus = 'EXPIRED';
      }

      const subscription = await prisma.gymSubscription.create({
        data: {
          planId: selectedPlan.id,
          memberProfileId: memberProfile.id,
          startDate: subscriptionStartDate,
          currentPeriodEnd: subscriptionEndDate,
          status: subscriptionStatus,
          autoRenewal: faker.datatype.boolean(0.6),
          totalPaid: selectedPlan.price,
          lastPaymentDate: subscriptionStartDate,
          createdAt: subscriptionStartDate,
          updatedAt: subscriptionStartDate
        }
      });

      // Create payment record
      const paymentMethod = faker.helpers.arrayElement(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']);
      const hasDiscount = faker.datatype.boolean(0.2);
      const discountAmount = hasDiscount ? faker.number.int({ min: 100, max: 500 }) : 0;

      await prisma.payment.create({
        data: {
          userId: memberUser.id,
          gymId: CUSTOM_GYM_ID,
          planScope: 'GYM',
          gymSubscriptionId: subscription.id,
          amount: selectedPlan.price,
          originalAmount: selectedPlan.price,
          discountAmount: discountAmount,
          finalAmount: selectedPlan.price - discountAmount,
          currency: 'INR',
          providerOrderId: `order_${Date.now()}_${faker.string.alphanumeric(8)}`,
          status: 'CAPTURED',
          paymentType: paymentMethod,
          isManual: true,
          recordedByAdminId: adminProfile?.id,
          receiptNumber: generateReceiptNumber(),
          discountType: hasDiscount ? 'FIXED_AMOUNT' : null,
          discountReason: hasDiscount ? faker.helpers.arrayElement(['First Time Member', 'Student Discount', 'Referral Bonus']) : null,
          createdAt: subscriptionStartDate,
          updatedAt: subscriptionStartDate
        }
      });

      // Add member role
      await prisma.userRole.create({
        data: {
          userId: memberUser.id,
          gymId: CUSTOM_GYM_ID,
          role: 'MEMBER',
          createdAt: joinDate
        }
      });

      createdMembers.push({ user: memberUser, profile: memberProfile, subscription, plan: selectedPlan });
      console.log(`   ✓ Created member: ${memberName} (${selectedPlan.name})`);
    }
    console.log(`✅ Created ${createdMembers.length} gym members\n`);

    // 4. Create attendance records
    console.log('📊 Creating attendance records...');
    const attendanceStartDate = new Date();
    attendanceStartDate.setDate(attendanceStartDate.getDate() - 30); // Last 30 days

    let totalAttendance = 0;
    for (const member of createdMembers) {
      if (member.subscription.status !== 'ACTIVE') continue;

      const totalDays = Math.floor((new Date().getTime() - attendanceStartDate.getTime()) / (1000 * 60 * 60 * 24));

      for (let day = 0; day < totalDays; day++) {
        const currentDate = new Date(attendanceStartDate);
        currentDate.setDate(attendanceStartDate.getDate() + day);

        if (currentDate < member.subscription.startDate) continue;

        // 50% attendance rate
        if (Math.random() < 0.5 && member.profile.availableDays.includes(currentDate.toLocaleDateString('en-US', { weekday: 'long' }))) {
          let checkInHour;
          switch (member.profile.preferredWorkoutTime) {
            case 'Morning':
              checkInHour = faker.number.int({ min: 6, max: 10 });
              break;
            case 'Afternoon':
              checkInHour = faker.number.int({ min: 12, max: 16 });
              break;
            case 'Evening':
              checkInHour = faker.number.int({ min: 17, max: 21 });
              break;
            default:
              checkInHour = faker.number.int({ min: 6, max: 21 });
          }

          const checkInTime = new Date(currentDate);
          checkInTime.setHours(checkInHour, faker.number.int({ min: 0, max: 59 }), 0, 0);

          const workoutDuration = faker.number.int({ min: 45, max: 120 });
          const checkOutTime = new Date(checkInTime.getTime() + workoutDuration * 60 * 1000);

          await prisma.attendance.create({
            data: {
              userId: member.user.id,
              gymId: CUSTOM_GYM_ID,
              checkInAt: checkInTime,
              checkOutAt: checkOutTime,
              source: 'MANUAL',
              createdAt: checkInTime
            }
          });
          totalAttendance++;
        }
      }
    }
    console.log(`✅ Created ${totalAttendance} attendance records\n`);

    // 5. Generate summary
    console.log('📈 SEED COMPLETED! 📈\n');

    const totalPayments = await prisma.payment.count({
      where: { gymId: CUSTOM_GYM_ID }
    });

    const totalRevenue = await prisma.payment.aggregate({
      where: {
        gymId: CUSTOM_GYM_ID,
        status: 'CAPTURED'
      },
      _sum: { finalAmount: true }
    });

    const activeSubscriptions = await prisma.gymSubscription.count({
      where: {
        plan: { gymId: CUSTOM_GYM_ID },
        status: 'ACTIVE'
      }
    });

    console.log('🎯 GYM SUMMARY:');
    console.log(`┌─ 🏢 Gym: ${gym.name}`);
    console.log(`├─ 🆔 Gym ID: ${CUSTOM_GYM_ID}`);
    console.log(`├─ 👥 Staff Members: ${createdStaff.length}`);
    console.log(`├─ 👤 Gym Members: ${createdMembers.length}`);
    console.log(`├─ ✅ Active Subscriptions: ${activeSubscriptions}`);
    console.log(`├─ 💳 Membership Plans: ${createdPlans.length}`);
    console.log(`├─ 💰 Total Revenue: ₹${totalRevenue._sum.finalAmount || 0}`);
    console.log(`├─ 📊 Total Payments: ${totalPayments}`);
    console.log(`└─ 📅 Attendance Records: ${totalAttendance}`);

  } catch (error) {
    console.error('❌ Error creating seed data:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .then(() => {
    console.log('\n🎉 Custom gym seeding completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Seeding failed:', error);
    process.exit(1);
  });
