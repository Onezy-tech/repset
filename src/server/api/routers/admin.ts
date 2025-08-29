// src/server/api/routers/admin.ts
import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";

export const adminRouter = createTRPCRouter({
  // Test procedure to verify admin router is working
  test: publicProcedure.query(() => {
    return { success: true, message: "Admin router is working" };
  }),
});