import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedPlatformPlans() {
  console.log('Seeding platform plans...');

  // Create platform features
  const features = await Promise.all([
    prisma.platformFeature.upsert({
      where: { name: 'Multiple Gyms' },
      update: {},
      create: {
        name: 'Multiple Gyms',
        description: 'Manage multiple gym locations',
      },
    }),
    prisma.platformFeature.upsert({
      where: { name: 'Advanced Analytics' },
      update: {},
      create: {
        name: 'Advanced Analytics',
        description: 'Detailed reports and insights',
      },
    }),
    prisma.platformFeature.upsert({
      where: { name: 'Priority Support' },
      update: {},
      create: {
        name: 'Priority Support',
        description: '24/7 priority customer support',
      },
    }),
    prisma.platformFeature.upsert({
      where: { name: 'Custom Branding' },
      update: {},
      create: {
        name: 'Custom Branding',
        description: 'White-label solution with your branding',
      },
    }),
    prisma.platformFeature.upsert({
      where: { name: 'API Access' },
      update: {},
      create: {
        name: 'API Access',
        description: 'Full API access for integrations',
      },
    }),
    prisma.platformFeature.upsert({
      where: { name: 'Unlimited Members' },
      update: {},
      create: {
        name: 'Unlimited Members',
        description: 'No limit on member registrations',
      },
    }),
    prisma.platformFeature.upsert({
      where: { name: 'Basic Reporting' },
      update: {},
      create: {
        name: 'Basic Reporting',
        description: 'Essential reports and metrics',
      },
    }),
    prisma.platformFeature.upsert({
      where: { name: 'Email Support' },
      update: {},
      create: {
        name: 'Email Support',
        description: 'Email-based customer support',
      },
    }),
    prisma.platformFeature.upsert({
      where: { name: 'Mobile App Access' },
      update: {},
      create: {
        name: 'Mobile App Access',
        description: 'Access to mobile applications',
      },
    }),
    prisma.platformFeature.upsert({
      where: { name: 'Custom Integrations' },
      update: {},
      create: {
        name: 'Custom Integrations',
        description: 'Custom third-party integrations',
      },
    }),
    prisma.platformFeature.upsert({
      where: { name: 'Dedicated Manager' },
      update: {},
      create: {
        name: 'Dedicated Manager',
        description: 'Dedicated account manager',
      },
    }),
  ]);

  // Create platform plans
  // Check if plans already exist
  const existingStarter = await prisma.platformPlan.findFirst({
    where: { name: 'Starter' }
  });
  
  const starterPlan = existingStarter || await prisma.platformPlan.create({
    data: {
      name: 'Starter',
      description: 'Perfect for small gyms getting started',
      price: 2999,
      duration: 30, // 30 days
      gymLimit: 1, // Allow 1 gym
      features: {
        connect: [
          { name: 'Basic Reporting' },
          { name: 'Email Support' },
          { name: 'Mobile App Access' },
        ],
      },
    },
  });

  const existingProfessional = await prisma.platformPlan.findFirst({
    where: { name: 'Professional' }
  });

  const professionalPlan = existingProfessional || await prisma.platformPlan.create({
    data: {
      name: 'Professional',
      description: 'Ideal for growing fitness businesses',
      price: 4999,
      duration: 30, // 30 days
      gymLimit: 4, // Allow 4 gyms
      features: {
        connect: [
          { name: 'Multiple Gyms' },
          { name: 'Advanced Analytics' },
          { name: 'Priority Support' },
          { name: 'Custom Branding' },
          { name: 'API Access' },
          { name: 'Mobile App Access' },
        ],
      },
    },
  });

  const existingEnterprise = await prisma.platformPlan.findFirst({
    where: { name: 'Enterprise' }
  });

  const enterprisePlan = existingEnterprise || await prisma.platformPlan.create({
    data: {
      name: 'Enterprise',
      description: 'Complete solution for large gym chains',
      price: 9999,
      duration: 30, // 30 days
      gymLimit: -1, // Unlimited gyms (-1 represents unlimited)
      features: {
        connect: [
          { name: 'Multiple Gyms' },
          { name: 'Unlimited Members' },
          { name: 'Advanced Analytics' },
          { name: 'Priority Support' },
          { name: 'Custom Branding' },
          { name: 'API Access' },
          { name: 'Mobile App Access' },
          { name: 'Custom Integrations' },
          { name: 'Dedicated Manager' },
        ],
      },
    },
  });

  console.log('Platform plans seeded successfully:', {
    starter: starterPlan.id,
    professional: professionalPlan.id,
    enterprise: enterprisePlan.id,
  });
}

seedPlatformPlans()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });