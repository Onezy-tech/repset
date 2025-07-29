// app/admin/[id]/management/members/add/page.tsx
"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/trpc";
import InlineLoader from "@/components/ui/InlineLoader";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { toast } from "sonner";
import { GymPlan } from "@/types/types";

export default function AddMemberPage() {
  const { id: gymId } = useParams() as { id: string };
  const router = useRouter();

  // fetch available plans
  const {
    data: plansResp,
    isLoading: plansLoading,
    error: plansError,
  } = api.gym.getPlans.getAll.useQuery(gymId);

  // const createMember = api.gym.gymMember.createMember.useMutation({
  //   onSuccess: () => {
  //     toast.success("Member added successfully");
  //     router.push(`/admin/${gymId}/management/members`);
  //   },
  //   onError: (err) => {
  //     toast.error(`Failed to add member: ${err.message}`);
  //   },
  // });

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [planId, setPlanId] = useState("");
  const [errors, setErrors] = useState<{
    email?: string;
    phone?: string;
    planId?: string;
  }>({});

  if (plansLoading) return <InlineLoader />;
  if (plansError || !plansResp?.plans) {
    return <p className="text-red-600 text-center">Failed to load plans.</p>;
  }

  const validate = () => {
    const errs: typeof errors = {};
    if (!email.trim()) {
      errs.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errs.email = "Invalid email address";
    }
    if (!phone.trim()) {
      errs.phone = "Phone number is required";
    } else if (!/^\+?\d{7,15}$/.test(phone.trim())) {
      errs.phone = "Invalid phone number";
    }
    if (!planId) {
      errs.planId = "Please select a plan";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // const handleSubmit = (e: React.FormEvent) => {
  //   e.preventDefault();
  //   if (!validate()) return;
  //   createMember.mutate({
  //     gymId,
  //     email: email.trim(),
  //     phone: phone.trim(),
  //     planId,
  //   });
  // };

  return (
    <div className="">
      <Card className="border-none bg-white shadow-md">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <Link
              href={`/admin/${gymId}/management/members`}
              className="text-gray-600 hover:text-gray-800"
            >
              ← Back
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Add Member</h1>
            <div /> {/* spacer */}
          </div>

          {/* <form onSubmit={handleSubmit} className="space-y-5"> */}
          <form className="space-y-5">
            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-gray-700 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email)
                    setErrors((e) => ({ ...e, email: undefined }));
                }}
                placeholder="member@example.com"
                className={`text-black ${errors.email ? "border-red-500" : ""}`}
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email}</p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="block text-gray-700 mb-1">
                Phone <span className="text-red-500">*</span>
              </label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (errors.phone)
                    setErrors((e) => ({ ...e, phone: undefined }));
                }}
                placeholder="+1234567890"
                className={`text-black ${errors.phone ? "border-red-500" : ""}`}
              />
              {errors.phone && (
                <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
              )}
            </div>

            {/* Plan */}
            <div>
              <label htmlFor="plan" className="block text-gray-700 mb-1">
                Select Plan <span className="text-red-500">*</span>
              </label>
              <Select
                value={planId}
                onValueChange={(value) => {
                  setPlanId(value);
                  if (errors.planId)
                    setErrors((e) => ({ ...e, planId: undefined }));
                }}
              >
                <SelectTrigger
                  className={`w-full text-black border ${
                    errors.planId ? "border-red-500" : "border-gray-300"
                  } rounded-lg`}
                >
                  <SelectValue placeholder="Choose a plan…" />
                </SelectTrigger>
                <SelectContent>
                  {plansResp.plans.map((plan: GymPlan) => (
                    <SelectItem key={plan.id} value={plan.id}>
                      {plan.name} — ₹{plan.price.toFixed(0)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.planId && (
                <p className="mt-1 text-sm text-red-600">{errors.planId}</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-3 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => router.back()}
                type="button"
                className="px-6"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                // disabled={createMember.isLoading}
                className="px-6"
              >
                {/* {createMember.isLoading ? <InlineLoader /> : "Add Member"} */}
                Add Member
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
