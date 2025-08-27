/**
 * Re-exports for tRPC router and procedures
 * This file provides the expected imports for the API routers
 */

export { 
  router as createTRPCRouter,
  protectedProcedure,
  publicProcedure,
  authProcedure,
  safeProcedure,
  gymProcedure,
  gymMemberProcedure,
  memberProcedure,
  staffProcedure,
  adminProcedure,
  superAdminProcedure
} from "../trpc";

export type { Context } from "../trpc";