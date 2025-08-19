// app/admin/[id]/management/plans/add/page.tsx
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/trpc";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Loader2,
  ChevronLeft,
  IndianRupee,
  CalendarClock,
  FileText,
  BadgeCheck,
} from "lucide-react";

export default function AddPlanPage() {
  const params = useParams() as { gymId: string | string[] };
  const gymId =
    typeof params.gymId === "string"
      ? params.gymId
      : Array.isArray(params.gymId)
      ? params.gymId[0]
      : "";
  const router = useRouter();

  const [name, setName] = useState("");
  const [price, setPrice] = useState<number | "">("");
  const [duration, setDuration] = useState<number | "">("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const { mutate, isLoading } = api.gym.gymPlan.createPlan.useMutation({
    onSuccess: () => {
      toast.success("Plan created successfully");
      router.push(`/admin/${gymId}/management/plans`);
    },
    onError: (err) => toast.error(err.message),
  });

  const validate = () => {
    const errs: typeof errors = {};
    if (!name.trim()) errs.name = "Plan name is required.";
    if (price === "" || price < 0) errs.price = "Price must be ≥ 0.";
    if (duration === "" || duration < 1)
      errs.duration = "Duration must be ≥ 1 day.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    mutate({
      gymId,
      name: name.trim(),
      price: Number(price),
      durationDays: Number(duration),
      description: description.trim() || undefined,
    });
  };

  const perDay = useMemo(() => {
    if (price === "" || duration === "" || duration === 0) return null;
    return Number(price) / Number(duration);
  }, [price, duration]);

  const isBlocked = isLoading;

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* LEFT: Form */}
        <Card className="lg:col-span-2 shadow-lg bg-white p-0">
          <CardContent className="p-6">
            <div className="mb-6">
              <h2 className="text-lg font-medium text-black">Plan details</h2>
              <p className="text-sm text-black">
                Name your plan and set its price and duration.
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
                    Plan name <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <BadgeCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((s) => ({ ...s, name: "" }));
                      }}
                      placeholder="Monthly / Quarterly / Annual"
                      aria-invalid={!!errors.name}
                      className={`pl-9 text-black ${
                        errors.name ? "border-destructive" : ""
                      }`}
                      disabled={isBlocked}
                    />
                  </div>
                  <p className="text-xs text-black">
                    Keep it short and descriptive.
                  </p>
                  {errors.name && (
                    <p className="text-xs text-destructive">{errors.name}</p>
                  )}
                </div>

                {/* Price */}
                <div className="space-y-2">
                  <label
                    htmlFor="price"
                    className="text-sm font-medium text-black"
                  >
                    Price (₹) <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <IndianRupee className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                    <Input
                      id="price"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      value={price}
                      onChange={(e) =>
                        setPrice(
                          e.target.value === "" ? "" : Number(e.target.value)
                        )
                      }
                      onBlur={validate}
                      aria-invalid={!!errors.price}
                      className={`pl-9 text-black ${
                        errors.price ? "border-destructive" : ""
                      }`}
                      placeholder="e.g., 999"
                      disabled={isBlocked}
                    />
                  </div>
                  <p className="text-xs text-black">
                    Inclusive of taxes if applicable.
                  </p>
                  {errors.price && (
                    <p className="text-xs text-destructive">{errors.price}</p>
                  )}
                </div>

                {/* Duration */}
                <div className="space-y-2">
                  <label
                    htmlFor="duration"
                    className="text-sm font-medium text-black"
                  >
                    Duration (days) <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <CalendarClock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                    <Input
                      id="duration"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step="1"
                      value={duration}
                      onChange={(e) =>
                        setDuration(
                          e.target.value === "" ? "" : Number(e.target.value)
                        )
                      }
                      onBlur={validate}
                      aria-invalid={!!errors.duration}
                      className={`pl-9 text-black ${
                        errors.duration ? "border-destructive" : ""
                      }`}
                      placeholder="e.g., 30"
                      disabled={isBlocked}
                    />
                  </div>
                  <p className="text-xs text-black">
                    Total length of the plan in days.
                  </p>
                  {errors.duration && (
                    <p className="text-xs text-destructive">
                      {errors.duration}
                    </p>
                  )}
                </div>

                {/* Description */}
                <div className="space-y-2 sm:col-span-2">
                  <label
                    htmlFor="description"
                    className="text-sm font-medium text-black"
                  >
                    Description
                  </label>
                  <div className="relative">
                    <FileText className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-black" />
                    <Textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="pl-9 text-black"
                      rows={6}
                      placeholder="List key benefits, access rules, or notes."
                      disabled={isBlocked}
                    />
                  </div>
                  <p className="text-xs text-black">
                    Optional, but helps admins and members understand the plan.
                  </p>
                </div>
              </div>

              <Separator />

              {/* Actions */}
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => router.back()}
                  className="justify-start bg-background"
                  disabled={isBlocked}
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  Cancel
                </Button>

                <Button type="submit" disabled={isBlocked} className="px-6">
                  {isBlocked ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating…
                    </>
                  ) : (
                    "Create Plan"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* RIGHT: Summary / Preview */}
        <div className="lg:sticky lg:top-6 lg:h-fit">
          <Card className="shadow-lg bg-white p-0">
            <CardContent className="p-6 space-y-5">
              <div>
                <h3 className="text-base font-medium text-black">
                  Plan summary
                </h3>
                <p className="text-sm text-black">
                  Quick preview of what you’re creating.
                </p>
              </div>

              <div className="rounded-md border p-4 text-sm">
                <div className="mb-2 font-medium text-black">{name || "—"}</div>
                <div className="space-y-1 text-black">
                  <p>Price: {price === "" ? "—" : `₹${price}`}</p>
                  <p>
                    Duration: {duration === "" ? "—" : `${duration} day(s)`}
                  </p>
                  <p>
                    Per day:{" "}
                    {perDay == null ? "—" : `₹${perDay.toFixed(2)} / day`}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <h4 className="text-sm font-medium text-black">Description</h4>
                {description.trim() ? (
                  <p className="text-sm text-black whitespace-pre-wrap">
                    {description}
                  </p>
                ) : (
                  <p className="text-sm text-black">No description yet.</p>
                )}
              </div>

              <Separator />

              <div className="space-y-2">
                <h4 className="text-sm font-medium text-black">Tips</h4>
                <ul className="list-disc space-y-1 pl-5 text-sm text-black">
                  <li>
                    Use common names like “Monthly”, “Quarterly”, “Annual”.
                  </li>
                  <li>Round prices to make them easier to remember.</li>
                  <li>
                    Describe access levels and renewal rules in the description.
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
