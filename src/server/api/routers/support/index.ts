import { createTRPCRouter } from "@/server/api/trpc";
import { ticketsRouter } from "./tickets";
import { messagesRouter } from "./messages";
import { participantsRouter } from "./participants";
import { superAdminRouter as supportSuperAdminRouter } from "./superAdmin";

/**
 * Support system router that combines all support-related functionality
 */
export const supportRouter = createTRPCRouter({
  tickets: ticketsRouter,
  messages: messagesRouter,
  participants: participantsRouter,
  superAdmin: supportSuperAdminRouter,
});

export type SupportRouter = typeof supportRouter;