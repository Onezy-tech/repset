'use client';

import { ReactNode } from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import {
    ExerciseCardErrorFallback,
    ExerciseListErrorFallback,
    WorkoutFiltersErrorFallback,
    WorkoutSectionGenericErrorFallback,
    WorkoutStatsErrorFallback
} from './WorkoutErrorFallbacks';

// =====================================
// Enhanced Workout Error Boundaries with Specialized Fallbacks
// =====================================

interface EnhancedErrorBoundaryProps {
    children: ReactNode;
    onClearFilters?: () => void;
    onGoHome?: () => void;
    sectionName?: string;
}

/**
 * Error boundary specifically for exercise list sections
 */
export function ExerciseListErrorBoundary({
    children,
    onClearFilters,
    onGoHome
}: EnhancedErrorBoundaryProps) {
    return (
        <ErrorBoundary
            level="section"
            fallback={({ error, retry }) => (
                <ExerciseListErrorFallback
                    error={error}
                    retry={retry}
                    onClearFilters={onClearFilters}
                    onGoHome={onGoHome}
                />
            )}
            resetOnPropsChange={true}
        >
            {children}
        </ErrorBoundary>
    );
}

/**
 * Error boundary specifically for individual exercise cards
 */
export function ExerciseCardErrorBoundary({ children }: { children: ReactNode }) {
    return (
        <ErrorBoundary
            level="component"
            fallback={({ error, retry }) => (
                <ExerciseCardErrorFallback error={error} retry={retry} />
            )}
            resetOnPropsChange={true}
        >
            {children}
        </ErrorBoundary>
    );
}

/**
 * Error boundary specifically for workout stats section
 */
export function WorkoutStatsErrorBoundary({ children }: { children: ReactNode }) {
    return (
        <ErrorBoundary
            level="section"
            fallback={({ error, retry }) => (
                <WorkoutStatsErrorFallback error={error} retry={retry} />
            )}
            resetOnPropsChange={true}
        >
            {children}
        </ErrorBoundary>
    );
}

/**
 * Error boundary specifically for workout filters section
 */
export function WorkoutFiltersErrorBoundary({ children }: { children: ReactNode }) {
    return (
        <ErrorBoundary
            level="section"
            fallback={({ error, retry }) => (
                <WorkoutFiltersErrorFallback error={error} retry={retry} />
            )}
            resetOnPropsChange={true}
        >
            {children}
        </ErrorBoundary>
    );
}

/**
 * Generic enhanced workout section error boundary
 */
export function EnhancedWorkoutSectionErrorBoundary({
    children,
    sectionName = 'section'
}: EnhancedErrorBoundaryProps) {
    return (
        <ErrorBoundary
            level="section"
            fallback={({ error, retry }) => (
                <WorkoutSectionGenericErrorFallback
                    error={error}
                    retry={retry}
                    sectionName={sectionName}
                />
            )}
            resetOnPropsChange={true}
        >
            {children}
        </ErrorBoundary>
    );
}