// app/admin/[id]/management/members/add/page.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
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
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Gym, GymPlan, GymRole } from "@/types/types";
import {
  ChevronLeft,
  UserPlus,
  Phone,
  Mail,
  User2,
  Shield,
  BadgeDollarSign,
  BadgeIndianRupeeIcon,
} from "lucide-react";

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

  const { gymId } = useParams() as { gymId: string };
  const router = useRouter();
  const user = api.user.me.useQuery();

  const adminProfile = user.data?.adminProfile;

  const { data: gymData, isLoading: gymLoading } =
    api.gym.byId.getGymById.useQuery(
      { id: gymId },
      { enabled: Boolean(gymId) }
    );

  useEffect(() => {
    if (gymData?.success) {
      setGym(gymData.data);
      setPlans(gymData.data.GymPlan || []);
    }
  }, [gymData]);

  const invite = api.gym.memberInvites.createInvite.useMutation({
    onSuccess: () => {
      toast.success("Invite sent!");
      router.push(`/admin/${gymId}/invites/members`);
    },
    onError: (err) => {
      toast.error(`Failed: ${err.message}`);
    },
  });

  const validate = () => {
    const errs: Partial<typeof errors> = {};
    if (!name.trim()) errs.name = "Name is required.";
    if (!email.trim()) errs.email = "Email is required.";
    else if (!/\S+@\S+\.\S+/.test(email))
      errs.email = "Please enter a valid email.";
    if (!phone.trim()) errs.phone = "Phone is required.";
    else if (!/^\+?\d{7,15}$/.test(phone.trim()))
      errs.phone = "Use digits only, 7–15 characters (e.g. +919876543210).";
    setErrors(errs as typeof errors);
    return Object.keys(errs).length === 0;
  };

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === planId),
    [planId, plans]
  );

  const isSubmitting = invite.isLoading;
  const isBlocked = isSubmitting || !adminProfile;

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

  // Loading user
  if (user.isLoading || gymLoading) {
    return (
      <div className="mx-auto flex justify-center items-center min-h-[400px]">
        <InlineLoader />
      </div>
    );
  }

  // Error user
  if (user.error || !user.data) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="shadow-sm">
          <CardContent className="p-6 text-center">
            <p className="text-red-600">
              Error loading user data. Please try again.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // No admin profile
  if (!adminProfile) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="shadow-sm">
          <CardContent className="p-6 text-center">
            <p className="text-red-600">
              Admin profile not found. You don&apos;t have permission to invite
              members.
            </p>
            <div className="mt-4">
              <Button variant="outline" onClick={() => router.back()}>
                <ChevronLeft className="mr-2 h-4 w-4" />
                Go Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- UI ---
  return (
    <div className="max-w-7xl mx-auto space-y-4 ">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* LEFT: Form */}
        <Card className="lg:col-span-2 shadow-lg bg-white p-0">
          <CardContent className="p-6">
            {/* Section: Member details */}
            <div className="mb-6">
              <h2 className="text-lg font-medium">Member details</h2>
              <p className="text-sm text-black">
                Basic information about the person you’re inviting.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Name */}
                <div className="space-y-2">
                  <label
                    htmlFor="name"
                    className="text-sm font-medium text-black"
                  >
                    Full name <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <User2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((s) => ({ ...s, name: "" }));
                      }}
                      placeholder="Jane Doe"
                      aria-invalid={!!errors.name}
                      className={`pl-9 text-black ${
                        errors.name ? "border-destructive" : ""
                      }`}
                    />
                  </div>
                  <p className="text-xs text-black">
                    Use their legal/full name if possible.
                  </p>
                  {errors.name && (
                    <p className="text-xs text-destructive">{errors.name}</p>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <label
                    htmlFor="email"
                    className="text-sm font-medium text-black"
                  >
                    Email <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email)
                          setErrors((s) => ({ ...s, email: "" }));
                      }}
                      placeholder="member@example.com"
                      aria-invalid={!!errors.email}
                      className={`pl-9 text-black ${
                        errors.email ? "border-destructive" : ""
                      }`}
                    />
                  </div>
                  <p className="text-xs text-black">
                    They’ll receive an invitation link at this address.
                  </p>
                  {errors.email && (
                    <p className="text-xs text-destructive">{errors.email}</p>
                  )}
                </div>

                {/* Phone */}
                <div className="space-y-2">
                  <label
                    htmlFor="phone"
                    className="text-sm font-medium text-black"
                  >
                    Phone <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                    <Input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      pattern="^\+?\d{7,15}$"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone)
                          setErrors((s) => ({ ...s, phone: "" }));
                      }}
                      placeholder="+919876543210"
                      aria-invalid={!!errors.phone}
                      className={`pl-9 text-black ${
                        errors.phone ? "border-destructive" : ""
                      }`}
                    />
                  </div>
                  <p className="text-xs text-black">
                    Include country code if outside your default region.
                  </p>
                  {errors.phone && (
                    <p className="text-xs text-destructive">{errors.phone}</p>
                  )}
                </div>
              </div>

              <Separator />

              {/* Section: Role & Plan */}
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-medium">Role & Plan</h2>
                  <p className="text-sm text-black">
                    Choose their access level and optionally assign a plan.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {/* Role */}
                  <div className="space-y-2">
                    <label
                      htmlFor="role"
                      className="text-sm font-medium text-black"
                    >
                      Role <span className="text-destructive">*</span>
                    </label>
                    <Select
                      value={role as unknown as string}
                      onValueChange={(val) => setRole(val as GymRole)}
                      disabled={isBlocked}
                    >
                      <SelectTrigger className="w-full">
                        <Shield className="mr-2 h-4 w-4 text-black" />
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(GymRole).map((r) => (
                          <SelectItem key={r} value={r}>
                            <div className="flex flex-col">
                              <span className="font-medium">{r}</span>
                              <span className="text-xs text-black">
                                {r === "MEMBER"
                                  ? "Standard member access"
                                  : r === "STAFF"
                                  ? "Staff member with limited privileges"
                                  : r === "ADMIN"
                                  ? "Full admin privileges"
                                  : "Role"}
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Plan */}
                  <div className="space-y-2">
                    <label
                      htmlFor="plan"
                      className="text-sm font-medium text-black"
                    >
                      Plan
                    </label>
                    <Select
                      value={planId}
                      onValueChange={(val) => setPlanId(val)}
                      disabled={isBlocked || plans.length === 0}
                    >
                      <SelectTrigger className="w-full">
                        <BadgeIndianRupeeIcon className="mr-2 h-4 w-4 text-black" />
                        <SelectValue
                          placeholder={
                            plans.length
                              ? "Choose a plan…"
                              : "No plans available"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {plans.map((plan) => (
                          <SelectItem key={plan.id} value={plan.id}>
                            <div className="flex w-full items-center justify-between gap-3">
                              <div className="flex min-w-0 flex-col">
                                <span className="truncate font-medium">
                                  {plan.name}
                                </span>
                                <span className="text-xs text-black">
                                  {plan.durationDays} days
                                </span>
                              </div>
                              <span className="shrink-0 text-sm font-medium text-black">
                                ${plan.price}
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <Separator className="mt-0" />

              {/* Actions */}
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => router.back()}
                  className="justify-start bg-background"
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  Cancel
                </Button>

                <div className="flex gap-3">
                  <Button type="submit" disabled={isBlocked} className="px-6">
                    {isSubmitting ? (
                      "Sending…"
                    ) : (
                      <>
                        <UserPlus className="mr-2 h-4 w-4" />
                        Send Invite
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* RIGHT: Summary / Context */}
        <div className="lg:sticky lg:top-6 lg:h-fit">
          <Card className="shadow-lg bg-white p-0">
            <CardContent className="p-6 space-y-5">
              <div>
                <h3 className="text-base font-medium">Gym summary</h3>
                <p className="text-sm text-black">
                  Invitations are scoped to this gym.
                </p>
              </div>

              <div className="rounded-md border p-4 text-sm">
                <div className="mb-2 font-medium text-black">
                  {gym?.name ?? "—"}
                </div>
                <div className="space-y-1 text-black">
                  <p className="truncate">
                    {gym?.address ?? "Address unavailable"}
                  </p>
                  {gym?.email ? <p className="truncate">{gym.email}</p> : null}
                  {gym?.phone ? <p className="truncate">{gym.phone}</p> : null}
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <h4 className="text-sm font-medium text-black">
                  Selected plan
                </h4>
                {selectedPlan ? (
                  <div className="rounded-md border p-4 text-sm">
                    <div className="flex items-center justify-between text-black">
                      <span className="font-medium">{selectedPlan.name}</span>
                      <span className="font-medium">₹{selectedPlan.price}</span>
                    </div>
                    <p className="text-black">
                      Duration: {selectedPlan.durationDays} days
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-black">No plan selected.</p>
                )}
              </div>

              <Separator />

              <div className="space-y-2">
                <h4 className="text-sm font-medium text-black">Tips</h4>
                <ul className="list-disc space-y-1 pl-5 text-sm text-black">
                  <li>Double-check the email before sending the invite.</li>
                  <li>Assigning a plan now saves time later.</li>
                  <li>
                    Role can be changed anytime from the member’s profile.
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
