// app/admin/[id]/management/plans/[planId]/page.tsx
"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/trpc";
import {
  Loader2,
  ArrowLeft,
  Edit2,
  Trash2,
  Check,
  X,
  DollarSign,
  Calendar,
  Info,
  Clock,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function PlanDetailsPage() {
  const { id: gymId, planId } = useParams() as { id: string; planId: string };
  const router = useRouter();

  // tRPC context for cache invalidation
  const utils = api.useContext();

  // fetch the plan
  const { data, isLoading, error } = api.gym.getPlans.getById.useQuery({
    id: planId,
  });

  // update mutation
  const updatePlan = api.gym.gymPlan.updatePlan.useMutation({
    onSuccess: async () => {
      await utils.gym.getPlans.getById.invalidate({ id: planId });
      toast.success("Plan updated successfully");
      router.push(`/admin/${gymId}/management/plans`);
      setIsEditing(false);
    },
    onError: (err) => {
      toast.error(`Update failed: ${err.message}`);
    },
  });

  // delete mutation
  const deletePlan = api.gym.gymPlan.deletePlan.useMutation({
    onSuccess: () => {
      toast.success("Plan deleted successfully");
      router.push(`/admin/${gymId}/management/plans`);
    },
    onError: (err) => {
      toast.error(`Delete failed: ${err.message}`);
    },
  });

  // edit mode + form state
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    name: "",
    price: 0,
    durationDays: 0,
    description: "",
  });

  useEffect(() => {
    if (data?.plan) {
      const { name, price, durationDays, description } = data.plan;
      setForm({ name, price, durationDays, description: description ?? "" });
    }
  }, [data]);

  if (isLoading) return <LoaderOverlay />;
  if (error || !data?.plan) return <ErrorOverlay msg={error?.message} />;

  const { plan } = data;
  const created = new Date(plan.createdAt).toLocaleString();
  const updated = new Date(plan.updatedAt).toLocaleString();

  // save handler
  const onSave = () => {
    updatePlan.mutate({
      id: plan.id,
      gymId,
      name: form.name,
      price: form.price,
      durationDays: form.durationDays,
      description: form.description || undefined,
    });
  };

  // delete handler
  const onDelete = () => {
    toast(
      <div>
        <div className="font-semibold text-red-600 mb-1">Confirm Deletion</div>
        <div className="mb-2">This action cannot be undone.</div>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => deletePlan.mutate({ id: plan.id })}
        >
          Delete
        </Button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 font-inter">
      <div className="bg-white rounded-2xl shadow-lg mx-auto">
        {/* HEADER */}
        <div className="py-6 px-4 flex items-center justify-between">
          <Link
            href={`/admin/${gymId}/management/plans`}
            className="flex items-center text-gray-600 hover:text-gray-800"
          >
            <ArrowLeft className="w-5 h-5 mr-1" />
            Back
          </Link>

          {isEditing ? (
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="text-xl font-semibold text-gray-900 flex-1 mx-4"
            />
          ) : (
            <h1 className="text-xl font-semibold text-gray-900 flex-1 text-center">
              {plan.name}
            </h1>
          )}

          <div className="flex space-x-2">
            {isEditing ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditing(false)}
                >
                  <X className="w-4 h-4 mr-1" /> Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={onSave}
                  disabled={updatePlan.isLoading}
                >
                  <Check className="w-4 h-4 mr-1" /> Save
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" onClick={() => setIsEditing(true)}>
                  <Edit2 className="w-4 h-4 mr-1" /> Edit
                </Button>
                <Button variant="outline" size="sm" onClick={onDelete}>
                  <Trash2 className="w-4 h-4 mr-1" /> Delete
                </Button>
              </>
            )}
          </div>
        </div>

        {/* DETAILS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-4 py-8">
          {/* Price */}
          <Card className="p-4 border rounded-lg">
            <CardContent className="flex items-center justify-between p-0">
              <span className="flex items-center space-x-2 text-gray-700">
                <DollarSign className="w-5 h-5 text-green-600" />
                <span className="font-medium">Price:</span>
              </span>
              {isEditing ? (
                <Input
                  type="number"
                  value={form.price}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, price: +e.target.value }))
                  }
                  className="w-24 text-black"
                />
              ) : (
                <span className="font-semibold text-black">
                  ₹{plan.price.toFixed(0)}
                </span>
              )}
            </CardContent>
          </Card>

          {/* Duration */}
          <Card className="p-4 border rounded-lg">
            <CardContent className="flex items-center justify-between p-0">
              <span className="flex items-center space-x-2 text-gray-700">
                <Calendar className="w-5 h-5 text-blue-600" />
                <span className="font-medium">Duration:</span>
              </span>
              {isEditing ? (
                <Input
                  type="number"
                  value={form.durationDays}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, durationDays: +e.target.value }))
                  }
                  className="w-24 text-black"
                />
              ) : (
                <span className="font-semibold text-black">
                  {plan.durationDays} days
                </span>
              )}
            </CardContent>
          </Card>

          {/* Description (full width) */}
          <div className="md:col-span-2">
            <Card className="p-4 border rounded-lg">
              <CardContent className="flex items-start justify-between p-0">
                <span className="flex items-center space-x-2 text-gray-700">
                  <Info className="w-5 h-5 text-purple-600" />
                  <span className="font-medium">Description:</span>
                </span>
                {isEditing ? (
                  <Textarea
                    value={form.description}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: e.target.value }))
                    }
                    rows={3}
                    className="flex-1 ml-4"
                  />
                ) : (
                  <p className="flex-1 ml-4 text-gray-700">
                    {plan.description || "—"}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Created */}
          <Card className="p-4 border rounded-lg">
            <CardContent className="flex items-center justify-between p-0">
              <span className="flex items-center space-x-2 text-gray-700">
                <Clock className="w-5 h-5 text-gray-500" />
                <span className="font-medium">Created:</span>
              </span>
              <span className="text-gray-900">{created}</span>
            </CardContent>
          </Card>

          {/* Updated */}
          <Card className="p-4 border rounded-lg">
            <CardContent className="flex items-center justify-between p-0">
              <span className="flex items-center space-x-2 text-gray-700">
                <Clock className="w-5 h-5 text-gray-500" />
                <span className="font-medium">Updated:</span>
              </span>
              <span className="text-gray-900">{updated}</span>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function LoaderOverlay() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Loader2 className="h-10 w-10 animate-spin text-gray-400" />
    </div>
  );
}

function ErrorOverlay({ msg }: { msg?: string }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <p className="text-red-600 font-medium">Error{msg ? `: ${msg}` : ""}</p>
    </div>
  );
}
