const { PrismaClient } = require('@prisma/client');
const { faker } = require('@faker-js/faker');

const prisma = new PrismaClient();

// Your existing admin user data
const ADMIN_USER_ID = 'cmgpkyn3q0000rr0uvlkmer44';
const ADMIN_PROFILE_ID = 'cmgpl2dep0002rr0uzaocoz9i';

// Generate comprehensive gym and member data
const CITIES = [
  { name: 'Mumbai', state: 'Maharashtra', timezone: 'Asia/Kolkata' },
  { name: 'Delhi', state: 'Delhi', timezone: 'Asia/Kolkata' },
  { name: 'Bangalore', state: 'Karnataka', timezone: 'Asia/Kolkata' },
  { name: 'Pune', state: 'Maharashtra', timezone: 'Asia/Kolkata' },
  { name: 'Chennai', state: 'Tamil Nadu', timezone: 'Asia/Kolkata' },
  { name: 'Kolkata', state: 'West Bengal', timezone: 'Asia/Kolkata' },
  { name: 'Hyderabad', state: 'Telangana', timezone: 'Asia/Kolkata' }
];

const GYM_NAMES = [
  'FitZone Elite', 'PowerHouse Fitness', 'Iron Paradise', 'Zen Fitness Studio',
  'Muscle Factory', 'Elite Performance Center', 'Urban Fitness Hub', 'Core Strength Gym',
  'FlexFit Studio', 'Champion Fitness Center', 'Vitality Gym', 'Peak Performance'
];

const INDIAN_NAMES = {
  male: [
    'Raj Patel', 'Arjun Kumar', 'Vikram Singh', 'Rohit Sharma', 'Amit Gupta',
    'Suresh Reddy', 'Karthik Iyer', 'Ankit Jain', 'Deepak Verma', 'Manoj Agarwal',
    'Ravi Nair', 'Nitin Shah', 'Akshay Mehta', 'Sanjay Kulkarni', 'Pradeep Rao'
  ],
  female: [
    'Priya Sharma', 'Kavya Reddy', 'Anita Patel', 'Sneha Gupta', 'Meera Singh',
    'Divya Iyer', 'Pooja Kumar', 'Ritu Agarwal', 'Sunita Verma', 'Neha Jain',
    'Shweta Nair', 'Komal Shah', 'Aarti Mehta', 'Swati Kulkarni', 'Rekha Rao'
  ]
};

const STAFF_ROLES = [
  { name: 'Personal Trainer', description: 'Provides personalized fitness training and guidance' },
  { name: 'Yoga Instructor', description: 'Conducts yoga classes and wellness sessions' },
  { name: 'Nutritionist', description: 'Provides dietary guidance and nutrition planning' },
  { name: 'Gym Manager', description: 'Manages daily operations and staff coordination' },
  { name: 'Front Desk', description: 'Handles member inquiries and administrative tasks' },
  { name: 'Maintenance', description: 'Maintains equipment and facility cleanliness' }
];

const MEASUREMENT_TYPES = [
  { code: 'WEIGHT', name: 'Body Weight', unit: 'kg', description: 'Current body weight in kilograms' },
  { code: 'BODY_FAT', name: 'Body Fat Percentage', unit: '%', description: 'Body fat percentage measurement' },
  { code: 'MUSCLE_MASS', name: 'Muscle Mass', unit: 'kg', description: 'Muscle mass in kilograms' },
  { code: 'HEIGHT', name: 'Height', unit: 'cm', description: 'Height in centimeters' },
  { code: 'CHEST', name: 'Chest', unit: 'cm', description: 'Chest measurement in centimeters' },
  { code: 'WAIST', name: 'Waist', unit: 'cm', description: 'Waist measurement in centimeters' },
  { code: 'BICEPS', name: 'Biceps', unit: 'cm', description: 'Biceps measurement in centimeters' }
];

const CLASS_CATEGORIES = [
  { name: 'Yoga', description: 'Mindfulness and flexibility training', color: '#10B981' },
  { name: 'HIIT', description: 'High-intensity interval training', color: '#EF4444' },
  { name: 'Strength Training', description: 'Weight lifting and muscle building', color: '#F59E0B' },
  { name: 'Cardio', description: 'Cardiovascular fitness training', color: '#3B82F6' },
  { name: 'CrossFit', description: 'Functional fitness and conditioning', color: '#8B5CF6' },
  { name: 'Pilates', description: 'Core strength and body alignment', color: '#EC4899' }
];

// Utility functions
const generatePhoneNumber = () => {
  const prefixes = ['98', '97', '96', '95', '94', '93', '92', '91', '90', '89'];
  const prefix = faker.helpers.arrayElement(prefixes);
  const number = faker.string.numeric(8);
  return `${prefix}${number}`;
};

const generateAddress = (city) => {
  const areas = [
    'MG Road', 'Brigade Road', 'Indiranagar', 'Koramangala', 'Whitefield',
    'Electronic City', 'BTM Layout', 'HSR Layout', 'Jayanagar', 'Malleshwaram'
  ];
  const area = faker.helpers.arrayElement(areas);
  const plotNo = faker.number.int({ min: 1, max: 999 });
  return `${plotNo}, ${area}, ${city.name}, ${city.state}, India`;
};

const createRandomDate = (start, end) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

async function main() {
  console.log('🚀 Starting comprehensive platform seed...');
  console.log('🏗️  Creating complete gym management ecosystem for client demonstrations\n');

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

    // 2. Create multiple gyms under your admin
    console.log('🏢 Creating multiple gym locations...');
    const createdGyms = [];
    
    for (let i = 0; i < 8; i++) {
      const city = CITIES[i % CITIES.length];
      const gymName = GYM_NAMES[i];
      const baseSlug = gymName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const slug = `${baseSlug}-${city.name.toLowerCase()}-${faker.string.numeric(3)}`;
      
      const gym = await prisma.gym.create({
        data: {
          slug: slug,
          name: gymName,
          address: generateAddress(city),
          phone: generatePhoneNumber(),
          email: `info@${slug}.com`,
          website: `https://${slug}.com`,
          latitude: faker.location.latitude({ min: 12.9716, max: 28.7041 }),
          longitude: faker.location.longitude({ min: 72.8311, max: 88.3639 }),
          timezone: city.timezone,
          description: `Premium fitness center in ${city.name} offering state-of-the-art equipment, expert trainers, and diverse workout programs.`,
          status: faker.helpers.arrayElement(['ACTIVE', 'ON_TRIAL']),
          creatorId: ADMIN_PROFILE_ID,
          workingHours: JSON.stringify([
            { day: 'Monday', openTime: '05:00', closeTime: '23:00', isOpen: true },
            { day: 'Tuesday', openTime: '05:00', closeTime: '23:00', isOpen: true },
            { day: 'Wednesday', openTime: '05:00', closeTime: '23:00', isOpen: true },
            { day: 'Thursday', openTime: '05:00', closeTime: '23:00', isOpen: true },
            { day: 'Friday', openTime: '05:00', closeTime: '23:00', isOpen: true },
            { day: 'Saturday', openTime: '06:00', closeTime: '22:00', isOpen: true },
            { day: 'Sunday', openTime: '07:00', closeTime: '21:00', isOpen: true }
          ]),
          amenitiesJson: JSON.stringify([
            'Air Conditioning', 'Parking', 'Locker Rooms', 'Showers',
            'Free WiFi', 'Protein Bar', 'Personal Training', 'Group Classes'
          ])
        }
      });
      createdGyms.push(gym);
      
      // Add admin to gym
      await prisma.userRole.create({
        data: {
          userId: ADMIN_USER_ID,
          gymId: gym.id,
          role: 'ADMIN'
        }
      });
    }
    console.log(`✅ Created ${createdGyms.length} gym locations\n`);

    // 3. Create gym plans for each gym
    console.log('💳 Creating membership plans...');
    const planTypes = [
      { name: 'Basic Monthly', price: 1999, days: 30, benefits: ['Gym Access', 'Locker Facility'] },
      { name: 'Premium Monthly', price: 2999, days: 30, benefits: ['Gym Access', 'Group Classes', 'Locker Facility', 'Nutrition Consultation'] },
      { name: 'Basic Quarterly', price: 5499, days: 90, benefits: ['Gym Access', 'Locker Facility', '10% Discount'] },
      { name: 'Premium Quarterly', price: 7999, days: 90, benefits: ['All Premium Features', 'Personal Training Sessions', '15% Discount'] },
      { name: 'Annual VIP', price: 24999, days: 365, benefits: ['All Access', 'Unlimited Personal Training', 'Nutrition Consultation', 'Guest Passes'] }
    ];

    for (const gym of createdGyms) {
      for (const planType of planTypes) {
        await prisma.gymPlan.create({
          data: {
            gymId: gym.id,
            name: planType.name,
            description: `${planType.name} membership plan with exclusive benefits`,
            benefits: planType.benefits,
            price: planType.price,
            durationDays: planType.days
          }
        });
      }
    }
    console.log(`✅ Created ${planTypes.length * createdGyms.length} membership plans\n`);

    // 4. Create staff role definitions for each gym
    console.log('👔 Creating staff role definitions...');
    for (const gym of createdGyms) {
      for (const role of STAFF_ROLES) {
        await prisma.staffRoleDefinition.create({
          data: {
            gymId: gym.id,
            name: role.name,
            description: role.description
          }
        });
      }
    }
    console.log(`✅ Created ${STAFF_ROLES.length * createdGyms.length} staff role definitions\n`);

    // 5. Create class categories for each gym
    console.log('🏃 Creating class categories...');
    for (const gym of createdGyms) {
      for (const category of CLASS_CATEGORIES) {
        await prisma.classCategory.create({
          data: {
            gymId: gym.id,
            name: category.name,
            description: category.description,
            color: category.color
          }
        });
      }
    }
    console.log(`✅ Created ${CLASS_CATEGORIES.length * createdGyms.length} class categories\n`);

    // 6. Create diverse staff members for each gym
    console.log('👥 Creating staff members...');
    const allStaff = [];
    
    for (const gym of createdGyms) {
      const gymStaff = [];
      const staffRoles = await prisma.staffRoleDefinition.findMany({
        where: { gymId: gym.id }
      });
      
      // Create 3-5 staff members per gym
      for (let i = 0; i < faker.number.int({ min: 3, max: 5 }); i++) {
        const isStaffMale = faker.datatype.boolean();
        const staffName = faker.helpers.arrayElement(
          isStaffMale ? INDIAN_NAMES.male : INDIAN_NAMES.female
        );
        const timestamp = Date.now();
        const staffEmail = `${staffName.toLowerCase().replace(/\s+/g, '.')}.${timestamp}.${faker.string.numeric(3)}@${gym.slug}.com`;
        const clerkId = `staff_${faker.string.alphanumeric(10)}`;
        
        // Create user
        const staffUser = await prisma.user.create({
          data: {
            clerkId: clerkId,
            name: staffName,
            email: staffEmail,
            phone: generatePhoneNumber(),
            platformRoles: 'USER'
          }
        });

        // Create staff profile
        const staffProfile = await prisma.staffProfile.create({
          data: {
            userId: staffUser.id,
            startDate: createRandomDate(new Date(2023, 0, 1), new Date()),
            salary: faker.number.int({ min: 15000, max: 45000 }),
            employeeId: `EMP${faker.string.numeric(4)}`,
            status: 'ACTIVE',
            roleType: faker.helpers.arrayElement(STAFF_ROLES).name,
            department: 'Operations'
          }
        });

        // Assign role
        const role = faker.helpers.arrayElement(staffRoles);
        await prisma.staffRoleAssignment.create({
          data: {
            staffProfileId: staffProfile.id,
            roleDefinitionId: role.id,
            assignedByAdminId: ADMIN_PROFILE_ID
          }
        });

        // Add to gym as staff
        await prisma.userRole.create({
          data: {
            userId: staffUser.id,
            gymId: gym.id,
            role: 'STAFF'
          }
        });

        gymStaff.push({ user: staffUser, profile: staffProfile });
      }
      allStaff.push(...gymStaff);
    }
    console.log(`✅ Created ${allStaff.length} staff members across all gyms\n`);

    // 7. Create diverse members for each gym
    console.log('👤 Creating gym members...');
    const allMembers = [];
    
    for (const gym of createdGyms) {
      const gymPlans = await prisma.gymPlan.findMany({
        where: { gymId: gym.id }
      });
      
      // Create 18-25 members per gym
      for (let i = 0; i < faker.number.int({ min: 18, max: 25 }); i++) {
        const isMale = faker.datatype.boolean();
        const memberName = faker.helpers.arrayElement(
          isMale ? INDIAN_NAMES.male : INDIAN_NAMES.female
        );
        const timestamp = Date.now();
        const memberEmail = `${memberName.toLowerCase().replace(/\s+/g, '.')}.${timestamp}.${faker.string.numeric(4)}@gmail.com`;
        const clerkId = `member_${faker.string.alphanumeric(10)}`;
        
        // Create user
        const memberUser = await prisma.user.create({
          data: {
            clerkId: clerkId,
            name: memberName,
            email: memberEmail,
            phone: generatePhoneNumber(),
            platformRoles: 'USER'
          }
        });

        // Create member profile
        const memberProfile = await prisma.memberProfile.create({
          data: {
            userId: memberUser.id,
            firstName: memberName.split(' ')[0],
            lastName: memberName.split(' ')[1] || '',
            dateOfBirth: faker.date.birthdate({ min: 18, max: 65, mode: 'age' }),
            gender: isMale ? 'MALE' : 'FEMALE',
            address: generateAddress(CITIES[Math.floor(Math.random() * CITIES.length)]),
            emergencyContact: faker.helpers.arrayElement(INDIAN_NAMES[isMale ? 'female' : 'male']),
            emergencyPhone: generatePhoneNumber(),
            fitnessGoals: faker.helpers.arrayElements([
              'Weight Loss', 'Muscle Gain', 'Strength Training', 'Endurance', 
              'Flexibility', 'General Fitness', 'Sports Performance'
            ], faker.number.int({ min: 1, max: 3 })),
            occupation: faker.helpers.arrayElement([
              'Software Engineer', 'Marketing Manager', 'Teacher', 'Doctor',
              'Business Owner', 'Student', 'Consultant', 'Designer'
            ]),
            preferredWorkoutTime: faker.helpers.arrayElement(['Morning', 'Evening', 'Afternoon']),
            sleepHours: faker.helpers.arrayElement(['SIX_TO_SEVEN', 'SEVEN_TO_EIGHT', 'EIGHT_PLUS']),
            stressLevel: faker.helpers.arrayElement(['LOW', 'MODERATE', 'HIGH']),
            availableDays: faker.helpers.arrayElements([
              'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
            ], faker.number.int({ min: 3, max: 6 })),
            primaryGoal: faker.helpers.arrayElement([
              'Lose weight and improve fitness', 'Build muscle and strength',
              'Improve cardiovascular health', 'Enhance athletic performance'
            ]),
            targetTimeline: faker.helpers.arrayElement(['THREE_MONTHS', 'SIX_MONTHS', 'TWELVE_MONTHS'])
          }
        });

        // Create subscription
        const selectedPlan = faker.helpers.arrayElement(gymPlans);
        const startDate = createRandomDate(new Date(2024, 0, 1), new Date());
        const endDate = new Date(startDate.getTime() + (selectedPlan.durationDays * 24 * 60 * 60 * 1000));
        
        const subscription = await prisma.gymSubscription.create({
          data: {
            planId: selectedPlan.id,
            memberProfileId: memberProfile.id,
            startDate: startDate,
            currentPeriodEnd: endDate,
            status: faker.helpers.arrayElement(['ACTIVE', 'ACTIVE', 'ACTIVE', 'EXPIRED']), // 75% active
            autoRenewal: faker.datatype.boolean(),
            totalPaid: selectedPlan.price,
            lastPaymentDate: startDate
          }
        });

        // Create payment record
        await prisma.payment.create({
          data: {
            userId: memberUser.id,
            gymId: gym.id,
            planScope: 'GYM',
            gymSubscriptionId: subscription.id,
            amount: selectedPlan.price,
            currency: 'INR',
            providerOrderId: `order_${faker.string.alphanumeric(10)}`,
            status: 'CAPTURED',
            paymentType: faker.helpers.arrayElement(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']),
            isManual: true,
            recordedByAdminId: ADMIN_PROFILE_ID,
            receiptNumber: `RCP${faker.string.numeric(6)}`,
            finalAmount: selectedPlan.price
          }
        });

        // Add member role
        await prisma.userRole.create({
          data: {
            userId: memberUser.id,
            gymId: gym.id,
            role: 'MEMBER'
          }
        });

        // Create measurements for some members
        if (faker.datatype.boolean(0.7)) { // 70% of members have measurements
          const measurementTypes = await prisma.measurementType.findMany();
          for (const measurementType of measurementTypes.slice(0, faker.number.int({ min: 3, max: 5 }))) {
            let value;
            switch (measurementType.code) {
              case 'WEIGHT':
                value = faker.number.int({ min: 45, max: 120 });
                break;
              case 'HEIGHT':
                value = faker.number.int({ min: 150, max: 195 });
                break;
              case 'BODY_FAT':
                value = faker.number.int({ min: 8, max: 35 });
                break;
              case 'CHEST':
                value = faker.number.int({ min: 80, max: 130 });
                break;
              case 'WAIST':
                value = faker.number.int({ min: 65, max: 110 });
                break;
              case 'BICEPS':
                value = faker.number.int({ min: 25, max: 45 });
                break;
              default:
                value = faker.number.int({ min: 40, max: 100 });
            }
            
            await prisma.measurement.create({
              data: {
                memberProfileId: memberProfile.id,
                typeId: measurementType.id,
                value: value,
                recordedAt: createRandomDate(startDate, new Date()),
                note: faker.helpers.arrayElement([
                  'Regular measurement', 'Post-workout', 'Morning measurement', null
                ])
              }
            });
          }
        }

        allMembers.push({ user: memberUser, profile: memberProfile, subscription });
      }
    }
    console.log(`✅ Created ${allMembers.length} gym members with subscriptions and measurements\n`);

    // 8. Create gym classes
    console.log('🏃 Creating gym classes...');
    for (const gym of createdGyms) {
      const categories = await prisma.classCategory.findMany({
        where: { gymId: gym.id }
      });
      // Get staff for this gym by finding users who have staff roles in this gym
      const gymStaffUsers = await prisma.user.findMany({
        where: {
          userRoles: {
            some: {
              gymId: gym.id,
              role: 'STAFF'
            }
          }
        }
      });
      const gymStaff = gymStaffUsers;
      
      // Create 10-15 classes per gym
      for (let i = 0; i < faker.number.int({ min: 10, max: 15 }); i++) {
        const category = faker.helpers.arrayElement(categories);
        const instructor = gymStaff.length > 0 ? faker.helpers.arrayElement(gymStaff) : null;
        
        const classNames = {
          'Yoga': ['Morning Flow Yoga', 'Power Yoga', 'Restorative Yoga'],
          'HIIT': ['HIIT Blast', 'Cardio HIIT', 'Full Body HIIT'],
          'Strength Training': ['Upper Body Strength', 'Lower Body Power', 'Full Body Strength'],
          'Cardio': ['Cardio Burn', 'Dance Cardio', 'Step Aerobics'],
          'CrossFit': ['CrossFit WOD', 'Functional Fitness', 'Athletic Performance'],
          'Pilates': ['Core Pilates', 'Reformer Pilates', 'Mat Pilates']
        };
        
        const className = faker.helpers.arrayElement(classNames[category.name] || ['Fitness Class']);
        const startTime = faker.date.soon({ days: 30 });
        startTime.setHours(faker.number.int({ min: 6, max: 21 }), faker.number.int({ min: 0, max: 59 }));
        const endTime = new Date(startTime.getTime() + (60 * 60 * 1000)); // 1 hour class
        
        await prisma.gymClass.create({
          data: {
            title: className,
            description: `Join us for an energizing ${className} session focused on ${category.description.toLowerCase()}`,
            gymId: gym.id,
            categoryId: category.id,
            instructorId: instructor?.id,
            startTime: startTime,
            endTime: endTime,
            maxCapacity: faker.number.int({ min: 15, max: 30 }),
            currentEnrollment: faker.number.int({ min: 5, max: 20 }),
            price: faker.number.int({ min: 0, max: 500 }),
            status: 'SCHEDULED',
            difficulty: faker.helpers.arrayElement(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS']),
            location: faker.helpers.arrayElement(['Studio A', 'Studio B', 'Main Floor', 'Outdoor Area']),
            equipment: faker.helpers.arrayElements([
              'Yoga Mats', 'Dumbbells', 'Resistance Bands', 'Kettlebells', 'Medicine Balls'
            ], faker.number.int({ min: 0, max: 3 }))
          }
        });
      }
    }
    console.log(`✅ Created classes for all gyms\n`);

    // 9. Create attendance records
    console.log('📊 Creating attendance records...');
    for (const gym of createdGyms) {
      const gymMembers = allMembers.filter(member => 
        member.subscription?.plan?.gymId === gym.id
      );
      
      // Create attendance for last 30 days for some members
      for (const member of gymMembers.slice(0, faker.number.int({ min: 10, max: 15 }))) {
        const attendanceDays = faker.number.int({ min: 5, max: 20 });
        
        for (let day = 0; day < attendanceDays; day++) {
          const attendanceDate = new Date();
          attendanceDate.setDate(attendanceDate.getDate() - faker.number.int({ min: 1, max: 30 }));
          
          await prisma.attendance.create({
            data: {
              userId: member.user.id,
              gymId: gym.id,
              checkInAt: attendanceDate,
              checkOutAt: new Date(attendanceDate.getTime() + faker.number.int({ min: 30, max: 120 }) * 60 * 1000),
              source: 'MANUAL'
            }
          });
        }
      }
    }
    console.log(`✅ Created attendance records\n`);

    // 10. Create notifications
    console.log('🔔 Creating notifications...');
    const allUsers = [...allStaff.map(s => s.user), ...allMembers.map(m => m.user)];
    
    for (const user of allUsers.slice(0, faker.number.int({ min: 50, max: 100 }))) {
      await prisma.notification.create({
        data: {
          userId: user.id,
          title: faker.helpers.arrayElement([
            'Welcome to the gym!', 'Payment successful', 'Class reminder',
            'New workout plan available', 'Membership renewal reminder'
          ]),
          message: faker.helpers.arrayElement([
            'Welcome! We\'re excited to have you as part of our fitness community.',
            'Your payment has been processed successfully. Thank you!',
            'Don\'t forget about your upcoming class tomorrow.',
            'A new personalized workout plan is now available in your dashboard.',
            'Your membership will expire soon. Renew now to continue your fitness journey.'
          ]),
          isRead: faker.datatype.boolean(0.3), // 30% read
        }
      });
    }
    console.log(`✅ Created notifications\n`);

    // 11. Generate summary
    console.log('📈 COMPREHENSIVE PLATFORM SEED COMPLETED! 📈\n');
    
    const summary = {
      gyms: createdGyms.length,
      totalPlans: createdGyms.length * planTypes.length,
      totalStaff: allStaff.length,
      totalMembers: allMembers.length,
      activeSubscriptions: allMembers.filter(m => m.subscription?.status === 'ACTIVE').length,
      measurementTypes: MEASUREMENT_TYPES.length,
      classCategories: CLASS_CATEGORIES.length * createdGyms.length
    };

    console.log('🎯 PLATFORM DEMO SUMMARY:');
    console.log(`┌─ 🏢 Gym Locations: ${summary.gyms}`);
    console.log(`├─ 💳 Membership Plans: ${summary.totalPlans}`);  
    console.log(`├─ 👥 Staff Members: ${summary.totalStaff}`);
    console.log(`├─ 👤 Gym Members: ${summary.totalMembers}`);
    console.log(`├─ ✅ Active Subscriptions: ${summary.activeSubscriptions}`);
    console.log(`├─ 📊 Measurement Types: ${summary.measurementTypes}`);
    console.log(`└─ 🏃 Class Categories: ${summary.classCategories}`);

    console.log('\n🌟 YOUR MULTI-GYM PLATFORM IS READY FOR CLIENT DEMOS! 🌟');
    console.log('🚀 Features Available:');
    console.log('   ✅ Multiple gym locations across India');
    console.log('   ✅ Diverse member base with realistic profiles');
    console.log('   ✅ Staff management with role assignments');
    console.log('   ✅ Comprehensive membership plans and pricing');
    console.log('   ✅ Payment tracking and financial records');
    console.log('   ✅ Class scheduling and attendance');
    console.log('   ✅ Member measurements and progress tracking');
    console.log('   ✅ Notification system');
    console.log('   ✅ Complete audit trail and reporting data');
    
    console.log('\n💼 PERFECT FOR DEMONSTRATING:');
    console.log('   🎯 Multi-location gym management');
    console.log('   🎯 Member onboarding and retention');
    console.log('   🎯 Staff coordination across locations');
    console.log('   🎯 Revenue tracking and analytics');
    console.log('   🎯 Class management and scheduling');
    console.log('   🎯 Fitness progress monitoring');

  } catch (error) {
    console.error('❌ Error creating comprehensive seed data:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .then(() => {
    console.log('\n🎉 Platform seeding completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Seeding failed:', error);
    process.exit(1);
  });