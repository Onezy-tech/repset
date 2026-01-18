import { faker } from '@faker-js/faker';
import 'dotenv/config';
import { prisma } from '../src/db/index.js';

// Your existing data IDs from the data folder
const ADMIN_USER_ID = 'cmkjx8npf000904ib9sl48yie';
const ADMIN_PROFILE_ID = 'cmkjx8jvf000404ibi83ix2r0';
const DEMO_GYM_ID = 'cmkjx8njd000704ibnzfwq3eo'; // Test Demo Gym ID

// Realistic Indian names by region
const INDIAN_NAMES = {
  male: [
    'Arjun Sharma', 'Vikram Singh', 'Rohit Patel', 'Amit Kumar', 'Suresh Reddy',
    'Karthik Iyer', 'Ankit Jain', 'Deepak Verma', 'Manoj Agarwal', 'Ravi Nair',
    'Nitin Shah', 'Akshay Mehta', 'Sanjay Kulkarni', 'Pradeep Rao', 'Rajesh Gupta',
    'Ashish Sharma', 'Vishal Singh', 'Rahul Patel', 'Sachin Kumar', 'Anil Reddy',
    'Mukesh Iyer', 'Naveen Jain', 'Sandeep Verma', 'Prakash Agarwal', 'Ajay Nair',
    'Yogesh Shah', 'Harsh Mehta', 'Dinesh Kulkarni', 'Ramesh Rao', 'Kishore Gupta',
    'Dev Sharma', 'Aryan Singh', 'Kabir Patel', 'Ishaan Kumar', 'Vihaan Reddy'
  ],
  female: [
    'Priya Sharma', 'Kavya Reddy', 'Anita Patel', 'Sneha Gupta', 'Meera Singh',
    'Divya Iyer', 'Pooja Kumar', 'Ritu Agarwal', 'Sunita Verma', 'Neha Jain',
    'Shweta Nair', 'Komal Shah', 'Aarti Mehta', 'Swati Kulkarni', 'Rekha Rao',
    'Seema Sharma', 'Nisha Singh', 'Anjali Patel', 'Preeti Kumar', 'Deepika Reddy',
    'Sita Iyer', 'Geeta Jain', 'Radha Verma', 'Lakshmi Agarwal', 'Sushma Nair',
    'Kiran Shah', 'Usha Mehta', 'Malti Kulkarni', 'Savita Rao', 'Pushpa Gupta',
    'Aisha Sharma', 'Zara Singh', 'Rhea Patel', 'Anya Kumar', 'Tara Reddy'
  ]
};

// Realistic Bhopal areas and addresses
const BHOPAL_AREAS = [
  'Arera Colony', 'New Market', 'MP Nagar', 'Bittan Market', 'TT Nagar',
  'Shahpura', 'Indrapuri', 'Kolar Road', 'Habibganj', 'Bairagarh',
  'Hoshangabad Road', 'Ashoka Garden', 'Saket Nagar', 'Gulmohar Colony',
  'Shyamla Hills', 'Bagh Sewania', 'Ayodhya Nagar', 'Professor Colony'
];

// Professional occupations common in Bhopal
const OCCUPATIONS = [
  'Software Engineer', 'Government Officer', 'Teacher', 'Doctor', 'Engineer',
  'Business Owner', 'Bank Manager', 'Marketing Manager', 'Consultant', 'Lawyer',
  'Accountant', 'Pharmacist', 'Architect', 'Designer', 'Sales Manager',
  'Police Officer', 'Professor', 'CA', 'Civil Servant', 'Entrepreneur',
  'IT Professional', 'Healthcare Worker', 'Administrative Officer'
];

// Enhanced fitness goals and challenges
const FITNESS_GOALS = [
  'Weight Loss', 'Muscle Gain', 'Strength Training', 'Endurance Building',
  'Flexibility Improvement', 'General Fitness', 'Sports Performance',
  'Stress Relief', 'Body Toning', 'Cardiovascular Health'
];

const MEASUREMENT_TYPES = [
  { code: 'WEIGHT', name: 'Body Weight', unit: 'kg', description: 'Current body weight in kilograms' },
  { code: 'BODY_FAT', name: 'Body Fat Percentage', unit: '%', description: 'Body fat percentage measurement' },
  { code: 'MUSCLE_MASS', name: 'Muscle Mass', unit: 'kg', description: 'Muscle mass in kilograms' },
  { code: 'HEIGHT', name: 'Height', unit: 'cm', description: 'Height in centimeters' },
  { code: 'CHEST', name: 'Chest', unit: 'cm', description: 'Chest measurement in centimeters' },
  { code: 'WAIST', name: 'Waist', unit: 'cm', description: 'Waist measurement in centimeters' },
  { code: 'BICEPS', name: 'Biceps', unit: 'cm', description: 'Biceps measurement in centimeters' },
  { code: 'THIGH', name: 'Thigh', unit: 'cm', description: 'Thigh measurement in centimeters' }
];

const CLASS_CATEGORIES = [
  { name: 'Yoga', description: 'Mindfulness and flexibility training', color: '#10B981' },
  { name: 'HIIT', description: 'High-intensity interval training', color: '#EF4444' },
  { name: 'Strength Training', description: 'Weight lifting and muscle building', color: '#F59E0B' },
  { name: 'Cardio', description: 'Cardiovascular fitness training', color: '#3B82F6' },
  { name: 'CrossFit', description: 'Functional fitness and conditioning', color: '#8B5CF6' },
  { name: 'Pilates', description: 'Core strength and body alignment', color: '#EC4899' },
  { name: 'Zumba', description: 'Dance fitness and cardio workout', color: '#F97316' },
  { name: 'Functional Training', description: 'Real-world movement patterns', color: '#06B6D4' }
];

// Utility functions
const generatePhoneNumber = () => {
  const prefixes = ['98', '97', '96', '95', '94', '93', '92', '91', '90', '89', '88', '87', '86'];
  const prefix = faker.helpers.arrayElement(prefixes);
  const number = faker.string.numeric(8);
  return `${prefix}${number}`;
};

const generateBhopalAddress = () => {
  const area = faker.helpers.arrayElement(BHOPAL_AREAS);
  const houseNo = faker.number.int({ min: 1, max: 999 });
  const streetTypes = ['Street', 'Road', 'Colony', 'Nagar', 'Park', 'Enclave'];
  const streetType = faker.helpers.arrayElement(streetTypes);
  return `${houseNo}, ${area}, ${streetType}, Bhopal, Madhya Pradesh, 462042, India`;
};

const createDateInRange = (startDate, endDate) => {
  return new Date(startDate.getTime() + Math.random() * (endDate.getTime() - startDate.getTime()));
};

const generateEmployeeId = () => {
  return `TES${faker.string.numeric(7)}`;
};

const generateReceiptNumber = () => {
  return `RCP${faker.string.numeric(8)}`;
};

// Enhanced employment details generator
const generateEmploymentDetails = (roleType, baseSalary) => {
  const workingHours = {
    startTime: faker.helpers.arrayElement(['06:00', '07:00', '08:00', '09:00']),
    endTime: faker.helpers.arrayElement(['17:00', '18:00', '19:00', '20:00']),
    workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    regularHoursPerDay: 8,
    regularHoursPerWeek: 48
  };

  const benefits = [];
  if (roleType.includes('Trainer')) {
    benefits.push('Gym Membership', 'Training Certification Support', 'Performance Bonuses');
  } else if (roleType.includes('Manager')) {
    benefits.push('Health Insurance', 'Gym Membership', 'Management Training', 'Performance Bonuses');
  } else {
    benefits.push('Gym Membership', 'Staff Discount');
  }

  return {
    baseSalary: baseSalary,
    currency: 'INR',
    salaryType: 'MONTHLY',
    contractType: 'FULL_TIME',
    workingHours: workingHours,
    benefits: benefits,
    probationPeriod: 90,
    noticePeriod: 30,
    annualLeaveEntitlement: 21,
    sickLeaveEntitlement: 12,
    overtimeRate: 1.5,
    paidHolidays: [],
    deductionPolicies: [],
    shiftPattern: { type: 'FIXED', shifts: [] },
    computedFields: {
      weeklyHours: 48,
      monthlyHours: 208,
      annualHours: 2496,
      effectiveHourlyRate: baseSalary / 208,
      totalBenefitsValue: benefits.length * 500
    },
    storageMetadata: {
      version: '1.0',
      storedAt: new Date().toISOString(),
      dataStructure: 'enhanced-employment-details'
    },
    validationMetadata: {
      isValid: true,
      validatedAt: new Date().toISOString(),
      validationErrors: [],
      validationWarnings: []
    }
  };
};

async function main() {
  console.log('🚀 Starting realistic Test Demo Gym seed data generation...');
  console.log('🎯 Creating comprehensive data for client demonstrations\n');

  try {
    // 1. Create measurement types
    console.log('📊 Creating measurement types...');
    for (const measurementType of MEASUREMENT_TYPES) {
      await prisma.measurementType.upsert({
        where: { code: measurementType.code },
        update: {},
        create: measurementType
      });
    }
    console.log(`✅ Created ${MEASUREMENT_TYPES.length} measurement types\n`);

    // 2. Create membership plans for Test Demo Gym
    console.log('💳 Creating membership plans...');
    const membershipPlans = [
      { 
        name: 'Basic Monthly', 
        price: 1499, 
        days: 30, 
        benefits: ['Gym Access', 'Locker Facility', 'Basic Equipment Usage'],
        description: 'Perfect for beginners starting their fitness journey'
      },
      { 
        name: 'Premium Monthly', 
        price: 2499, 
        days: 30, 
        benefits: ['Gym Access', 'Group Classes', 'Locker Facility', 'Nutrition Consultation', 'Steam Bath'],
        description: 'Complete fitness package with group classes and wellness services'
      },
      { 
        name: 'Basic Quarterly', 
        price: 3999, 
        days: 90, 
        benefits: ['Gym Access', 'Locker Facility', '10% Discount on Personal Training'],
        description: '3-month commitment plan with savings and training discounts'
      },
      { 
        name: 'Premium Quarterly', 
        price: 6499, 
        days: 90, 
        benefits: ['All Premium Features', '4 Personal Training Sessions', '15% Discount', 'Diet Chart'],
        description: '3-month comprehensive fitness and nutrition program'
      },
      { 
        name: 'Annual VIP', 
        price: 19999, 
        days: 365, 
        benefits: ['All Access', 'Unlimited Personal Training', 'Nutrition Consultation', 'Guest Passes', 'Priority Booking'],
        description: 'Complete annual membership with VIP privileges and unlimited services'
      },
      {
        name: 'Student Special',
        price: 999,
        days: 30,
        benefits: ['Gym Access', 'Locker Facility', 'Student Discount'],
        description: 'Special discounted plan for students with valid ID'
      }
    ];

    for (const plan of membershipPlans) {
      await prisma.gymPlan.upsert({
        where: { 
          gymId_name: { 
            gymId: DEMO_GYM_ID, 
            name: plan.name 
          } 
        },
        update: {
          price: plan.price,
          benefits: plan.benefits,
          description: plan.description
        },
        create: {
          gymId: DEMO_GYM_ID,
          name: plan.name,
          description: plan.description,
          benefits: plan.benefits,
          price: plan.price,
          durationDays: plan.days
        }
      });
    }
    console.log(`✅ Created ${membershipPlans.length} membership plans\n`);

    // 3. Create class categories
    console.log('🏃 Creating class categories...');
    for (const category of CLASS_CATEGORIES) {
      await prisma.classCategory.upsert({
        where: { 
          gymId_name: { 
            gymId: DEMO_GYM_ID, 
            name: category.name 
          } 
        },
        update: {},
        create: {
          gymId: DEMO_GYM_ID,
          name: category.name,
          description: category.description,
          color: category.color
        }
      });
    }
    console.log(`✅ Created ${CLASS_CATEGORIES.length} class categories\n`);

    // 4. Create diverse staff members
    console.log('👥 Creating staff members...');
    const staffRoles = [
      { name: 'Personal Trainer', salary: 35000, department: 'Fitness' },
      { name: 'Yoga Instructor', salary: 28000, department: 'Wellness' },
      { name: 'Nutritionist', salary: 40000, department: 'Health' },
      { name: 'Front Desk', salary: 18000, department: 'Administration' },
      { name: 'Gym Manager', salary: 50000, department: 'Management' },
      { name: 'Maintenance', salary: 15000, department: 'Operations' },
      { name: 'Physiotherapist', salary: 45000, department: 'Health' },
      { name: 'CrossFit Coach', salary: 38000, department: 'Fitness' }
    ];

    const createdStaff = [];
    for (let i = 0; i < 12; i++) {
      // Small delay to prevent timestamp collisions
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const isMale = faker.datatype.boolean();
      const staffName = faker.helpers.arrayElement(isMale ? INDIAN_NAMES.male : INDIAN_NAMES.female);
      const role = faker.helpers.arrayElement(staffRoles);
      const joinDate = createDateInRange(new Date(2024, 0, 1), new Date(2025, 8, 1));
      
      const timestamp = Date.now();
      const randomSuffix = faker.string.alphanumeric(6);
      const staffEmail = `${staffName.toLowerCase().replace(/\s+/g, '.')}.${timestamp}.${randomSuffix}@testdemogym.com`;
      const clerkId = `staff_${Date.now()}_${i}_${faker.string.alphanumeric(8)}`;
      
      // Create user
      const staffUser = await prisma.user.create({
        data: {
          clerkId: clerkId,
          name: staffName,
          email: staffEmail,
          phone: generatePhoneNumber(),
          platformRoles: 'USER',
          createdAt: joinDate,
          updatedAt: joinDate
        }
      });

      // Create enhanced employment details
      const employmentDetails = generateEmploymentDetails(role.name, role.salary);

      // Create staff profile
      const staffProfile = await prisma.staffProfile.create({
        data: {
          userId: staffUser.id,
          startDate: joinDate,
          salary: role.salary,
          employeeId: generateEmployeeId(),
          status: faker.helpers.arrayElement(['ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'PENDING']), // 80% active
          roleType: role.name,
          department: role.department,
          employmentDetails: employmentDetails,
          createdAt: joinDate,
          updatedAt: joinDate
        }
      });

      // Add to gym as staff
      await prisma.userRole.create({
        data: {
          userId: staffUser.id,
          gymId: DEMO_GYM_ID,
          role: 'STAFF',
          createdAt: joinDate
        }
      });

      createdStaff.push({ user: staffUser, profile: staffProfile, role: role.name });
    }
    console.log(`✅ Created ${createdStaff.length} staff members\n`);

    // 5. Generate staff attendance records
    console.log('📅 Creating staff attendance records...');
    for (const staff of createdStaff) {
      // Generate attendance for last 3 months
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 3);
      
      const totalDays = Math.floor((new Date() - startDate) / (1000 * 60 * 60 * 24));
      
      for (let day = 0; day < totalDays; day++) {
        const currentDate = new Date(startDate);
        currentDate.setDate(startDate.getDate() + day);
        
        // Skip Sundays (gym staff usually gets Sunday off)
        if (currentDate.getDay() === 0) continue;
        
        // 90% attendance rate
        if (Math.random() < 0.9) {
          const checkInHour = faker.number.int({ min: 8, max: 10 });
          const checkInMinute = faker.number.int({ min: 0, max: 59 });
          const checkInTime = new Date(currentDate);
          checkInTime.setHours(checkInHour, checkInMinute, 0, 0);
          
          const workHours = faker.number.int({ min: 8, max: 10 });
          const checkOutTime = new Date(checkInTime.getTime() + workHours * 60 * 60 * 1000);
          
          await prisma.staffAttendance.create({
            data: {
              staffId: staff.profile.id,
              gymId: DEMO_GYM_ID,
              date: currentDate,
              checkInTime: checkInTime,
              checkOutTime: checkOutTime,
              regularHours: Math.min(workHours, 8),
              overtimeHours: Math.max(workHours - 8, 0),
              totalHours: workHours,
              attendanceStatus: 'PRESENT',
              createdAt: checkInTime
            }
          });
        } else {
          // Occasional absence
          const absenceReasons = ['Sick Leave', 'Personal Leave', 'Emergency', 'Medical Appointment'];
          await prisma.staffAttendance.create({
            data: {
              staffId: staff.profile.id,
              gymId: DEMO_GYM_ID,
              date: currentDate,
              regularHours: 0,
              overtimeHours: 0,
              totalHours: 0,
              leaveType: faker.helpers.arrayElement(absenceReasons),
              attendanceStatus: 'ABSENT',
              isApproved: true,
              createdAt: currentDate
            }
          });
        }
      }
    }
    console.log(`✅ Created staff attendance records\n`);

    // 6. Create comprehensive member base
    console.log('👤 Creating gym members...');
    const gymPlans = await prisma.gymPlan.findMany({
      where: { gymId: DEMO_GYM_ID }
    });

    const createdMembers = [];
    
    // Create 45 members for a realistic gym size
    for (let i = 0; i < 45; i++) {
      // Small delay to prevent timestamp collisions
      await new Promise(resolve => setTimeout(resolve, 5));
      
      const isMale = faker.datatype.boolean();
      const memberName = faker.helpers.arrayElement(isMale ? INDIAN_NAMES.male : INDIAN_NAMES.female);
      const joinDate = createDateInRange(new Date(2024, 6, 1), new Date(2025, 9, 1)); // Last 15 months
      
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
          createdAt: joinDate,
          updatedAt: joinDate
        }
      });

      // Create detailed member profile
      const age = faker.number.int({ min: 18, max: 55 });
      const memberProfile = await prisma.memberProfile.create({
        data: {
          userId: memberUser.id,
          firstName: memberName.split(' ')[0],
          lastName: memberName.split(' ')[1] || '',
          dateOfBirth: new Date(new Date().getFullYear() - age, faker.number.int({ min: 0, max: 11 }), faker.number.int({ min: 1, max: 28 })),
          gender: isMale ? 'MALE' : 'FEMALE',
          address: generateBhopalAddress(),
          emergencyContact: faker.helpers.arrayElement(isMale ? INDIAN_NAMES.female : INDIAN_NAMES.male),
          emergencyPhone: generatePhoneNumber(),
          fitnessGoals: faker.helpers.arrayElements(FITNESS_GOALS, faker.number.int({ min: 2, max: 4 })),
          occupation: faker.helpers.arrayElement(OCCUPATIONS),
          preferredWorkoutTime: faker.helpers.arrayElement(['Morning', 'Evening', 'Afternoon']),
          sleepHours: faker.helpers.arrayElement(['SIX_TO_SEVEN', 'SEVEN_TO_EIGHT', 'EIGHT_PLUS']),
          stressLevel: faker.helpers.arrayElement(['LOW', 'MODERATE', 'HIGH']),
          availableDays: faker.helpers.arrayElements([
            'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
          ], faker.number.int({ min: 4, max: 7 })),
          primaryGoal: faker.helpers.arrayElement([
            'Lose weight and improve fitness',
            'Build muscle and strength',
            'Improve cardiovascular health',
            'Enhance athletic performance',
            'Maintain general fitness',
            'Stress relief and mental health'
          ]),
          targetTimeline: faker.helpers.arrayElement(['THREE_MONTHS', 'SIX_MONTHS', 'TWELVE_MONTHS']),
          medicalConditions: faker.helpers.arrayElement([
            null, null, null, // 75% no medical conditions
            'Diabetes', 'Hypertension', 'Back Pain', 'Knee Issues'
          ]),
          createdAt: joinDate,
          updatedAt: joinDate
        }
      });

      // Create subscription
      const selectedPlan = faker.helpers.arrayElement(gymPlans);
      const subscriptionStartDate = createDateInRange(joinDate, new Date());
      const subscriptionEndDate = new Date(subscriptionStartDate.getTime() + (selectedPlan.durationDays * 24 * 60 * 60 * 1000));
      
      // Determine subscription status based on end date
      let subscriptionStatus = 'ACTIVE';
      if (subscriptionEndDate < new Date()) {
        subscriptionStatus = faker.helpers.arrayElement(['EXPIRED', 'ACTIVE']); // Some renewed
      }
      
      const subscription = await prisma.gymSubscription.create({
        data: {
          planId: selectedPlan.id,
          memberProfileId: memberProfile.id,
          startDate: subscriptionStartDate,
          currentPeriodEnd: subscriptionEndDate,
          status: subscriptionStatus,
          autoRenewal: faker.datatype.boolean(0.6), // 60% have auto-renewal
          createdAt: subscriptionStartDate,
          updatedAt: subscriptionStartDate
        }
      });

      // Create payment record
      const paymentMethod = faker.helpers.arrayElement(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']);
      const hasDiscount = faker.datatype.boolean(0.2); // 20% get discounts
      const discountAmount = hasDiscount ? faker.number.int({ min: 100, max: 500 }) : 0;
      
      await prisma.payment.create({
        data: {
          userId: memberUser.id,
          gymId: DEMO_GYM_ID,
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
          recordedByAdminId: ADMIN_PROFILE_ID,
          receiptNumber: generateReceiptNumber(),
          discountType: hasDiscount ? (faker.datatype.boolean() ? 'PERCENTAGE' : 'FIXED_AMOUNT') : null,
          discountReason: hasDiscount ? faker.helpers.arrayElement([
            'First Time Member', 'Student Discount', 'Referral Bonus', 'Festival Offer'
          ]) : null,
          notes: hasDiscount ? 'Discount applied as per policy' : null,
          createdAt: subscriptionStartDate,
          updatedAt: subscriptionStartDate
        }
      });

      // Add member role
      await prisma.userRole.create({
        data: {
          userId: memberUser.id,
          gymId: DEMO_GYM_ID,
          role: 'MEMBER',
          createdAt: joinDate
        }
      });

      createdMembers.push({ user: memberUser, profile: memberProfile, subscription, plan: selectedPlan });
    }
    console.log(`✅ Created ${createdMembers.length} gym members with subscriptions\n`);

    // 7. Create member measurements and progress tracking
    console.log('📏 Creating member measurements...');
    const measurementTypes = await prisma.measurementType.findMany();
    
    for (const member of createdMembers.slice(0, 30)) { // 30 members have measurements
      const numMeasurementTypes = faker.number.int({ min: 4, max: 7 });
      const selectedTypes = faker.helpers.arrayElements(measurementTypes, numMeasurementTypes);
      
      for (const measurementType of selectedTypes) {
        // Create initial measurement
        let baseValue;
        switch (measurementType.code) {
          case 'WEIGHT':
            baseValue = faker.number.int({ min: 45, max: 120 });
            break;
          case 'HEIGHT':
            baseValue = faker.number.int({ min: 150, max: 190 });
            break;
          case 'BODY_FAT':
            baseValue = faker.number.int({ min: 12, max: 35 });
            break;
          case 'MUSCLE_MASS':
            baseValue = faker.number.int({ min: 25, max: 45 });
            break;
          case 'CHEST':
            baseValue = faker.number.int({ min: 80, max: 120 });
            break;
          case 'WAIST':
            baseValue = faker.number.int({ min: 70, max: 110 });
            break;
          case 'BICEPS':
            baseValue = faker.number.int({ min: 25, max: 40 });
            break;
          case 'THIGH':
            baseValue = faker.number.int({ min: 45, max: 70 });
            break;
          default:
            baseValue = faker.number.int({ min: 50, max: 100 });
        }
        
        const membershipDuration = Math.floor((new Date() - member.subscription.startDate) / (1000 * 60 * 60 * 24 * 30)); // months
        const measurementCount = Math.min(membershipDuration + 1, 6); // Max 6 measurements
        
        for (let j = 0; j < measurementCount; j++) {
          const measurementDate = new Date(member.subscription.startDate);
          measurementDate.setMonth(measurementDate.getMonth() + j);
          
          // Add some realistic progression
          let progressValue = baseValue;
          if (j > 0) {
            const progressionFactor = measurementType.code === 'WEIGHT' ? 
              faker.number.float({ min: -2, max: 1 }) : // Weight can go down
              faker.number.float({ min: -1, max: 2 }); // Others generally improve
            progressValue += progressionFactor * j;
          }
          
          await prisma.measurement.create({
            data: {
              memberProfileId: member.profile.id,
              typeId: measurementType.id,
              value: Math.max(progressValue, 0),
              recordedAt: measurementDate,
              note: faker.helpers.arrayElement([
                'Monthly progress check',
                'Post-workout measurement',
                'Morning measurement',
                'Trainer assessment',
                null
              ]),
              createdAt: measurementDate
            }
          });
        }
      }
    }
    console.log(`✅ Created measurement records for members\n`);

    // 8. Create gym classes and schedules
    console.log('🏃 Creating gym classes...');
    const categories = await prisma.classCategory.findMany({
      where: { gymId: DEMO_GYM_ID }
    });
    
    // Get instructors (trainers and yoga instructors)
    const instructors = createdStaff.filter(staff => 
      staff.role.includes('Trainer') || staff.role.includes('Instructor')
    );
    
    const classTemplates = {
      'Yoga': ['Morning Flow Yoga', 'Power Yoga', 'Hatha Yoga', 'Restorative Yoga', 'Vinyasa Flow'],
      'HIIT': ['HIIT Blast', 'Cardio HIIT', 'Tabata Training', 'Metabolic Conditioning'],
      'Strength Training': ['Upper Body Strength', 'Lower Body Power', 'Full Body Strength', 'Powerlifting Basics'],
      'Cardio': ['Cardio Burn', 'Dance Cardio', 'Step Aerobics', 'Indoor Cycling'],
      'CrossFit': ['CrossFit WOD', 'Functional Fitness', 'Athletic Performance', 'CrossFit Fundamentals'],
      'Pilates': ['Core Pilates', 'Pilates Flow', 'Mat Pilates', 'Pilates Fusion'],
      'Zumba': ['Zumba Fitness', 'Zumba Toning', 'Zumba Gold', 'Bollywood Zumba'],
      'Functional Training': ['Functional Movement', 'Balance & Stability', 'Mobility Training', 'Corrective Exercise']
    };
    
    // Create classes for the next 2 weeks
    const classSchedule = [];
    for (let day = 0; day < 14; day++) {
      const classDate = new Date();
      classDate.setDate(classDate.getDate() + day);
      
      // Skip Sundays for most classes
      if (classDate.getDay() === 0) continue;
      
      // 3-5 classes per day
      const dailyClasses = faker.number.int({ min: 3, max: 5 });
      
      for (let i = 0; i < dailyClasses; i++) {
        const category = faker.helpers.arrayElement(categories);
        const instructor = faker.helpers.arrayElement(instructors);
        const className = faker.helpers.arrayElement(classTemplates[category.name] || ['Fitness Class']);
        
        // Schedule classes throughout the day
        const timeSlots = ['07:00', '09:00', '11:00', '17:00', '18:30', '20:00'];
        const timeSlot = timeSlots[i % timeSlots.length];
        
        const startTime = new Date(classDate);
        startTime.setHours(parseInt(timeSlot.split(':')[0]), parseInt(timeSlot.split(':')[1]), 0, 0);
        
        const endTime = new Date(startTime.getTime() + (60 * 60 * 1000)); // 1 hour duration
        
        const gymClass = await prisma.gymClass.create({
          data: {
            title: className,
            description: `Join us for an energizing ${className} session. ${category.description}`,
            gymId: DEMO_GYM_ID,
            categoryId: category.id,
            instructorId: instructor.user.id,
            startTime: startTime,
            endTime: endTime,
            maxCapacity: faker.number.int({ min: 15, max: 25 }),
            currentEnrollment: faker.number.int({ min: 8, max: 20 }),
            price: faker.helpers.arrayElement([0, 0, 200, 300, 500]), // Most classes are free with membership
            status: 'SCHEDULED',
            difficulty: faker.helpers.arrayElement(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS']),
            location: faker.helpers.arrayElement(['Studio A', 'Studio B', 'Main Floor', 'Outdoor Area', 'Group Room']),
            equipment: faker.helpers.arrayElements([
              'Yoga Mats', 'Dumbbells', 'Resistance Bands', 'Kettlebells', 'Medicine Balls', 'Step Platforms'
            ], faker.number.int({ min: 0, max: 3 }))
          }
        });
        
        classSchedule.push(gymClass);
      }
    }
    console.log(`✅ Created ${classSchedule.length} gym classes\n`);

    // 9. Create attendance records
    console.log('📊 Creating member attendance records...');
    
    // Generate attendance for last 60 days
    const attendanceStartDate = new Date();
    attendanceStartDate.setDate(attendanceStartDate.getDate() - 60);
    
    for (const member of createdMembers) {
      // Only generate attendance for active members
      if (member.subscription.status !== 'ACTIVE' && Math.random() > 0.3) continue;
      
      // Calculate attendance frequency based on member profile
      let attendanceFrequency = 0.4; // Base 40%
      
      if (member.profile.fitnessGoals.includes('Weight Loss')) attendanceFrequency += 0.2;
      if (member.profile.fitnessGoals.includes('Strength Training')) attendanceFrequency += 0.15;
      if (member.profile.primaryGoal?.includes('athletic performance')) attendanceFrequency += 0.25;
      
      attendanceFrequency = Math.min(attendanceFrequency, 0.85); // Max 85% attendance
      
      const totalDays = Math.floor((new Date() - attendanceStartDate) / (1000 * 60 * 60 * 24));
      
      for (let day = 0; day < totalDays; day++) {
        const currentDate = new Date(attendanceStartDate);
        currentDate.setDate(attendanceStartDate.getDate() + day);
        
        // Skip if before subscription start date
        if (currentDate < member.subscription.startDate) continue;
        
        // Generate attendance based on frequency and available days
        if (Math.random() < attendanceFrequency && 
            member.profile.availableDays.includes(currentDate.toLocaleDateString('en-US', { weekday: 'long' }))) {
          
          // Preferred workout time affects check-in time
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
          
          const workoutDuration = faker.number.int({ min: 45, max: 120 }); // 45 min to 2 hours
          const checkOutTime = new Date(checkInTime.getTime() + workoutDuration * 60 * 1000);
          
          await prisma.attendance.create({
            data: {
              userId: member.user.id,
              gymId: DEMO_GYM_ID,
              checkInAt: checkInTime,
              checkOutAt: checkOutTime,
              source: 'MANUAL',
              createdAt: checkInTime
            }
          });
        }
      }
    }
    console.log(`✅ Created member attendance records\n`);

    // 10. Create additional payments for renewals
    console.log('💰 Creating additional payment records...');
    
    const renewedMembers = createdMembers.filter(() => faker.datatype.boolean(0.3)); // 30% renewed
    
    for (const member of renewedMembers) {
      const renewalDate = createDateInRange(member.subscription.currentPeriodEnd, new Date());
      const newPlan = faker.helpers.arrayElement(gymPlans);
      
      const hasDiscount = faker.datatype.boolean(0.15);
      const discountAmount = hasDiscount ? faker.number.int({ min: 200, max: 800 }) : 0;
      
      await prisma.payment.create({
        data: {
          userId: member.user.id,
          gymId: DEMO_GYM_ID,
          planScope: 'GYM',
          gymSubscriptionId: member.subscription.id,
          amount: newPlan.price,
          originalAmount: newPlan.price,
          discountAmount: discountAmount,
          finalAmount: newPlan.price - discountAmount,
          currency: 'INR',
          providerOrderId: `order_${Date.now()}_${faker.string.alphanumeric(8)}`,
          status: 'CAPTURED',
          paymentType: faker.helpers.arrayElement(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']),
          isManual: true,
          recordedByAdminId: ADMIN_PROFILE_ID,
          receiptNumber: generateReceiptNumber(),
          discountType: hasDiscount ? 'FIXED_AMOUNT' : null,
          discountReason: hasDiscount ? 'Renewal Discount' : null,
          notes: 'Membership renewal payment',
          createdAt: renewalDate,
          updatedAt: renewalDate
        }
      });
    }
    console.log(`✅ Created renewal payment records\n`);

    // 11. Create notifications
    console.log('🔔 Creating notifications...');
    const allUsers = [...createdStaff.map(s => s.user), ...createdMembers.map(m => m.user)];
    
    const notificationTemplates = [
      { title: 'Welcome to Test Demo Gym!', message: 'Welcome! We\'re excited to have you as part of our fitness family.', type: 'SYSTEM_ANNOUNCEMENT' },
      { title: 'Payment Successful', message: 'Your payment has been processed successfully. Thank you for choosing us!', type: 'PAYMENT_SUCCESS' },
      { title: 'Class Reminder', message: 'Don\'t forget about your upcoming yoga class tomorrow at 7 AM.', type: 'CLASS_REMINDER' },
      { title: 'Membership Expiring Soon', message: 'Your membership expires in 5 days. Renew now to continue your fitness journey.', type: 'MEMBERSHIP_EXPIRING' },
      { title: 'New Workout Plan Available', message: 'A personalized workout plan based on your goals is now available.', type: 'SYSTEM_ANNOUNCEMENT' },
      { title: 'Achievement Unlocked!', message: 'Congratulations! You\'ve completed 10 workouts this month.', type: 'SYSTEM_ANNOUNCEMENT' },
      { title: 'Health Tip', message: 'Remember to stay hydrated during your workouts. Aim for 8-10 glasses of water daily.', type: 'SYSTEM_ANNOUNCEMENT' },
      { title: 'Special Offer', message: 'Bring a friend and get 20% off your next membership renewal!', type: 'SYSTEM_ANNOUNCEMENT' }
    ];
    
    for (const user of allUsers) {
      const numNotifications = faker.number.int({ min: 2, max: 6 });
      
      for (let i = 0; i < numNotifications; i++) {
        const notification = faker.helpers.arrayElement(notificationTemplates);
        const notificationDate = createDateInRange(user.createdAt, new Date());
        
        await prisma.notification.create({
          data: {
            userId: user.id,
            title: notification.title,
            message: notification.message,
            type: notification.type,
            isRead: faker.datatype.boolean(0.4), // 40% read
            createdAt: notificationDate,
            updatedAt: notificationDate
          }
        });
      }
    }
    console.log(`✅ Created notifications for users\n`);

    // 12. Generate final summary
    console.log('📈 REALISTIC DEMO GYM SEED COMPLETED! 📈\n');
    
    const totalPayments = await prisma.payment.count({
      where: { gymId: DEMO_GYM_ID }
    });
    
    const totalRevenue = await prisma.payment.aggregate({
      where: { 
        gymId: DEMO_GYM_ID,
        status: 'CAPTURED'
      },
      _sum: { finalAmount: true }
    });
    
    const activeSubscriptions = await prisma.gymSubscription.count({
      where: {
        plan: { gymId: DEMO_GYM_ID },
        status: 'ACTIVE'
      }
    });
    
    const totalAttendance = await prisma.attendance.count({
      where: { gymId: DEMO_GYM_ID }
    });

    console.log('🎯 TEST DEMO GYM SUMMARY:');
    console.log(`┌─ 🏢 Gym: Test Demo Gym`);
    console.log(`├─ 👥 Staff Members: ${createdStaff.length}`);
    console.log(`├─ 👤 Gym Members: ${createdMembers.length}`);
    console.log(`├─ ✅ Active Subscriptions: ${activeSubscriptions}`);
    console.log(`├─ 💳 Membership Plans: ${membershipPlans.length}`);
    console.log(`├─ 💰 Total Revenue: ₹${totalRevenue._sum.finalAmount || 0}`);
    console.log(`├─ 📊 Total Payments: ${totalPayments}`);
    console.log(`├─ 📅 Attendance Records: ${totalAttendance}`);
    console.log(`├─ 🏃 Class Categories: ${CLASS_CATEGORIES.length}`);
    console.log(`├─ 📏 Measurement Types: ${MEASUREMENT_TYPES.length}`);
    console.log(`└─ 🔔 Scheduled Classes: ${classSchedule.length}`);

    console.log('\n🌟 PERFECT FOR CLIENT DEMONSTRATIONS! 🌟');
    console.log('🚀 Demo Features Available:');
    console.log('   ✅ Realistic member profiles with Indian names and Bhopal addresses');
    console.log('   ✅ Comprehensive staff management with attendance tracking');
    console.log('   ✅ Diverse membership plans and payment records');
    console.log('   ✅ Member progress tracking with measurements');
    console.log('   ✅ Active class schedules and enrollments');
    console.log('   ✅ Financial analytics and revenue tracking');
    console.log('   ✅ Attendance patterns and member engagement data');
    console.log('   ✅ Notification system with realistic messages');

  } catch (error) {
    console.error('❌ Error creating realistic demo data:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .then(() => {
    console.log('\n🎉 Realistic demo gym seeding completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Seeding failed:', error);
    process.exit(1);
  });