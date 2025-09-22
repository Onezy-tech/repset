// src/server/routers/gym/createGym.ts
import { createGym, createMinimalGym } from "@/server/services/gym";
import { createSubscriptionValidationService } from "@/server/services/platform/subscriptionValidationService";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../../trpc";
import { createGymInput, createMinimalGymInput } from "./gymSchema";

export const createGymRouter = router({
  createMinimal: protectedProcedure
    .input(createMinimalGymInput)
    .mutation(async ({ ctx, input }) => {
      console.log("Creating minimal gym with input:", {
        name: input.name,
        address: input.address,
        phone: input.phone,
        email: input.email,
        hasCoordinates: !!(input.latitude && input.longitude),
      });
      console.log("User context:", { userId: ctx.user?.id });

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

        console.log("Gym creation permission validation:", {
          adminProfileId: adminProfile.id,
          canCreate: gymCreationPermission.canCreate,
          reason: gymCreationPermission.reason,
          suggestedAction: gymCreationPermission.suggestedAction,
          currentGymCount: gymCreationPermission.currentGymCount,
          gymLimit: gymCreationPermission.gymLimit
        });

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

        console.log("Pre-creation validation passed, proceeding with gym creation");

      } catch (error) {
        // If it's already a TRPCError from our validation, re-throw it
        if (error instanceof TRPCError) {
          throw error;
        }

        // For unexpected errors, log and provide fallback behavior
        console.error("Error during pre-creation validation:", error);

        // In case of validation service error, we still allow creation but log the issue
        // This ensures the system remains functional even if validation fails
        console.warn("Validation service error - proceeding with gym creation with fallback behavior");
      }

      const result = await createMinimalGym(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input
      );

      console.log("Minimal gym created successfully:", {
        gymId: result.gym.id,
        name: result.gym.name,
        slug: result.gym.slug,
        status: result.gym.status,
        requiresPayment: result.requiresPayment,
        redirectTo: result.redirectTo
      });

      // Return the enhanced result for tRPC
      return result;
    }),

  createGym: protectedProcedure
    .input(createGymInput)
    .mutation(async ({ ctx, input }) => {
      console.log("Creating gym with input:", {
        name: input.name,
        address: input.address,
        hasLogo: !!input.logoUrl,
        hasCover: !!input.coverImageUrl,
        galleryCount: input.galleryImages?.length || 0,
        amenitiesCount: input.amenities?.length || 0,
        workingHoursCount: input.workingHours?.length || 0,
      });
      console.log("User context:", { userId: ctx.user?.id });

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

        console.log("Gym creation permission validation:", {
          adminProfileId: adminProfile.id,
          canCreate: gymCreationPermission.canCreate,
          reason: gymCreationPermission.reason,
          suggestedAction: gymCreationPermission.suggestedAction,
          currentGymCount: gymCreationPermission.currentGymCount,
          gymLimit: gymCreationPermission.gymLimit
        });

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

        console.log("Pre-creation validation passed, proceeding with gym creation");

      } catch (error) {
        // If it's already a TRPCError from our validation, re-throw it
        if (error instanceof TRPCError) {
          throw error;
        }

        // For unexpected errors, log and provide fallback behavior
        console.error("Error during pre-creation validation:", error);

        // In case of validation service error, we still allow creation but log the issue
        // This ensures the system remains functional even if validation fails
        console.warn("Validation service error - proceeding with gym creation with fallback behavior");
      }

      const result = await createGym(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input
      );

      console.log("Gym created successfully:", {
        gymId: result.gym.id,
        name: result.gym.name,
        slug: result.gym.slug,
        status: result.gym.status,
        requiresPayment: result.requiresPayment,
        redirectTo: result.redirectTo
      });

      // Return the enhanced result for tRPC
      return result;
    }),
});
