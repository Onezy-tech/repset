'use client';
import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, useParams } from 'next/navigation';

const API_BASE =
  process.env.NEXT_PUBLIC_EXERCISE_API_BASE ??
  'https://onezy-exercisedb.vercel.app/api/v1';

type Exercise = {
  id?: string | number;
  _id?: string;
  slug?: string;
  name: string;
  muscle?: string;
  target?: string;
  bodyPart?: string;
  primaryMuscles?: string[];
  equipment?: string | { name?: string };
  equipment_name?: string;
  equipmentName?: string;
  difficulty?: string;
  image?: string;
  images?: string[];
  gifUrl?: string;
  instructions?: string;
};

const GOALS = [
  { label: 'Weight Loss', value: 'weight_loss' },
  { label: 'Weight Gain', value: 'weight_gain' },
  { label: 'Muscle Gain', value: 'muscle_gain' },
  { label: 'Flexibility', value: 'flexibility' },
];

const GOAL_MUSCLE_MAP: Record<string, string[]> = {
  weight_loss: ['cardio', 'full', 'legs', 'core'],
  weight_gain: ['chest', 'back', 'legs', 'arms', 'shoulder'],
  muscle_gain: ['chest', 'back', 'legs', 'arms', 'shoulder'],
  flexibility: ['stretch', 'mobility', 'yoga'],
};
const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];

/* ---------- helpers ---------- */
const pickArray = (data: any) =>
  Array.isArray(data)
    ? data
    : data?.exercises ?? data?.muscles ?? data?.equipments ?? data?.data ?? [];

const toStringList = (arr: any[]) =>
  arr.map(x => (typeof x === 'string' ? x : x?.name ?? x?.label ?? ''))
     .filter(Boolean) as string[];

function useDebounced<T>(value: T, delay = 400) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export default function ExercisesExplorerPage() {
  const router = useRouter();
  const params = useSearchParams();

  // URL state
  const [query, setQuery] = React.useState(params.get('q') ?? '');
  const [muscle, setMuscle] = React.useState(params.get('muscle') ?? '');
  const [equipment, setEquipment] = React.useState(params.get('equipment') ?? '');
  const [difficulty, setDifficulty] = React.useState(params.get('difficulty') ?? '');
  const [goal, setGoal] = React.useState(params.get('goal') ?? '');

  // options
  const [muscles, setMuscles] = React.useState<string[]>([]);
  const [equipments, setEquipments] = React.useState<string[]>([]);

  // data
  const [items, setItems] = React.useState<Exercise[]>([]);
  const [page, setPage] = React.useState(0);
  const [hasMore, setHasMore] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  const LIMIT = 24;
  const debouncedQuery = useDebounced(query, 450);

  // sentinel for infinite scroll
  const loadMoreRef = React.useRef<HTMLDivElement | null>(null);

  // fetch filter options
  React.useEffect(() => {
    (async () => {
      try {
        const [mRes, eRes] = await Promise.all([
          fetch(`${API_BASE}/muscles`, { cache: 'no-store' }).then(r => r.json()),
          fetch(`${API_BASE}/equipments`, { cache: 'no-store' }).then(r => r.json()),
        ]);
        setMuscles(toStringList(pickArray(mRes)).sort((a, b) => a.localeCompare(b)));
        setEquipments(toStringList(pickArray(eRes)).sort((a, b) => a.localeCompare(b)));
      } catch {/* ignore */}
    })();
  }, []);

  // sync URL with filters
  React.useEffect(() => {
    const sp = new URLSearchParams();
    if (debouncedQuery) sp.set('q', debouncedQuery);
    if (muscle) sp.set('muscle', muscle);
    if (equipment) sp.set('equipment', equipment);
    if (difficulty) sp.set('difficulty', difficulty);
    if (goal) sp.set('goal', goal);
  const qs = sp.toString();
  }, [debouncedQuery, muscle, equipment, difficulty, goal]);

  // reset on filter changes
  React.useEffect(() => {
    setItems([]);
    setPage(0);
    setHasMore(true);
  }, [debouncedQuery, muscle, equipment, difficulty, goal]);

  // fetch page (supports backend or client-side pagination)
  React.useEffect(() => {
    (async () => {
      if (!hasMore || loading) return;
      setLoading(true); setError('');

      try {
        const search = new URLSearchParams({ offset: String(page * LIMIT), limit: String(LIMIT) });
        let endpoint = `${API_BASE}/exercises`;

        if (debouncedQuery) {
          endpoint = `${API_BASE}/exercises/search`;
          search.set('q', debouncedQuery);
          search.set('threshold', '0.3');
        } else if (muscle || equipment || difficulty) {
          endpoint = `${API_BASE}/exercises/filter`;
          if (muscle) search.set('muscle', muscle);
          if (equipment) search.set('equipment', equipment);
          if (difficulty) search.set('difficulty', difficulty);
        }

        const res = await fetch(`${endpoint}?${search.toString()}`, { cache: 'no-store' });
        if (!res.ok) throw new Error('Failed to fetch exercises');

        const raw = pickArray(await res.json()) as Exercise[];

        // Client-side slice if server ignores offset/limit
        let arr: Exercise[] = raw;
        if (raw.length > LIMIT) {
          const start = page * LIMIT;
          arr = raw.slice(start, start + LIMIT);
          if (start + LIMIT >= raw.length) setHasMore(false);
        } else {
          if (raw.length < LIMIT) setHasMore(false);
        }

        // client-side "goal" filter
        if (goal) {
          const keys = GOAL_MUSCLE_MAP[goal] ?? [];
          arr = arr.filter((ex) => {
            const hay = `${ex.muscle ?? ''} ${ex.target ?? ''} ${ex.bodyPart ?? ''} ${
              Array.isArray(ex.primaryMuscles) ? ex.primaryMuscles.join(' ') : ''
            } ${ex.name ?? ''} ${ex.instructions ?? ''}`.toLowerCase();
            return keys.some(k => hay.includes(k));
          });
        }

        setItems(prev => [...prev, ...arr]);
      } catch (e: any) {
        setError(e?.message ?? 'Failed to fetch exercises');
      } finally {
        setLoading(false);
      }
    })();
  }, [page, debouncedQuery, muscle, equipment, difficulty, goal, hasMore, loading, router]);

  // intersection observer for infinite scroll
  React.useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          setPage(p => p + 1);
        }
      },
      { root: null, rootMargin: '800px 0px', threshold: 0 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasMore, loading]);

  const resetAll = () => {
    setQuery(''); setMuscle(''); setEquipment(''); setDifficulty(''); setGoal('');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 bg-background text-foreground">
      <header className="mb-5">
        <h1 className="text-3xl font-semibold tracking-tight">Explore Exercises</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Search and filter by target muscle, equipment, difficulty, or goal.
        </p>
      </header>

      {/* Controls */}
      <div className="mb-5 grid gap-3 md:grid-cols-5">
        <div className="md:col-span-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search exercises (e.g., cable crunch, squat)…"
            className="w-full rounded-lg border border-border bg-card px-3 py-2 text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <select
          value={muscle}
          onChange={(e) => setMuscle(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2 text-foreground focus:ring-2 focus:ring-ring"
        >
          <option value="">Target Muscle: All</option>
          {muscles.map(m => <option key={m} value={m}>{m}</option>)}
        </select>

        <select
          value={equipment}
          onChange={(e) => setEquipment(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2 text-foreground focus:ring-2 focus:ring-ring"
        >
          <option value="">Equipment: All</option>
          {equipments.map(eq => <option key={eq} value={eq}>{eq}</option>)}
        </select>

        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2 text-foreground focus:ring-2 focus:ring-ring"
        >
          <option value="">Difficulty: All</option>
          {DIFFICULTIES.map(d => <option key={d} value={d}>{d}</option>)}
        </select>

        <select
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2 text-foreground focus:ring-2 focus:ring-ring md:col-span-1"
        >
          <option value="">Goal: All</option>
          {GOALS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
        </select>
      </div>

      <div className="mb-6 flex items-center gap-3">
        <button
          onClick={resetAll}
          className="rounded-lg border border-border bg-secondary px-3 py-2 text-secondary-foreground hover:opacity-90"
        >
          Reset
        </button>
        <span className="text-sm text-muted-foreground">
          Showing {items.length} {items.length === 1 ? 'exercise' : 'exercises'}
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-xl border border-destructive bg-destructive/10 px-4 py-2 text-sm text-destructive-foreground">
          {error}
        </div>
      )}

      {/* Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((ex: any, idx) => (
          <ExerciseCard key={String(ex.id ?? ex._id ?? ex.slug ?? idx)} ex={ex} />
        ))}
      </div>

      {/* Sentinel for infinite scroll */}
      <div ref={loadMoreRef} className="h-10" />

      {/* Bottom UI */}
      <div className="mt-6 flex justify-center">
        {loading && <span className="text-sm text-muted-foreground">Loading more…</span>}
        {!hasMore && items.length > 0 && (
          <span className="text-sm text-muted-foreground">You’ve reached the end.</span>
        )}
        {!loading && items.length === 0 && (
          <p className="mt-6 text-center text-sm text-muted-foreground">No exercises found.</p>
        )}
      </div>
    </div>
  );
}

function ExerciseCard({ ex }: { ex: Exercise }) {
  const { gymId } = useParams<{ gymId: string }>();
  const img =
    ex.image ??
    (Array.isArray(ex.images) && ex.images.length > 0 ? ex.images[0] : undefined) ??
    ex.gifUrl;

  const muscleText =
    ex.muscle ??
    (Array.isArray(ex.primaryMuscles) && ex.primaryMuscles[0]) ??
    ex.target ??
    ex.bodyPart ??
    '—';

  const equipmentText =
    (typeof ex.equipment === 'string' ? ex.equipment : ex.equipment?.name) ??
    ex.equipment_name ??
    ex.equipmentName ??
    '—';

  // robust id/slug with fallback to name; append q for details fallback
  const idOrSlug = (ex as any).slug ?? (ex as any).id ?? (ex as any)._id ?? null;
  const param = (idOrSlug ?? ex.name) as string;
  const queryPart = ex.name ? `?q=${encodeURIComponent(ex.name)}` : '';
  const href = gymId && param
    ? `/${encodeURIComponent(String(gymId))}/member/me/workouts/${encodeURIComponent(String(param))}${queryPart}`
    : null;

  return (
    <article className="relative rounded-2xl border border-border bg-card p-4 shadow transition hover:shadow-lg">
      {/* full-card click target */}
      {href && (
        <Link
          href={href}
          aria-label={`View details for ${ex.name}`}
          className="absolute inset-0 z-10 cursor-pointer"
        >
          <span aria-hidden="true" />
        </Link>
      )}

      <div className="flex items-start gap-4">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-secondary">
          {img ? (
            <img
              src={img}
              alt={ex.name}
              className="h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
              No Image
            </div>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold">{ex.name}</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            <strong className="text-foreground">Muscle:</strong> {muscleText}
            {'  '}|{'  '}
            <strong className="text-foreground">Equipment:</strong> {equipmentText}
            {ex.difficulty ? (
              <>
                {'  '}|{'  '}<strong className="text-foreground">Difficulty:</strong> {ex.difficulty}
              </>
            ) : null}
          </p>
          {ex.instructions && (
            <p className="mt-2 line-clamp-3 text-xs text-muted-foreground">{ex.instructions}</p>
          )}
        </div>
      </div>
    </article>
  );
}
