// src/server/api/routers/superAdmin/index.ts

import { router } from "../../trpc";
import { superAdminAnalyticsRouter } from "./analytics";
import { featureManagementRouter } from "./features/featureManagement";
import { superAdminGymsRouter } from "./gyms";
import { createPlatfromPlanRouter } from "./plans/createPlan";
import { getPlatformPlansRouter } from "./plans/getPlatformPlans";
import { getRecentSubscriptionsRouter } from "./plans/getRecentSubscriptions";
import { planManagementRouter } from "./plans/planManagement";
import { superAdminSubscriptionsRouter } from "./subscriptions";
import { superAdminUsersRouter } from "./users";

export const superAdminRouter = router({
  gyms: superAdminGymsRouter,
  users: superAdminUsersRouter,
  analytics: superAdminAnalyticsRouter,
  subscriptions: superAdminSubscriptionsRouter,
  platformPlans: createPlatfromPlanRouter,
  getPlatformPlans: getPlatformPlansRouter,
  recentSubscriptions: getRecentSubscriptionsRouter,
  planManagement: planManagementRouter,
  features: featureManagementRouter,
});
