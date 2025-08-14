// src/server/api/routers/superAdmin/index.ts

import { superAdminGymsRouter } from "./gyms";
import { superAdminUsersRouter } from "./users";
import { superAdminAnalyticsRouter } from "./analytics";
import { router } from "@/server/trpc";

export const superAdminRouter = router({
  gyms: superAdminGymsRouter,
  users: superAdminUsersRouter,
  analytics: superAdminAnalyticsRouter,
});
