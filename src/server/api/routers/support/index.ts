import { createTRPCRouter } from "@/server/api/trpc";
import { ticketsRouter } from "./tickets";
import { messagesRouter } from "./messages";
import { superAdminRouter } from "./superAdmin";

/**
 * Support system router that combines all support-related functionality
 */
export const supportRouter = createTRPCRouter({
  tickets: ticketsRouter,
  messages: messagesRouter,
  superAdmin: superAdminRouter,
});

export type SupportRouter = typeof supportRouter;