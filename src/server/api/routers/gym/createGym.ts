// src/server/routers/gym/createGym.ts
import { createGym, createMinimalGym } from "@/server/services/gym";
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

      const gym = await createMinimalGym(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input
      );

      console.log("Minimal gym created successfully:", {
        gymId: gym.id,
        name: gym.name,
        slug: gym.slug
      });

      // Return the gym data directly for tRPC
      return gym;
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

      const gym = await createGym(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input
      );

      console.log("Gym created successfully:", {
        gymId: gym.id,
        name: gym.name,
        slug: gym.slug
      });

      // Return the gym data directly for tRPC
      return gym;
    }),
});
