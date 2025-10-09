import { PlatformPlanStatus } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import z from "zod";
import { createPlatformPlan } from "../../../../services/superAdmin/plans/createPlan";
import { router, superAdminProcedure } from "../../../trpc";

// Enhanced validation schema with detailed error messages
const createPlatformPlanSchema = z.object({
    name: z.string()
        .min(3, "Plan name must be at least 3 characters long")
        .max(100, "Plan name cannot exceed 100 characters")
        .trim()
        .refine(val => val.length > 0, "Plan name is required"),
    description: z.string()
        .min(10, "Description must be at least 10 characters long")
        .max(500, "Description cannot exceed 500 characters")
        .optional(),
    price: z.number()
        .positive("Price must be a positive number")
        .multipleOf(0.01, "Price can have at most 2 decimal places")
        .max(999999.99, "Price cannot exceed 999,999.99")
        .refine(val => !isNaN(val), "Price must be a valid number"),
    duration: z.number()
        .int("Duration must be a whole number")
        .min(1, "Duration must be at least 1 day")
        .max(3650, "Duration cannot exceed 10 years (3650 days)"),
    trialDuration: z.number()
        .int("Trial duration must be a whole number")
        .min(0, "Trial duration cannot be negative")
        .max(365, "Trial duration cannot exceed 365 days")
        .default(0),
    gymLimit: z.number()
        .int("Gym limit must be a whole number")
        .min(1, "Gym limit must be at least 1")
        .max(10000, "Gym limit cannot exceed 10,000"),
    tier: z.number()
        .int("Tier must be a whole number")
        .min(1, "Tier must be at least 1")
        .max(10, "Tier cannot exceed 10"),
    features: z.array(z.string().min(1, "Feature cannot be empty"))
        .default([])
        .refine(features => features.length <= 50, "Cannot have more than 50 features"),
    status: z.nativeEnum(PlatformPlanStatus, {
        errorMap: () => ({ message: "Status must be either ACTIVE or INACTIVE" })
    }).default(PlatformPlanStatus.ACTIVE),
    autoInitializeFeatures: z.boolean()
        .default(true)
        .optional(),
});

export const createPlatfromPlanRouter = router({
    createPlatformPlan: superAdminProcedure
        .input(createPlatformPlanSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const plan = await createPlatformPlan(ctx, input);
                return {
                    success: true,
                    data: plan,
                    message: "Platform plan created successfully",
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
                                message: "Referenced resource not found",
                            });
                        default:
                            throw new TRPCError({
                                code: "INTERNAL_SERVER_ERROR",
                                message: "Database operation failed",
                            });
                    }
                }

                // Handle unexpected errors
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Unexpected error in createPlatformPlan:', error);
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "An unexpected error occurred while creating the platform plan",
                });
            }
        }),
});