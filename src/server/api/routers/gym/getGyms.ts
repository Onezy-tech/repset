// src/server/routers/gym/getGyms.ts
import { findGyms } from "@/server/services/gym";
import { createTRPCRouter, publicProcedure } from "../../trpc";
import { paginationInput } from "./gymSchema";
import { PaginatedResponse } from "@/types/types";


export const getGymsRouter = createTRPCRouter({
  getGyms: publicProcedure
    .input(paginationInput)
    .query(async ({ ctx, input }) => {
      const { data, total } = await findGyms(ctx, input);
      const totalPages = Math.ceil(total / input.limit);
      return {
        data,
        pagination: {
          page: input.page,
          limit: input.limit,
          total,
          totalPages,
          hasNext: input.page < totalPages,
          hasPrev: input.page > 1,
        },
      } as PaginatedResponse<typeof data>;
    }),
});
