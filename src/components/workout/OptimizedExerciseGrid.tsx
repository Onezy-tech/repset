'use client';

import { ExternalExercise } from '@/types/workout';
import { motion } from 'framer-motion';
import { memo, useCallback, useMemo, useState } from 'react';
import { OptimizedExerciseCard } from './OptimizedExerciseCard';

interface OptimizedExerciseGridProps {
    exercises: ExternalExercise[];
    isLoading?: boolean;
    onExerciseClick?: (exercise: ExternalExercise) => void;
    onExerciseFavorite?: (exerciseId: string, isFavorited: boolean) => void;
    onExerciseStart?: (exercise: ExternalExercise) => void;
    onExerciseAddToWorkout?: (exercise: ExternalExercise) => void;
    className?: string;
}

/**
 * Optimized exercise grid component for 8-exercise page rendering
 * Implements performance optimizations for Requirements 6.1, 6.2, 6.3, 6.5
 */
export const OptimizedExerciseGrid = memo<OptimizedExerciseGridProps>(({
    exercises,
    isLoading = false,
    onExerciseClick,
    onExerciseFavorite,
    onExerciseStart,
    onExerciseAddToWorkout,
    className = '',
}) => {
    // Track which exercises are currently visible for lazy loading optimization
    const [visibleExercises, setVisibleExercises] = useState<Set<string>>(new Set());

    // Memoized grid configuration optimized for 8-exercise layout
    const gridConfig = useMemo(() => ({
        gridClasses: 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
        staggerDelay: 0.1,
        intersectionThreshold: 0.1,
    }), []);

    // Memoized exercise handlers to prevent unnecessary re-renders
    const handleExerciseClick = useCallback((exercise: ExternalExercise) => {
        onExerciseClick?.(exercise);
    }, [onExerciseClick]);

    const handleExerciseFavorite = useCallback((exerciseId: string, isFavorited: boolean) => {
        onExerciseFavorite?.(exerciseId, isFavorited);
    }, [onExerciseFavorite]);

    const handleExerciseStart = useCallback((exercise: ExternalExercise) => {
        onExerciseStart?.(exercise);
    }, [onExerciseStart]);

    const handleExerciseAddToWorkout = useCallback((exercise: ExternalExercise) => {
        onExerciseAddToWorkout?.(exercise);
    }, [onExerciseAddToWorkout]);

    // Callback for tracking visible exercises for lazy loading
    const handleExerciseVisible = useCallback((exerciseId: string, visible: boolean) => {
        const id = String(exerciseId); // normalize
        setVisibleExercises(prev => {
            const has = prev.has(id);

            // ✅ no-op when content wouldn't change
            if (visible && has) return prev;
            if (!visible && !has) return prev;

            // 🔁 actually change the set only when needed
            const next = new Set(prev);
            if (visible) next.add(id);
            else next.delete(id);
            return next;
        });
    }, []);


    // Memoized exercise cards with optimized rendering
    const exerciseCards = useMemo(() => {
        return exercises.map((exercise, index) => {
            const id = String(exercise.id ?? exercise.name); // 🔐 stable string id
            return (
                <OptimizedExerciseCard
                    key={id}
                    exercise={exercise}
                    index={index}
                    isVisible={visibleExercises.has(String(exercise.id ?? exercise.name))}
                    onExerciseClick={handleExerciseClick}
                    onExerciseFavorite={handleExerciseFavorite}
                    onExerciseStart={handleExerciseStart}
                    onExerciseAddToWorkout={handleExerciseAddToWorkout}
                    onVisibilityChange={handleExerciseVisible}
                    staggerDelay={gridConfig.staggerDelay}
                    intersectionThreshold={gridConfig.intersectionThreshold}
                />
            );
        });
    }, [
        exercises,
        visibleExercises,
        handleExerciseClick,
        handleExerciseFavorite,
        handleExerciseStart,
        handleExerciseAddToWorkout,
        handleExerciseVisible,
        gridConfig.staggerDelay,
        gridConfig.intersectionThreshold,
    ]);

    // Loading skeleton optimized for 8-exercise grid
    const loadingSkeleton = useMemo(() => {
        return Array.from({ length: 8 }).map((_, index) => (
            <ExerciseCardSkeleton key={`skeleton-${index}`} index={index} />
        ));
    }, []);

    if (isLoading) {
        return (
            <div className={`${gridConfig.gridClasses} ${className}`}>
                {loadingSkeleton}
            </div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className={`${gridConfig.gridClasses} ${className}`}
        >
            {exerciseCards}
        </motion.div>
    );
});

OptimizedExerciseGrid.displayName = 'OptimizedExerciseGrid';

/**
 * Optimized skeleton component for 8-exercise grid loading states
 */
const ExerciseCardSkeleton = memo<{ index: number }>(({ index }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: 0.4,
                delay: index * 0.1,
                ease: "easeOut"
            }}
            className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden animate-pulse"
        >
            {/* Image skeleton optimized for aspect ratio */}
            <div className="relative aspect-[4/3] bg-gray-800/50">
                <div className="absolute inset-0 bg-gradient-to-br from-gray-800/30 to-gray-900/30" />
            </div>

            {/* Content skeleton optimized for typical exercise card content */}
            <div className="p-4 space-y-3">
                {/* Title skeleton */}
                <div className="h-5 bg-gray-800/50 rounded-lg w-3/4" />

                {/* Subtitle skeleton */}
                <div className="h-3 bg-gray-800/50 rounded w-1/2" />

                {/* Tags skeleton optimized for typical tag count */}
                <div className="flex gap-2">
                    <div className="h-6 bg-gray-800/50 rounded-md w-16" />
                    <div className="h-6 bg-gray-800/50 rounded-md w-12" />
                    <div className="h-6 bg-gray-800/50 rounded-md w-14" />
                </div>

                {/* Button skeleton */}
                <div className="flex gap-2 pt-2">
                    <div className="h-9 bg-gray-800/50 rounded-lg flex-1" />
                    <div className="h-9 w-10 bg-gray-800/50 rounded-lg" />
                </div>
            </div>
        </motion.div>
    );
});

ExerciseCardSkeleton.displayName = 'ExerciseCardSkeleton';
