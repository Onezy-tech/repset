// src/server/api/routers/email/index.ts
import { createTRPCRouter, publicProcedure } from "../../trpc";
import { contactRouter } from "./contact";
import { invitationsRouter } from "./invitations";
import { adminEmailRouter } from "./admin";

/**
 * Email router that combines all email-related sub-routers
 */
export const emailRouter = createTRPCRouter({
  // Test procedure to verify email router is working
  test: publicProcedure.query(() => {
    return { success: true, message: "Email router is working" };
  }),
  contact: contactRouter,
  invitations: invitationsRouter,
  admin: adminEmailRouter,
});

export type EmailRouter = typeof emailRouter;
