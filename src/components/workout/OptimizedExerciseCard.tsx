'use client';

import { ExternalExercise } from '@/types/workout';
import { motion } from 'framer-motion';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LazyExerciseImage } from './LazyExerciseImage';

interface OptimizedExerciseCardProps {
    exercise: ExternalExercise;
    index: number;
    isVisible: boolean;
    onExerciseClick: (exercise: ExternalExercise) => void;
    onExerciseFavorite: (exerciseId: string, isFavorited: boolean) => void;
    onExerciseStart: (exercise: ExternalExercise) => void;
    onExerciseAddToWorkout: (exercise: ExternalExercise) => void;
    onVisibilityChange: (exerciseId: string, isVisible: boolean) => void;
    staggerDelay: number;
    intersectionThreshold: number;
}

/**
 * Optimized exercise card with safe IntersectionObserver + lazy image.
 */
export const OptimizedExerciseCard = memo<OptimizedExerciseCardProps>(
    ({
        exercise,
        index,
        isVisible,
        onExerciseClick,
        onExerciseFavorite,
        onExerciseStart,
        onExerciseAddToWorkout,
        onVisibilityChange,
        staggerDelay,
        intersectionThreshold,
    }) => {
        const cardRef = useRef<HTMLDivElement>(null);

        const [isFavorited, setIsFavorited] = useState(false);
        const [isIntersecting, setIsIntersecting] = useState(false);

        // 🔐 Always use a stable string id across parent/child
        const id = useMemo(() => String(exercise.id ?? exercise.name), [exercise.id, exercise.name]);

        // Guard against noisy observer: only notify parent when the value actually changes.
        const lastReportedVisible = useRef<boolean | null>(null);

        useEffect(() => {
            if (!cardRef.current) return;

            const el = cardRef.current;
            const observer = new IntersectionObserver((entries) => {
                const entry = entries[0];
                if (!entry) return;

                const visible = entry.isIntersecting;

                // local state (guarded)
                setIsIntersecting(prev => (prev === visible ? prev : visible));

                // ✅ only notify parent when value actually changes
                if (lastReportedVisible.current !== visible) {
                    lastReportedVisible.current = visible;
                    onVisibilityChange(String(exercise.id ?? exercise.name), visible);
                }
            }, { threshold: intersectionThreshold, rootMargin: '50px' });

            observer.observe(el);
            return () => {
                observer.unobserve(el);
                observer.disconnect();
            };
        }, [exercise.id, exercise.name, onVisibilityChange, intersectionThreshold]);

        // Memoized display data
        const muscleText = exercise.target || exercise.bodyPart || '—';
        const equipmentText = useMemo(() => {
            const eq = (exercise as any).equipment;
            if (!eq) return '—';
            if (typeof eq === 'string') return eq;
            if (typeof eq === 'object' && eq.name) return eq.name;
            return '—';
        }, [exercise]);

        const displayedSecondary = useMemo(
            () => exercise.secondaryMuscles?.slice(0, 3) ?? [],
            [exercise.secondaryMuscles]
        );
        const extraCount = Math.max(0, (exercise.secondaryMuscles?.length ?? 0) - 3);

        // Handlers
        const handleCardClick = useCallback(
            (e: React.MouseEvent) => {
                e.preventDefault();
                onExerciseClick(exercise);
            },
            [exercise, onExerciseClick]
        );

        const handleFavoriteClick = useCallback(
            (e: React.MouseEvent) => {
                e.preventDefault();
                e.stopPropagation();
                setIsFavorited((prev) => {
                    const next = !prev;
                    onExerciseFavorite(id, next);
                    return next;
                });
            },
            [id, onExerciseFavorite]
        );

        const handleStartClick = useCallback(
            (e: React.MouseEvent) => {
                e.preventDefault();
                e.stopPropagation();
                onExerciseStart(exercise);
            },
            [exercise, onExerciseStart]
        );

        const handleAddToWorkoutClick = useCallback(
            (e: React.MouseEvent) => {
                e.preventDefault();
                e.stopPropagation();
                onExerciseAddToWorkout(exercise);
            },
            [exercise, onExerciseAddToWorkout]
        );

        return (
            <motion.div
                ref={cardRef}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * staggerDelay, ease: 'easeOut' }}
                whileHover={{ y: -8, transition: { duration: 0.3, ease: 'easeOut' } }}
                className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden hover:border-gray-700/50 transition-all duration-300 group cursor-pointer"
                onClick={handleCardClick}
            >
                {/* Image */}
                <div className="relative aspect-[4/3] overflow-hidden">
                    <motion.div
                        initial={{ scale: 1 }}
                        whileHover={{ scale: 1.05 }}
                        transition={{ duration: 0.4 }}
                        className="relative w-full h-full"
                    >
                        <LazyExerciseImage
                            // ✅ stable URL ONLY; never append Date.now()
                            src={exercise.gifUrl || (exercise as any).image || ''}
                            alt={exercise.name}
                            isVisible={isIntersecting}
                            priority={index < 4}
                        />
                    </motion.div>

                    {/* Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                    {/* Favorite */}
                    <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={handleFavoriteClick}
                        className="absolute top-3 right-3 w-8 h-8 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-black/70"
                        aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                    >
                        <motion.i
                            className={`${isFavorited ? 'ri-heart-fill text-red-500' : 'ri-heart-line text-white'} text-sm`}
                            animate={{ scale: isFavorited ? [1, 1.3, 1] : 1 }}
                            transition={{ duration: 0.3 }}
                        />
                    </motion.button>

                    {/* Quick stats */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileHover={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        className="absolute bottom-3 left-3 right-3 flex items-center justify-between"
                    >
                        <div className="flex items-center gap-2 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-lg">
                            <i className="ri-focus-3-line text-blue-400 text-xs" />
                            <span className="text-white text-xs truncate max-w-20">{muscleText}</span>
                        </div>
                        <div className="flex items-center gap-2 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-lg">
                            <i className="ri-tools-line text-orange-400 text-xs" />
                            <span className="text-white text-xs truncate max-w-20">{equipmentText}</span>
                        </div>
                    </motion.div>
                </div>

                {/* Content */}
                <div className="p-4">
                    <div className="mb-3">
                        <h3 className="text-white font-bold text-lg mb-1 group-hover:text-red-400 transition-colors duration-300 line-clamp-2">
                            {exercise.name}
                        </h3>
                        <div className="flex items-center gap-2 text-sm">
                            <span className="text-gray-400 truncate">{muscleText}</span>
                            <span className="text-gray-600">•</span>
                            <span className="text-gray-400 truncate">{equipmentText}</span>
                        </div>
                    </div>

                    {displayedSecondary.length > 0 && (
                        <div className="mb-4">
                            <div className="flex flex-wrap gap-1">
                                {displayedSecondary.map((m, i) => (
                                    <span
                                        key={i}
                                        className="px-2 py-1 bg-gray-800/50 border border-gray-700/50 rounded-md text-xs text-gray-300 truncate max-w-20"
                                    >
                                        {m}
                                    </span>
                                ))}
                                {extraCount > 0 && (
                                    <span className="px-2 py-1 bg-gray-800/50 border border-gray-700/50 rounded-md text-xs text-gray-400">
                                        +{extraCount} more
                                    </span>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="flex items-center gap-2">
                        <button
                            onClick={handleStartClick}
                            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors duration-300"
                            aria-label={`Start ${exercise.name} exercise`}
                        >
                            <i className="ri-play-circle-line" />
                            Start Exercise
                        </button>
                        <button
                            onClick={handleAddToWorkoutClick}
                            className="w-10 h-10 flex items-center justify-center bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 rounded-lg text-gray-400 hover:text-white transition-all duration-300"
                            aria-label={`Add ${exercise.name} to workout`}
                        >
                            <i className="ri-add-line" />
                        </button>
                    </div>
                </div>
            </motion.div>
        );
    }
);

OptimizedExerciseCard.displayName = 'OptimizedExerciseCard';
