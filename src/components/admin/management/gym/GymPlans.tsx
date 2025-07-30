// src/app/gym/GymPlans.tsx
"use client";
import React from "react";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { GymPlan } from "@/types/types";

export const GymPlans: React.FC<{
  plans: GymPlan[];
}> = ({ plans }) => {
  return (
    <Card className="rounded-xl shadow-lg bg-white">
      <CardHeader>
        <h3 className="text-lg font-semibold text-gray-900">
          Membership Plans
        </h3>
        {plans.length > 0 ? (
          <>
            {plans.map((p) => (
              <div
                key={p.id}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
              >
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-semibold text-gray-900">{p.name}</h4>
                  <span className="text-red-600 font-bold text-lg">
                    ${p.price.toFixed(2)}
                  </span>
                </div>
                <p className="text-gray-600 text-sm">{p.durationDays} days</p>
              </div>
            ))}
          </>
        ) : (
          <>
            <p className="text-gray-500">No plans available.</p>
          </>
        )}
      </CardHeader>
    </Card>
  );
};
