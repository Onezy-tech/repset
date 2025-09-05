'use client';

import WorkoutFilters from '@/components/member/workouts/WorkoutFilters';
import WorkoutStats from '@/components/member/workouts/WorkoutStats';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import * as React from 'react';
import { useState } from 'react';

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
const LIMIT = 24;

/* ---------- helpers ---------- */
const pickArray = (data: any) =>
  Array.isArray(data)
    ? data
    : data?.exercises ?? data?.muscles ?? data?.equipments ?? data?.data ?? [];

const toStringList = (arr: any[]) =>
  arr
    .map((x) => (typeof x === 'string' ? x : x?.name ?? x?.label ?? ''))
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
  // filters
  const [query, setQuery] = React.useState('');
  const [muscle, setMuscle] = React.useState('');
  const [equipment, setEquipment] = React.useState('');
  const [difficulty, setDifficulty] = React.useState('');
  const [goal, setGoal] = React.useState('');

  // options
  const [muscles, setMuscles] = React.useState<string[]>([]);
  const [equipments, setEquipments] = React.useState<string[]>([]);

  // data + pagination
  const [items, setItems] = React.useState<Exercise[]>([]);
  const [page, setPage] = React.useState(0); // 0-based
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [hasNext, setHasNext] = React.useState(true);

  const debouncedQuery = useDebounced(query, 450);

  // fetch filter options
  React.useEffect(() => {
    (async () => {
      try {
        const [mRes, eRes] = await Promise.all([
          fetch(`${API_BASE}/muscles`, { cache: 'no-store' }).then((r) =>
            r.json()
          ),
          fetch(`${API_BASE}/equipments`, { cache: 'no-store' }).then((r) =>
            r.json()
          ),
        ]);
        setMuscles(
          toStringList(pickArray(mRes)).sort((a, b) => a.localeCompare(b))
        );
        setEquipments(
          toStringList(pickArray(eRes)).sort((a, b) => a.localeCompare(b))
        );
      } catch {
        /* ignore */
      }
    })();
  }, []);

  // fetch page of exercises
  const fetchPage = React.useCallback(
    async (pageNum: number) => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({
          offset: String(pageNum * LIMIT),
          limit: String(LIMIT),
          cb: String(Date.now()), // cache-busting for images
        });

        if (muscle) params.set('muscle', muscle);
        if (equipment) params.set('equipment', equipment);
        if (difficulty) params.set('difficulty', difficulty);
        if (debouncedQuery) {
          params.set('q', debouncedQuery);
          params.set('threshold', '0.3');
        }

        const res = await fetch(`${API_BASE}/exercises?${params.toString()}`, {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('Failed to fetch exercises');

        const raw = pickArray(await res.json()) as Exercise[];

        let filtered = raw;
        if (goal) {
          const keys = GOAL_MUSCLE_MAP[goal] ?? [];
          filtered = raw.filter((ex) => {
            const hay = `${ex.muscle ?? ''} ${ex.target ?? ''} ${
              ex.bodyPart ?? ''
            } ${
              Array.isArray(ex.primaryMuscles)
                ? ex.primaryMuscles.join(' ')
                : ''
            } ${ex.name ?? ''} ${ex.instructions ?? ''}`.toLowerCase();
            return keys.some((k) => hay.includes(k));
          });
        }

        setItems(filtered);
        setHasNext(raw.length === LIMIT);
      } catch (e: any) {
        setError(e?.message ?? 'Failed to fetch exercises');
      } finally {
        setLoading(false);
      }
    },
    [debouncedQuery, muscle, equipment, difficulty, goal]
  );

  React.useEffect(() => {
    fetchPage(page);
  }, [page, fetchPage]);

  const resetAll = () => {
    setQuery('');
    setMuscle('');
    setEquipment('');
    setDifficulty('');
    setGoal('');
    setPage(0);
  };

  const nextPage = () => setPage((p) => p + 1);
  const prevPage = () => setPage((p) => Math.max(0, p - 1));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 text-foreground">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold text-white mb-2">Exercise Explorer</h1>
        <p className="text-gray-400">Discover and track your fitness journey with our comprehensive exercise library</p>
      </motion.div>

      {/* Stats Section */}
      <div className="mb-8">
        <WorkoutStats />
      </div>

      {/* Filters Section */}
      <div className="mb-8">
        <WorkoutFilters
          onFilter={(filters) => {
            setQuery(filters.search);
            setMuscle(filters.muscle === 'All' ? '' : filters.muscle);
            setEquipment(filters.equipment === 'All' ? '' : filters.equipment);
            setDifficulty(filters.difficulty === 'All' ? '' : filters.difficulty);
            setPage(0);
          }}
          onReset={resetAll}
          totalExercises={items.length}
          searchQuery={query}
          selectedMuscle={muscle || 'All'}
          selectedEquipment={equipment || 'All'}
          selectedDifficulty={difficulty || 'All'}
        />
      </div>

      {/* Error */}
      {error && (
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400"
        >
          <div className="flex items-center gap-2">
            <i className="ri-error-warning-line"></i>
            {error}
          </div>
        </motion.div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <ExerciseSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Exercises Grid */}
      {!loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {items.map((ex, idx) => (
            <ExerciseCard
              key={String(ex.id ?? ex._id ?? ex.slug ?? idx)}
              ex={ex}
            />
          ))}
        </motion.div>
      )}

      {/* Empty State */}
      {!loading && items.length === 0 && !error && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-16"
        >
          <div className="w-24 h-24 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ri-search-line text-3xl text-gray-400"></i>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">No exercises found</h3>
          <p className="text-gray-400 mb-6">Try adjusting your search criteria or filters</p>
          <button
            onClick={resetAll}
            className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
          >
            Clear All Filters
          </button>
        </motion.div>
      )}

      {/* Pagination Controls */}
      {!loading && items.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-12 flex justify-center gap-4"
        >
          <button
            onClick={prevPage}
            disabled={page === 0}
            className="flex items-center gap-2 px-6 py-3 bg-gray-800/50 hover:bg-gray-700/50 disabled:opacity-50 disabled:cursor-not-allowed border border-gray-700/50 rounded-lg text-white font-medium transition-all duration-300 hover:border-gray-600/50"
          >
            <i className="ri-arrow-left-line"></i>
            Previous
          </button>
          
          <div className="flex items-center gap-2 px-4 py-3 bg-gray-900/50 border border-gray-800/50 rounded-lg">
            <span className="text-gray-400 text-sm">
              Page {page + 1}
            </span>
          </div>

          <button
            onClick={nextPage}
            disabled={!hasNext}
            className="flex items-center gap-2 px-6 py-3 bg-gray-800/50 hover:bg-gray-700/50 disabled:opacity-50 disabled:cursor-not-allowed border border-gray-700/50 rounded-lg text-white font-medium transition-all duration-300 hover:border-gray-600/50"
          >
            Next
            <i className="ri-arrow-right-line"></i>
          </button>
        </motion.div>
      )}
    </div>
  );
}

/* ---------- Exercise Card ---------- */
function ExerciseCard({ ex }: { ex: Exercise }) {
  const { gymId } = useParams<{ gymId: string }>();
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);

  const img =
    ex.image ??
    (Array.isArray(ex.images) && ex.images.length > 0
      ? ex.images[0]
      : undefined) ??
    ex.gifUrl;

  const muscleText =
    ex.muscle ??
    (Array.isArray(ex.primaryMuscles) && ex.primaryMuscles[0]) ??
    ex.target ??
    ex.bodyPart ??
    '—';

  const equipmentText =
    (typeof ex.equipment === 'string'
      ? ex.equipment
      : ex.equipment?.name) ??
    ex.equipment_name ??
    ex.equipmentName ??
    '—';

  const idOrSlug = ex.slug ?? ex.id ?? ex._id ?? null;
  const param = (idOrSlug ?? ex.name) as string;
  const href = gymId
    ? `/${encodeURIComponent(gymId)}/member/me/workouts/${encodeURIComponent(
        String(param)
      )}`
    : null;

  const difficultyColors = {
    Beginner: { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
    Intermediate: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30' },
    Advanced: { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' }
  };

  const difficultyColor = difficultyColors[ex.difficulty as keyof typeof difficultyColors];

  return (
    <motion.div
      whileHover={{ 
        y: -8,
        transition: { duration: 0.3, ease: "easeOut" }
      }}
      className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden hover:border-gray-700/50 transition-all duration-300 group cursor-pointer"
    >
      {href && (
        <Link href={href} className="block">
          {/* Image Container */}
          <div className="relative aspect-[4/3] overflow-hidden">
            <motion.div
              initial={{ scale: 1 }}
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.4 }}
              className="w-full h-full"
            >
              {img ? (
                <Image
                  src={`${img}?cb=${Date.now()}`}
                  alt={ex.name}
                  fill
                  className={`object-cover transition-all duration-500 ${
                    isImageLoaded ? 'opacity-100 blur-0' : 'opacity-0 blur-sm'
                  }`}
                  onLoad={() => setIsImageLoaded(true)}
                  unoptimized={img.includes('.gif')}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gray-800/50 text-xs text-gray-400">
                  No Image
                </div>
              )}
            </motion.div>
            
            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            
            {/* Favorite Button */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.preventDefault();
                setIsFavorited(!isFavorited);
              }}
              className="absolute top-3 right-3 w-8 h-8 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-black/70"
            >
              <motion.i
                className={`${isFavorited ? 'ri-heart-fill text-red-500' : 'ri-heart-line text-white'} text-sm`}
                animate={{ scale: isFavorited ? [1, 1.3, 1] : 1 }}
                transition={{ duration: 0.3 }}
              ></motion.i>
            </motion.button>

            {/* Difficulty Badge */}
            {ex.difficulty && difficultyColor && (
              <div className={`absolute top-3 left-3 px-2 py-1 ${difficultyColor.bg} ${difficultyColor.border} border rounded-full backdrop-blur-sm`}>
                <span className={`text-xs font-medium ${difficultyColor.text}`}>
                  {ex.difficulty}
                </span>
              </div>
            )}

            {/* Quick Stats Overlay */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileHover={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute bottom-3 left-3 right-3 flex items-center justify-between"
            >
              <div className="flex items-center gap-2 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-lg">
                <i className="ri-focus-3-line text-blue-400 text-xs"></i>
                <span className="text-white text-xs">{muscleText}</span>
              </div>
              <div className="flex items-center gap-2 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-lg">
                <i className="ri-tools-line text-orange-400 text-xs"></i>
                <span className="text-white text-xs">{equipmentText}</span>
              </div>
            </motion.div>
          </div>

          {/* Content */}
          <div className="p-4">
            {/* Title & Muscle Group */}
            <div className="mb-3">
              <h3 className="text-white font-bold text-lg mb-1 group-hover:text-red-400 transition-colors duration-300 line-clamp-2">
                {ex.name}
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-gray-400 text-sm">{muscleText}</span>
                <span className="text-gray-600">•</span>
                <span className="text-gray-400 text-sm">{equipmentText}</span>
              </div>
            </div>

            {/* Target Muscles */}
            {ex.primaryMuscles && ex.primaryMuscles.length > 0 && (
              <div className="mb-4">
                <div className="flex flex-wrap gap-1">
                  {ex.primaryMuscles.slice(0, 3).map((muscle, i) => (
                    <span
                      key={i}
                      className="px-2 py-1 bg-gray-800/50 border border-gray-700/50 rounded-md text-xs text-gray-300"
                    >
                      {muscle}
                    </span>
                  ))}
                  {ex.primaryMuscles.length > 3 && (
                    <span className="px-2 py-1 bg-gray-800/50 border border-gray-700/50 rounded-md text-xs text-gray-400">
                      +{ex.primaryMuscles.length - 3} more
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors duration-300">
                <i className="ri-play-circle-line"></i>
                Start Exercise
              </button>
              <button className="w-10 h-10 flex items-center justify-center bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 rounded-lg text-gray-400 hover:text-white transition-all duration-300">
                <i className="ri-add-line"></i>
              </button>
            </div>
          </div>
        </Link>
      )}
    </motion.div>
  );
}

/* ---------- Exercise Skeleton ---------- */
function ExerciseSkeleton() {
  return (
    <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden animate-pulse">
      {/* Image skeleton */}
      <div className="relative aspect-[4/3] bg-gray-800/50"></div>
      
      {/* Content skeleton */}
      <div className="p-4 space-y-3">
        {/* Title */}
        <div className="h-5 bg-gray-800/50 rounded-lg w-3/4"></div>
        
        {/* Subtitle */}
        <div className="h-3 bg-gray-800/50 rounded w-1/2"></div>
        
        {/* Tags */}
        <div className="flex gap-2">
          <div className="h-6 bg-gray-800/50 rounded-md w-16"></div>
          <div className="h-6 bg-gray-800/50 rounded-md w-12"></div>
          <div className="h-6 bg-gray-800/50 rounded-md w-14"></div>
        </div>
        
        {/* Button */}
        <div className="flex gap-2 pt-2">
          <div className="h-9 bg-gray-800/50 rounded-lg flex-1"></div>
          <div className="h-9 w-10 bg-gray-800/50 rounded-lg"></div>
        </div>
      </div>
    </div>
  );
}
