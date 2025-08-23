// app/admin/[id]/management/plans/page.tsx
"use client";

import React from "react";
import { PlusCircle, FilePlus } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/trpc";
import Loader from "@/components/ui/Loader";
import { GymPlan } from "@/types/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function PlansPage() {
  const params = useParams();
  const id = params.gymId;
  const router = useRouter();

  const {
    data: plansData,
    isLoading,
    error,
  } = api.gym.getPlans.getAll.useQuery(id as string);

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
      <div className="text-destructive p-4 font-medium">
        Something went wrong: {error.message}
      </div>
    );
  }

  const plans = plansData?.plans ?? [];

  return (
    <div className="max-w-7xl mx-auto font-inter space-y-6 p-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-black">Membership Plans</h1>
        <Button onClick={goCreate} className="bg-red-600 hover:bg-red-700">
          <PlusCircle className="w-4 h-4 mr-2" /> New Plan
        </Button>
      </div>

      {/* Plans List */}
      {plans.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {plans.map((plan: GymPlan) => (
            <Card
              key={plan.id}
              className="shadow-lg hover:shadow-xl transition cursor-pointer bg-white"
              onClick={() =>
                router.push(`/${id}/admin/management/plans/${plan.id}`)
              }
            >
              <CardContent className="p-5 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold text-black truncate">
                    {plan.name}
                  </span>
                  <span className="text-base font-medium text-black">
                    ₹{plan.price.toFixed(0)}
                  </span>
                </div>
                <div className="text-sm text-black">
                  Duration: {plan.durationDays} days
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed border-2 border-gray-300 shadow-none">
          <CardContent className="py-12 text-center space-y-4">
            <p className="text-gray-700">
              No plans yet. Create your first one!
            </p>
            <Button
              onClick={goCreate}
              className="mx-auto bg-red-600 hover:bg-red-700"
            >
              <FilePlus className="w-4 h-4 mr-2" /> Create Your First Plan
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
