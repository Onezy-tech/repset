import { router } from "../trpc";
import { googleRouter } from "./routers/google";
import { gymRouter } from "./routers/gym";
import { userRouter } from "./routers/user/user";
import { emailRouter } from "./routers/email";
import { superAdminRouter } from "./routers/superAdmin";
import { memberProfileRouter } from "./routers/member/memberProfile";
import { supportRouter } from "./routers/support";
import { platformRouter } from "./routers/platform";

/**
 * Main API router that combines all sub-routers
 */
export const appRouter = router({
  user: userRouter,
  gym: gymRouter,
  googleMaps: googleRouter,
  email: emailRouter,
  superAdmin: superAdminRouter,
  memberProfile: memberProfileRouter,
  support: supportRouter,
  platform: platformRouter,
  // Add more routers as your application grows
});

// Export type definition of API
export type AppRouter = typeof appRouter;
