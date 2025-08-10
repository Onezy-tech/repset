// app/admin/[id]/management/members/add/page.tsx
"use client";

import React, { useEffect, useState } from "react";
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
import { Gym, GymPlan, GymRole } from "@/types/types";

export default function AddMemberPage() {
  const [gym, setGym] = useState<Gym | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<GymRole>(GymRole.MEMBER);
  const [planId, setPlanId] = useState<string | undefined>(undefined);
  const [plans, setPlans] = useState<GymPlan[]>([]);
  const [errors, setErrors] = useState<{
    name: string;
    email: string;
    phone: string;
    planId: string;
  }>({
    name: "",
    email: "",
    phone: "",
    planId: "",
  });

  const { id: gymId } = useParams() as { id: string };
  const router = useRouter();
  const user = api.user.me.useQuery();

  // Get admin profile for the current user
  const adminProfile = user.data?.adminProfile;

  const { data: gymData } = api.gym.byId.getGymById.useQuery(
    { id: gymId },
    { enabled: Boolean(gymId) }
  );

  useEffect(() => {
    if (gymData?.success) {
      setGym(gymData.data);
      setPlans(gymData.data.GymPlan || []);
    }
  }, [gymData]);

  // 3) tRPC mutation to create an invite
  const invite = api.gym.memberInvites.createInvite.useMutation({
    onSuccess: () => {
      toast.success("Invite sent!");
      router.push(`/admin/${gymId}/invites/members`);
    },
    onError: (err) => {
      toast.error(`Failed: ${err.message}`);
    },
  });

  // 6) Validate inputs
  const validate = () => {
    const errs: Partial<typeof errors> = {};
    if (!name.trim()) errs.name = "Name is required";
    if (!email.trim()) errs.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = "Invalid email";
    if (!phone.trim()) errs.phone = "Phone is required";
    else if (!/^\+?\d{7,15}$/.test(phone.trim())) errs.phone = "Invalid phone";
    setErrors(errs as typeof errors);
    return Object.keys(errs).length === 0;
  };

  // 7) Submit handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !adminProfile) return;

    invite.mutate({
      gymId,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role,
      planId: planId || "",
      invitedByAdminProfileId: adminProfile.id,
    });
  };

  // Show loading state while fetching user data
  if (user.isLoading) {
    return (
      <div className="mx-auto flex justify-center items-center min-h-[400px]">
        <InlineLoader />
      </div>
    );
  }

  // Show error if user data failed to load
  if (user.error || !user.data) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="shadow-md bg-white rounded-lg">
          <CardContent className="p-6 text-center">
            <p className="text-red-600">
              Error loading user data. Please try again.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show error if admin profile is not available
  if (!adminProfile) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="shadow-md bg-white rounded-lg">
          <CardContent className="p-6 text-center">
            <p className="text-red-600">
              Admin profile not found. You don&apos;t have permission to invite
              members.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // 8) Render form
  return (
    <div className="mx-auto">
      <Card className="shadow-md bg-white rounded-lg">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <Link
              href={`/admin/${gymId}/management/members`}
              className="text-gray-600 hover:text-gray-800"
            >
              ← Back
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Invite Member</h1>
            <div /> {/* spacer */}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name */}
            <div>
              <label htmlFor="name" className="block text-gray-700 mb-1">
                Full Name <span className="text-red-500">*</span>
              </label>
              <Input
                id="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name)
                    setErrors((e) => ({ ...e, name: "" }));
                }}
                placeholder="Jane Doe"
                className={`text-black ${errors.name ? "border-red-500" : ""}`}
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name}</p>
              )}
            </div>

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
                    setErrors((e) => ({ ...e, email: "" }));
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
                    setErrors((e) => ({ ...e, phone: "" }));
                }}
                placeholder="+1234567890"
                className={`text-black ${errors.phone ? "border-red-500" : ""}`}
              />
              {errors.phone && (
                <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
              )}
            </div>

            {/* Role */}
            <div>
              <label htmlFor="role" className="block text-gray-700 mb-1">
                Role <span className="text-red-500">*</span>
              </label>
              <Select
                value={role}
                onValueChange={(val: GymRole) => setRole(val)}
              >
                <SelectTrigger className="w-full bg-white text-gray-700 rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(GymRole).map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Plan (optional) */}
            <div>
              <label htmlFor="plan" className="block text-gray-700 mb-1">
                Plan <span className="text-gray-500">(optional)</span>
              </label>
              <Select value={planId} onValueChange={(val) => setPlanId(val)}>
                <SelectTrigger className="w-full bg-white text-gray-700 rounded-lg">
                  <SelectValue placeholder="Choose a plan…" />
                </SelectTrigger>
                <SelectContent>
                  {plans.map((plan) => (
                    <SelectItem key={plan.id} value={plan.id}>
                      {plan.name} - ${plan.price} for {plan.durationDays} days
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Actions */}
            <div className="flex justify-end pt-4 space-x-3">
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
                disabled={invite.isLoading || !adminProfile}
                className="px-6"
              >
                {invite.isLoading ? "Inviting..." : "Send Invite"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
