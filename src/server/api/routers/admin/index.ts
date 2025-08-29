// src/server/api/routers/admin/index.ts

import { createTRPCRouter, publicProcedure } from "../../trpc";
import { cleanupMaintenanceRouter } from "./cleanupMaintenance";
import { inviteExpirationRouter } from "./inviteExpiration";
import { monitoringRouter } from "./monitoring";

export const adminRouter = createTRPCRouter({
  // Test procedure to verify admin router is working
  test: publicProcedure.query(() => {
    return { success: true, message: "Admin router is working" };
  }),
  cleanupMaintenance: cleanupMaintenanceRouter,
  inviteExpiration: inviteExpirationRouter,
  monitoring: monitoringRouter,
});