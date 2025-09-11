/**
 * Unit tests for useWorkoutData hook
 */

import type { ExerciseFilters, ExerciseListResponse, FilterOptionsResponse } from '@/types/workout';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useExerciseDetails, useWorkoutData, useWorkoutSearch } from '../useWorkoutData';

// Mock tRPC
const mockExercisesList = vi.fn();
const mockExercisesSearch = vi.fn();
const mockExercisesGetById = vi.fn();
const mockGetFilterOptions = vi.fn();
const mockPrefetchQuery = vi.fn();

vi.mock('@/trpc/provider', () => ({
    api: {
        workout: {
            exercises: {
                list: {
                    useQuery: mockExercisesList,
                    usePrefetchQuery: mockPrefetchQuery,
                },
                search: {
                    useQuery: mockExercisesSearch,
                },
                getById: {
                    useQuery: mockExercisesGetById,
                },
                getFilterOptions: {
                    useQuery: mockGetFilterOptions,
                },
            },
        },
    },
}));

// Test data
const mockExercises = [
    {
        id: '1',
        name: 'Push-up',
        bodyPart: 'chest',
        equipment: 'body weight',
        gifUrl: 'https://example.com/pushup.gif',
        target: 'pectorals',
        secondaryMuscles: ['triceps', 'deltoids'],
        instructions: ['Get into plank position', 'Lower body', 'Push up'],
    },
    {
        id: '2',
        name: 'Pull-up',
        bodyPart: 'back',
        equipment: 'pull-up bar',
        gifUrl: 'https://example.com/pullup.gif',
        target: 'lats',
        secondaryMuscles: ['biceps', 'rhomboids'],
        instructions: ['Hang from bar', 'Pull up', 'Lower down'],
    },
];

const mockExerciseListResponse: ExerciseListResponse = {
    exercises: mockExercises,
    pagination: {
        page: 1,
        limit: 20,
        total: 50,
        hasNext: true,
        hasPrevious: false,
    },
    filters: {
        muscles: [],
        equipment: [],
        difficulty: [],
        goals: [],
        bodyParts: [],
    },
};

const mockFilterOptions: FilterOptionsResponse = {
    muscles: ['chest', 'back', 'legs'],
    equipment: ['barbell', 'dumbbell', 'body weight'],
    bodyParts: ['chest', 'back', 'legs'],
    difficulties: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
    goals: ['MUSCLE_GAIN', 'STRENGTH', 'ENDURANCE'],
};

const defaultFilters: ExerciseFilters = {
    page: 1,
    limit: 20,
    sortBy: 'name',
    sortOrder: 'asc',
    muscles: [],
    equipment: [],
    difficulty: [],
    goals: [],
    bodyParts: [],
};

describe('useWorkoutData', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        // Default mock implementations
        mockExercisesList.mockReturnValue({
            data: mockExerciseListResponse,
            isLoading: false,
            isFetching: false,
            isRefetching: false,
            error: null,
            refetch: vi.fn(),
        });

        mockGetFilterOptions.mockReturnValue({
            data: mockFilterOptions,
            isLoading: false,
            error: null,
            refetch: vi.fn(),
        });
    });

    describe('Basic Functionality', () => {
        it('should return exercise data and filter options', () => {
            const { result } = renderHook(() => useWorkoutData(defaultFilters));

            expect(result.current.exercises).toEqual(mockExercises);
            expect(result.current.filterOptions).toEqual(mockFilterOptions);
            expect(result.current.pagination).toEqual(mockExerciseListResponse.pagination);
        });

        it('should call tRPC queries with correct parameters', () => {
            const filters = { ...defaultFilters, page: 2, muscles: ['chest'] };
            renderHook(() => useWorkoutData(filters));

            expect(mockExercisesList).toHaveBeenCalledWith(filters, expect.objectContaining({
                staleTime: 5 * 60 * 1000,
                cacheTime: 30 * 60 * 1000,
                keepPreviousData: true,
                enabled: true,
            }));

            expect(mockGetFilterOptions).toHaveBeenCalledWith(undefined, expect.objectContaining({
                staleTime: 60 * 60 * 1000,
                cacheTime: 2 * 60 * 60 * 1000,
            }));
        });

        it('should disable query when filters are invalid', () => {
            const invalidFilters = { ...defaultFilters, page: 0 };
            renderHook(() => useWorkoutData(invalidFilters));

            expect(mockExercisesList).toHaveBeenCalledWith(
                invalidFilters,
                expect.objectContaining({ enabled: false })
            );
        });
    });

    describe('Loading States', () => {
        it('should handle initial loading state', () => {
            mockExercisesList.mockReturnValue({
                data: undefined,
                isLoading: true,
                isFetching: true,
                isRefetching: false,
                error: null,
                refetch: vi.fn(),
            });

            const { result } = renderHook(() => useWorkoutData(defaultFilters));

            expect(result.current.isInitialLoading).toBe(true);
            expect(result.current.isLoadingMore).toBe(false);
        });

        it('should handle loading more state', () => {
            mockExercisesList.mockReturnValue({
                data: mockExerciseListResponse,
                isLoading: false,
                isFetching: true,
                isRefetching: false,
                error: null,
                refetch: vi.fn(),
            });

            const { result } = renderHook(() => useWorkoutData(defaultFilters));

            expect(result.current.isInitialLoading).toBe(false);
            expect(result.current.isLoadingMore).toBe(true);
        });

        it('should handle refetching state', () => {
            mockExercisesList.mockReturnValue({
                data: mockExerciseListResponse,
                isLoading: false,
                isFetching: false,
                isRefetching: true,
                error: null,
                refetch: vi.fn(),
            });

            const { result } = renderHook(() => useWorkoutData(defaultFilters));

            expect(result.current.isRefetching).toBe(true);
        });
    });

    describe('Error Handling', () => {
        it('should handle exercise query errors', () => {
            const error = new Error('Failed to fetch exercises');
            mockExercisesList.mockReturnValue({
                data: undefined,
                isLoading: false,
                isFetching: false,
                isRefetching: false,
                error,
                refetch: vi.fn(),
            });

            const { result } = renderHook(() => useWorkoutData(defaultFilters));

            expect(result.current.hasError).toBe(true);
            expect(result.current.error).toBe(error);
        });

        it('should handle filter options query errors', () => {
            const error = new Error('Failed to fetch filter options');
            mockGetFilterOptions.mockReturnValue({
                data: undefined,
                isLoading: false,
                error,
                refetch: vi.fn(),
            });

            const { result } = renderHook(() => useWorkoutData(defaultFilters));

            expect(result.current.hasError).toBe(true);
            expect(result.current.error).toBe(error);
        });
    });

    describe('Pagination', () => {
        it('should provide correct pagination info', () => {
            const { result } = renderHook(() => useWorkoutData(defaultFilters));

            expect(result.current.hasNextPage).toBe(true);
            expect(result.current.hasPreviousPage).toBe(false);
        });

        it('should provide prefetch functions when applicable', () => {
            const { result } = renderHook(() => useWorkoutData(defaultFilters));

            expect(result.current.prefetchNext).toBeDefined();
            expect(result.current.prefetchPrevious).toBeUndefined(); // page 1 has no previous
        });

        it('should not provide prefetch next when no next page', () => {
            mockExercisesList.mockReturnValue({
                data: {
                    ...mockExerciseListResponse,
                    pagination: {
                        ...mockExerciseListResponse.pagination,
                        hasNext: false,
                    },
                },
                isLoading: false,
                isFetching: false,
                isRefetching: false,
                error: null,
                refetch: vi.fn(),
            });

            const { result } = renderHook(() => useWorkoutData(defaultFilters));

            expect(result.current.prefetchNext).toBeUndefined();
        });
    });

    describe('Utility Functions', () => {
        it('should provide refetch function', () => {
            const mockRefetch = vi.fn();
            mockExercisesList.mockReturnValue({
                data: mockExerciseListResponse,
                isLoading: false,
                isFetching: false,
                isRefetching: false,
                error: null,
                refetch: mockRefetch,
            });

            const { result } = renderHook(() => useWorkoutData(defaultFilters));

            result.current.refetch();
            expect(mockRefetch).toHaveBeenCalled();
        });

        it('should provide invalidate function', () => {
            const mockExercisesRefetch = vi.fn();
            const mockFilterRefetch = vi.fn();

            mockExercisesList.mockReturnValue({
                data: mockExerciseListResponse,
                isLoading: false,
                isFetching: false,
                isRefetching: false,
                error: null,
                refetch: mockExercisesRefetch,
            });

            mockGetFilterOptions.mockReturnValue({
                data: mockFilterOptions,
                isLoading: false,
                error: null,
                refetch: mockFilterRefetch,
            });

            const { result } = renderHook(() => useWorkoutData(defaultFilters));

            result.current.invalidate();
            expect(mockExercisesRefetch).toHaveBeenCalled();
            expect(mockFilterRefetch).toHaveBeenCalled();
        });
    });
});

describe('useWorkoutSearch', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        mockExercisesSearch.mockReturnValue({
            data: mockExerciseListResponse,
            isFetching: false,
            error: null,
        });
    });

    it('should search exercises with minimum query length', () => {
        const { result } = renderHook(() => useWorkoutSearch('push'));

        expect(mockExercisesSearch).toHaveBeenCalledWith(
            expect.objectContaining({
                search: 'push',
                page: 1,
                limit: 20,
            }),
            expect.objectContaining({
                enabled: true,
            })
        );

        expect(result.current.searchResults).toEqual(mockExercises);
    });

    it('should not search with short query', () => {
        renderHook(() => useWorkoutSearch('p'));

        expect(mockExercisesSearch).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({
                enabled: false,
            })
        );
    });

    it('should include additional filters in search', () => {
        const additionalFilters = { muscles: ['chest'], difficulty: ['BEGINNER'] };
        renderHook(() => useWorkoutSearch('push', additionalFilters));

        expect(mockExercisesSearch).toHaveBeenCalledWith(
            expect.objectContaining({
                search: 'push',
                muscles: ['chest'],
                difficulty: ['BEGINNER'],
            }),
            expect.anything()
        );
    });

    it('should handle search loading state', () => {
        mockExercisesSearch.mockReturnValue({
            data: mockExerciseListResponse,
            isFetching: true,
            error: null,
        });

        const { result } = renderHook(() => useWorkoutSearch('push'));

        expect(result.current.isSearching).toBe(true);
    });

    it('should handle search errors', () => {
        const error = new Error('Search failed');
        mockExercisesSearch.mockReturnValue({
            data: undefined,
            isFetching: false,
            error,
        });

        const { result } = renderHook(() => useWorkoutSearch('push'));

        expect(result.current.searchError).toBe(error);
        expect(result.current.hasSearchResults).toBe(false);
    });
});

describe('useExerciseDetails', () => {
    const mockExercise = mockExercises[0];

    beforeEach(() => {
        vi.clearAllMocks();

        mockExercisesGetById.mockReturnValue({
            data: mockExercise,
            isLoading: false,
            error: null,
            refetch: vi.fn(),
        });
    });

    it('should fetch exercise details when ID is provided', () => {
        const { result } = renderHook(() => useExerciseDetails('1'));

        expect(mockExercisesGetById).toHaveBeenCalledWith(
            { id: '1' },
            expect.objectContaining({
                enabled: true,
            })
        );

        expect(result.current.exercise).toEqual(mockExercise);
    });

    it('should not fetch when ID is null', () => {
        renderHook(() => useExerciseDetails(null));

        expect(mockExercisesGetById).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({
                enabled: false,
            })
        );
    });

    it('should handle loading state', () => {
        mockExercisesGetById.mockReturnValue({
            data: undefined,
            isLoading: true,
            error: null,
            refetch: vi.fn(),
        });

        const { result } = renderHook(() => useExerciseDetails('1'));

        expect(result.current.isLoading).toBe(true);
    });

    it('should handle errors', () => {
        const error = new Error('Exercise not found');
        mockExercisesGetById.mockReturnValue({
            data: undefined,
            isLoading: false,
            error,
            refetch: vi.fn(),
        });

        const { result } = renderHook(() => useExerciseDetails('1'));

        expect(result.current.error).toBe(error);
    });

    it('should provide refetch function', () => {
        const mockRefetch = vi.fn();
        mockExercisesGetById.mockReturnValue({
            data: mockExercise,
            isLoading: false,
            error: null,
            refetch: mockRefetch,
        });

        const { result } = renderHook(() => useExerciseDetails('1'));

        result.current.refetch();
        expect(mockRefetch).toHaveBeenCalled();
    });
});