"use client";

import { useState } from "react";
import { Check } from "lucide-react";

const tiers = [
  {
    id: "starter",
    name: "Starter",
    price: { monthly: "$49", annually: "$469" },
    description:
      "Perfect for new and growing gyms to manage their member base efficiently.",
    features: [
      "Up to 200 members",
      "Basic class scheduling",
      "Staff management tools",
      "Standard analytics dashboard",
      "Email support",
    ],
    featured: false,
  },
  {
    id: "professional",
    name: "Professional",
    price: { monthly: "$99", annually: "$949" },
    description:
      "The complete solution for established gyms to scale and automate operations.",
    features: [
      "Up to 1000 members",
      "Advanced class & PT scheduling",
      "Integrated payment processing",
      "Automated billing & invoicing",
      "In-depth revenue analytics",
      "24/7 priority support",
    ],
    featured: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: { monthly: "Custom", annually: "Custom" },
    description:
      "Tailored solutions for large franchises and multi-location fitness centers.",
    features: [
      "Unlimited members",
      "Custom API integrations",
      "Dedicated account manager",
      "Branded mobile app",
      "Advanced security features",
      "Bespoke reporting tools",
    ],
    featured: false,
  },
];

export default function Pricing() {
  const [frequency, setFrequency] = useState<"monthly" | "annually">("monthly");

  return (
    <form className="group/tiers bg-background py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="font-display text-base/7 font-semibold text-primary">
            Pricing
          </h2>
          <p className="font-display mt-2 text-5xl font-semibold tracking-tight text-balance text-foreground sm:text-6xl">
            The Right Plan for Your Gym
          </p>
        </div>
        <p className="mx-auto mt-6 max-w-2xl text-center text-lg/8 font-medium text-pretty text-foreground/80">
          Simple, transparent pricing for gyms of all sizes. Get 2 months free
          with annual billing.
        </p>
        <div className="mt-16 flex justify-center">
          <fieldset aria-label="Payment frequency">
            <div className="grid grid-cols-2 gap-x-1 rounded-full p-1 text-center text-xs/5 font-semibold ring-1 ring-inset ring-border">
              <label
                className={`group relative rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
                  frequency === "monthly" ? "bg-primary" : ""
                }`}
              >
                <input
                  value="monthly"
                  checked={frequency === "monthly"}
                  onChange={() => setFrequency("monthly")}
                  name="frequency"
                  type="radio"
                  className="absolute inset-0 appearance-none rounded-full"
                />
                <span
                  className={`text-foreground/80 ${
                    frequency === "monthly" ? "text-primary-foreground" : ""
                  }`}
                >
                  Monthly
                </span>
              </label>
              <label
                className={`group relative rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
                  frequency === "annually" ? "bg-primary" : ""
                }`}
              >
                <input
                  value="annually"
                  checked={frequency === "annually"}
                  onChange={() => setFrequency("annually")}
                  name="frequency"
                  type="radio"
                  className="absolute inset-0 appearance-none rounded-full"
                />
                <span
                  className={`text-foreground/80 ${
                    frequency === "annually" ? "text-primary-foreground" : ""
                  }`}
                >
                  Annually
                </span>
              </label>
            </div>
          </fieldset>
        </div>
        <div className="isolate mx-auto mt-10 grid max-w-md grid-cols-1 gap-8 lg:mx-0 lg:max-w-none lg:grid-cols-3">
          {tiers.map((tier) => {
            const isCustom =
              frequency === "monthly"
                ? tier.price.monthly === "Custom"
                : tier.price.annually === "Custom";
            const price =
              frequency === "monthly"
                ? tier.price.monthly
                : tier.price.annually;
            const priceSuffix = isCustom
              ? ""
              : frequency === "monthly"
              ? "/month"
              : "/year";
            const ctaText =
              tier.id === "enterprise" ? "Contact Sales" : "Get Started";

            return (
              <div
                key={tier.id}
                data-featured={tier.featured ? "true" : undefined}
                className="group/tier rounded-3xl p-8 transition-all duration-300 ease-in-out hover:scale-[1.02] hover:shadow-primary/20 bg-card ring-1 ring-border data-featured:ring-2 data-featured:ring-primary data-featured:shadow-lg data-featured:shadow-primary/20 xl:p-10"
              >
                <div className="flex items-center justify-between gap-x-4">
                  <h3
                    id={`tier-${tier.id}`}
                    className="text-lg/8 font-bold text-card-foreground group-data-featured/tier:text-primary"
                  >
                    {tier.name}
                  </h3>
                  <p className="rounded-full bg-primary/10 px-2.5 py-1 text-xs/5 font-semibold text-primary group-not-data-featured/tier:hidden">
                    Recommended
                  </p>
                </div>
                <p className="mt-4 text-sm/6 text-card-foreground/80">
                  {tier.description}
                </p>
                <p className="mt-6 flex items-baseline gap-x-1">
                  <span className="text-4xl font-semibold tracking-tight text-card-foreground">
                    {price}
                  </span>
                  {priceSuffix && (
                    <span className="text-sm/6 font-semibold text-card-foreground/80">
                      {priceSuffix}
                    </span>
                  )}
                </p>
                <button
                  value={tier.id}
                  name="tier"
                  type="submit"
                  aria-describedby={`tier-${tier.id}`}
                  className="mt-6 block w-full rounded-md px-3 py-2 text-center text-sm/6 font-semibold transition-all duration-200 hover:scale-105 text-primary ring-1 ring-inset ring-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary group-data-featured/tier:bg-primary group-data-featured/tier:text-primary-foreground group-data-featured/tier:hover:bg-primary/90"
                >
                  {ctaText}
                </button>
                <ul
                  role="list"
                  className="mt-8 space-y-3 text-sm/6 text-card-foreground/80 xl:mt-10"
                >
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex gap-x-3">
                      <Check
                        aria-hidden="true"
                        className="h-6 w-5 flex-none text-primary"
                      />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </form>
  );
}
