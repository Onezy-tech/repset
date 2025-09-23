import { router } from "../../trpc";
import { enhancedPaymentRouter } from "./enhancedPayment";
import { gymLimitRouter } from "./gymLimit";
import { invoiceRouter } from "./invoice";
import { paymentHistoryRouter } from "./paymentHistory";
import { paymentMethodRouter } from "./paymentMethod";
import { planRouter } from "./plan";
import { subscriptionRouter } from "./subscription";
import { trialBillingRouter } from "./trialBilling";

export const platformRouter = router({
  subscription: subscriptionRouter,
  plan: planRouter,
  gymLimit: gymLimitRouter,
  invoice: invoiceRouter,
  paymentMethod: paymentMethodRouter,
  paymentHistory: paymentHistoryRouter,
  enhancedPayment: enhancedPaymentRouter,
  trialBilling: trialBillingRouter,
});
