import { PlatformPlanStatus, PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { RazorpayService } from '../../../../../lib/services/razorpay';
import { createPlatformPlan } from '../createPlan';

// Integration tests with actual Prisma operations and Razorpay integration
describe('createPlatformPlan - Integration Tests', () => {
    let prisma: PrismaClient;
    let mockRazorpayService: any;
    let testUser: any;

    beforeAll(async () => {
        // Initialize test database connection
        prisma = new PrismaClient({
            datasources: {
                db: {
                    url: process.env.DATABASE_URL || 'postgresql://test:test@localhost:5432/test_db',
                },
            },
        });

        // Create test user for integration tests
        try {
            testUser = await prisma.user.create({
                data: {
                    id: 'integration-test-user',
                    clerkId: 'clerk_integration_test_user',
                    email: 'integration-test@example.com',
                    platformRoles: 'SUPERADMIN',
                    name: 'Integration Test User',
                },
            });
        } catch (error) {
            // User might already exist, try to find it
            testUser = await prisma.user.findUnique({
                where: { id: 'integration-test-user' },
            });
            if (!testUser) {
                throw error;
            }
        }
    });

    beforeEach(async () => {
        // Clean up test data before each test
        await prisma.platformPlan.deleteMany({
            where: {
                name: {
                    startsWith: 'Integration Test',
                },
            },
        });

        // Mock RazorpayService for integration tests
        mockRazorpayService = {
            createPlan: vi.fn().mockResolvedValue({ id: 'razorpay_integration_test_123' }),
        };
        vi.mocked(RazorpayService).mockImplementation(() => mockRazorpayService);
    });

    describe('Actual Prisma operations with new schema fields', () => {
        it('should create platform plan with all new fields in database', async () => {
            const ctx = { prisma, user: testUser };
            const input = {
                name: 'Integration Test Premium Plan',
                description: 'A comprehensive plan for integration testing',
                price: 149.99,
                duration: 30,
                trialDuration: 14,
                gymLimit: 10,
                features: ['Advanced Analytics', 'Priority Support', 'Custom Branding'],
                status: PlatformPlanStatus.ACTIVE,
            };

            const result = await createPlatformPlan(ctx, input);

            // Verify the plan was created in the database
            expect(result).toBeDefined();
            expect(result.id).toBeDefined();
            expect(result.name).toBe('Integration Test Premium Plan');
            expect(result.description).toBe('A comprehensive plan for integration testing');
            expect(result.price).toBeInstanceOf(Decimal);
            expect(result.price.toNumber()).toBe(149.99);
            expect(result.duration).toBe(30);
            expect(result.trialDuration).toBe(14);
            expect(result.gymLimit).toBe(10);
            expect(result.features).toEqual(['Advanced Analytics', 'Priority Support', 'Custom Branding']);
            expect(result.status).toBe(PlatformPlanStatus.ACTIVE);
            expect(result.razorpayPlanId).toBe('razorpay_integration_test_123');

            // Verify the plan exists in database by querying it
            const dbPlan = await prisma.platformPlan.findUnique({
                where: { id: result.id },
            });

            expect(dbPlan).toBeDefined();
            expect(dbPlan!.trialDuration).toBe(14);
            expect(dbPlan!.razorpayPlanId).toBe('razorpay_integration_test_123');
            expect(dbPlan!.status).toBe(PlatformPlanStatus.ACTIVE);
        });

        it('should handle Decimal field operations correctly in database', async () => {
            const ctx = { prisma, user: testUser };
            const testPrices = [99.99, 0.01, 999999.99, 50, 123.45];

            for (const price of testPrices) {
                const input = {
                    name: `Integration Test Plan ${price}`,
                    price,
                    duration: 30,
                    gymLimit: 5,
                };

                const result = await createPlatformPlan(ctx, input);

                // Verify Decimal precision is maintained
                expect(result.price.toNumber()).toBe(price);

                // Verify in database
                const dbPlan = await prisma.platformPlan.findUnique({
                    where: { id: result.id },
                });
                expect(dbPlan!.price.toNumber()).toBe(price);
            }
        });

        it('should store and retrieve enum values correctly from database', async () => {
            const ctx = { prisma, user: testUser };

            // Test ACTIVE status
            const activeInput = {
                name: 'Integration Test Active Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                status: PlatformPlanStatus.ACTIVE,
            };

            const activePlan = await createPlatformPlan(ctx, activeInput);
            expect(activePlan.status).toBe(PlatformPlanStatus.ACTIVE);

            // Verify in database
            const dbActivePlan = await prisma.platformPlan.findUnique({
                where: { id: activePlan.id },
            });
            expect(dbActivePlan!.status).toBe(PlatformPlanStatus.ACTIVE);

            // Test INACTIVE status
            const inactiveInput = {
                name: 'Integration Test Inactive Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                status: PlatformPlanStatus.INACTIVE,
            };

            const inactivePlan = await createPlatformPlan(ctx, inactiveInput);
            expect(inactivePlan.status).toBe(PlatformPlanStatus.INACTIVE);

            // Verify in database
            const dbInactivePlan = await prisma.platformPlan.findUnique({
                where: { id: inactivePlan.id },
            });
            expect(dbInactivePlan!.status).toBe(PlatformPlanStatus.INACTIVE);
        });

        it('should handle default values correctly in database operations', async () => {
            const ctx = { prisma, user: testUser };
            const input = {
                name: 'Integration Test Default Values Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                // Omit optional fields to test defaults
            };

            const result = await createPlatformPlan(ctx, input);

            // Verify defaults are applied
            expect(result.trialDuration).toBe(0);
            expect(result.features).toEqual([]);
            expect(result.status).toBe(PlatformPlanStatus.ACTIVE);
            expect(result.description).toBeNull();

            // Verify in database
            const dbPlan = await prisma.platformPlan.findUnique({
                where: { id: result.id },
            });
            expect(dbPlan!.trialDuration).toBe(0);
            expect(dbPlan!.features).toEqual([]);
            expect(dbPlan!.status).toBe(PlatformPlanStatus.ACTIVE);
            expect(dbPlan!.description).toBeNull();
        });
    });

    describe('Razorpay integration and razorpayPlanId storage', () => {
        it('should create Razorpay plan and store razorpayPlanId', async () => {
            const ctx = { prisma, user: testUser };
            const input = {
                name: 'Integration Test Razorpay Plan',
                description: 'Test Razorpay integration',
                price: 199.99,
                duration: 30,
                trialDuration: 7,
                gymLimit: 15,
                features: ['Feature 1', 'Feature 2'],
            };

            const result = await createPlatformPlan(ctx, input);

            // Verify Razorpay service was called with correct parameters
            expect(mockRazorpayService.createPlan).toHaveBeenCalledWith({
                id: result.id,
                name: 'Integration Test Razorpay Plan',
                description: 'Test Razorpay integration',
                price: 199.99, // Converted from Decimal to number
                duration: 30,
                trialDuration: 7,
                gymLimit: 15,
                features: ['Feature 1', 'Feature 2'],
            });

            // Verify razorpayPlanId is stored in database
            expect(result.razorpayPlanId).toBe('razorpay_integration_test_123');

            const dbPlan = await prisma.platformPlan.findUnique({
                where: { id: result.id },
            });
            expect(dbPlan!.razorpayPlanId).toBe('razorpay_integration_test_123');
        });

        it('should handle Razorpay plan creation with minimal data', async () => {
            const ctx = { prisma, user: testUser };
            const input = {
                name: 'Integration Test Minimal Plan',
                price: 50.00,
                duration: 30,
                gymLimit: 1,
            };

            const result = await createPlatformPlan(ctx, input);

            // Verify Razorpay service was called with defaults
            expect(mockRazorpayService.createPlan).toHaveBeenCalledWith({
                id: result.id,
                name: 'Integration Test Minimal Plan',
                description: undefined,
                price: 50.00,
                duration: 30,
                trialDuration: 0,
                gymLimit: 1,
                features: [],
            });

            expect(result.razorpayPlanId).toBe('razorpay_integration_test_123');
        });
    });

    describe('Graceful handling when Razorpay API fails', () => {
        it('should create platform plan even when Razorpay fails', async () => {
            mockRazorpayService.createPlan.mockRejectedValue(new Error('Razorpay API timeout'));

            const ctx = { prisma, user: testUser };
            const input = {
                name: 'Integration Test Razorpay Failure Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            const result = await createPlatformPlan(ctx, input);

            // Verify platform plan was still created
            expect(result).toBeDefined();
            expect(result.id).toBeDefined();
            expect(result.name).toBe('Integration Test Razorpay Failure Plan');
            expect(result.razorpayPlanId).toBeNull();

            // Verify in database
            const dbPlan = await prisma.platformPlan.findUnique({
                where: { id: result.id },
            });
            expect(dbPlan).toBeDefined();
            expect(dbPlan!.razorpayPlanId).toBeNull();

            // Verify Razorpay service was attempted
            expect(mockRazorpayService.createPlan).toHaveBeenCalled();
        });

        it('should handle Razorpay plan update failure gracefully', async () => {
            // Mock successful Razorpay creation but failed database update
            const originalUpdate = prisma.platformPlan.update;
            const updateSpy = vi.spyOn(prisma.platformPlan, 'update')
                .mockRejectedValueOnce(new Error('Database connection lost'));

            const ctx = { prisma, user: testUser };
            const input = {
                name: 'Integration Test Update Failure Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            const result = await createPlatformPlan(ctx, input);

            // Verify platform plan was created (original plan without razorpayPlanId)
            expect(result).toBeDefined();
            expect(result.id).toBeDefined();

            // Verify Razorpay service was called
            expect(mockRazorpayService.createPlan).toHaveBeenCalled();

            // Verify update was attempted
            expect(updateSpy).toHaveBeenCalled();

            // Restore original method
            updateSpy.mockRestore();
        });

        it('should log appropriate errors when Razorpay fails', async () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
            const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => { });

            mockRazorpayService.createPlan.mockRejectedValue(new Error('Razorpay service unavailable'));

            const ctx = { prisma, user: testUser };
            const input = {
                name: 'Integration Test Error Logging Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            const result = await createPlatformPlan(ctx, input);

            // Verify error was logged
            expect(consoleSpy).toHaveBeenCalledWith('Failed to create Razorpay plan:', expect.any(Error));
            expect(infoSpy).toHaveBeenCalledWith(
                expect.stringContaining(`Platform plan ${result.id} created successfully without Razorpay integration`)
            );

            consoleSpy.mockRestore();
            infoSpy.mockRestore();
        });
    });

    describe('Complex integration scenarios', () => {
        it('should handle concurrent plan creation with unique names', async () => {
            const ctx = { prisma, user: testUser };
            const plans = [
                {
                    name: 'Integration Test Concurrent Plan 1',
                    price: 99.99,
                    duration: 30,
                    gymLimit: 5,
                },
                {
                    name: 'Integration Test Concurrent Plan 2',
                    price: 149.99,
                    duration: 60,
                    gymLimit: 10,
                },
                {
                    name: 'Integration Test Concurrent Plan 3',
                    price: 199.99,
                    duration: 90,
                    gymLimit: 15,
                },
            ];

            // Create plans concurrently
            const results = await Promise.all(
                plans.map(plan => createPlatformPlan(ctx, plan))
            );

            // Verify all plans were created successfully
            expect(results).toHaveLength(3);
            results.forEach((result, index) => {
                expect(result.name).toBe(plans[index].name);
                expect(result.price.toNumber()).toBe(plans[index].price);
                expect(result.razorpayPlanId).toBe('razorpay_integration_test_123');
            });

            // Verify all plans exist in database
            for (const result of results) {
                const dbPlan = await prisma.platformPlan.findUnique({
                    where: { id: result.id },
                });
                expect(dbPlan).toBeDefined();
            }
        });

        it('should maintain data integrity across service and database layers', async () => {
            const ctx = { prisma, user: testUser };
            const input = {
                name: 'Integration Test Data Integrity Plan',
                description: 'Testing data consistency across layers',
                price: 299.99,
                duration: 365,
                trialDuration: 30,
                gymLimit: 50,
                features: ['Enterprise Feature 1', 'Enterprise Feature 2', 'Enterprise Feature 3'],
                status: PlatformPlanStatus.INACTIVE,
            };

            const result = await createPlatformPlan(ctx, input);

            // Verify service layer result
            expect(result.name).toBe(input.name);
            expect(result.description).toBe(input.description);
            expect(result.price.toNumber()).toBe(input.price);
            expect(result.duration).toBe(input.duration);
            expect(result.trialDuration).toBe(input.trialDuration);
            expect(result.gymLimit).toBe(input.gymLimit);
            expect(result.features).toEqual(input.features);
            expect(result.status).toBe(input.status);

            // Verify database layer consistency
            const dbPlan = await prisma.platformPlan.findUnique({
                where: { id: result.id },
            });

            expect(dbPlan!.name).toBe(input.name);
            expect(dbPlan!.description).toBe(input.description);
            expect(dbPlan!.price.toNumber()).toBe(input.price);
            expect(dbPlan!.duration).toBe(input.duration);
            expect(dbPlan!.trialDuration).toBe(input.trialDuration);
            expect(dbPlan!.gymLimit).toBe(input.gymLimit);
            expect(dbPlan!.features).toEqual(input.features);
            expect(dbPlan!.status).toBe(input.status);

            // Verify Razorpay integration layer consistency
            expect(mockRazorpayService.createPlan).toHaveBeenCalledWith({
                id: result.id,
                name: input.name,
                description: input.description,
                price: input.price,
                duration: input.duration,
                trialDuration: input.trialDuration,
                gymLimit: input.gymLimit,
                features: input.features,
            });
        });
    });
});