/**
 * Error Boundary Integration Tests
 * Tests the complete error boundary system including logging and reporting
 */

import { validateErrorBoundarySetup } from '@/lib/errorHandling/errorBoundaryUtils';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
    ExerciseCardErrorBoundary,
    ExerciseListErrorBoundary,
    WorkoutFiltersErrorBoundary,
    WorkoutStatsErrorBoundary
} from '../EnhancedWorkoutErrorBoundaries';
import {
    WorkoutComponentErrorBoundary,
    WorkoutPageErrorBoundary,
    WorkoutSectionErrorBoundary
} from '../ErrorBoundary';

// Mock the logger and error reporting
vi.mock('@/lib/monitoring/logger', () => ({
    logger: {
        error: vi.fn(),
        warn: vi.fn(),
        info: vi.fn(),
    },
}));

vi.mock('@/lib/errorHandling/errorReporting', () => ({
    reportBoundaryError: vi.fn(),
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
    },
    AnimatePresence: ({ children }: any) => children,
}));

// Test component that throws errors
const ThrowingComponent = ({ errorMessage = 'Test error' }) => {
    throw new Error(errorMessage);
};

const WorkingComponent = () => <div>Working component</div>;

describe('Error Boundary Integration', () => {
    it('should have all required error boundary components', () => {
        // Test that all error boundary components exist and can be imported
        expect(WorkoutPageErrorBoundary).toBeDefined();
        expect(WorkoutSectionErrorBoundary).toBeDefined();
        expect(WorkoutComponentErrorBoundary).toBeDefined();
        expect(ExerciseListErrorBoundary).toBeDefined();
        expect(ExerciseCardErrorBoundary).toBeDefined();
        expect(WorkoutStatsErrorBoundary).toBeDefined();
        expect(WorkoutFiltersErrorBoundary).toBeDefined();
    });

    it('should validate error boundary setup', () => {
        const validation = validateErrorBoundarySetup();

        expect(validation.hasErrorBoundaries).toBe(true);
        expect(validation.hasErrorReporting).toBe(true);
        expect(validation.hasLogging).toBe(true);
        expect(validation.issues).toHaveLength(0);
    });

    it('should render WorkoutSectionErrorBoundary with error fallback', () => {
        render(
            <WorkoutSectionErrorBoundary>
                <ThrowingComponent errorMessage="Section error" />
            </WorkoutSectionErrorBoundary>
        );

        expect(screen.getByText(/Error loading content/i)).toBeInTheDocument();
    });

    it('should render ExerciseListErrorBoundary with specialized fallback', () => {
        const mockClearFilters = vi.fn();
        const mockGoHome = vi.fn();

        render(
            <ExerciseListErrorBoundary
                onClearFilters={mockClearFilters}
                onGoHome={mockGoHome}
            >
                <ThrowingComponent errorMessage="Exercise list error" />
            </ExerciseListErrorBoundary>
        );

        expect(screen.getByText(/Unable to Load Exercises/i)).toBeInTheDocument();
        expect(screen.getByText(/Clear Filters/i)).toBeInTheDocument();
        expect(screen.getByText(/Go Home/i)).toBeInTheDocument();
    });

    it('should render ExerciseCardErrorBoundary with card-specific fallback', () => {
        render(
            <ExerciseCardErrorBoundary>
                <ThrowingComponent errorMessage="Exercise card error" />
            </ExerciseCardErrorBoundary>
        );

        expect(screen.getByText(/Failed to load exercise/i)).toBeInTheDocument();
        expect(screen.getByText(/Retry/i)).toBeInTheDocument();
    });

    it('should render WorkoutStatsErrorBoundary with stats-specific fallback', () => {
        render(
            <WorkoutStatsErrorBoundary>
                <ThrowingComponent errorMessage="Stats error" />
            </WorkoutStatsErrorBoundary>
        );

        expect(screen.getByText(/Stats unavailable/i)).toBeInTheDocument();
    });

    it('should render WorkoutFiltersErrorBoundary with filters-specific fallback', () => {
        render(
            <WorkoutFiltersErrorBoundary>
                <ThrowingComponent errorMessage="Filters error" />
            </WorkoutFiltersErrorBoundary>
        );

        expect(screen.getByText(/Filters unavailable/i)).toBeInTheDocument();
    });

    it('should render working components without error boundaries', () => {
        render(
            <WorkoutSectionErrorBoundary>
                <WorkingComponent />
            </WorkoutSectionErrorBoundary>
        );

        expect(screen.getByText('Working component')).toBeInTheDocument();
    });

    it('should handle nested error boundaries correctly', () => {
        render(
            <WorkoutPageErrorBoundary>
                <WorkoutSectionErrorBoundary>
                    <WorkoutComponentErrorBoundary>
                        <ThrowingComponent errorMessage="Nested error" />
                    </WorkoutComponentErrorBoundary>
                </WorkoutSectionErrorBoundary>
            </WorkoutPageErrorBoundary>
        );

        // The innermost error boundary should catch the error
        expect(screen.getByText(/Error loading content/i)).toBeInTheDocument();
    });
});