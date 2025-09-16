// src/server/api/routers/superAdmin/index.ts

import { superAdminGymsRouter } from "./gyms";
import { superAdminUsersRouter } from "./users";
import { superAdminAnalyticsRouter } from "./analytics";
import { router } from "../../trpc";
import { createPlatfromPlanRouter } from "./plans/createPlan";
import { getPlatformPlansRouter } from "./plans/getPlatformPlans";

export const superAdminRouter = router({
  gyms: superAdminGymsRouter,
  users: superAdminUsersRouter,
  analytics: superAdminAnalyticsRouter,
  platformPlans: createPlatfromPlanRouter,
  getPlatformPlans: getPlatformPlansRouter,
});
