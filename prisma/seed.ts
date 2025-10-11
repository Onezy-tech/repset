import { PermissionLevel, PlatformPlanStatus, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Starting database seeding...');

    // First, let's create the feature definitions
    const features = [
        // Core Features
        { code: 'MEMBER_MANAGEMENT', name: 'Member Management', category: 'core', isCore: true, requiredPlanTier: 1 },
        { code: 'PAYMENT_PROCESSING', name: 'Payment Processing', category: 'core', isCore: true, requiredPlanTier: 1 },
        { code: 'ATTENDANCE_TRACKING', name: 'Attendance Tracking', category: 'core', isCore: true, requiredPlanTier: 1 },
        { code: 'EMAIL_COMMUNICATION', name: 'Email Communication', category: 'core', isCore: true, requiredPlanTier: 1 },
        { code: 'BASIC_ANALYTICS', name: 'Basic Analytics', category: 'analytics', isCore: true, requiredPlanTier: 1 },

        // Advanced Features
        { code: 'ADVANCED_ANALYTICS', name: 'Advanced Analytics', category: 'analytics', isCore: false, requiredPlanTier: 2 },
        { code: 'STAFF_MANAGEMENT', name: 'Staff Management', category: 'staff', isCore: false, requiredPlanTier: 2 },
        { code: 'MULTI_LOCATION', name: 'Multi-location Support', category: 'business', isCore: false, requiredPlanTier: 2 },
        { code: 'WHATSAPP_INTEGRATION', name: 'WhatsApp Integration', category: 'communication', isCore: false, requiredPlanTier: 2 },
        { code: 'AUTOMATED_WORKFLOWS', name: 'Automated Workflows', category: 'automation', isCore: false, requiredPlanTier: 2 },

        // Premium Features
        { code: 'CUSTOM_BRANDING', name: 'Custom Branding', category: 'branding', isCore: false, requiredPlanTier: 3 },
        { code: 'API_ACCESS', name: 'API Access', category: 'integration', isCore: false, requiredPlanTier: 2 },
        { code: 'MOBILE_APP', name: 'Mobile App', category: 'mobile', isCore: false, requiredPlanTier: 2 },
        { code: 'VIP_SUPPORT', name: 'VIP Support', category: 'support', isCore: false, requiredPlanTier: 3 },
        { code: 'DEDICATED_SUCCESS_MANAGER', name: 'Dedicated Success Manager', category: 'support', isCore: false, requiredPlanTier: 3 },
    ];

    console.log('📋 Creating feature definitions...');
    for (const feature of features) {
        await prisma.featureDefinition.upsert({
            where: { code: feature.code },
            update: feature,
            create: feature,
        });
    }

    // Create the pricing plans
    const pricingPlans = [
        {
            id: 'launch',
            name: 'Launch',
            description: 'Perfect for small gyms getting started',
            price: 799,
            duration: 30, // 30 days for monthly
            trialDuration: 90, // 90 days trial
            gymLimit: 1,
            tier: 1,
            status: PlatformPlanStatus.ACTIVE,
        },
        {
            id: 'scale',
            name: 'Scale',
            description: 'Ideal for growing gyms with multiple locations',
            price: 1699,
            duration: 30, // 30 days for monthly
            trialDuration: 180, // 180 days trial
            gymLimit: 3,
            tier: 2,
            status: PlatformPlanStatus.ACTIVE,
        },
        {
            id: 'dominate',
            name: 'Dominate',
            description: 'For established gym chains ready to dominate their market',
            price: 3499,
            duration: 30, // 30 days for monthly
            trialDuration: 180, // 180 days trial
            gymLimit: 5,
            tier: 3,
            status: PlatformPlanStatus.ACTIVE,
        },
    ];

    console.log('💰 Creating pricing plans...');
    for (const plan of pricingPlans) {
        await prisma.platformPlan.upsert({
            where: { id: plan.id },
            update: plan,
            create: plan,
        });
    }

    // Define plan-feature mappings
    const planFeatureMappings = [
        // Launch Plan Features
        { planId: 'launch', featureCode: 'MEMBER_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'launch', featureCode: 'PAYMENT_PROCESSING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'launch', featureCode: 'ATTENDANCE_TRACKING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'launch', featureCode: 'EMAIL_COMMUNICATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'launch', featureCode: 'BASIC_ANALYTICS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'launch', featureCode: 'ADVANCED_ANALYTICS', isEnabled: false, permissionLevel: PermissionLevel.NONE },
        { planId: 'launch', featureCode: 'STAFF_MANAGEMENT', isEnabled: false, permissionLevel: PermissionLevel.NONE },
        { planId: 'launch', featureCode: 'MULTI_LOCATION', isEnabled: false, permissionLevel: PermissionLevel.NONE },
        { planId: 'launch', featureCode: 'API_ACCESS', isEnabled: false, permissionLevel: PermissionLevel.NONE },

        // Scale Plan Features
        { planId: 'scale', featureCode: 'MEMBER_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'PAYMENT_PROCESSING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'ATTENDANCE_TRACKING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'EMAIL_COMMUNICATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'BASIC_ANALYTICS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'ADVANCED_ANALYTICS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'STAFF_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'MULTI_LOCATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'WHATSAPP_INTEGRATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'AUTOMATED_WORKFLOWS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'API_ACCESS', isEnabled: true, permissionLevel: PermissionLevel.LIMITED },
        { planId: 'scale', featureCode: 'MOBILE_APP', isEnabled: true, permissionLevel: PermissionLevel.LIMITED },

        // Dominate Plan Features
        { planId: 'dominate', featureCode: 'MEMBER_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'PAYMENT_PROCESSING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'ATTENDANCE_TRACKING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'EMAIL_COMMUNICATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'BASIC_ANALYTICS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'ADVANCED_ANALYTICS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'STAFF_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'MULTI_LOCATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'WHATSAPP_INTEGRATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'AUTOMATED_WORKFLOWS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'CUSTOM_BRANDING', isEnabled: true, permissionLevel: PermissionLevel.LIMITED },
        { planId: 'dominate', featureCode: 'API_ACCESS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'MOBILE_APP', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'VIP_SUPPORT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'DEDICATED_SUCCESS_MANAGER', isEnabled: true, permissionLevel: PermissionLevel.FULL },
    ];

    console.log('🔗 Creating plan-feature mappings...');
    for (const mapping of planFeatureMappings) {
        const plan = await prisma.platformPlan.findUnique({ where: { id: mapping.planId } });
        const feature = await prisma.featureDefinition.findUnique({ where: { code: mapping.featureCode } });

        if (plan && feature) {
            await prisma.platformPlanFeature.upsert({
                where: {
                    planId_featureId: {
                        planId: plan.id,
                        featureId: feature.id,
                    },
                },
                update: {
                    isEnabled: mapping.isEnabled,
                    permissionLevel: mapping.permissionLevel,
                },
                create: {
                    planId: plan.id,
                    featureId: feature.id,
                    isEnabled: mapping.isEnabled,
                    permissionLevel: mapping.permissionLevel,
                },
            });
        }
    }

    console.log('✅ Database seeding completed successfully!');
    console.log('📊 Created:');
    console.log(`   - ${features.length} feature definitions`);
    console.log(`   - ${pricingPlans.length} pricing plans`);
    console.log(`   - ${planFeatureMappings.length} plan-feature mappings`);
}

main()
    .catch((e) => {
        console.error('❌ Error during seeding:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });