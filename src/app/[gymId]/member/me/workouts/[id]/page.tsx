import Image from "next/image";
import Link from "next/link";
// import Actions from "../_components/Actions";
// TODO: If Actions is located elsewhere, update the import path accordingly
// import Actions from "../../_components/Actions";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const API_BASE =
  process.env.NEXT_PUBLIC_EXERCISE_API_BASE ??
  "https://onezy-exercisedb.vercel.app/api/v1";

type RawExercise = any;

function normalize(ex: RawExercise) {
  const image =
    ex?.image ??
    (Array.isArray(ex?.images) && ex.images[0]) ??
    ex?.gifUrl ??
    ex?.previewImage;

  const musclePrimary =
    ex?.muscle ??
    (Array.isArray(ex?.primaryMuscles) && ex.primaryMuscles[0]) ??
    ex?.target ??
    ex?.bodyPart;

  const muscleGroups: string[] =
    (Array.isArray(ex?.primaryMuscles) && ex.primaryMuscles) ||
    (Array.isArray(ex?.muscleGroups) && ex.muscleGroups) ||
    [musclePrimary].filter(Boolean);

  const equipmentList: string[] =
    (Array.isArray(ex?.equipment) && ex.equipment) ||
    (Array.isArray(ex?.equipments) && ex.equipments) ||
    [typeof ex?.equipment === "string" ? ex.equipment : ex?.equipment?.name, ex?.equipment_name, ex?.equipmentName]
      .filter(Boolean);

  // instructions may be string or string[]
  let steps: string[] = [];
  if (Array.isArray(ex?.instructions)) {
    steps = ex.instructions;
  } else if (typeof ex?.instructions === "string") {
    steps = ex.instructions
      .split(/\r?\n|\.\s+(?=[A-Z0-9])/g)
      .map((s: string) => s.replace(/^\d+[\.\)]\s*/, "").trim())
      .filter(Boolean);
  }

  return {
    id: ex?.id ?? ex?._id ?? ex?.slug,
    name: ex?.name ?? "Exercise",
    description:
      ex?.description ??
      ex?.summary ??
      "Detailed information about this exercise.",
    image,
    musclePrimary,
    muscleGroups,
    equipmentList,
    difficulty: ex?.difficulty ?? "",
    benefits: ex?.benefits ?? "",
    steps,
  };
}

export default async function ExerciseDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; gymId: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { id, gymId } = await params;
  const sp = (await searchParams) ?? {};
  const decodedId = decodeURIComponent(id);

  // Utility to extract array from varying shapes
  const pickArray = (data: any): any[] =>
    Array.isArray(data)
      ? data
      : data?.exercises ?? data?.data ?? data?.results ?? [];

  // Strategy 1: direct fetch by id/slug
  try {
    const direct = await fetch(`${API_BASE}/exercises/${decodedId}`, { cache: "no-store" });
    if (direct.ok) {
      const obj = await direct.json();
      if (obj && typeof obj === "object") {
        return await ExerciseDetails({ ex: normalize(obj), gymId });
      }
    }
  } catch {/* ignore */}

  // Strategy 2: search by candidates (path id then q)
  const candidates = [decodedId, typeof sp.q === "string" ? sp.q : undefined].filter(Boolean) as string[];
  for (const cand of candidates) {
    try {
      const qs = new URLSearchParams({ q: cand, limit: "3", threshold: "0.3" });
      const resp = await fetch(`${API_BASE}/exercises/search?${qs.toString()}`, { cache: "no-store" });
      if (!resp.ok) continue;
      const data = await resp.json();
      const arr = pickArray(data);
      const first = arr?.[0];
      if (first) {
        return await ExerciseDetails({ ex: normalize(first), gymId });
      }
    } catch {/* ignore */}
  }

  // Graceful in-page not-found state
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 bg-background text-foreground">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Exercise not found</h1>
          <p className="mt-1 text-sm text-muted-foreground">We couldn’t load details for “{decodedId}”.</p>
        </div>
        <Link
          href={`/${encodeURIComponent(gymId)}/member/me/workouts`}
          className="rounded-lg border border-border bg-secondary px-3 py-2 text-secondary-foreground hover:opacity-90"
        >
          ← Back
        </Link>
      </div>
      <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Try again later or pick another exercise from the list.
      </div>
    </div>
  );
}

async function ExerciseDetails({ ex, gymId }: { ex: ReturnType<typeof normalize>; gymId: string }) {

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 bg-background text-foreground">
      {/* Top header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{ex.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {ex.musclePrimary ? `Exercise / ${ex.musclePrimary}` : "Exercise"}
            {ex.difficulty ? ` • ${ex.difficulty}` : ""}
          </p>
        </div>
        <Link
          href={`/${encodeURIComponent(gymId)}/member/me/workouts`}
          className="rounded-lg border border-border bg-secondary px-3 py-2 text-secondary-foreground hover:opacity-90"
        >
          ← Back
        </Link>
      </div>

      {/* Main two-column layout */}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Left: description + how-to */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="mb-2 text-2xl font-semibold">Overview</h2>
            <p className="text-sm text-muted-foreground">{ex.description}</p>
          </section>

          {ex.steps.length > 0 && (
            <section className="rounded-2xl border border-border bg-card p-5">
              <h3 className="mb-3 text-xl font-semibold">How to do</h3>
              <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
                {ex.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </section>
          )}

          {ex.benefits && (
            <section className="rounded-2xl border border-border bg-card p-5">
              <h3 className="mb-3 text-xl font-semibold">Benefits</h3>
              <p className="text-sm text-muted-foreground">{ex.benefits}</p>
            </section>
          )}
        </div>

        {/* Right: preview + meta */}
        <aside className="space-y-4">
          <section className="rounded-2xl border border-border bg-card p-0 overflow-hidden">
            <div className="border-b border-border px-4 py-3 text-sm font-semibold">
              Preview
            </div>
            <div className="flex items-center justify-center p-4 relative">
              {ex.image ? (
                <div className="relative w-full max-h-[360px]">
                  <Image
                    src={ex.image}
                    alt={ex.name}
                    width={400}
                    height={360}
                    className="max-h-[360px] w-full object-contain"
                    unoptimized={ex.image.includes('.gif')}
                  />
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">No preview</div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card">
            <div className="border-b border-border px-4 py-3 text-sm font-semibold">
              Muscle Groups
            </div>
            <ul className="space-y-2 p-4 text-sm text-muted-foreground">
              {ex.muscleGroups.map((m) => (
                <li key={m} className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-primary" />
                  {m}
                </li>
              ))}
            </ul>
          </section>

          {ex.equipmentList.length > 0 && (
            <section className="rounded-2xl border border-border bg-card">
              <div className="border-b border-border px-4 py-3 text-sm font-semibold">
                Equipment
              </div>
              <ul className="space-y-2 p-4 text-sm text-muted-foreground">
                {ex.equipmentList.map((e: string) => (
                  <li key={e} className="flex items-center gap-2">
                    <span className="inline-block h-2 w-2 rounded-full bg-accent" />
                    {e}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* <Actions /> */}
        </aside>
      </div>
    </div>
  );
}
