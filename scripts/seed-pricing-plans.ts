#!/usr/bin/env tsx

/**
 * Seed script for pricing plans
 * This script seeds the database with the updated pricing plans including:
 * - Updated trial days (90, 180, 180)
 * - Feature definitions and mappings
 * - Platform plans with proper pricing structure
 */

import { PermissionLevel, PlatformPlanStatus, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Starting pricing plans seeding...');

    // First, let's create the feature definitions
    const features = [
        // Core Features (available in all plans)
        { code: 'MEMBER_MANAGEMENT', name: 'Member Management', category: 'core', isCore: true, requiredPlanTier: 1, description: 'Complete member registration, profile management, and member database' },
        { code: 'PAYMENT_PROCESSING', name: 'Payment Processing', category: 'core', isCore: true, requiredPlanTier: 1, description: 'Automated payment collection, receipts, and payment tracking' },
        { code: 'ATTENDANCE_TRACKING', name: 'Attendance Tracking', category: 'core', isCore: true, requiredPlanTier: 1, description: 'Real-time attendance monitoring and member check-in/check-out' },
        { code: 'EMAIL_COMMUNICATION', name: 'Email Communication', category: 'core', isCore: true, requiredPlanTier: 1, description: 'Professional email communication suite for member engagement' },
        { code: 'BASIC_ANALYTICS', name: 'Basic Analytics', category: 'analytics', isCore: true, requiredPlanTier: 1, description: 'Essential business intelligence reports and member insights' },

        // Advanced Features (Scale plan and above)
        { code: 'ADVANCED_ANALYTICS', name: 'Advanced Analytics', category: 'analytics', isCore: false, requiredPlanTier: 2, description: 'Advanced business intelligence, predictive analytics, and custom reports' },
        { code: 'STAFF_MANAGEMENT', name: 'Staff Management', category: 'staff', isCore: false, requiredPlanTier: 2, description: 'Complete staff productivity tracking, payroll, and performance metrics' },
        { code: 'MULTI_LOCATION', name: 'Multi-location Support', category: 'business', isCore: false, requiredPlanTier: 2, description: 'Manage multiple gym locations from a single dashboard' },
        { code: 'WHATSAPP_INTEGRATION', name: 'WhatsApp Integration', category: 'communication', isCore: false, requiredPlanTier: 2, description: 'Multi-channel engagement with WhatsApp messaging' },
        { code: 'AUTOMATED_WORKFLOWS', name: 'Automated Workflows', category: 'automation', isCore: false, requiredPlanTier: 2, description: 'Automated member journey workflows and retention campaigns' },
        { code: 'API_ACCESS', name: 'API Access', category: 'integration', isCore: false, requiredPlanTier: 2, description: 'API access for custom integrations and third-party connections' },
        { code: 'MOBILE_APP', name: 'Mobile App', category: 'mobile', isCore: false, requiredPlanTier: 2, description: 'Mobile app access for members and staff' },

        // Premium Features (Dominate plan and above)
        { code: 'CUSTOM_BRANDING', name: 'Custom Branding', category: 'branding', isCore: false, requiredPlanTier: 3, description: 'Partial custom branding options for your gym' },
        { code: 'VIP_SUPPORT', name: 'VIP Support', category: 'support', isCore: false, requiredPlanTier: 3, description: 'Priority VIP support with dedicated success manager' },
        { code: 'DEDICATED_SUCCESS_MANAGER', name: 'Dedicated Success Manager', category: 'support', isCore: false, requiredPlanTier: 3, description: 'Personal success manager with monthly strategy calls' },
        { code: 'BRANDED_MOBILE_APP', name: 'Branded Mobile App', category: 'mobile', isCore: false, requiredPlanTier: 3, description: 'Custom branded mobile app for member loyalty' },
        { code: 'COMPETITIVE_INTELLIGENCE', name: 'Competitive Intelligence', category: 'analytics', isCore: false, requiredPlanTier: 3, description: 'Market analysis and competitor benchmarking tools' },
    ];

    console.log('📋 Creating feature definitions...');
    for (const feature of features) {
        await prisma.featureDefinition.upsert({
            where: { code: feature.code },
            update: {
                name: feature.name,
                category: feature.category,
                isCore: feature.isCore,
                requiredPlanTier: feature.requiredPlanTier,
                description: feature.description,
            },
            create: feature,
        });
    }

    // Create the pricing plans with updated trial days
    const pricingPlans = [
        {
            id: 'launch',
            name: 'Launch',
            description: 'Perfect for small gyms getting started - Transform your gym from chaos to control',
            price: 799, // Monthly price in INR
            duration: 30, // 30 days for monthly billing
            trialDuration: 90, // 90 days trial
            gymLimit: 1,
            tier: 1,
            status: PlatformPlanStatus.ACTIVE,
        },
        {
            id: 'scale',
            name: 'Scale',
            description: 'Ideal for growing gyms with multiple locations - Multiply your revenue while working half the hours',
            price: 1699, // Monthly price in INR
            duration: 30, // 30 days for monthly billing
            trialDuration: 180, // 180 days trial
            gymLimit: 3,
            tier: 2,
            status: PlatformPlanStatus.ACTIVE,
        },
        {
            id: 'dominate',
            name: 'Dominate',
            description: 'For established gym chains ready to dominate their market - Crush your competition & build a fitness empire',
            price: 3499, // Monthly price in INR
            duration: 30, // 30 days for monthly billing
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
            update: {
                name: plan.name,
                description: plan.description,
                price: plan.price,
                duration: plan.duration,
                trialDuration: plan.trialDuration,
                gymLimit: plan.gymLimit,
                tier: plan.tier,
                status: plan.status,
            },
            create: plan,
        });
    }

    // Define plan-feature mappings
    const planFeatureMappings = [
        // Launch Plan Features (Basic tier)
        { planId: 'launch', featureCode: 'MEMBER_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL, limitations: { maxMembers: 100 } },
        { planId: 'launch', featureCode: 'PAYMENT_PROCESSING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'launch', featureCode: 'ATTENDANCE_TRACKING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'launch', featureCode: 'EMAIL_COMMUNICATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'launch', featureCode: 'BASIC_ANALYTICS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        // Disabled features for Launch
        { planId: 'launch', featureCode: 'ADVANCED_ANALYTICS', isEnabled: false, permissionLevel: PermissionLevel.NONE },
        { planId: 'launch', featureCode: 'STAFF_MANAGEMENT', isEnabled: false, permissionLevel: PermissionLevel.NONE },
        { planId: 'launch', featureCode: 'MULTI_LOCATION', isEnabled: false, permissionLevel: PermissionLevel.NONE },
        { planId: 'launch', featureCode: 'API_ACCESS', isEnabled: false, permissionLevel: PermissionLevel.NONE },
        { planId: 'launch', featureCode: 'MOBILE_APP', isEnabled: false, permissionLevel: PermissionLevel.NONE },

        // Scale Plan Features (Advanced tier)
        { planId: 'scale', featureCode: 'MEMBER_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL, limitations: { maxMembers: 3000 } },
        { planId: 'scale', featureCode: 'PAYMENT_PROCESSING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'ATTENDANCE_TRACKING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'EMAIL_COMMUNICATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'BASIC_ANALYTICS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'ADVANCED_ANALYTICS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'STAFF_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'MULTI_LOCATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'WHATSAPP_INTEGRATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'AUTOMATED_WORKFLOWS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'API_ACCESS', isEnabled: true, permissionLevel: PermissionLevel.LIMITED, limitations: { rateLimit: 1000 } },
        { planId: 'scale', featureCode: 'MOBILE_APP', isEnabled: true, permissionLevel: PermissionLevel.LIMITED, limitations: { type: 'standard' } },

        // Dominate Plan Features (Premium tier)
        { planId: 'dominate', featureCode: 'MEMBER_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL, limitations: { maxMembers: -1 } }, // Unlimited
        { planId: 'dominate', featureCode: 'PAYMENT_PROCESSING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'ATTENDANCE_TRACKING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'EMAIL_COMMUNICATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'BASIC_ANALYTICS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'ADVANCED_ANALYTICS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'STAFF_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'MULTI_LOCATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'WHATSAPP_INTEGRATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'AUTOMATED_WORKFLOWS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'CUSTOM_BRANDING', isEnabled: true, permissionLevel: PermissionLevel.LIMITED, limitations: { type: 'partial' } },
        { planId: 'dominate', featureCode: 'API_ACCESS', isEnabled: true, permissionLevel: PermissionLevel.FULL, limitations: { rateLimit: 10000 } },
        { planId: 'dominate', featureCode: 'MOBILE_APP', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'BRANDED_MOBILE_APP', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'VIP_SUPPORT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'DEDICATED_SUCCESS_MANAGER', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'COMPETITIVE_INTELLIGENCE', isEnabled: true, permissionLevel: PermissionLevel.FULL },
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

    console.log('✅ Pricing plans seeding completed successfully!');
    console.log('📊 Summary:');
    console.log(`   - ${features.length} feature definitions created/updated`);
    console.log(`   - ${pricingPlans.length} pricing plans created/updated`);
    console.log(`   - ${planFeatureMappings.length} plan-feature mappings created/updated`);
    console.log('');
    console.log('🎯 Updated trial periods:');
    console.log('   - Launch: 90 days trial');
    console.log('   - Scale: 180 days trial');
    console.log('   - Dominate: 180 days trial');
    console.log('');
    console.log('💡 Note: Enterprise plan is excluded as requested');
}

main()
    .catch((e) => {
        console.error('❌ Error during pricing plans seeding:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });