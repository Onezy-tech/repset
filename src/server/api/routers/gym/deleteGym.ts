// src/server/routers/gym/deleteGym.ts
import { deleteGym } from "@/server/services/gymServices";
import { router, protectedProcedure } from "../../../trpc";
import { idInput } from "./gymSchema";
import { ApiResponse } from "@/types/types";


export const deleteGymRouter = router({
  deleteGym: protectedProcedure
    .input(idInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }
      await deleteGym({ prisma: ctx.prisma, user: { id: ctx.user.id } }, input.id);
      return {
        success: true,
        data: true,
        message: "Gym deleted",
      } as ApiResponse<boolean>;
    }),
});
