import { PlatformPlanStatus } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import z from "zod";
import { razorpayService } from "../../../../services/razorpay/razorpayService";
import { deletePlatformPlan, togglePlanStatus, updatePlatformPlan } from "../../../../services/superAdmin/plans";
import { router, superAdminProcedure } from "../../../trpc";

// Update plan schema
const updatePlatformPlanSchema = z.object({
    id: z.string().cuid("Invalid plan ID"),
    name: z.string()
        .min(3, "Plan name must be at least 3 characters long")
        .max(100, "Plan name cannot exceed 100 characters")
        .trim()
        .optional(),
    description: z.string()
        .min(10, "Description must be at least 10 characters long")
        .max(500, "Description cannot exceed 500 characters")
        .optional(),
    price: z.number()
        .positive("Price must be a positive number")
        .multipleOf(0.01, "Price can have at most 2 decimal places")
        .max(999999.99, "Price cannot exceed 999,999.99")
        .optional(),
    duration: z.number()
        .int("Duration must be a whole number")
        .min(1, "Duration must be at least 1 day")
        .max(3650, "Duration cannot exceed 10 years (3650 days)")
        .optional(),
    trialDuration: z.number()
        .int("Trial duration must be a whole number")
        .min(0, "Trial duration cannot be negative")
        .max(365, "Trial duration cannot exceed 365 days")
        .optional(),
    gymLimit: z.number()
        .int("Gym limit must be a whole number")
        .refine((val) => val === -1 || val >= 1, {
            message: "Gym limit must be at least 1 or -1 for unlimited"
        })
        .refine((val) => val === -1 || val <= 10000, {
            message: "Gym limit cannot exceed 10,000"
        })
        .optional(),
    features: z.array(z.string().min(1, "Feature cannot be empty"))
        .max(50, "Cannot have more than 50 features")
        .optional(),
    status: z.nativeEnum(PlatformPlanStatus, {
        errorMap: () => ({ message: "Status must be either ACTIVE or INACTIVE" })
    }).optional(),
    razorpayPlanId: z.string()
        .min(1, "Razorpay plan ID cannot be empty")
        .optional(),
});

// Delete plan schema
const deletePlanSchema = z.object({
    id: z.string().cuid("Invalid plan ID"),
});

// Toggle status schema
const toggleStatusSchema = z.object({
    id: z.string().cuid("Invalid plan ID"),
});

// Create Razorpay plan schema
const createRazorpayPlanSchema = z.object({
    planId: z.string().cuid("Invalid plan ID"),
});

export const planManagementRouter = router({
    // Update platform plan
    updatePlatformPlan: superAdminProcedure
        .input(updatePlatformPlanSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const plan = await updatePlatformPlan(ctx, input);
                return {
                    success: true,
                    data: plan,
                    message: "Platform plan updated successfully",
                };
            } catch (error) {
                // Handle different types of errors with specific error codes and messages
                if (error instanceof TRPCError) {
                    throw error; // Re-throw TRPC errors as-is
                }

                // Handle Prisma/Database errors
                if (error && typeof error === 'object' && 'code' in error) {
                    const prismaError = error as any;

                    switch (prismaError.code) {
                        case 'P2002':
                            throw new TRPCError({
                                code: "CONFLICT",
                                message: "A platform plan with this name already exists",
                            });
                        case 'P2025':
                            throw new TRPCError({
                                code: "NOT_FOUND",
                                message: "Platform plan not found",
                            });
                        default:
                            throw new TRPCError({
                                code: "INTERNAL_SERVER_ERROR",
                                message: "Database operation failed",
                            });
                    }
                }

                // Handle unexpected errors
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Unexpected error in updatePlatformPlan:', error);
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "An unexpected error occurred while updating the platform plan",
                });
            }
        }),

    // Delete platform plan
    deletePlatformPlan: superAdminProcedure
        .input(deletePlanSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const result = await deletePlatformPlan(ctx, input.id);
                return result;
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Unexpected error in deletePlatformPlan:', error);
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "An unexpected error occurred while deleting the platform plan",
                });
            }
        }),

    // Toggle plan status (activate/deactivate)
    togglePlanStatus: superAdminProcedure
        .input(toggleStatusSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const plan = await togglePlanStatus(ctx, input.id);
                return {
                    success: true,
                    data: plan,
                    message: `Platform plan ${plan.status === 'ACTIVE' ? 'activated' : 'deactivated'} successfully`,
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Unexpected error in togglePlanStatus:', error);
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "An unexpected error occurred while updating the platform plan status",
                });
            }
        }),

    // Get single plan by ID
    getPlatformPlan: superAdminProcedure
        .input(z.object({ id: z.string().cuid("Invalid plan ID") }))
        .query(async ({ ctx, input }) => {
            try {
                const plan = await ctx.prisma.platformPlan.findUnique({
                    where: { id: input.id },
                    include: {
                        _count: {
                            select: {
                                subscriptions: {
                                    where: {
                                        status: 'ACTIVE',
                                    },
                                },
                            },
                        },
                    },
                });

                if (!plan) {
                    throw new TRPCError({
                        code: 'NOT_FOUND',
                        message: 'Platform plan not found',
                    });
                }

                // Calculate metrics
                const activeSubscriptions = plan._count.subscriptions;
                const totalRevenue = activeSubscriptions * plan.price.toNumber();

                return {
                    success: true,
                    data: {
                        ...plan,
                        price: plan.price.toNumber(),
                        activeSubscriptions,
                        totalRevenue,
                        isPopular: false,
                    },
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Unexpected error in getPlatformPlan:', error);
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "An unexpected error occurred while fetching the platform plan",
                });
            }
        }),

    // Create Razorpay plan for existing platform plan
    createRazorpayPlan: superAdminProcedure
        .input(createRazorpayPlanSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                // Get the platform plan
                const plan = await ctx.prisma.platformPlan.findUnique({
                    where: { id: input.planId },
                });

                if (!plan) {
                    throw new TRPCError({
                        code: 'NOT_FOUND',
                        message: 'Platform plan not found',
                    });
                }

                if (plan.razorpayPlanId) {
                    throw new TRPCError({
                        code: 'CONFLICT',
                        message: 'Plan is already integrated with Razorpay',
                    });
                }

                ,
                    duration: plan.duration,
                });

                // Convert duration to Razorpay period
                const getRazorpayPeriod = (duration: number): 'monthly' | 'yearly' => {
                    if (duration <= 31) return 'monthly';
                    if (duration <= 93) return 'monthly'; // Will use interval 3 for quarterly
                    return 'yearly';
                };

                // Create plan in Razorpay
                const razorpayPlan = await razorpayService.createPlan({
                    name: plan.name || 'Untitled Plan',
                    description: plan.description || '',
                    amount: Math.round(plan.price.toNumber() * 100), // Convert to paise
                    currency: 'INR',
                    period: getRazorpayPeriod(plan.duration),
                    interval: 1,
                });

                // Update platform plan with Razorpay plan ID
                const updatedPlan = await ctx.prisma.platformPlan.update({
                    where: { id: input.planId },
                    data: { razorpayPlanId: razorpayPlan.id },
                });

                return {
                    success: true,
                    data: {
                        planId: updatedPlan.id,
                        razorpayPlanId: razorpayPlan.id,
                    },
                    message: 'Razorpay plan created and linked successfully',
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Unexpected error in createRazorpayPlan:', error);
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "An unexpected error occurred while creating the Razorpay plan",
                });
            }
        }),

    // Test Razorpay connection
    testRazorpayConnection: superAdminProcedure
        .query(async () => {
            try {
                const isConnected = await razorpayService.validateConnection();
                return {
                    success: isConnected,
                    message: isConnected ? 'Razorpay connection successful' : 'Razorpay connection failed',
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Razorpay connection test failed:', error);
                return {
                    success: false,
                    message: 'Failed to test Razorpay connection',
                };
            }
        }),
});