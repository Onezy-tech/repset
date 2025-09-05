import { withServerErrorHandling } from "@/lib/errors";
import {
    clearGymPairCode,
    generateGymPairCode,
    getGymPairCode,
    regenerateGymPairCode,
} from "@/server/services/gym/generatePairCode";
import { ApiResponse } from "@/types/types";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../../trpc";

// Input schemas
const gymIdInput = z.object({
  gymId: z.string().min(1, "Gym ID is required"),
});

export const gymPairCodeRouter = router({
  // Get current pair code for a gym
  getPairCode: protectedProcedure
    .input(gymIdInput)
    .query(async ({ ctx, input }) => {
      try {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "User not authenticated",
          });
        }

        const pairCode = await getGymPairCode(
          { prisma: ctx.prisma, user: { id: ctx.user.id } },
          input.gymId
        );

        const response = {
          success: true,
          data: { pairCode: pairCode || null },
          message: pairCode ? "Pair code retrieved successfully" : "No pair code set for this gym",
        } as ApiResponse<{ pairCode: string | null }>;

        console.log("getPairCode response:", response);
        return response;
      } catch (error) {
        console.error("getPairCode error:", error);
        throw error;
      }
    }),

  // Generate new pair code for a gym
  generatePairCode: protectedProcedure
    .input(gymIdInput)
    .mutation(async ({ ctx, input }) => {
      return await withServerErrorHandling(async () => {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "User not authenticated",
          });
        }

        const pairCode = await generateGymPairCode(
          { prisma: ctx.prisma, user: { id: ctx.user.id } },
          input.gymId
        );

        return {
          success: true,
          data: { pairCode },
          message: "Pair code generated successfully",
        } as ApiResponse<{ pairCode: string }>;
      });
    }),

  // Regenerate pair code for a gym (invalidates old one)
  regeneratePairCode: protectedProcedure
    .input(gymIdInput)
    .mutation(async ({ ctx, input }) => {
      return await withServerErrorHandling(async () => {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "User not authenticated",
          });
        }

        const pairCode = await regenerateGymPairCode(
          { prisma: ctx.prisma, user: { id: ctx.user.id } },
          input.gymId
        );

        return {
          success: true,
          data: { pairCode },
          message: "Pair code regenerated successfully. Old pair code is now invalid.",
        } as ApiResponse<{ pairCode: string }>;
      });
    }),

  // Clear/disable pair code for a gym
  clearPairCode: protectedProcedure
    .input(gymIdInput)
    .mutation(async ({ ctx, input }) => {
      return await withServerErrorHandling(async () => {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "User not authenticated",
          });
        }

        await clearGymPairCode(
          { prisma: ctx.prisma, user: { id: ctx.user.id } },
          input.gymId
        );

        return {
          success: true,
          data: null,
          message: "Pair code cleared successfully. Bridge pairing is now disabled.",
        } as ApiResponse<null>;
      });
    }),
});
