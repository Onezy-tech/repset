// src/server/routers/gym/amenities.ts
import { findAmenities } from "@/server/services/gym";
import { createTRPCRouter, protectedProcedure } from "../../trpc";
import { ApiResponse } from "@/types/types";

export const amenitiesRouter = createTRPCRouter({
  getAmenities: protectedProcedure.query(async ({ ctx, input }) => {
    const list = await findAmenities(ctx);
    return {
      success: true,
      data: list,
    } as ApiResponse<typeof list>;
  }),
});
