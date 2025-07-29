// app/admin/[id]/management/plans/page.tsx
"use client";

import React from "react";
import { PlusCircle, FilePlus } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/trpc";
import Loader from "@/components/ui/Loader";
import { GymPlan } from "@/types/types";

export default function PlansPage() {
  const params = useParams();
  const id =
    typeof params.id === "string"
      ? params.id
      : Array.isArray(params.id)
      ? params.id[0]
      : "";
  const router = useRouter();

  const {
    data: plansData,
    isLoading,
    error,
  } = api.gym.getPlans.getAll.useQuery(id);

  const goCreate = () => router.push(`/admin/${id}/management/plans/add`);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader />
      </div>
    );
  }
  if (error) {
    return (
      <div className="text-red-600 p-4">
        Something went wrong: {error.message}
      </div>
    );
  }

  const plans = plansData?.plans ?? [];

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 font-inter">
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-lg font-bold text-gray-900">Membership Plans</h1>
        <button
          onClick={goCreate}
          className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
        >
          <PlusCircle className="w-4 h-4 mr-2" /> New Plan
        </button>
      </div>

      {/* Plans List */}
      {plans.length > 0 ? (
        <ul className="space-y-3">
          {plans.map((plan: GymPlan) => (
            <li
              key={plan.id}
              className="p-4 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition cursor-pointer"
              onClick={() =>
                router.push(`/admin/${id}/management/plans/${plan.id}`)
              }
            >
              <div className="flex justify-between">
                <span className="font-medium">{plan.name}</span>
                <span>₹{plan.price.toFixed(0)}</span>
              </div>
              <div className="text-sm">{plan.durationDays} days</div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
          <p className="mb-4 text-gray-600">
            No plans yet. Create your first one!
          </p>
          <button
            onClick={goCreate}
            className="flex items-center justify-center w-1/3 mx-auto px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
          >
            <FilePlus className="w-4 h-4 mr-2" /> Create Your First Plan
          </button>
        </div>
      )}
    </div>
  );
}
