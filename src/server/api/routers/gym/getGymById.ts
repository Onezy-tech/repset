// src/server/routers/gym/getGymById.ts

import { findGymById } from "@/server/services/gym";
import { createTRPCRouter, publicProcedure, gymProcedure } from "../../trpc";
import { idInput } from "./gymSchema";
import { ApiResponse } from "@/types/types";


export const getByIdRouter = createTRPCRouter({
  // Public endpoint for basic gym info (no security check needed)
  getGymById: publicProcedure
    .input(idInput)
    .query(async ({ ctx, input }) => {
      const gym = await findGymById(ctx, input.id);
      return {
        success: true,
        data: gym,
      } as ApiResponse<typeof gym>;
    }),
  
  // Secure endpoint for accessing approved gym details
  getApprovedGymById: gymProcedure
    .input(idInput)
    .query(async ({ ctx, input }) => {
      // The gymProcedure middleware already verified the gym is approved
      // and added gym info to context
      const gym = await findGymById(ctx, input.id);
      return {
        success: true,
        data: gym,
        gymStatus: ctx.gym, // Include gym status info from middleware
      } as ApiResponse<typeof gym>;
    }),
});
