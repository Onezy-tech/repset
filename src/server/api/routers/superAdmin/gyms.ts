// src/server/api/routers/superAdmin/gyms.ts

import { getAllGyms } from "@/server/services/superAdmin/gyms/getAllGyms";
import {
  deleteGym,
  getGymDetails,
  updateGymStatus,
} from "@/server/services/superAdmin/gyms/gymActions";
import {  GymStatus  } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { router, superAdminProcedure } from "../../trpc";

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

export const superAdminGymsRouter = router({
  // Get all gyms with filtering and pagination
  getAllGyms: superAdminProcedure
    .input(getAllGymsSchema)
    .query(async ({ ctx, input }) => {

      try {
        const result = await getAllGyms(input);

        return {
          success: true,
          data: result,
          message: "Gyms fetched successfully",
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getAllGyms:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch gyms",
        });
      }
    }),

  // Get detailed gym information
  getGymDetails: superAdminProcedure
    .input(getGymDetailsSchema)
    .query(async ({ ctx, input }) => {

      try {
        const result = await getGymDetails(input.gymId);

        return {
          success: true,
          data: result,
          message: "Gym details fetched successfully",
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getGymDetails:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch gym details",
        });
      }
    }),

  // Update gym status (approve, suspend, etc.)
  updateGymStatus: superAdminProcedure
    .input(updateGymStatusSchema)
    .mutation(async ({ ctx, input }) => {

      try {
        const result = await updateGymStatus({
          ...input,
          adminId: ctx.user!.id,
        });

        return {
          success: true,
          data: result.gym,
          message: result.message,
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in updateGymStatus:", error);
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
  deleteGym: superAdminProcedure
    .input(deleteGymSchema)
    .mutation(async ({ ctx, input }) => {

      try {
        const result = await deleteGym({
          ...input,
          adminId: ctx.user!.id,
        });

        return {
          success: true,
          data: result.gym,
          message: result.message,
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in deleteGym:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Failed to delete gym",
        });
      }
    }),
});
