// src/server/routers/gym/updateGym.ts

import { updateGym } from "@/server/services/gym";
import { createTRPCRouter, protectedProcedure } from "../../trpc";
import { updateGymInput } from "./gymSchema";
import { ApiResponse } from "@/types/types";

export const updateGymRouter = createTRPCRouter({
  updateGym: protectedProcedure
    .input(updateGymInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }
      const updated = await updateGym(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input
      );
      return {
        success: true,
        data: updated,
        message: "Gym updated successfully",
      } as ApiResponse<typeof updated>;
    }),
});
