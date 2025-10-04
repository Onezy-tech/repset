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

        const pairCodeData = await getGymPairCode(
          { prisma: ctx.prisma, user: { id: ctx.user.id } },
          input.gymId
        );

        const response = {
          success: true,
          data: pairCodeData ? {
            pairCode: pairCodeData.pairCode,
            expiresAt: pairCodeData.expiresAt
          } : { pairCode: null, expiresAt: null },
          message: pairCodeData ? "Pair code retrieved successfully" : "No active pair code for this gym",
        } as ApiResponse<{ pairCode: string | null; expiresAt: Date | null }>;

        console.log("getPairCode response:", response);
        console.log("getPairCode pairCodeData:", pairCodeData);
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
      console.log(`generatePairCode called by user ${ctx.user?.id} for gym ${input.gymId}`);

      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      console.log(`About to call generateGymPairCode service...`);
      const pairCodeData = await generateGymPairCode(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input.gymId
      );

      console.log(`generateGymPairCode service returned:`, pairCodeData);

      const response = {
        success: true,
        data: {
          pairCode: pairCodeData.pairCode,
          expiresAt: pairCodeData.expiresAt
        },
        message: "Pair code generated successfully",
      } as ApiResponse<{ pairCode: string; expiresAt: Date }>;

      console.log(`generatePairCode mutation response:`, response);
      return response;
    }),

  // Regenerate pair code for a gym (invalidates old one)
  regeneratePairCode: protectedProcedure
    .input(gymIdInput)
    .mutation(async ({ ctx, input }) => {
      try {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "User not authenticated",
          });
        }

        const pairCodeData = await regenerateGymPairCode(
          { prisma: ctx.prisma, user: { id: ctx.user.id } },
          input.gymId
        );

        return {
          success: true,
          data: {
            pairCode: pairCodeData.pairCode,
            expiresAt: pairCodeData.expiresAt
          },
          message: "Pair code regenerated successfully. Old pair code is now invalid.",
        } as ApiResponse<{ pairCode: string; expiresAt: Date }>;
      } catch (error) {
        console.error("Regenerate pair code error:", error);
        throw error;
      }
    }),

  // Clear/disable pair code for a gym
  clearPairCode: protectedProcedure
    .input(gymIdInput)
    .mutation(async ({ ctx, input }) => {
      try {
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
      } catch (error) {
        console.error("Clear pair code error:", error);
        throw error;
      }
    }),

  // Clean up expired and used pair codes (admin only)
  cleanupPairCodes: protectedProcedure
    .input(z.object({
      gymId: z.string().optional(), // If provided, clean only this gym's codes
      force: z.boolean().default(false) // Force cleanup even if not many codes
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "User not authenticated",
          });
        }

        // Import cleanup functions
        const {
          runPairCodeCleanup,
          cleanupOldGymPairCodes,
          getPairCodeStats
        } = await import("@/server/services/gym/pairCodeCleanup");

        let stats;

        if (input.gymId) {
          // Clean up codes for specific gym only
          const cleaned = await cleanupOldGymPairCodes(input.gymId, 3);
          stats = {
            expiredCodes: 0,
            usedCodes: cleaned,
            totalCleaned: cleaned
          };
        } else {
          // Run full cleanup
          const currentStats = await getPairCodeStats();

          if (!input.force && !currentStats.cleanupRecommended) {
            return {
              success: true,
              data: {
                cleaned: false,
                reason: "Cleanup not needed",
                stats: currentStats
              },
              message: "Pair code cleanup not needed at this time.",
            };
          }

          stats = await runPairCodeCleanup();
        }

        return {
          success: true,
          data: {
            cleaned: true,
            stats
          },
          message: `Cleaned up ${stats.totalCleaned} pair codes successfully.`,
        };
      } catch (error) {
        console.error("Cleanup pair codes error:", error);
        throw error;
      }
    }),

  // Get pair code statistics
  getPairCodeStats: protectedProcedure
    .query(async ({ ctx }) => {
      try {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "User not authenticated",
          });
        }

        const { getPairCodeStats } = await import("@/server/services/gym/pairCodeCleanup");
        const stats = await getPairCodeStats();

        return {
          success: true,
          data: stats,
          message: "Pair code statistics retrieved successfully.",
        };
      } catch (error) {
        console.error("Get pair code stats error:", error);
        throw error;
      }
    }),
});
