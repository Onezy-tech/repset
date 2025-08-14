// src/server/routers/gym/createGym.ts
import { createGym } from "@/server/services/gym";
import { router, protectedProcedure } from "../../../trpc-enhanced";
import { createGymInput } from "./gymSchema";
import { ApiResponse } from "@/types/types";
import { AuthenticationError, withServerErrorHandling } from "@/lib/errors";

export const createGymRouter = router({
  createGym: protectedProcedure
    .input(createGymInput)
    .mutation(async ({ ctx, input }) => {
      return await withServerErrorHandling(async () => {
        console.log("Creating gym with input:", input);
        console.log("User context:", ctx.user);
        
        if (!ctx.user) {
          throw new AuthenticationError("User not authenticated", {
            requestId: ctx.requestId,
            context: { operation: "createGym" }
          });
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
      }, {
        requestId: ctx.requestId,
        userId: ctx.user?.id,
        path: "gym.create.createGym",
      });
    }),
});
