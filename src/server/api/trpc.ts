/**
 * Re-exports for tRPC router and procedures
 * This file provides the expected imports for the API routers
 */

export {
  adminProcedure, authProcedure, gymAdminProcedureSecure, gymMemberProcedure,
  // Gym-specific secure procedures
  gymMemberProcedureSecure, gymProcedure, gymStaffProcedureSecure, memberProcedure, protectedProcedure,
  publicProcedure, router, safeProcedure, secureAdminProcedure,
  // Enhanced secure procedures
  secureMemberProcedure, secureSuperAdminProcedure, staffProcedure, superAdminProcedure
} from "../trpc";

export { createFeatureGuard, featureGuards, featureProtectedProcedure } from "../trpc";
export type { Context } from "../trpc";

