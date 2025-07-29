// src/server/routers/gym/getGymById.ts
import { findGymById } from "@/server/services/gymServices";
import { router, publicProcedure } from "../../../trpc";
import { idInput } from "./gymSchema";
import { ApiResponse } from "@/types/types";


export const getByIdRouter = router({
  getGymById: publicProcedure
    .input(idInput)
    .query(async ({ ctx, input }) => {
      const gym = await findGymById(ctx, input.id);
      return {
        success: true,
        data: gym,
      } as ApiResponse<typeof gym>;
    }),
});
