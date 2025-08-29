import { createTRPCRouter } from "../../trpc";
import { subscriptionRouter } from "./subscription";
import { planRouter } from "./plan";
import { gymLimitRouter } from "./gymLimit";

export const platformRouter = createTRPCRouter({
  subscription: subscriptionRouter,
  plan: planRouter,
  gymLimit: gymLimitRouter,
});