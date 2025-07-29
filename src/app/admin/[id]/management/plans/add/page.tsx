// app/admin/[id]/management/plans/add/page.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/trpc";
import { Loader2 } from "lucide-react";

export default function AddPlanPage() {
  const params = useParams();
  const gymId =
    typeof params.id === "string"
      ? params.id
      : Array.isArray(params.id)
      ? params.id[0]
      : "";
  const router = useRouter();

  // form state + validation
  const [name, setName] = useState("");
  const [price, setPrice] = useState<number | "">("");
  const [duration, setDuration] = useState<number | "">("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const { mutate, isLoading } = api.gym.gymPlan.createPlan.useMutation({
    onSuccess: () => router.push(`/admin/${gymId}/management/plans`),
    onError: (err) => alert(err.message),
  });

  const validate = () => {
    const errs: typeof errors = {};
    if (!name.trim()) errs.name = "Required";
    if (price === "" || price < 0) errs.price = "Must be ≥ 0";
    if (duration === "" || duration < 1) errs.duration = "Must be ≥ 1 day";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    mutate({
      gymId,
      name,
      price: Number(price),
      durationDays: Number(duration),
      description: description || undefined,
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 font-inter flex flex-col">
      {/* Form container stretches full width */}
      <div className="bg-white rounded-2xl">
        {/* Top bar */}
        <header className="flex items-center justify-between p-4">
          <Link
            href={`/admin/${gymId}/management/plans`}
            className="text-gray-600 hover:underline"
          >
            ← Back to Plans
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Create New Plan</h1>
          <div /> {/* placeholder for alignment */}
        </header>
        <form
          onSubmit={handleSubmit}
          className="h-full px-6 pb-8 flex flex-col justify-between"
        >
          <div className="space-y-8">
            {/* Plan Name */}
            <div>
              <label htmlFor="name" className="block mb-2 text-gray-700">
                Plan Name
              </label>
              <input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={validate}
                className={`w-full px-4 py-3 border text-black ${
                  errors.name ? "border-red-500" : "border-gray-300"
                } rounded-lg focus:ring-2 focus:ring-red-600`}
                placeholder="Monthly"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name}</p>
              )}
            </div>

            {/* Price & Duration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="price" className="block mb-2 text-gray-700">
                  Price (₹)
                </label>
                <input
                  id="price"
                  type="number"
                  value={price}
                  onChange={(e) =>
                    setPrice(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  onBlur={validate}
                  className={`w-full px-4 py-3 border text-black ${
                    errors.price ? "border-red-500" : "border-gray-300"
                  } rounded-lg focus:ring-2 focus:ring-red-600`}
                  min={0}
                />
                {errors.price && (
                  <p className="mt-1 text-sm text-red-600">{errors.price}</p>
                )}
              </div>
              <div>
                <label htmlFor="duration" className="block mb-2 text-gray-700">
                  Duration (days)
                </label>
                <input
                  id="duration"
                  type="number"
                  value={duration}
                  onChange={(e) =>
                    setDuration(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  onBlur={validate}
                  className={`w-full px-4 py-3 border text-black ${
                    errors.duration ? "border-red-500" : "border-gray-300"
                  } rounded-lg focus:ring-2 focus:ring-red-600`}
                  min={1}
                />
                {errors.duration && (
                  <p className="mt-1 text-sm text-red-600">{errors.duration}</p>
                )}
              </div>
            </div>

            {/* Description */}
            <div>
              <label htmlFor="description" className="block mb-2 text-gray-700">
                Description (optional)
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-3 border text-black border-gray-300 rounded-lg focus:ring-2 focus:ring-red-600"
                rows={6}
                placeholder="Features & benefits"
              />
            </div>
          </div>

          {/* Submit Button aligned bottom */}
          <button
            type="submit"
            disabled={isLoading}
            className="mt-8 w-full inline-flex items-center justify-center px-6 py-4 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              "Create Plan"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
