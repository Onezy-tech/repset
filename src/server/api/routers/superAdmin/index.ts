// src/server/api/routers/superAdmin/index.ts

import { superAdminGymsRouter } from "./gyms";
import { superAdminUsersRouter } from "./users";
import { superAdminAnalyticsRouter } from "./analytics";
import { createTRPCRouter } from "../../trpc";

export const superAdminRouter = createTRPCRouter({
  gyms: superAdminGymsRouter,
  users: superAdminUsersRouter,
  analytics: superAdminAnalyticsRouter,
});
