// app/admin/[id]/management/plans/page.tsx
"use client";

import Loader from "@/components/ui/Loader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { FeatureGate } from "@/components/common/FeatureGate";
import { api } from "@/trpc";
import { GymPlan } from "@/types/types";
import {
    CheckCircle2,
    Clock3,
    FilePlus,
    IndianRupee,
    PlusCircle,
    ScrollText,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { PermissionLevel } from "@prisma/client";

function inr(n: number) {
  return `₹${Number.isFinite(n) ? n.toFixed(0) : "—"}`;
}
function perDay(price?: number, days?: number) {
  if (!price || !days) return undefined;
  const v = price / days;
  return `₹${v % 1 === 0 ? v.toFixed(0) : v.toFixed(2)}/day`;
}
function getPointers(plan: GymPlan): string[] {
  // Use the benefits field
  const benefits = (plan as any).benefits as string[] | undefined;
  if (Array.isArray(benefits) && benefits.length) return benefits.filter(Boolean);
  
  // Fallback: parse description text
  const txt = (plan as any).description as string | undefined;
  if (!txt) return [];
  return txt
    .split(/\n|•|;|-\s/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function PlansPage() {
  const params = useParams() as { gymId?: string | string[] };
  const id =
    typeof params.gymId === "string"
      ? params.gymId
      : Array.isArray(params.gymId)
      ? params.gymId[0]
      : "";
  const router = useRouter();

  const {
    data: plansData,
    isLoading,
    error,
  } = api.gym.plans.getAll.useQuery(id || "", {
    enabled: !!id,
  });
  const goCreate = () => router.push(`/${id}/admin/management/plans/add`);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader />
      </div>
    );
  }
  if (error) {
    return (
      <div className="text-red-400 bg-red-500/10 border border-red-500/20 rounded-md p-4 font-medium">
        Something went wrong: {error.message}
      </div>
    );
  }

  const plans = plansData?.plans ?? [];

  return (
    <FeatureGate 
      featureCode="CORE_PLAN_MANAGEMENT" 
      minimumLevel={PermissionLevel.FULL}
      fallback={
        <div className="min-h-screen bg-gray-950 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white mb-4">Plan Management</h1>
            <p className="text-gray-400">This feature is not available in your current plan.</p>
            <button className="mt-4 px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                    onClick={() => window.location.href = '/subscription?action=upgrade'}>
              Upgrade Plan
            </button>
          </div>
        </div>
      }
    >
      <div className="max-w-7xl mx-auto space-y-6 p-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-100">Membership Plans</h1>
        <Button onClick={goCreate} className="bg-red-600 hover:bg-red-500">
          <PlusCircle className="w-4 h-4 mr-2" /> New Plan
        </Button>
      </div>

      {/* Plans List */}
      {plans.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan: GymPlan) => {
            const pts = getPointers(plan);
            const perDayVal = perDay(
              plan.price as any,
              plan.durationDays as any
            );

            return (
              <Card
                key={plan.id}
                onClick={() =>
                  router.push(`/${id}/admin/management/plans/${plan.id}`)
                }
                className="
                  group cursor-pointer overflow-hidden border-none shadow-md bg-white text-black
                  transition hover:shadow-xl hover:-translate-y-0.5
                  rounded-2xl p-0
                "
              >
                {/* Decorative header strip */}
                <div className="h-14 w-full bg-background text-white">
                  <div className="flex h-full items-center justify-between px-4">
                    <div className="flex items-center gap-2">
                      <ScrollText className="h-5 w-5 text-white/90" />
                      <h3 className="font-semibold tracking-wide">
                        {plan.name}
                      </h3>
                    </div>

                    {/* Floating price pill */}
                    <div
                      className="
                        pointer-events-none
                        rounded-full bg-white text-slate-900 shadow
                        px-3 py-1 text-sm font-semibold transition
                      "
                    >
                      {inr(plan.price)}
                    </div>
                  </div>
                </div>

                <CardContent className="p-5 space-y-4">
                  {/* Quick chips row */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-slate-100 text-slate-800 hover:bg-slate-100">
                      <Clock3 className="h-3.5 w-3.5 mr-1" />
                      {plan.durationDays} days
                    </Badge>
                    {perDayVal && (
                      <Badge
                        variant="secondary"
                        className="bg-slate-50 text-slate-700 border-slate-200"
                      >
                        <IndianRupee className="h-3.5 w-3.5 mr-1" />
                        {perDayVal}
                      </Badge>
                    )}
                    <Badge
                      variant="outline"
                      className="border-slate-300 text-slate-700"
                    >
                      {pts.length} pointers
                    </Badge>
                  </div>

                  <Separator className="bg-slate-200" />

                  {/* Pointers preview */}
                  <div className="space-y-2">
                    {pts.length ? (
                      <ul className="space-y-1">
                        {pts.slice(0, 3).map((p, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                            <span className="text-sm text-slate-700">{p}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-500">
                        No description added.
                      </p>
                    )}
                    {pts.length > 3 && (
                      <p className="text-xs text-slate-500">
                        +{pts.length - 3} more
                      </p>
                    )}
                  </div>

                  {/* Footer CTA row */}
                  <div className="pt-2 flex items-center justify-between">
                    <div className="text-xs text-slate-500">
                      Click to view details & edit
                    </div>
                    <Button
                      size="sm"
                      className="
                        bg-red-600 hover:bg-red-500 text-white
                        shadow-sm
                      "
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/${id}/admin/management/plans/${plan.id}`);
                      }}
                    >
                      Open
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="border border-dashed border-white/20 bg-slate-900">
          <CardContent className="py-12 text-center space-y-4">
            <p className="text-slate-300">
              No plans yet. Create your first one!
            </p>
            <Button
              onClick={goCreate}
              className="mx-auto bg-red-600 hover:bg-red-500"
            >
              <FilePlus className="w-4 h-4 mr-2" /> Create Your First Plan
            </Button>
          </CardContent>
        </Card>
      )}
      </div>
    </FeatureGate>
  );
}
