import { router } from "@/server/api/trpc";
import { simpleTicketsRouter } from "./tickets";
import { simpleMessagesRouter } from "./messages";

// =============================================================================
// SIMPLE SUPPORT API ROUTER
// =============================================================================
// Combines all simple support functionality:
// - tickets: Basic ticket CRUD operations
// - messages: Simple chat messaging within tickets

export const simpleSupportRouter = router({
  tickets: simpleTicketsRouter,
  messages: simpleMessagesRouter,
});
