"use client";
import React from "react";

export const GymPlans: React.FC<{
  plans: { id: string; name: string; price: number; durationDays: number }[];
}> = ({ plans }) => {
  const fmt = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-gray-900">Membership Plans</h3>
        <button className="text-red-600 hover:text-red-700">Manage</button>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {plans.map((p) => (
          <div
            key={p.id}
            className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex justify-between mb-2">
              <h4 className="font-semibold text-gray-900">{p.name}</h4>
              <span className="text-red-600 font-bold">{fmt(p.price)}</span>
            </div>
            <p className="text-gray-600 text-sm">{p.durationDays} days</p>
          </div>
        ))}
      </div>
    </div>
  );
};
