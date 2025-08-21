"use client";

import React, { useMemo } from "react";
import {
  CheckCircle2,
  CreditCard,
  FileDown,
  PauseCircle,
  RefreshCcw,
  HelpCircle,
  FileText,
  MessageSquare,
  ChevronRight,
  ShieldCheck,
  Calendar,
  IndianRupee,
} from "lucide-react";
import clsx from "clsx";

/* ──────────────────── Types aligned with your Prisma schema ──────────────────── */
type SubscriptionStatus = "ACTIVE" | "INACTIVE" | "CANCELLED" | "EXPIRED";

type GymPlan = {
  id: string;
  name: string;
  description?: string | null;
  price: number; // INR
  durationDays: number;
};

type PaymentStatus = "PENDING" | "AUTHORIZED" | "CAPTURED" | "FAILED" | "REFUNDED";

type Payment = {
  id: string;
  amount: number; // INR
  createdAt: string; // ISO
  status: PaymentStatus;
  currency: string; // "INR"
  // You’ll have provider ids etc in real data
};

type GymSubscription = {
  id: string;
  status: SubscriptionStatus;
  startDate: string; // ISO
  nextBillingAt?: string | null; // ISO
  currentPeriodEnd?: string | null; // ISO
  plan: GymPlan;
  payments: Payment[];
};

/* ────────────────────────── INR currency helper ────────────────────────── */
const formatINR = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(
    Math.round(amount * 100) / 100
  );

/* ───────────────────── Dummy data (replace with real) ───────────────────── */
const mock: GymSubscription = {
  id: "sub_123",
  status: "ACTIVE",
  startDate: "2024-01-15T00:00:00.000Z",
  nextBillingAt: "2024-03-15T00:00:00.000Z",
  plan: {
    id: "plan_premium",
    name: "Premium Membership",
    description: "All access plan",
    price: 7999, // ₹7,999.00 per month
    durationDays: 30,
  },
  payments: [
    { id: "pay_feb", amount: 7999, createdAt: "2024-02-15T00:00:00.000Z", status: "CAPTURED", currency: "INR" },
    { id: "pay_jan", amount: 7999, createdAt: "2024-01-15T00:00:00.000Z", status: "CAPTURED", currency: "INR" },
    { id: "pay_dec", amount: 7999, createdAt: "2023-12-15T00:00:00.000Z", status: "CAPTURED", currency: "INR" },
  ],
};

/* ───────────────────────── UI building blocks ───────────────────────── */
function SectionCard({
  children,
  className,
}: React.PropsWithChildren<{ className?: string }>) {
  return (
    <div
      className={clsx(
        "rounded-xl border border-zinc-200/60 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900",
        className
      )}
    >
      {children}
    </div>
  );
}

function SoftButton({
  icon: Icon,
  label,
  tone = "zinc",
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  tone?: "rose" | "sky" | "emerald" | "amber" | "zinc";
  onClick?: () => void;
}) {
  const tones = {
    rose: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
    sky: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300",
    emerald:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    amber:
      "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300",
    zinc: "bg-zinc-100 text-zinc-800 dark:bg-zinc-700/30 dark:text-zinc-200",
  } as const;
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "w-full items-center justify-between rounded-lg px-4 py-3 text-sm font-medium transition hover:opacity-90 flex gap-3",
        tones[tone]
      )}
    >
      <span className="inline-flex items-center gap-2">
        <Icon className="h-4 w-4" />
        {label}
      </span>
      <ChevronRight className="h-4 w-4 opacity-60" />
    </button>
  );
}

/* ─────────────────────── Main Page Component ─────────────────────── */
export default function MembershipDetailsPage() {
  const sub = mock; // swap with fetched data

  const headerDates = useMemo(() => {
    const activeSince = new Date(sub.startDate);
    const next =
      sub.nextBillingAt ? new Date(sub.nextBillingAt) : undefined;
    const fmt = (d: Date) =>
      d.toLocaleDateString(undefined, { year: "numeric", month: "numeric", day: "numeric" });
    return {
      activeSince: fmt(activeSince),
      nextBilling: next ? fmt(next) : "—",
    };
  }, [sub]);

  return (
    <div className="min-h-screen bg-zinc-50 p-6 dark:bg-zinc-950">
      {/* Page Title */}
      <div className="mx-auto mb-4 max-w-6xl">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
          Membership Details
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          View your membership status, billing information, and benefits
        </p>
      </div>

      <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
        {/* Left (2 cols) */}
        <div className="md:col-span-2 space-y-6">
          {/* Current Plan card */}
          <SectionCard>
            <div className="grid gap-6 p-6 sm:grid-cols-5">
              {/* Red banner like screenshot */}
              <div className="sm:col-span-5 rounded-xl bg-rose-600 px-5 py-5 text-rose-50 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {sub.plan.name}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                      <span className="inline-flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4" />
                        <span className="font-medium">Status:</span>{" "}
                        <span className="font-semibold">Active</span>
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span className="font-medium">Next billing:</span>{" "}
                        <span className="font-semibold">
                          {headerDates.nextBilling}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-3xl font-extrabold tracking-tight leading-none">
                      {formatINR(sub.plan.price)}
                    </div>
                    <div className="mt-1 text-xs opacity-90">per month</div>
                  </div>
                </div>
              </div>

              {/* Plan Features */}
              <div className="sm:col-span-5">
                <h3 className="px-1 text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Your Plan Features
                </h3>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    "Unlimited gym access",
                    "All group classes included",
                    "2 guest passes per month",
                    "Personal training discount",
                    "Nutrition consultation",
                    "Premium locker access",
                  ].map((f) => (
                    <div key={f} className="flex items-start gap-2 px-1">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" />
                      <span className="text-sm text-zinc-700 dark:text-zinc-300">
                        {f}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Billing History */}
          <SectionCard>
            <div className="border-b border-zinc-200/70 px-6 py-4 dark:border-zinc-800">
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Billing History
              </h3>
            </div>
            <ul className="divide-y divide-zinc-200/70 dark:divide-zinc-800">
              {sub.payments.map((p) => {
                const date = new Date(p.createdAt).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                });
                const paid = p.status === "CAPTURED";
                return (
                  <li key={p.id} className="flex items-center justify-between px-6 py-4">
                    <div>
                      <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {date}
                      </div>
                      <div className="text-xs text-zinc-500">
                        Monthly subscription
                      </div>
                    </div>
                    <div className="flex items-center gap-8">
                      <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatINR(p.amount)}
                      </div>
                      <div
                        className={clsx(
                          "rounded-full px-3 py-1 text-xs font-medium",
                          paid
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                            : "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300"
                        )}
                      >
                        {paid ? "Paid" : "Pending"}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </SectionCard>
        </div>

        {/* Right column (Quick actions + Help) */}
        <div className="space-y-6">
          <SectionCard>
            <div className="border-b border-zinc-200/70 px-6 py-4 dark:border-zinc-800">
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Quick Actions
              </h3>
            </div>
            <div className="space-y-3 p-6">
              <SoftButton icon={RefreshCcw} label="Upgrade Plan" tone="rose" onClick={() => {}} />
              <SoftButton icon={CreditCard} label="Update Payment" tone="sky" onClick={() => {}} />
              <SoftButton icon={FileDown} label="Download Invoice" tone="emerald" onClick={() => {}} />
              <SoftButton icon={PauseCircle} label="Freeze Membership" tone="amber" onClick={() => {}} />
            </div>
          </SectionCard>

          <SectionCard>
            <div className="border-b border-zinc-200/70 px-6 py-4 dark:border-zinc-800">
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Need Help?
              </h3>
            </div>
            <div className="space-y-3 p-6">
              <SoftButton icon={MessageSquare} label="Contact Support" onClick={() => {}} />
              <SoftButton icon={HelpCircle} label="FAQ" onClick={() => {}} />
              <SoftButton icon={FileText} label="Terms & Conditions" onClick={() => {}} />
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
