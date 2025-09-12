/**
 * Unit tests for useWorkoutFilters hook
 */

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkoutFilters } from '../useWorkoutFilters';

// Mock Next.js navigation
const mockPush = vi.fn();
const mockSearchParams = new URLSearchParams();
const mockPathname = '/workouts';

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: mockPush }),
    useSearchParams: () => mockSearchParams,
    usePathname: () => mockPathname,
}));

// Mock debounced search hook
const mockDebouncedSearch = vi.fn();
vi.mock('../useDebouncedSearch', () => ({
    useAdvancedDebouncedSearch: (value: string) => ({
        debouncedValue: mockDebouncedSearch(value) || value,
        isPending: false,
    }),
}));

describe('useWorkoutFilters', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockSearchParams.clear();
        mockDebouncedSearch.mockImplementation((value) => value);
    });

    describe('Initial State', () => {
        it('should initialize with default filters when no URL params', () => {
            const { result } = renderHook(() => useWorkoutFilters());

            expect(result.current.filters).toEqual({
                page: 1,
                limit: 20,
                search: '',
                difficulty: undefined,
                goal: undefined,
                sortBy: 'name',
                sortOrder: 'asc'
            });
        });

        it('should initialize with URL params when present', () => {
            mockSearchParams.set('page', '2');
            mockSearchParams.set('search', 'test workout');
            mockSearchParams.set('difficulty', 'INTERMEDIATE');
            mockSearchParams.set('goal', 'STRENGTH');

            const { result } = renderHook(() => useWorkoutFilters());

            expect(result.current.filters).toEqual({
                page: 2,
                limit: 20,
                search: 'test workout',
                difficulty: DifficultyLevel.INTERMEDIATE,
                goal: WorkoutGoal.STRENGTH,
                sortBy: 'name',
                sortOrder: 'asc'
            });
        });
    });

    describe('Filter Updates', () => {
        it('should update search filter and reset page', () => {
            const { result } = renderHook(() => useWorkoutFilters());

            act(() => {
                result.current.updateFilters({ search: 'new search' });
            });

            expect(result.current.filters.search).toBe('new search');
            expect(result.current.filters.page).toBe(1);
        });

        it('should update difficulty filter', () => {
            const { result } = renderHook(() => useWorkoutFilters());

            act(() => {
                result.current.updateFilters({ difficulty: DifficultyLevel.ADVANCED });
            });

            expect(result.current.filters.difficulty).toBe(DifficultyLevel.ADVANCED);
        });

        it('should update goal filter', () => {
            const { result } = renderHook(() => useWorkoutFilters());

            act(() => {
                result.current.updateFilters({ goal: WorkoutGoal.CARDIO });
            });

            expect(result.current.filters.goal).toBe(WorkoutGoal.CARDIO);
        });

        it('should update page without resetting other filters', () => {
            const { result } = renderHook(() => useWorkoutFilters());

            act(() => {
                result.current.updateFilters({ search: 'test' });
            });

            act(() => {
                result.current.updateFilters({ page: 3 });
            });

            expect(result.current.filters.page).toBe(3);
            expect(result.current.filters.search).toBe('test');
        });
    });

    describe('URL Synchronization', () => {
        it('should update URL when filters change', () => {
            const { result } = renderHook(() => useWorkoutFilters());

            act(() => {
                result.current.updateFilters({
                    search: 'test workout',
                    difficulty: DifficultyLevel.BEGINNER
                });
            });

            expect(mockPush).toHaveBeenCalledWith(
                expect.stringContaining('search=test+workout')
            );
            expect(mockPush).toHaveBeenCalledWith(
                expect.stringContaining('difficulty=BEGINNER')
            );
        });

        it('should clear URL params when filters are reset', () => {
            const { result } = renderHook(() => useWorkoutFilters());

            act(() => {
                result.current.resetFilters();
            });

            expect(mockPush).toHaveBeenCalledWith('/workouts');
        });
    });

    describe('Debounced Search', () => {
        it('should use debounced search value', () => {
            mockDebouncedSearch.mockReturnValue('debounced value');

            const { result } = renderHook(() => useWorkoutFilters());

            act(() => {
                result.current.updateFilters({ search: 'original value' });
            });

            expect(mockDebouncedSearch).toHaveBeenCalledWith('original value');
        });
    });
});