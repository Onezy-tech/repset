import type { ExerciseFilters } from '@/types/workout';
import { act, renderHook } from '@testing-library/react';
import { DEFAULT_PREFETCH_CONFIG, usePrefetching } from '../usePrefetching';

// Mock the tRPC provider
jest.mock('@/trpc/provider', () => ({
    api: {
        useUtils: () => ({
            workout: {
                exercises: {
                    list: {
                        prefetch: jest.fn().mockResolvedValue(undefined),
                    },
                },
            },
        }),
    },
}));

describe('usePrefetching', () => {
    const mockFilters: ExerciseFilters = {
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

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('should initialize with default configuration', () => {
        const { result } = renderHook(() => usePrefetching(mockFilters));

        expect(result.current.isEnabled).toBe(true);
        expect(result.current.activePrefetchCount).toBe(0);
        expect(result.current.stats.totalPrefetches).toBe(0);
    });

    it('should be disabled when configuration is disabled', () => {
        const disabledConfig = { ...DEFAULT_PREFETCH_CONFIG, enabled: false };
        const { result } = renderHook(() => usePrefetching(mockFilters, disabledConfig));

        expect(result.current.isEnabled).toBe(false);
    });

    it('should prefetch next pages', async () => {
        const { result } = renderHook(() => usePrefetching(mockFilters));

        await act(async () => {
            await result.current.prefetchNextPages(2);
        });

        // Should have attempted to prefetch pages 2 and 3
        expect(result.current.stats.totalPrefetches).toBeGreaterThan(0);
    });

    it('should prefetch previous pages', async () => {
        const filtersOnPage3 = { ...mockFilters, page: 3 };
        const { result } = renderHook(() => usePrefetching(filtersOnPage3));

        await act(async () => {
            await result.current.prefetchPreviousPages(2);
        });

        // Should have attempted to prefetch pages 2 and 1
        expect(result.current.stats.totalPrefetches).toBeGreaterThan(0);
    });

    it('should not prefetch previous pages when on page 1', async () => {
        const { result } = renderHook(() => usePrefetching(mockFilters));

        await act(async () => {
            await result.current.prefetchPreviousPages(2);
        });

        // Should not prefetch anything since we're on page 1
        expect(result.current.stats.totalPrefetches).toBe(0);
    });

    it('should handle hover prefetching with debouncing', async () => {
        const { result } = renderHook(() => usePrefetching(mockFilters));

        const targetFilters = { ...mockFilters, page: 2 };

        act(() => {
            result.current.prefetchOnHover(targetFilters);
        });

        // Should have initiated hover prefetch
        expect(result.current.stats.totalPrefetches).toBeGreaterThan(0);
    });

    it('should cancel hover prefetching', () => {
        const { result } = renderHook(() => usePrefetching(mockFilters));

        act(() => {
            result.current.prefetchOnHover({ ...mockFilters, page: 2 });
            result.current.cancelHoverPrefetch();
        });

        // Should handle cancellation without errors
        expect(result.current.isEnabled).toBe(true);
    });

    it('should respect concurrent prefetch limits', async () => {
        const limitedConfig = { ...DEFAULT_PREFETCH_CONFIG, maxConcurrentPrefetches: 1 };
        const { result } = renderHook(() => usePrefetching(mockFilters, limitedConfig));

        await act(async () => {
            // Try to prefetch more than the limit
            await result.current.prefetchNextPages(5);
        });

        // Should respect the concurrent limit
        expect(result.current.activePrefetchCount).toBeLessThanOrEqual(1);
    });

    it('should generate intelligent prefetch predictions', async () => {
        const intelligentConfig = { ...DEFAULT_PREFETCH_CONFIG, intelligentPrefetching: true };
        const { result } = renderHook(() => usePrefetching(mockFilters, intelligentConfig));

        await act(async () => {
            await result.current.intelligentPrefetch();
        });

        // Should have made some intelligent predictions
        expect(result.current.stats.totalPrefetches).toBeGreaterThan(0);
    });

    it('should update stats correctly', async () => {
        const { result } = renderHook(() => usePrefetching(mockFilters));

        const initialStats = result.current.stats;

        await act(async () => {
            await result.current.prefetchNextPages(1);
        });

        const updatedStats = result.current.stats;

        expect(updatedStats.totalPrefetches).toBeGreaterThan(initialStats.totalPrefetches);
    });

    it('should auto-prefetch when filters change', async () => {
        const { result, rerender } = renderHook(
            ({ filters }) => usePrefetching(filters),
            { initialProps: { filters: mockFilters } }
        );

        const newFilters = { ...mockFilters, page: 2 };

        await act(async () => {
            rerender({ filters: newFilters });
            // Wait for the prefetch delay
            await new Promise(resolve => setTimeout(resolve, 400));
        });

        // Should have auto-prefetched due to filter change
        expect(result.current.stats.totalPrefetches).toBeGreaterThan(0);
    });
});