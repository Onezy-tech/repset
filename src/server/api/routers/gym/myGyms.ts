// src/server/routers/gym/myGyms.ts

import { findMyGyms } from "@/server/services/gym";
import { createTRPCRouter, protectedProcedure } from "../../trpc";
import { ApiResponse } from "@/types/types";

export const myGymsRouter = createTRPCRouter({
  getMyGyms: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user || !ctx.user.id) {
      throw new Error("User not authenticated");
    }
    const gyms = await findMyGyms({ prisma: ctx.prisma, user: { id: ctx.user.id } });
    return {
      success: true,
      data: gyms,
    } as ApiResponse<typeof gyms>;
  }),
});
