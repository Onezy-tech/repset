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
  gymMemberProcedure
} from "../trpc";

export type { Context } from "../trpc";