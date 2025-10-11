// src/server/routers/gym/createGym.ts
import { createGym, createMinimalGym } from "@/server/services/gym";
import { createSubscriptionValidationService } from "@/server/services/platform/subscriptionValidationService";
import { TRPCError } from "@trpc/server";
import { featureGuards, protectedProcedure, router } from "../../trpc";
import { createGymInput, createMinimalGymInput } from "./gymSchema";

export const createGymRouter = router({
  createMinimal: protectedProcedure
    .use(featureGuards.gymCreation())
    .input(createMinimalGymInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated"
        });
      }

      // Additional validation for minimal gym creation
      if (!input.name?.trim()) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Gym name is required"
        });
      }

      if (!input.address?.trim()) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Address is required"
        });
      }

      if (!input.phone?.trim()) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Phone number is required"
        });
      }

      if (!input.email?.trim()) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Email is required"
        });
      }

      if (typeof input.latitude !== 'number' || typeof input.longitude !== 'number') {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Location coordinates are required"
        });
      }

      // Pre-creation validation: Check gym creation permissions
      try {
        // Get or create admin profile
        let adminProfile = await ctx.prisma.adminProfile.findUnique({
          where: { userId: ctx.user.id },
        });

        if (!adminProfile) {
          adminProfile = await ctx.prisma.adminProfile.create({
            data: { userId: ctx.user.id },
          });
        }

        // Validate gym creation permission using subscription validation service
        const subscriptionValidationService = createSubscriptionValidationService(ctx.prisma);
        const gymCreationPermission = await subscriptionValidationService.validateGymCreation(adminProfile.id);

        // Handle permission validation results
        if (!gymCreationPermission.canCreate) {
          if (gymCreationPermission.suggestedAction === 'upgrade') {
            throw new TRPCError({
              code: "FORBIDDEN",
              message: `Plan limit exceeded. You have ${gymCreationPermission.currentGymCount} of ${gymCreationPermission.gymLimit} gyms allowed on your ${gymCreationPermission.planName || 'current'} plan. Please upgrade your plan to create more gyms.`,
              cause: {
                code: 'PLAN_LIMIT_EXCEEDED',
                currentGymCount: gymCreationPermission.currentGymCount,
                gymLimit: gymCreationPermission.gymLimit,
                planName: gymCreationPermission.planName,
                suggestedAction: 'upgrade',
                redirectTo: '/subscription?action=upgrade'
              }
            });
          } else if (gymCreationPermission.suggestedAction === 'payment') {
            throw new TRPCError({
              code: "FORBIDDEN",
              message: `Subscription payment required. ${gymCreationPermission.reason}. Please complete your payment to create gyms.`,
              cause: {
                code: 'PAYMENT_REQUIRED',
                reason: gymCreationPermission.reason,
                suggestedAction: 'payment',
                redirectTo: '/subscription?action=payment'
              }
            });
          } else {
            // This case should not occur based on current logic, but handle gracefully
            throw new TRPCError({
              code: "FORBIDDEN",
              message: gymCreationPermission.reason || "Gym creation not allowed at this time",
              cause: {
                code: 'CREATION_NOT_ALLOWED',
                reason: gymCreationPermission.reason,
                suggestedAction: gymCreationPermission.suggestedAction || 'trial',
                redirectTo: '/subscription'
              }
            });
          }
        }
      } catch (error) {
        // If it's already a TRPCError from our validation, re-throw it
        if (error instanceof TRPCError) {
          throw error;
        }

        // For unexpected errors, log and provide fallback behavior
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error during pre-creation validation:", error);

        // In case of validation service error, we still allow creation but log the issue
        // This ensures the system remains functional even if validation fails
        }

      const result = await createMinimalGym(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input
      );

      // Return the enhanced result for tRPC
      return result;
    }),

  createGym: protectedProcedure
    .use(featureGuards.gymCreation())
    .input(createGymInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated"
        });
      }

      // Additional validation
      if (!input.name?.trim()) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Gym name is required"
        });
      }

      if (!input.address?.trim()) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Address is required"
        });
      }

      // Pre-creation validation: Check gym creation permissions
      try {
        // Get or create admin profile
        let adminProfile = await ctx.prisma.adminProfile.findUnique({
          where: { userId: ctx.user.id },
        });

        if (!adminProfile) {
          adminProfile = await ctx.prisma.adminProfile.create({
            data: { userId: ctx.user.id },
          });
        }

        // Validate gym creation permission using subscription validation service
        const subscriptionValidationService = createSubscriptionValidationService(ctx.prisma);
        const gymCreationPermission = await subscriptionValidationService.validateGymCreation(adminProfile.id);

        // Handle permission validation results
        if (!gymCreationPermission.canCreate) {
          if (gymCreationPermission.suggestedAction === 'upgrade') {
            throw new TRPCError({
              code: "FORBIDDEN",
              message: `Plan limit exceeded. You have ${gymCreationPermission.currentGymCount} of ${gymCreationPermission.gymLimit} gyms allowed on your ${gymCreationPermission.planName || 'current'} plan. Please upgrade your plan to create more gyms.`,
              cause: {
                code: 'PLAN_LIMIT_EXCEEDED',
                currentGymCount: gymCreationPermission.currentGymCount,
                gymLimit: gymCreationPermission.gymLimit,
                planName: gymCreationPermission.planName,
                suggestedAction: 'upgrade',
                redirectTo: '/subscription?action=upgrade'
              }
            });
          } else if (gymCreationPermission.suggestedAction === 'payment') {
            throw new TRPCError({
              code: "FORBIDDEN",
              message: `Subscription payment required. ${gymCreationPermission.reason}. Please complete your payment to create gyms.`,
              cause: {
                code: 'PAYMENT_REQUIRED',
                reason: gymCreationPermission.reason,
                suggestedAction: 'payment',
                redirectTo: '/subscription?action=payment'
              }
            });
          } else {
            // This case should not occur based on current logic, but handle gracefully
            throw new TRPCError({
              code: "FORBIDDEN",
              message: gymCreationPermission.reason || "Gym creation not allowed at this time",
              cause: {
                code: 'CREATION_NOT_ALLOWED',
                reason: gymCreationPermission.reason,
                suggestedAction: gymCreationPermission.suggestedAction || 'trial',
                redirectTo: '/subscription'
              }
            });
          }
        }
      } catch (error) {
        // If it's already a TRPCError from our validation, re-throw it
        if (error instanceof TRPCError) {
          throw error;
        }

        // For unexpected errors, log and provide fallback behavior
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error during pre-creation validation:", error);

        // In case of validation service error, we still allow creation but log the issue
        // This ensures the system remains functional even if validation fails
        }

      const result = await createGym(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input
      );

      // Return the enhanced result for tRPC
      return result;
    }),
});
