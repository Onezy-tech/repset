import { generateMetadata as genMeta } from "@/lib/seo";
import { Metadata } from "next";
import { PricingPage } from "../../../components/pricing";

export const metadata: Metadata = genMeta({
  title: "Pricing Plans - Affordable Gym Management Software",
  description: "Choose the perfect plan for your gym. Flexible pricing for gyms of all sizes. Start with a free trial. No credit card required. Cancel anytime.",
  keywords: [
    "gym software pricing",
    "gym management cost",
    "fitness software plans",
    "gym software subscription",
    "affordable gym management",
    "gym software free trial",
    "fitness center pricing",
    "gym management packages",
  ],
  url: "/pricing",
  canonical: "/pricing",
});

export default function PricingPageRoute() {
  return <PricingPage />;
}
