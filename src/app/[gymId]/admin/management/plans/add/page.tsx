// app/admin/[id]/management/plans/add/page.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { api } from "@/trpc";
import {
    ArrowDown,
    ArrowUp,
    BadgeCheck,
    CalendarClock,
    CheckCircle2,
    ChevronLeft,
    Edit2,
    IndianRupee,
    List,
    Loader2,
    Plus,
    Save,
    Trash2,
    X,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import React, { useMemo, useState } from "react";
import { toast } from "sonner";

type Pointer = { id: string; text: string };

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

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
  const [pointers, setPointers] = useState<Pointer[]>([]);
  const [draftPointer, setDraftPointer] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const { mutate, isLoading } = api.gym.gymPlan.createPlan.useMutation({
    onSuccess: () => {
      toast.success("Plan created successfully");
      router.push(`/${gymId}/admin/management/plans`);
    },
    onError: (err) => toast.error(err.message),
  });

  const validate = () => {
    const errs: typeof errors = {};
    if (!name.trim()) errs.name = "Plan name is required.";
    if (price === "" || price < 0) errs.price = "Price must be ≥ 0.";
    if (duration === "" || duration < 1)
      errs.duration = "Duration must be ≥ 1 day.";
    if (pointers.length === 0) errs.description = "Add at least one pointer.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const benefits = pointers.map((p) => p.text.trim()).filter(Boolean);

    mutate({
      gymId: gymId || "",
      name: name.trim(),
      price: Number(price),
      durationDays: Number(duration),
      benefits: benefits,
    });
  };

  const perDay = useMemo(() => {
    if (price === "" || duration === "" || duration === 0) return null;
    return Number(price) / Number(duration);
  }, [price, duration]);

  const isBlocked = isLoading;

  // --- Pointer editor helpers ---
  const addPointer = () => {
    const txt = draftPointer.trim();
    if (!txt) return;
    setPointers((prev) => [...prev, { id: uid(), text: txt }]);
    setDraftPointer("");
    if (errors.description) setErrors((s) => ({ ...s, description: "" }));
  };

  const removePointer = (id: string) =>
    setPointers((prev) => prev.filter((p) => p.id !== id));

  const movePointer = (id: string, dir: "up" | "down") =>
    setPointers((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      if (idx < 0) return prev;
      const next = [...prev];
      const swapWith = dir === "up" ? idx - 1 : idx + 1;
      if (swapWith < 0 || swapWith >= next.length) return prev;
      const temp = next[idx];
      next[idx] = next[swapWith]!;
      next[swapWith] = temp!;
      return next;
    });

  const startEdit = (id: string) => setEditingId(id);
  const saveEdit = (id: string, text: string) => {
    const t = text.trim();
    if (!t) return;
    setPointers((prev) =>
      prev.map((p) => (p.id === id ? { ...p, text: t } : p))
    );
    setEditingId(null);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* LEFT: Form */}
        <Card className="lg:col-span-2 shadow-lg bg-white text-black border-none">
          <CardContent className="p-6">
            <div className="mb-6">
              <h2 className="text-lg font-medium  text-black">Plan details</h2>
              <p className="text-sm">
                Name your plan and set its price, duration, and bullet-point
                description.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Name */}
                <div className="space-y-2">
                  <label htmlFor="name" className="text-sm font-medium ">
                    Plan name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <BadgeCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((s) => ({ ...s, name: "" }));
                      }}
                      placeholder="Monthly / Quarterly / Annual"
                      aria-invalid={!!errors.name}
                      className={`pl-9 placeholder:text-slate-500 ${
                        errors.name ? "border-red-500" : ""
                      }`}
                      disabled={isBlocked}
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Keep it short and descriptive.
                  </p>
                  {errors.name && (
                    <p className="text-xs text-red-500">{errors.name}</p>
                  )}
                </div>

                {/* Price */}
                <div className="space-y-2">
                  <label htmlFor="price" className="text-sm font-medium">
                    Price (₹) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <IndianRupee className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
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
                      className={`pl-9 placeholder:text-slate-500 ${
                        errors.price ? "border-red-500" : ""
                      }`}
                      placeholder="e.g., 999"
                      disabled={isBlocked}
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Inclusive of taxes if applicable.
                  </p>
                  {errors.price && (
                    <p className="text-xs text-red-500">{errors.price}</p>
                  )}
                </div>

                {/* Duration */}
                <div className="space-y-2">
                  <label htmlFor="duration" className="text-sm font-medium ">
                    Duration (days) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <CalendarClock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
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
                      className={`pl-9 placeholder:text-slate-500 ${
                        errors.duration ? "border-red-500" : ""
                      }`}
                      placeholder="e.g., 30"
                      disabled={isBlocked}
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Total length of the plan in days.
                  </p>
                  {errors.duration && (
                    <p className="text-xs text-red-500">{errors.duration}</p>
                  )}
                </div>

                {/* Description JSON (Pointers) */}
                <div className="space-y-2 sm:col-span-2">
                  <label className="text-sm font-medium  flex items-center gap-2">
                    <List className="h-4 w-4" /> Description (as pointers)
                    <span className="text-red-500">*</span>
                  </label>

                  {/* Add bar */}
                  <div className="flex gap-2">
                    <Input
                      value={draftPointer}
                      onChange={(e) => setDraftPointer(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addPointer();
                        }
                      }}
                      placeholder="Add a key benefit, access rule, or note…"
                      className="placeholder:text-slate-500"
                      disabled={isBlocked}
                    />
                    <Button
                      type="button"
                      onClick={addPointer}
                      disabled={!draftPointer.trim() || isBlocked}
                      className="bg-red-600 hover:bg-red-500"
                    >
                      <Plus className="h-4 w-4 mr-1" /> Add
                    </Button>
                  </div>
                  <p className="text-xs text-slate-500">
                    Tip: press{" "}
                    <kbd className="px-1.5 py-0.5 bg-white shadow-lg rounded-md p-4">
                      Enter
                    </kbd>{" "}
                    to add quickly.
                  </p>

                  {/* List */}
                  <div className="rounded-md border border-white/10 p-3">
                    {pointers.length === 0 ? (
                      <p className="text-sm bg-white shadow-lg rounded-md p-4 text-slate-500">
                        No pointers yet.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {pointers.map((p, i) => (
                          <li
                            key={p.id}
                            className="group flex items-start gap-3 rounded-md border bg-white shadow-lg p-3"
                          >
                            <CheckCircle2 className="mt-0.5 h-4 w-4 text-green-400 shrink-0" />
                            {editingId === p.id ? (
                              <div className="flex-1 flex items-center gap-2">
                                <Input
                                  defaultValue={p.text}
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      // @ts-ignore
                                      saveEdit(p.id, e.currentTarget.value);
                                    }
                                    if (e.key === "Escape") setEditingId(null);
                                  }}
                                  className="placeholder:text-slate-500"
                                />
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => {
                                    const el = (e: any) =>
                                      (
                                        e?.parentElement?.querySelector(
                                          "input"
                                        ) as HTMLInputElement
                                      )?.value ?? p.text;
                                    // hack to pull value without state; simpler for inline
                                  }}
                                  className="hidden"
                                />
                                <Button
                                  type="button"
                                  size="icon"
                                  onClick={() => {
                                    const input =
                                      (document.activeElement as HTMLInputElement) ??
                                      null;
                                    saveEdit(p.id, input?.value ?? p.text);
                                  }}
                                  className="bg-slate-800 hover:bg-slate-700"
                                >
                                  <Save className="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => setEditingId(null)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex-1 text-sm ">{p.text}</div>
                            )}

                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                onClick={() => movePointer(p.id, "up")}
                                disabled={i === 0}
                              >
                                <ArrowUp className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                onClick={() => movePointer(p.id, "down")}
                                disabled={i === pointers.length - 1}
                              >
                                <ArrowDown className="h-4 w-4" />
                              </Button>
                              {editingId !== p.id && (
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => startEdit(p.id)}
                                >
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                onClick={() => removePointer(p.id)}
                              >
                                <Trash2 className="h-4 w-4 text-red-400" />
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {errors.description && (
                    <p className="text-xs text-red-500">{errors.description}</p>
                  )}
                </div>
              </div>

              <Separator className="bg-white/10" />

              {/* Actions */}
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => router.back()}
                  className="justify-start"
                  disabled={isBlocked}
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={isBlocked}
                  className="px-6 bg-red-600 hover:bg-red-500"
                >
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
          <Card className="shadow-lg bg-slate-900 border border-white/10">
            <CardContent className="p-6 space-y-5">
              <div>
                <h3 className="text-base font-medium text-slate-100">
                  Plan summary
                </h3>
                <p className="text-sm text-slate-400">
                  Quick preview of what you’re creating.
                </p>
              </div>

              <div className="rounded-md border border-white/10 bg-slate-950 p-4 text-sm">
                <div className="mb-2 font-medium text-slate-100">
                  {name || "—"}
                </div>
                <div className="space-y-1 text-slate-300">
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

              <Separator className="bg-white/10" />

              <div className="space-y-2">
                <h4 className="text-sm font-medium ">Description</h4>
                {pointers.length ? (
                  <ul className="list-disc pl-5 space-y-1 text-sm text-slate-300">
                    {pointers.map((p) => (
                      <li key={p.id} className="marker:text-slate-500">
                        {p.text}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-500">No description yet.</p>
                )}
              </div>

              <Separator className="bg-white/10" />

              <div className="space-y-2">
                <h4 className="text-sm font-medium ">Tips</h4>
                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-400">
                  <li>
                    Use common names like “Monthly”, “Quarterly”, “Annual”.
                  </li>
                  <li>
                    Keep 4–8 concise pointers; lead with the strongest benefit.
                  </li>
                  <li>
                    Mention access levels, renewal rules, pause/cancel policy.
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
