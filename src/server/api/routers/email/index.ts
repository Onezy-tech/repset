// src/server/api/routers/email/index.ts
import { router } from "../../../trpc";
import { contactRouter } from "./contact";
import { invitationsRouter } from "./invitations";
import { adminEmailRouter } from "./admin";

/**
 * Email router that combines all email-related sub-routers
 */
export const emailRouter = router({
  contact: contactRouter,
  invitations: invitationsRouter,
  admin: adminEmailRouter,
});

export type EmailRouter = typeof emailRouter;
