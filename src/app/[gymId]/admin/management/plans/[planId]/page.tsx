// app/admin/[id]/management/plans/[planId]/page.tsx
"use client";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardAction,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { api } from "@/trpc";
import type { GymPlan } from "@/types/types";
import {
    ArrowDown,
    ArrowLeft,
    ArrowUp,
    CalendarClock,
    Check,
    CheckCircle2,
    Clock,
    Edit2,
    IndianRupee,
    Info,
    Loader2,
    PencilLine,
    Plus,
    Save,
    ScrollText,
    Trash2,
    X,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

type Pointer = { id: string; text: string };
const uid = () => Math.random().toString(36).slice(2, 10);

// ── helpers kept consistent with the list page ───────────────────────────────
function inr(n: number) {
  return `₹${Number.isFinite(n) ? n.toFixed(0) : "—"}`;
}
function perDay(price?: number, days?: number) {
  if (!price || !days) return "—";
  const v = price / days;
  return `₹${v % 1 === 0 ? v.toFixed(0) : v.toFixed(2)}/day`;
}
function getPointers(plan: GymPlan): string[] {
  // Use the benefits field
  const benefits = (plan as any).benefits as string[] | undefined;
  if (Array.isArray(benefits) && benefits.length) return benefits.filter(Boolean);
  
  // Fallback: parse description text
  const txt = (plan as any).description as string | undefined;
  if (!txt) return [];
  return txt
    .split(/\n|•|;|-\s/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function PlanDetailsPage() {
  // match list page's param handling
  const params = useParams() as {
    gymId?: string | string[];
    planId?: string | string[];
  };

  const id =
    typeof params.gymId === "string"
      ? params.gymId
      : Array.isArray(params.gymId)
      ? params.gymId[0]
      : "";

  const planId =
    typeof params.planId === "string"
      ? params.planId
      : Array.isArray(params.planId)
      ? params.planId[0]
      : "";

  const router = useRouter();
  const utils = api.useContext();

  const { data, isLoading, error } = api.gym.plans.getById.useQuery({
    id: planId || "",
  }, {
    enabled: !!planId,
  });

  const updatePlan = api.gym.gymPlan.updatePlan.useMutation({
    onSuccess: async () => {
      await utils.gym.plans.getById.invalidate({ id: planId || "" });
      toast.success("Plan updated successfully");
      setIsEditing(false);
      router.push(`/${id}/admin/management/plans`);
    },
    onError: (err) => toast.error(`Update failed: ${err.message}`),
  });

  const deletePlan = api.gym.gymPlan.deletePlan.useMutation({
    onSuccess: () => {
      toast.success("Plan deleted successfully");
      router.push(`/${id}/admin/management/plans`);
    },
    onError: (err) => toast.error(`Delete failed: ${err.message}`),
  });

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState<number>(0);
  const [durationDays, setDurationDays] = useState<number>(0);
  const [pointers, setPointers] = useState<Pointer[]>([]);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  // hydrate
  useEffect(() => {
    if (!data?.plan) return;
    const p = data.plan as unknown as GymPlan;
    setName((p as any).name ?? "");
    setPrice(Number.isFinite((p as any).price) ? Number((p as any).price) : 0);
    setDurationDays(
      Number.isFinite((p as any).durationDays)
        ? Number((p as any).durationDays)
        : 0
    );

    const arr = getPointers(p);
    setPointers(arr.map((t: string) => ({ id: uid(), text: t })));
  }, [data?.plan]);

  const created = useMemo(
    () => (data?.plan ? new Date(data.plan.createdAt).toLocaleString() : "—"),
    [data?.plan]
  );
  const updated = useMemo(
    () => (data?.plan ? new Date(data.plan.updatedAt).toLocaleString() : "—"),
    [data?.plan]
  );

  const perDayLabel = useMemo(
    () => perDay(price, durationDays),
    [price, durationDays]
  );

  // pointer helpers
  const addPointer = () => {
    const t = draft.trim();
    if (!t) return;
    setPointers((prev) => [...prev, { id: uid(), text: t }]);
    setDraft("");
  };
  const removePointer = (pid: string) =>
    setPointers((prev) => prev.filter((p) => p.id !== pid));
  const movePointer = (pid: string, dir: "up" | "down") =>
    setPointers((prev) => {
      const idx = prev.findIndex((p) => p.id === pid);
      if (idx < 0) return prev;
      const j = dir === "up" ? idx - 1 : idx + 1;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[j]!;
      next[j] = temp!;
      return next;
    });
  const saveEdit = (pid: string, value: string) => {
    const t = value.trim();
    if (!t) return;
    setPointers((prev) =>
      prev.map((p) => (p.id === pid ? { ...p, text: t } : p))
    );
    setEditingId(null);
  };

  const onSave = () => {
    const trimmedName = name.trim();
    const benefits = pointers.map((p) => p.text.trim()).filter(Boolean);

    if (!trimmedName) return toast.error("Name is required");
    if (!Number.isFinite(price) || price <= 0)
      return toast.error("Price must be > 0");
    if (!Number.isFinite(durationDays) || durationDays <= 0)
      return toast.error("Duration must be > 0 days");

    updatePlan.mutate({
      id: planId,
      gymId: id,
      name: trimmedName,
      price: Math.max(0, Math.floor(price)),
      durationDays: Math.max(0, Math.floor(durationDays)),
      benefits: benefits.length ? benefits : [],
    } as any);
    
    return;
  };

  const onDelete = () => {
    toast(
      <div className="space-y-3">
        <div className="font-semibold text-red-600">Delete this plan?</div>
        <p className="text-sm text-slate-700">This action cannot be undone.</p>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => toast.dismiss()}
            className="bg-slate-100 text-slate-800"
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => deletePlan.mutate({ id: planId || "" })}
            disabled={deletePlan.isLoading}
            className="bg-red-600 hover:bg-red-500"
          >
            {deletePlan.isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4 mr-1" />
            )}
            Delete
          </Button>
        </div>
      </div>,
      { duration: 6000 }
    );
  };

  if (isLoading) return <LoaderOverlay />;
  if (error || !data?.plan) return <ErrorOverlay msg={error?.message || "Failed to load plan"} />;

  const isBusy = updatePlan.isLoading || deletePlan.isLoading;

  return (
    <div className="min-h-screen bg-white shadow-lg p-4 rounded-md">
      <div className="mx-auto max-w-7xl py-6">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-4">
          <Link
            href={`/${id}/admin/management/plans`}
            className="inline-flex items-center text-black hover:opacity-80"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back
          </Link>

          {isEditing ? (
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onSave();
                if (e.key === "Escape") setIsEditing(false);
              }}
              disabled={isBusy}
              className="mx-4 flex-1 text-xl font-semibold bg-white border border-slate-200 text-slate-900"
            />
          ) : (
            <h1 className="mx-4 flex-1 text-center text-xl font-semibold text-black">
              {name}
            </h1>
          )}

          <div className="flex gap-2">
            {isEditing ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditing(false)}
                  disabled={isBusy}
                  className="border-slate-300 text-slate-900 bg-white"
                >
                  <X className="w-4 h-4 mr-1" /> Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={onSave}
                  disabled={isBusy}
                  className="bg-red-600 hover:bg-red-500 text-white"
                >
                  {updatePlan.isLoading ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4 mr-1" />
                  )}
                  Save
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  onClick={() => setIsEditing(true)}
                  disabled={isBusy}
                  className="bg-slate-900 text-white hover:bg-slate-800"
                >
                  <Edit2 className="w-4 h-4 mr-1" /> Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onDelete}
                  disabled={isBusy}
                  className="border-slate-300 text-slate-900 bg-white"
                >
                  <Trash2 className="w-4 h-4 mr-1" /> Delete
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Price */}
          <Card className="bg-white text-black shadow-lg rounded-md border-none p-0">
            <CardHeader className="h-14 bg-background text-white rounded-t-md flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <IndianRupee className="h-5 w-5" />
                Price
              </CardTitle>
              {!isEditing && (
                <CardAction>
                  <div className="rounded-full bg-white text-slate-900 shadow px-3 py-1 text-sm font-semibold">
                    {inr(Math.max(0, Math.floor(price)))}
                  </div>
                </CardAction>
              )}
            </CardHeader>

            <CardContent className="p-5">
              {isEditing ? (
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-800">Amount</span>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step="1"
                    value={Number.isFinite(price) ? price : 0}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      setPrice(Number.isFinite(n) ? Math.max(0, n) : 0);
                    }}
                    disabled={isBusy}
                    className="w-40 bg-white border border-slate-200 text-slate-900"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-800">Amount</span>
                  <span className="font-semibold">
                    {inr(Math.max(0, Math.floor(price)))}
                  </span>
                </div>
              )}

              <Separator className="my-4 bg-slate-200" />
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Per day</span>
                <span className="text-slate-800">{perDayLabel}</span>
              </div>
            </CardContent>
          </Card>

          {/* Duration */}
          <Card className="bg-white text-black shadow-lg rounded-md border-none p-0">
            <CardHeader className="h-14 bg-background text-white rounded-t-md flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5" />
                Duration
              </CardTitle>
              {!isEditing && (
                <CardAction>
                  <div className="rounded-full bg-white text-slate-900 shadow px-3 py-1 text-sm font-semibold">
                    {Math.max(0, Math.floor(durationDays))} days
                  </div>
                </CardAction>
              )}
            </CardHeader>

            <CardContent className="p-5">
              {isEditing ? (
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-800">Days</span>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step="1"
                    value={Number.isFinite(durationDays) ? durationDays : 0}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      setDurationDays(
                        Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0
                      );
                    }}
                    disabled={isBusy}
                    className="w-40 bg-white border border-slate-200 text-slate-900"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-800">Days</span>
                  <span className="font-semibold">
                    {Math.max(0, Math.floor(durationDays))} days
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Description */}
          <div className="md:col-span-2">
            <Card className="bg-white text-black shadow-lg rounded-md border-none p-0">
              <CardHeader className="h-14 bg-background text-white rounded-t-md flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Info className="h-5 w-5" />
                  Description
                </CardTitle>
              </CardHeader>

              <CardContent className="p-5">
                <div className="space-y-3">
                  {isEditing ? (
                    <>
                      {/* add bar */}
                      <div className="flex gap-2">
                        <Input
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addPointer();
                            }
                          }}
                          disabled={isBusy}
                          placeholder="Add a benefit, access rule, or note…"
                          className="bg-white border border-slate-200 text-slate-900 placeholder:text-slate-500"
                        />
                        <Button
                          type="button"
                          onClick={addPointer}
                          disabled={!draft.trim() || isBusy}
                          className="bg-red-600 hover:bg-red-500 text-white"
                        >
                          <Plus className="h-4 w-4 mr-1" /> Add
                        </Button>
                      </div>

                      {/* list of pointers */}
                      <ul className="space-y-2">
                        {pointers.map((p, idx) => (
                          <li
                            key={p.id}
                            className="flex items-start gap-2 rounded-md bg-slate-50 p-3"
                          >
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                            {editingId === p.id ? (
                              <div className="flex-1 flex items-center gap-2">
                                <Input
                                  defaultValue={p.text}
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      const val = (
                                        e.currentTarget as HTMLInputElement
                                      ).value;
                                      saveEdit(p.id, val);
                                    }
                                    if (e.key === "Escape") setEditingId(null);
                                  }}
                                  disabled={isBusy}
                                  className="bg-white border border-slate-200 text-slate-900"
                                />
                                <Button
                                  size="icon"
                                  className="bg-slate-900 text-white hover:bg-slate-800"
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    const el =
                                      (document.activeElement as HTMLInputElement) ??
                                      null;
                                    saveEdit(p.id, el?.value ?? p.text);
                                  }}
                                >
                                  <Save className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setEditingId(null)}
                                  className="text-slate-700"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex-1 text-sm text-slate-800">
                                {p.text}
                              </div>
                            )}

                            <div className="flex items-center gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => movePointer(p.id, "up")}
                                disabled={idx === 0 || isBusy}
                                aria-label="Move up"
                                className="text-slate-700"
                              >
                                <ArrowUp className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => movePointer(p.id, "down")}
                                disabled={idx === pointers.length - 1 || isBusy}
                                aria-label="Move down"
                                className="text-slate-700"
                              >
                                <ArrowDown className="h-4 w-4" />
                              </Button>
                              {editingId !== p.id && (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => setEditingId(p.id)}
                                  disabled={isBusy}
                                  aria-label="Edit"
                                  className="text-slate-700"
                                >
                                  <PencilLine className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => removePointer(p.id)}
                                disabled={isBusy}
                                aria-label="Remove"
                                className="text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : pointers.length ? (
                    <ul className="space-y-1">
                      {pointers.map((p) => (
                        <li key={p.id} className="flex items-start gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                          <span className="text-sm text-slate-800">
                            {p.text}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-slate-600">
                      No description yet.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Created / Updated */}
          <Card className="bg-white text-black shadow-lg rounded-md border-none p-0">
            <CardHeader className="h-14 bg-background text-white rounded-t-md flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Created
              </CardTitle>
              <CardAction>
                <ScrollText className="w-5 h-5 opacity-80" />
              </CardAction>
            </CardHeader>
            <CardContent className="p-5 flex items-center justify-between">
              <span className="text-slate-700">Timestamp</span>
              <span className="font-medium text-slate-900">{created}</span>
            </CardContent>
          </Card>

          <Card className="bg-white text-black shadow-lg rounded-md border-none p-0">
            <CardHeader className="h-14 bg-background text-white rounded-t-md flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Updated
              </CardTitle>
              <CardAction>
                <ScrollText className="w-5 h-5 opacity-80" />
              </CardAction>
            </CardHeader>
            <CardContent className="p-5 flex items-center justify-between">
              <span className="text-slate-700">Timestamp</span>
              <span className="font-medium text-slate-900">{updated}</span>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function LoaderOverlay() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <Loader2 className="h-10 w-10 animate-spin text-slate-500" />
    </div>
  );
}
function ErrorOverlay({ msg }: { msg?: string }) {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <p className="text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">
        Error{msg ? `: ${msg}` : ""}
      </p>
    </div>
  );
}
