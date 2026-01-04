import { router } from "../trpc";
import { adminRouter } from "./routers/admin";
import { biometricAttendanceRouter } from "./routers/biometricAttendance";
import { authDebugRouter } from "./routers/debug/authDebug";
import { edgeCaseRecoveryRouter } from "./routers/edgeCaseRecovery";
import { emailRouter } from "./routers/email";
import { googleRouter } from "./routers/google";
import { gymRouter } from "./routers/gym";
import { memberProfileRouter } from "./routers/member/memberProfile";
import { migrationRouter } from "./routers/migration";
import { subscriptionGymMonitoringRouter } from "./routers/monitoring/subscriptionGymMonitoring";
import { openaiRouter } from "./routers/openai";


import { platformRouter } from "./routers/platform";
import { qrAttendanceRouter } from "./routers/qrAttendance";
import { simpleSupportRouter } from "./routers/simple-support";
import { superAdminRouter } from "./routers/superAdmin";
import { userRouter } from "./routers/user/user";
import { workoutRouter } from "./routers/workout";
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
  superAdmin: superAdminRouter,
  admin: adminRouter,
  email: emailRouter,
  google: googleRouter,
  openai: openaiRouter,
  workout: workoutRouter,
  migration: migrationRouter,
  subscriptionGymMonitoring: subscriptionGymMonitoringRouter,
  edgeCaseRecovery: edgeCaseRecoveryRouter,
  authDebug: authDebugRouter,
  qrAttendance: qrAttendanceRouter,
  biometricAttendance: biometricAttendanceRouter,



});

// export type definition of API
export type AppRouter = typeof appRouter;
