/**
 * Integration test for Trial Management Service
 * This test verifies the service works with the actual database schema
 */

import { PrismaClient, SubscriptionStatus, TrialStatus } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTrialManagementService } from '../trialManagementService';

// Use a test database or mock Prisma for integration tests
const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.TEST_DATABASE_URL || process.env.DATABASE_URL,
        },
    },
});

describe('TrialManagementService Integration', () => {
    let trialService: ReturnType<typeof createTrialManagementService>;
    let testPlanId: string;
    let testAdminProfileId: string;
    let testUserId: string;

    beforeAll(async () => {
        trialService = createTrialManagementService(prisma);

        // Create test user
        const testUser = await prisma.user.create({
            data: {
                clerkId: `test-clerk-${Date.now()}`,
                email: `test-${Date.now()}@example.com`,
                name: 'Test User',
            },
        });
        testUserId = testUser.id;

        // Create test admin profile
        const testAdminProfile = await prisma.adminProfile.create({
            data: {
                userId: testUserId,
            },
        });
        testAdminProfileId = testAdminProfile.id;

        // Create test plan with trial
        const testPlan = await prisma.platformPlan.create({
            data: {
                name: 'Test Plan',
                description: 'Test plan for integration testing',
                price: 99.99,
                duration: 30,
                trialDuration: 14,
                gymLimit: 5,
                features: ['feature1', 'feature2'],
            },
        });
        testPlanId = testPlan.id;
    });

    afterAll(async () => {
        // Clean up test data
        await prisma.platformSubscription.deleteMany({
            where: { adminProfileId: testAdminProfileId },
        });
        await prisma.platformPlan.delete({
            where: { id: testPlanId },
        });
        await prisma.adminProfile.delete({
            where: { id: testAdminProfileId },
        });
        await prisma.user.delete({
            where: { id: testUserId },
        });
        await prisma.$disconnect();
    });

    it('should create a trial subscription successfully', async () => {
        const result = await trialService.createTrialSubscription({
            planId: testPlanId,
            adminProfileId: testAdminProfileId,
        });

        expect(result).toBeDefined();
        expect(result.trialStatus).toBe(TrialStatus.ACTIVE);
        expect(result.status).toBe(SubscriptionStatus.INACTIVE);
        expect(result.trialEndDate).toBeDefined();
        expect(result.plan.name).toBe('Test Plan');

        // Verify trial end date is 14 days from now
        const expectedTrialEnd = new Date();
        expectedTrialEnd.setDate(expectedTrialEnd.getDate() + 14);
        const actualTrialEnd = new Date(result.trialEndDate);

        // Allow for small time differences (within 1 minute)
        const timeDiff = Math.abs(actualTrialEnd.getTime() - expectedTrialEnd.getTime());
        expect(timeDiff).toBeLessThan(60000); // Less than 1 minute difference
    });

    it('should get trial status correctly', async () => {
        const trialStatus = await trialService.getTrialStatus(testAdminProfileId);

        expect(trialStatus.hasActiveTrial).toBe(true);
        expect(trialStatus.trialStatus).toBe(TrialStatus.ACTIVE);
        expect(trialStatus.planName).toBe('Test Plan');
        expect(trialStatus.daysRemaining).toBeGreaterThan(0);
        expect(trialStatus.daysRemaining).toBeLessThanOrEqual(14);
    });

    it('should activate trial subscription', async () => {
        // First get the subscription
        const subscription = await prisma.platformSubscription.findUnique({
            where: { adminProfileId: testAdminProfileId },
        });

        expect(subscription).toBeDefined();
        if (!subscription) return;

        await trialService.activateTrialSubscription(
            subscription.id,
            'test-razorpay-sub-id'
        );

        // Verify subscription is now active
        const updatedSubscription = await prisma.platformSubscription.findUnique({
            where: { id: subscription.id },
        });

        expect(updatedSubscription?.status).toBe(SubscriptionStatus.ACTIVE);
        expect(updatedSubscription?.trialStatus).toBe(TrialStatus.CONVERTED);
        expect(updatedSubscription?.razorpaySubscriptionId).toBe('test-razorpay-sub-id');
    });

    it('should handle trial expiry checking without errors', async () => {
        const result = await trialService.checkTrialExpiry();

        expect(result).toBeDefined();
        expect(result.processedSubscriptions).toBeGreaterThanOrEqual(0);
        expect(result.errors).toEqual([]);
    });
});