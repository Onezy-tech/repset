import { razorpayService } from "@/lib/services/razorpay";
import { PlatformPlan, PlatformPlanStatus, PrismaClient } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import { TRPCError } from "@trpc/server";
import { FeatureManagementService } from "../features/featureManagementService";
import {
    PlatformPlanError,
    createAuthorizationError,
    createDuplicateNameError,
    createPermissionError,
    createValidationError,
    handlePrismaError
} from "./errors";

// Enhanced input validation function with comprehensive error handling
function validatePlatformPlanInput(input: {
    name: string;
    description?: string;
    price: number;
    duration: number;
    trialDuration?: number;
    gymLimit: number;
    tier: number;
    features?: string[];
    status?: PlatformPlanStatus;
}): void {
    // Validate required fields first
    if (!input.name || input.name.trim().length === 0) {
        throw createValidationError('name', 'Plan name is required and cannot be empty');
    }

    if (input.name.trim().length < 3) {
        throw createValidationError('name', 'Plan name must be at least 3 characters long');
    }

    if (input.name.trim().length > 100) {
        throw createValidationError('name', 'Plan name cannot exceed 100 characters');
    }

    // Validate price for positive numbers and decimal format
    if (typeof input.price !== 'number' || isNaN(input.price)) {
        throw createValidationError('price', 'Price must be a valid number');
    }

    if (input.price <= 0) {
        throw createValidationError('price', 'Price must be a positive number greater than 0');
    }

    if (input.price > 999999.99) {
        throw createValidationError('price', 'Price cannot exceed 999,999.99');
    }

    // Check decimal places (max 2)
    const decimalPlaces = (input.price.toString().split('.')[1] || '').length;
    if (decimalPlaces > 2) {
        throw createValidationError('price', 'Price can have at most 2 decimal places');
    }

    // Validate duration
    if (typeof input.duration !== 'number' || !Number.isInteger(input.duration)) {
        throw createValidationError('duration', 'Duration must be a whole number');
    }

    if (input.duration <= 0) {
        throw createValidationError('duration', 'Duration must be greater than 0 days');
    }

    if (input.duration > 3650) {
        throw createValidationError('duration', 'Duration cannot exceed 10 years (3650 days)');
    }

    // Validate trialDuration for negative values
    if (input.trialDuration !== undefined) {
        if (typeof input.trialDuration !== 'number' || !Number.isInteger(input.trialDuration)) {
            throw createValidationError('trialDuration', 'Trial duration must be a whole number');
        }

        if (input.trialDuration < 0) {
            throw createValidationError('trialDuration', 'Trial duration cannot be negative');
        }

        if (input.trialDuration > 365) {
            throw createValidationError('trialDuration', 'Trial duration cannot exceed 365 days');
        }
    }

    // Validate gymLimit for minimum value of 1
    if (typeof input.gymLimit !== 'number' || !Number.isInteger(input.gymLimit)) {
        throw createValidationError('gymLimit', 'Gym limit must be a whole number');
    }

    if (input.gymLimit < 1) {
        throw createValidationError('gymLimit', 'Gym limit must be at least 1');
    }

    if (input.gymLimit > 10000) {
        throw createValidationError('gymLimit', 'Gym limit cannot exceed 10,000');
    }

    // Validate tier
    if (typeof input.tier !== 'number' || !Number.isInteger(input.tier)) {
        throw createValidationError('tier', 'Tier must be a whole number');
    }

    if (input.tier < 1) {
        throw createValidationError('tier', 'Tier must be at least 1');
    }

    if (input.tier > 10) {
        throw createValidationError('tier', 'Tier cannot exceed 10');
    }

    // Validate status enum
    if (input.status && !Object.values(PlatformPlanStatus).includes(input.status)) {
        throw createValidationError('status', 'Invalid status value. Must be ACTIVE or INACTIVE');
    }

    // Validate description if provided
    if (input.description !== undefined) {
        if (typeof input.description !== 'string') {
            throw createValidationError('description', 'Description must be a string');
        }

        if (input.description.trim().length > 0 && input.description.trim().length < 10) {
            throw createValidationError('description', 'Description must be at least 10 characters long when provided');
        }

        if (input.description.length > 500) {
            throw createValidationError('description', 'Description cannot exceed 500 characters');
        }
    }

    // Validate features array
    if (input.features !== undefined) {
        if (!Array.isArray(input.features)) {
            throw createValidationError('features', 'Features must be an array');
        }

        if (input.features.length > 50) {
            throw createValidationError('features', 'Cannot have more than 50 features');
        }

        input.features.forEach((feature, index) => {
            if (typeof feature !== 'string') {
                throw createValidationError('features', `Feature at index ${index} must be a string`);
            }

            if (feature.trim().length === 0) {
                throw createValidationError('features', `Feature at index ${index} cannot be empty`);
            }
        });
    }
}

export async function createPlatformPlan(
    ctx: { prisma: PrismaClient; user: { id: string } | null },
    input: {
        name: string;
        description?: string;
        price: number;
        duration: number;
        trialDuration?: number;
        gymLimit: number;
        tier: number;
        features?: string[];
        status?: PlatformPlanStatus;
        autoInitializeFeatures?: boolean;
    }
): Promise<PlatformPlan> {
    const { prisma, user } = ctx;

    try {
        // Authentication validation
        if (!user) {
            throw createAuthorizationError("Authentication required to create platform plans");
        }

        // Validate input data
        validatePlatformPlanInput(input);

        // User authorization check
        const dbUser = await prisma.user.findUnique({
            where: { id: user.id },
            select: { id: true, platformRoles: true },
        });

        if (!dbUser) {
            throw createAuthorizationError("User not found in database");
        }

        if (dbUser.platformRoles !== "SUPERADMIN") {
            throw createPermissionError("Insufficient permissions. Super admin access required");
        }

        // Check for duplicate plan names
        const existingPlan = await prisma.platformPlan.findFirst({
            where: {
                name: {
                    equals: input.name.trim(),
                    mode: 'insensitive'
                }
            }
        });

        if (existingPlan) {
            throw createDuplicateNameError();
        }

    } catch (error) {
        // Handle PlatformPlanError instances
        if (error instanceof PlatformPlanError) {
            throw error.toTRPCError();
        }

        // Handle database errors during validation
        if (error && typeof error === 'object' && 'code' in error) {
            const prismaError = handlePrismaError(error);
            throw prismaError.toTRPCError();
        }

        // Handle unexpected errors during validation
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Unexpected error during validation:', error);
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to validate platform plan data"
        });
    }

    // Create platform plan with comprehensive error handling
    let plan: PlatformPlan;

    try {
        // Validate Decimal conversion
        let priceDecimal: Decimal;
        try {
            priceDecimal = new Decimal(input.price);
        } catch (decimalError) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Invalid price format. Unable to convert to decimal"
            });
        }

        plan = await prisma.platformPlan.create({
            data: {
                name: input.name.trim(),
                description: input.description?.trim() || null,
                price: priceDecimal,
                duration: input.duration,
                trialDuration: input.trialDuration ?? 0,
                gymLimit: input.gymLimit,
                tier: input.tier,
                features: input.features ?? [],
                status: input.status ?? PlatformPlanStatus.ACTIVE,
            },
        });

    } catch (error: any) {
        // Handle Prisma-specific database errors
        if (error.code) {
            const prismaError = handlePrismaError(error);
            throw prismaError.toTRPCError();
        }

        // Handle other database errors
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Database error creating platform plan:', error);
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to create platform plan in database"
        });
    }

    // Initialize features for the plan if requested (default: true)
    const shouldInitializeFeatures = input.autoInitializeFeatures !== false;
    let finalPlan = plan;

    if (shouldInitializeFeatures && user) {
        try {
            const featureService = new FeatureManagementService(prisma, user.id);
            await featureService.initializePlanFeatures(plan.id);
            console.log(`Initialized features for plan: ${plan.id}`);
        } catch (featureError) {
            // Log feature initialization error but don't fail plan creation
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to initialize features for plan:', featureError);
            // Continue without throwing error to avoid failing plan creation
            }
    }

    // Attempt to create Razorpay plan and update the platform plan
    try {
        const razorpayPlan = await razorpayService.createPlan({
            id: plan.id,
            name: plan.name,
            description: plan.description || undefined,
            price: plan.price.toNumber(), // Convert Decimal to number for Razorpay API
            duration: plan.duration,
            trialDuration: plan.trialDuration,
            gymLimit: plan.gymLimit,
            features: plan.features,
        });

        // Update platform plan with Razorpay plan ID
        try {
            finalPlan = await prisma.platformPlan.update({
                where: { id: plan.id },
                data: { razorpayPlanId: razorpayPlan.id },
            });
        } catch (updateError: any) {
            // Log update error but continue with original plan
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to update platform plan with Razorpay ID:', updateError);

            // If update fails, log the Razorpay plan ID for manual reconciliation
            console.warn(`Created Razorpay plan ${razorpayPlan.id} but failed to update platform plan ${plan.id}`);
        }

    } catch (razorpayError) {
        // Log Razorpay error but don't fail the platform plan creation
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to create Razorpay plan:', razorpayError);
        // Continue without throwing error - plan is still created in our database
        }

    return finalPlan;
}