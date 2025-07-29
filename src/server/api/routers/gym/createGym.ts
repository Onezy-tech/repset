// src/server/routers/gym/createGym.ts
import { createGym } from "@/server/services/gymServices";
import { router, protectedProcedure } from "../../../trpc";
import { createGymInput } from "./gymSchema";
import { ApiResponse } from "@/types/types";

export const createGymRouter = router({
  createGym: protectedProcedure
    .input(createGymInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }
      const gym = await createGym(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input
      );
      return {
        success: true,
        data: gym,
        message: "Gym created successfully",
      } as ApiResponse<typeof gym>;
    }),
});
