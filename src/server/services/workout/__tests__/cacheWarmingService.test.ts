import type { ExerciseFilters } from '@/types/workout';
import { CACHE_CONFIGS, CacheService } from '../cacheService';
import { CACHE_WARMING_CONFIGS, CacheWarmingService } from '../cacheWarmingService';
import { ExerciseService } from '../exerciseService';

// Mock the ExerciseService
jest.mock('../exerciseService');

describe('CacheWarmingService', () => {
    let cacheService: CacheService;
    let exerciseService: jest.Mocked<ExerciseService>;
    let cacheWarmingService: CacheWarmingService;

    const mockFilters: ExerciseFilters = {
        page: 1,
        limit: 20,
        sortBy: 'name',
        sortOrder: 'asc',
        muscles: ['chest'],
        equipment: [],
        difficulty: [],
        goals: [],
        bodyParts: [],
    };

    beforeEach(() => {
        cacheService = new CacheService(CACHE_CONFIGS.EXERCISE_LIST);
        exerciseService = new ExerciseService() as jest.Mocked<ExerciseService>;

        // Mock exercise service methods
        exerciseService.getExercises.mockResolvedValue({
            exercises: [],
            pagination: { page: 1, limit: 20, total: 0, hasNext: false, hasPrevious: false },
        });

        cacheWarmingService = new CacheWarmingService(
            cacheService,
            exerciseService,
            { ...CACHE_WARMING_CONFIGS.MODERATE, enabled: true }
        );
    });

    afterEach(() => {
        cacheWarmingService.destroy();
        cacheService.destroy();
    });

    describe('Filter Usage Tracking', () => {
        it('should track filter usage correctly', async () => {
            await cacheWarmingService.trackFilterUsage(mockFilters, 150);

            const stats = cacheWarmingService.getStats();
            expect(stats.popularFiltersCount).toBe(1);

            const popularFilters = cacheWarmingService.getPopularFilters();
            expect(popularFilters).toHaveLength(1);
            expect(popularFilters[0].filters).toEqual(mockFilters);
            expect(popularFilters[0].accessCount).toBe(1);
            expect(popularFilters[0].avgResponseTime).toBe(150);
        });

        it('should update existing filter combinations', async () => {
            // Track the same filter combination twice
            await cacheWarmingService.trackFilterUsage(mockFilters, 150);
            await cacheWarmingService.trackFilterUsage(mockFilters, 200);

            const popularFilters = cacheWarmingService.getPopularFilters();
            expect(popularFilters).toHaveLength(1);
            expect(popularFilters[0].accessCount).toBe(2);
            expect(popularFilters[0].avgResponseTime).toBe(175); // Average of 150 and 200
        });

        it('should calculate priority correctly', async () => {
            const filters1 = { ...mockFilters, muscles: ['chest'] };
            const filters2 = { ...mockFilters, muscles: ['back'] };

            // Track filters1 more frequently
            await cacheWarmingService.trackFilterUsage(filters1, 100);
            await cacheWarmingService.trackFilterUsage(filters1, 100);
            await cacheWarmingService.trackFilterUsage(filters2, 200);

            const popularFilters = cacheWarmingService.getPopularFilters();
            expect(popularFilters).toHaveLength(2);

            // filters1 should have higher priority due to more access and better response time
            expect(popularFilters[0].filters.muscles).toEqual(['chest']);
            expect(popularFilters[0].priority).toBeGreaterThan(popularFilters[1].priority);
        });

        it('should limit the number of tracked filters', async () => {
            const config = { ...CACHE_WARMING_CONFIGS.MODERATE, maxPopularFilters: 2 };
            const limitedService = new CacheWarmingService(cacheService, exerciseService, config);

            // Track more filters than the limit
            for (let i = 0; i < 5; i++) {
                const filters = { ...mockFilters, muscles: [`muscle${i}`] };
                await limitedService.trackFilterUsage(filters, 100);
            }

            const stats = limitedService.getStats();
            expect(stats.popularFiltersCount).toBeLessThanOrEqual(2);

            limitedService.destroy();
        });
    });

    describe('Cache Warming', () => {
        it('should warm cache for popular filters', async () => {
            // Track some popular filters
            await cacheWarmingService.trackFilterUsage(mockFilters, 100);

            // Warm the cache
            await cacheWarmingService.warmPopularFilters();

            // Verify that exercise service was called
            expect(exerciseService.getExercises).toHaveBeenCalledWith(mockFilters);

            const stats = cacheWarmingService.getStats();
            expect(stats.totalWarmed).toBeGreaterThan(0);
            expect(stats.successfulWarms).toBeGreaterThan(0);
        });

        it('should warm adjacent pages', async () => {
            const config = { ...CACHE_WARMING_CONFIGS.MODERATE, prefetchDepth: 2 };
            const warmingService = new CacheWarmingService(cacheService, exerciseService, config);

            await warmingService.trackFilterUsage(mockFilters, 100);
            await warmingService.warmPopularFilters();

            // Should have called for main page and adjacent pages
            expect(exerciseService.getExercises).toHaveBeenCalledWith(mockFilters);
            expect(exerciseService.getExercises).toHaveBeenCalledWith({ ...mockFilters, page: 2 });
            expect(exerciseService.getExercises).toHaveBeenCalledWith({ ...mockFilters, page: 3 });

            warmingService.destroy();
        });

        it('should handle warming errors gracefully', async () => {
            // Make exercise service throw an error
            exerciseService.getExercises.mockRejectedValueOnce(new Error('Network error'));

            await cacheWarmingService.trackFilterUsage(mockFilters, 100);
            await cacheWarmingService.warmPopularFilters();

            const stats = cacheWarmingService.getStats();
            expect(stats.failedWarms).toBeGreaterThan(0);
        });

        it('should respect warming batch size', async () => {
            const config = { ...CACHE_WARMING_CONFIGS.MODERATE, warmingBatchSize: 1 };
            const batchedService = new CacheWarmingService(cacheService, exerciseService, config);

            // Track multiple filter combinations
            for (let i = 0; i < 3; i++) {
                const filters = { ...mockFilters, muscles: [`muscle${i}`] };
                await batchedService.trackFilterUsage(filters, 100);
            }

            await batchedService.warmPopularFilters();

            // Should have processed in batches
            const stats = batchedService.getStats();
            expect(stats.totalWarmed).toBeGreaterThan(0);

            batchedService.destroy();
        });
    });

    describe('Prefetching', () => {
        it('should prefetch adjacent pages', async () => {
            await cacheWarmingService.prefetchAdjacentPages(mockFilters, 'next');

            // Should have prefetched next pages
            expect(exerciseService.getExercises).toHaveBeenCalledWith({ ...mockFilters, page: 2 });
        });

        it('should prefetch previous pages', async () => {
            const filtersOnPage3 = { ...mockFilters, page: 3 };
            await cacheWarmingService.prefetchAdjacentPages(filtersOnPage3, 'prev');

            // Should have prefetched previous pages
            expect(exerciseService.getExercises).toHaveBeenCalledWith({ ...mockFilters, page: 2 });
            expect(exerciseService.getExercises).toHaveBeenCalledWith({ ...mockFilters, page: 1 });
        });

        it('should prefetch both directions', async () => {
            const filtersOnPage2 = { ...mockFilters, page: 2 };
            await cacheWarmingService.prefetchAdjacentPages(filtersOnPage2, 'both');

            // Should have prefetched both directions
            expect(exerciseService.getExercises).toHaveBeenCalledWith({ ...mockFilters, page: 1 });
            expect(exerciseService.getExercises).toHaveBeenCalledWith({ ...mockFilters, page: 3 });
        });

        it('should not prefetch when disabled', async () => {
            const disabledService = new CacheWarmingService(
                cacheService,
                exerciseService,
                CACHE_WARMING_CONFIGS.DISABLED
            );

            await disabledService.prefetchAdjacentPages(mockFilters, 'next');

            // Should not have called exercise service
            expect(exerciseService.getExercises).not.toHaveBeenCalled();

            disabledService.destroy();
        });
    });

    describe('Statistics', () => {
        it('should track warming statistics', async () => {
            await cacheWarmingService.trackFilterUsage(mockFilters, 100);
            await cacheWarmingService.warmPopularFilters();

            const stats = cacheWarmingService.getStats();
            expect(stats.totalWarmed).toBeGreaterThan(0);
            expect(stats.successfulWarms).toBeGreaterThan(0);
            expect(stats.avgWarmingTime).toBeGreaterThan(0);
            expect(stats.lastWarmingRun).toBeInstanceOf(Date);
        });

        it('should provide popular filters list', async () => {
            const filters1 = { ...mockFilters, muscles: ['chest'] };
            const filters2 = { ...mockFilters, muscles: ['back'] };

            await cacheWarmingService.trackFilterUsage(filters1, 100);
            await cacheWarmingService.trackFilterUsage(filters2, 150);

            const popularFilters = cacheWarmingService.getPopularFilters();
            expect(popularFilters).toHaveLength(2);
            expect(popularFilters[0].priority).toBeGreaterThanOrEqual(popularFilters[1].priority);
        });
    });

    describe('Configuration', () => {
        it('should work with aggressive configuration', () => {
            const aggressiveService = new CacheWarmingService(
                cacheService,
                exerciseService,
                CACHE_WARMING_CONFIGS.AGGRESSIVE
            );

            expect(aggressiveService).toBeDefined();
            aggressiveService.destroy();
        });

        it('should work with conservative configuration', () => {
            const conservativeService = new CacheWarmingService(
                cacheService,
                exerciseService,
                CACHE_WARMING_CONFIGS.CONSERVATIVE
            );

            expect(conservativeService).toBeDefined();
            conservativeService.destroy();
        });

        it('should be disabled when configured', () => {
            const disabledService = new CacheWarmingService(
                cacheService,
                exerciseService,
                CACHE_WARMING_CONFIGS.DISABLED
            );

            expect(disabledService).toBeDefined();
            disabledService.destroy();
        });
    });
});