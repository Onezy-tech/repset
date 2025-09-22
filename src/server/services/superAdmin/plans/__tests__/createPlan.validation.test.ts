import { PlatformPlanStatus } from '@prisma/client';
import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
        createPlan: vi.fn().mockResolvedValue({ id: 'razorpay_plan_123' }),
    })),
}));

const mockUser = { id: 'user123' };
const mockDbUser = { id: 'user123', platformRoles: 'SUPERADMIN' };

describe('createPlatformPlan - Validation and Error Handling', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockPrisma.user.findUnique.mockResolvedValue(mockDbUser);
        mockPrisma.platformPlan.findFirst.mockResolvedValue(null); // No duplicate
        mockPrisma.platformPlan.create.mockResolvedValue({
            id: 'plan123',
            name: 'Test Plan',
            description: 'Test Description',
            price: { toNumber: () => 99.99 },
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
    });

    describe('Authentication and Authorization', () => {
        it('should throw UNAUTHORIZED error when user is null', async () => {
            const ctx = { prisma: mockPrisma as any, user: null };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw UNAUTHORIZED error when user not found in database', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);

            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw FORBIDDEN error when user is not SUPERADMIN', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user123',
                platformRoles: 'USER'
            });

            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });
    });

    describe('Name Validation', () => {
        it('should throw validation error for empty name', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: '',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw validation error for name too short', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'AB',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw validation error for name too long', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'A'.repeat(101),
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw CONFLICT error for duplicate name', async () => {
            mockPrisma.platformPlan.findFirst.mockResolvedValue({ id: 'existing' });

            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Existing Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });
    });

    describe('Price Validation', () => {
        it('should throw validation error for negative price', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: -10.99,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw validation error for zero price', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 0,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw validation error for price with more than 2 decimal places', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.999,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw validation error for price exceeding maximum', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 1000000,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw validation error for invalid price (NaN)', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: NaN,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });
    });

    describe('Trial Duration Validation', () => {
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

        it('should throw validation error for trialDuration exceeding maximum', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                trialDuration: 400,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw validation error for non-integer trialDuration', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                trialDuration: 7.5,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });
    });

    describe('Gym Limit Validation', () => {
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

        it('should throw validation error for gymLimit exceeding maximum', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 15000,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw validation error for non-integer gymLimit', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5.5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });
    });

    describe('Status Validation', () => {
        it('should throw validation error for invalid status', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                status: 'INVALID_STATUS' as any,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });
    });

    describe('Features Validation', () => {
        it('should throw validation error for non-array features', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                features: 'not an array' as any,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw validation error for too many features', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                features: Array(51).fill('feature'),
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should throw validation error for empty feature strings', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
                features: ['valid feature', ''],
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });
    });

    describe('Database Error Handling', () => {
        it('should handle Prisma P2002 error (unique constraint)', async () => {
            const prismaError = { code: 'P2002', message: 'Unique constraint failed' };
            mockPrisma.platformPlan.create.mockRejectedValue(prismaError);

            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should handle Prisma P2025 error (record not found)', async () => {
            const prismaError = { code: 'P2025', message: 'Record not found' };
            mockPrisma.platformPlan.create.mockRejectedValue(prismaError);

            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });

        it('should handle unknown database errors', async () => {
            const unknownError = new Error('Unknown database error');
            mockPrisma.platformPlan.create.mockRejectedValue(unknownError);

            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            await expect(createPlatformPlan(ctx, input)).rejects.toThrow(TRPCError);
        });
    });

    describe('Successful Plan Creation', () => {
        it('should create plan successfully with all valid inputs', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                description: 'Test Description',
                price: 99.99,
                duration: 30,
                trialDuration: 7,
                gymLimit: 5,
                features: ['feature1', 'feature2'],
                status: PlatformPlanStatus.ACTIVE,
            };

            const result = await createPlatformPlan(ctx, input);

            expect(result).toBeDefined();
            expect(result.id).toBe('plan123');
            expect(mockPrisma.platformPlan.create).toHaveBeenCalledWith({
                data: {
                    name: 'Test Plan',
                    description: 'Test Description',
                    price: expect.any(Object), // Decimal object
                    duration: 30,
                    trialDuration: 7,
                    gymLimit: 5,
                    features: ['feature1', 'feature2'],
                    status: PlatformPlanStatus.ACTIVE,
                },
            });
        });

        it('should create plan with default values when optional fields omitted', async () => {
            const ctx = { prisma: mockPrisma as any, user: mockUser };
            const input = {
                name: 'Test Plan',
                price: 99.99,
                duration: 30,
                gymLimit: 5,
            };

            const result = await createPlatformPlan(ctx, input);

            expect(result).toBeDefined();
            expect(mockPrisma.platformPlan.create).toHaveBeenCalledWith({
                data: {
                    name: 'Test Plan',
                    description: null,
                    price: expect.any(Object),
                    duration: 30,
                    trialDuration: 0,
                    gymLimit: 5,
                    features: [],
                    status: PlatformPlanStatus.ACTIVE,
                },
            });
        });
    });
});