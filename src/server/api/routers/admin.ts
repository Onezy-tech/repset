// src/server/api/routers/admin.ts
import { router, publicProcedure } from "@/server/api/trpc";

export const adminRouter = router({
  // Test procedure to verify admin router is working
  test: publicProcedure.query(() => {
    return { success: true, message: "Admin router is working" };
  }),
});