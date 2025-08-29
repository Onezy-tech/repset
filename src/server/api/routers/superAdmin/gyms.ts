// src/server/api/routers/superAdmin/gyms.ts

import { protectedProcedure, createTRPCRouter } from "../../trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { verifySuperAdminAccess } from "@/lib/superAdminAuth";
import { getAllGyms } from "@/server/services/superAdmin/gyms/getAllGyms";
import {
  updateGymStatus,
  deleteGym,
  getGymDetails,
} from "@/server/services/superAdmin/gyms/gymActions";
import { GymStatus } from "@prisma/client";

// Input schemas
const getAllGymsSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
  search: z.string().optional(),
  status: z.nativeEnum(GymStatus).optional(),
  sortBy: z
    .enum(["name", "createdAt", "updatedAt", "status"])
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

const updateGymStatusSchema = z.object({
  gymId: z.string().cuid(),
  status: z.nativeEnum(GymStatus),
  reason: z.string().optional(),
});

const deleteGymSchema = z.object({
  gymId: z.string().cuid(),
  reason: z.string().optional(),
});

const getGymDetailsSchema = z.object({
  gymId: z.string().cuid(),
});

export const superAdminGymsRouter = createTRPCRouter({
  // Get all gyms with filtering and pagination
  getAllGyms: protectedProcedure
    .input(getAllGymsSchema)
    .query(async ({ ctx, input }) => {
      // Verify SuperAdmin access
      const { isAuthorized, user } = await verifySuperAdminAccess();
      if (!isAuthorized) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "SuperAdmin access required",
        });
      }

      try {
        const result = await getAllGyms(input);

        return {
          success: true,
          data: result,
          message: "Gyms fetched successfully",
        };
      } catch (error) {
        console.error("Error in getAllGyms:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch gyms",
        });
      }
    }),

  // Get detailed gym information
  getGymDetails: protectedProcedure
    .input(getGymDetailsSchema)
    .query(async ({ ctx, input }) => {
      // Verify SuperAdmin access
      const { isAuthorized, user } = await verifySuperAdminAccess();
      if (!isAuthorized) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "SuperAdmin access required",
        });
      }

      try {
        const result = await getGymDetails(input.gymId);

        return {
          success: true,
          data: result,
          message: "Gym details fetched successfully",
        };
      } catch (error) {
        console.error("Error in getGymDetails:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch gym details",
        });
      }
    }),

  // Update gym status (approve, suspend, etc.)
  updateGymStatus: protectedProcedure
    .input(updateGymStatusSchema)
    .mutation(async ({ ctx, input }) => {
      // Verify SuperAdmin access
      const { isAuthorized, user } = await verifySuperAdminAccess();
      if (!isAuthorized || !user) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "SuperAdmin access required",
        });
      }

      try {
        const result = await updateGymStatus({
          ...input,
          adminId: user.id,
        });

        return {
          success: true,
          data: result.gym,
          message: result.message,
        };
      } catch (error) {
        console.error("Error in updateGymStatus:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error
              ? error.message
              : "Failed to update gym status",
        });
      }
    }),

  // Delete gym (soft delete)
  deleteGym: protectedProcedure
    .input(deleteGymSchema)
    .mutation(async ({ ctx, input }) => {
      // Verify SuperAdmin access
      const { isAuthorized, user } = await verifySuperAdminAccess();
      if (!isAuthorized || !user) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "SuperAdmin access required",
        });
      }

      try {
        const result = await deleteGym({
          ...input,
          adminId: user.id,
        });

        return {
          success: true,
          data: result.gym,
          message: result.message,
        };
      } catch (error) {
        console.error("Error in deleteGym:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Failed to delete gym",
        });
      }
    }),
});
