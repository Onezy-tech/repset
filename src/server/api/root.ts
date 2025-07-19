import { router } from "../trpc";
import { gymRouter } from "./routers/gym";
import { userRouter } from "./routers/user";


/**
 * Main API router that combines all sub-routers
 */
export const appRouter = router({
  user: userRouter,
  gym: gymRouter,
  // Add more routers as your application grows
});

// Export type definition of API
export type AppRouter = typeof appRouter;
