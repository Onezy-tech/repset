import { adminRouter } from "./routers/admin";
import { emailRouter } from "./routers/email";
import { googleRouter } from "./routers/google";
import { gymRouter } from "./routers/gym";
import { memberProfileRouter } from "./routers/member/memberProfile";
import { memberSubscriptionRouter } from "./routers/memberSubscription";
import { platformRouter } from "./routers/platform";
import { simpleSupportRouter } from "./routers/simple-support";
import { superAdminRouter } from "./routers/superAdmin";
import { userRouter } from "./routers/user/user";
import { router } from "./trpc";
/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = router({
  simpleSupport: simpleSupportRouter,
  gym: gymRouter,
  platform: platformRouter,
  user: userRouter,
  memberProfile: memberProfileRouter,
  memberSubscription: memberSubscriptionRouter,
  superAdmin: superAdminRouter,
  admin: adminRouter,
  email: emailRouter,
  google: googleRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;
