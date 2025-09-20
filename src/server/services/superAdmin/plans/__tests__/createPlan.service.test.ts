import { PlatformPlanStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RazorpayService } from '../../../../../lib/services/razorpay';
import { createPlatformPlan } from '../createPlan';

// Mock Prisma client
const mockPrisma = {
    user: {
        findUnique: vi.fn(),
    },
    platformPlan: {
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
    },
};

// Mock RazorpayService
vi.mock('../../../../../lib/services/razorpay', () => ({
    RazorpayService: vi.fn().mockImplementation(() => ({
        createPlan: vi.fn(),
    })),
}));

const mockUser = { id: 'user123' };
const mockDbUser = { id: 'user123', platformRoles: 'SUPERADMIN' };

describe('createPlatformPlan - Service Layer Unit Tests', () => {
    let mockRazorpayService: any;

    beforeEach(() => {
        vi.clearAllMocks();

        // Reset Prisma mocks
        mockPrisma.user.findUnique.mockResolvedValue(mockDbUser);
        mockPrisma.platformPlan.findFirst.mockResolvedValue(null); // No duplicate
        mockPrisma.platformPlan.create.mockResolvedValue({
            id: 'plan123',
            name: 'Test Plan',
            description: 'Test Description',
            price: new Decimal('99.99'),
            duration: 30,
            trialDuration: 7,
            gymLimit: 5,
            features: ['feature1'],
            status: PlatformPlanStatus.ACTIVE,
            razorpayPlanId: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        });
        mockPrisma.platformPlan.update.mockResolvedValue({
            id: 'plan123',
            razorpayPlanId: 'razorpay_plan_123',
        });

        // Reset RazorpayService mock
        mockRazorpayService = {
            createPlan: vi.fn().mockResolvedValue({ id: 'razorpay_plan_123' }),
        };
        (RazorpayService as any).mockImplementation(() => mockRazorpayService);
    });

    describe('Plan creation with all new fields', () => {
        it('should create plan with trialDuration field', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                description: 'Test Description',
                price: 99.99,
                duration: 30,
                trialDuration: 14,
                gymLimit: 5,
                features: ['feature1', 'feature2'],
                status: PlatformPlanStatus.ACTIVE,
            };

            const result = await createPlatformPlan(ctx, input);

            expect(result).toBeDefined();
            expect(mockPrisma.platformPlan.create).toHaveBeenCalledWith({
                data: {
                    name: 'Test Plan',
                    description: 'Test Description',
                    price: expect.any(Decimal),
                    duration: 30,
                    trialDuration: 14,
                    gymLimit: 5,
                    features: ['feature1', 'feature2'],
                    status: PlatformPlanStatus.ACTIVE,
                },
            });
        });

        it('should create plan with razorpayPlanId after successful Razorpay integration', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            const result = await createPlatformPlan(ctx, input);

            expect(mockRazorpayService.createPlan).toHaveBeenCalledWith({
                id: 'plan123',
                name: 'Test Plan',
                description: undefined,
                price: 99.99,
                duration: 30,
                trialDuration: 0,
                gymLimit: 5,
                features: [],
            });

            expect(mockPrisma.platformPlan.update).toHaveBeenCalledWith({
                where: { id: 'plan123' },
                data: { razorpayPlanId: 'razorpay_plan_123' },
            });
        });

        it('should set default trialDuration to 0 when not provided', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await createPlatformPlan(ctx, input);

            expect(mockPrisma.platformPlan.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    trialDuration: 0,
                }),
            });
        });

        it('should set default status to ACTIVE when not provided', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await createPlatformPlan(ctx, input);

            expect(mockPrisma.platformPlan.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    status: PlatformPlanStatus.ACTIVE,
                }),
            });
        });

        it('should set default features to empty array when not provided', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await createPlatformPlan(ctx, input);

            expect(mockPrisma.platformPlan.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    features: [],
                }),
            });
        });
    });

    describe('Decimal price conversion and validation', () => {
        it('should convert number price to Decimal correctly', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 149.99,
                duration: 30,
                gymLimit: 5,
            };

            await createPlatformPlan(ctx, input);

            const createCall = mockPrisma.platformPlan.create.mock.calls[0][0];
            expect(createCall.data.price).toBeInstanceOf(Decimal);
            expect(createCall.data.price.toNumber()).toBe(149.99);
        });

        it('should handle integer prices correctly', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 100,
                duration: 30,
                gymLimit: 5,
            };

            await createPlatformPlan(ctx, input);

            const createCall = mockPrisma.platformPlan.create.mock.calls[0][0];
            expect(createCall.data.price.toNumber()).toBe(100);
        });

        it('should handle prices with 2 decimal places correctly', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.01,
                duration: 30,
                gymLimit: 5,
            };

            await createPlatformPlan(ctx, input);

            const createCall = mockPrisma.platformPlan.create.mock.calls[0][0];
            expect(createCall.data.price.toNumber()).toBe(99.01);
        });

        it('should convert Decimal to number for Razorpay API', async () => {
            const mockCreatedPlan = {
                id: 'plan123',
                name: 'Test Plan',
                description: null,
                price: new Decimal('149.99'),
                duration: 30,
                trialDuration: 0,
                gymLimit: 5,
                features: [],
                status: PlatformPlanStatus.ACTIVE,
                razorpayPlanId: null,
                createdAt: new Date(),
                updatedAt: new Date(),
            };

            mockPrisma.platformPlan.create.mockResolvedValue(mockCreatedPlan);

            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 149.99,
                duration: 30,
                gymLimit: 5,
            };

            await createPlatformPlan(ctx, input);

            expect(mockRazorpayService.createPlan).toHaveBeenCalledWith({
                id: 'plan123',
                name: 'Test Plan',
                description: undefined,
                price: 149.99, // Should be converted from Decimal to number
                duration: 30,
                trialDuration: 0,
                gymLimit: 5,
                features: [],
            });
        });
    });

    describe('PlatformPlanStatus enum handling', () => {
        it('should handle ACTIVE status correctly', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                status: PlatformPlanStatus.ACTIVE,
            };

            await createPlatformPlan(ctx, input);

            expect(mockPrisma.platformPlan.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    status: PlatformPlanStatus.ACTIVE,
                }),
            });
        });

        it('should handle INACTIVE status correctly', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                status: PlatformPlanStatus.INACTIVE,
            };

            await createPlatformPlan(ctx, input);

            expect(mockPrisma.platformPlan.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    status: PlatformPlanStatus.INACTIVE,
                }),
            });
        });
    });

    describe('Error handling for invalid inputs', () => {
        it('should throw validation error for negative trialDuration', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                trialDuration: -5,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw validation error for invalid price', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: -99.99,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw validation error for gymLimit less than 1', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 0,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });
    });

    describe('Razorpay failure handling', () => {
        it('should continue with plan creation when Razorpay fails', async () => {
            mockRazorpayService.createPlan.mockRejectedValue(new Error('Razorpay API error'));

            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            const result = await createPlatformPlan(ctx, input);

            expect(result).toBeDefined();
            expect(result.id).toBe('plan123');
            expect(result.razorpayPlanId).toBeNull();
            expect(mockPrisma.platformPlan.create).toHaveBeenCalled();
            expect(mockPrisma.platformPlan.update).not.toHaveBeenCalled();
        });

        it('should continue when Razorpay plan update fails', async () => {
            mockPrisma.platformPlan.update.mockRejectedValue(new Error('Database update error'));

            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            const result = await createPlatformPlan(ctx, input);

            expect(result).toBeDefined();
            expect(result.id).toBe('plan123');
            expect(mockRazorpayService.createPlan).toHaveBeenCalled();
            expect(mockPrisma.platformPlan.update).toHaveBeenCalled();
        });

        it('should log Razorpay errors appropriately', async () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
            mockRazorpayService.createPlan.mockRejectedValue(new Error('Razorpay timeout'));

            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await createPlatformPlan(ctx, input);

            expect(consoleSpy).toHaveBeenCalledWith('Failed to create Razorpay plan:', expect.any(Error));
            consoleSpy.mockRestore();
        });
    });
});