import { router } from "../trpc";
import { googleRouter } from "./routers/google";
import { gymRouter } from "./routers/gym";
import { userRouter } from "./routers/user/user";

/**
 * Main API router that combines all sub-routers
 */
export const appRouter = router({
  user: userRouter,
  gym: gymRouter,
  googleMaps: googleRouter,
  // Add more routers as your application grows
});

// Export type definition of API
export type AppRouter = typeof appRouter;
