import { createTRPCRouter } from "./trpc";
import { supportRouter } from "./routers/support";
import { gymRouter } from "./routers/gym";
import { platformRouter } from "./routers/platform";
import { userRouter } from "./routers/user/user";
import { memberProfileRouter } from "./routers/member/memberProfile";
import { superAdminRouter } from "./routers/superAdmin";
import { adminRouter } from "./routers/admin";
import { emailRouter } from "./routers/email";
import { googleRouter } from "./routers/google";

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
  support: supportRouter,
  gym: gymRouter,
  platform: platformRouter,
  user: userRouter,
  memberProfile: memberProfileRouter,
  superAdmin: superAdminRouter,
  admin: adminRouter,
  email: emailRouter,
  google: googleRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;
