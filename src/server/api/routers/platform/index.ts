import { router } from "../../trpc";
import { gymLimitRouter } from "./gymLimit";
import { invoiceRouter } from "./invoice";
import { planRouter } from "./plan";
import { subscriptionRouter } from "./subscription";

export const platformRouter = router({
  subscription: subscriptionRouter,
  plan: planRouter,
  gymLimit: gymLimitRouter,
  invoice: invoiceRouter,
});