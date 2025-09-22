import type { DifficultyLevel, ExerciseFilters, WorkoutGoal } from "@/types/workout";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { useAdvancedDebouncedSearch } from "./useDebouncedSearch";

/**
 * Default filter values - Updated to 8 exercises per page as per requirements
 */
const DEFAULT_FILTERS: ExerciseFilters = {
    page: 1,
    limit: 8, // Changed to 8 exercises per page as per requirements
    sortBy: 'name',
    sortOrder: 'asc',
    muscles: [],
    equipment: [],
    difficulty: [],
    goals: [],
    bodyParts: [],
};

/**
 * Hook for managing workout filters with URL synchronization
 * Provides URL-based state management for all filter parameters
 */
export function useWorkoutFilters() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // Parse current filters from URL
    const currentFilters = useMemo((): ExerciseFilters => {
        const params = new URLSearchParams(searchParams?.toString() || '');

        return {
            // Search query
            search: params.get('search') || undefined,

            // Arrays - parse comma-separated values
            muscles: params.get('muscles')?.split(',').filter(Boolean) || [],
            equipment: params.get('equipment')?.split(',').filter(Boolean) || [],
            difficulty: (params.get('difficulty')?.split(',').filter(Boolean) || []) as DifficultyLevel[],
            goals: (params.get('goals')?.split(',').filter(Boolean) || []) as WorkoutGoal[],
            bodyParts: params.get('bodyParts')?.split(',').filter(Boolean) || [],

            // Pagination
            page: parseInt(params.get('page') || '1', 10),
            limit: parseInt(params.get('limit') || '8', 10), // Updated to 8 as default

            // Sorting
            sortBy: (params.get('sortBy') as 'name' | 'difficulty' | 'popularity') || 'name',
            sortOrder: (params.get('sortOrder') as 'asc' | 'desc') || 'asc',
        };
    }, [searchParams]);

    // Debounced search handling
    const searchQuery = currentFilters.search || '';
    const { debouncedValue: debouncedSearch, isPending: isSearchPending } = useAdvancedDebouncedSearch(
        searchQuery,
        300, // 300ms delay
        {
            immediate: searchQuery.length === 0, // Clear immediately when empty
            minLength: 0,
        }
    );

    // Update URL with new filters
    const updateFilters = useCallback((newFilters: Partial<ExerciseFilters>) => {
        const params = new URLSearchParams(searchParams?.toString() || '');

        // Merge with current filters
        const updatedFilters = { ...currentFilters, ...newFilters };

        // Reset page to 1 when filters change (except when explicitly setting page)
        if (!('page' in newFilters) && Object.keys(newFilters).length > 0) {
            updatedFilters.page = 1;
        }

        // Update URL parameters
        Object.entries(updatedFilters).forEach(([key, value]) => {
            if (value === undefined || value === null || value === '') {
                params.delete(key);
            } else if (Array.isArray(value)) {
                if (value.length === 0) {
                    params.delete(key);
                } else {
                    params.set(key, value.join(','));
                }
            } else {
                params.set(key, String(value));
            }
        });

        // Remove default values to keep URL clean
        if (params.get('page') === '1') params.delete('page');
        if (params.get('limit') === '8') params.delete('limit'); // Updated to 8 as default
        if (params.get('sortBy') === 'name') params.delete('sortBy');
        if (params.get('sortOrder') === 'asc') params.delete('sortOrder');

        // Update URL
        const newUrl = `${pathname}?${params.toString()}`;
        router.push(newUrl, { scroll: false });
    }, [currentFilters, pathname, router, searchParams]);

    // Specific filter update functions
    const setSearch = useCallback((search: string) => {
        updateFilters({ search: search || undefined });
    }, [updateFilters]);

    const setMuscles = useCallback((muscles: string[]) => {
        updateFilters({ muscles });
    }, [updateFilters]);

    const setEquipment = useCallback((equipment: string[]) => {
        updateFilters({ equipment });
    }, [updateFilters]);

    const setDifficulty = useCallback((difficulty: DifficultyLevel[]) => {
        updateFilters({ difficulty });
    }, [updateFilters]);

    const setGoals = useCallback((goals: WorkoutGoal[]) => {
        updateFilters({ goals });
    }, [updateFilters]);

    const setBodyParts = useCallback((bodyParts: string[]) => {
        updateFilters({ bodyParts });
    }, [updateFilters]);

    const setPage = useCallback((page: number) => {
        updateFilters({ page });
    }, [updateFilters]);

    const setLimit = useCallback((limit: number) => {
        updateFilters({ limit, page: 1 }); // Reset to first page when changing limit
    }, [updateFilters]);

    const setSorting = useCallback((sortBy: 'name' | 'difficulty' | 'popularity', sortOrder: 'asc' | 'desc') => {
        updateFilters({ sortBy, sortOrder, page: 1 }); // Reset to first page when changing sort
    }, [updateFilters]);

    // Toggle functions for array filters
    const toggleMuscle = useCallback((muscle: string) => {
        const muscles = currentFilters.muscles || [];
        const newMuscles = muscles.includes(muscle)
            ? muscles.filter(m => m !== muscle)
            : [...muscles, muscle];
        setMuscles(newMuscles);
    }, [currentFilters.muscles, setMuscles]);

    const toggleEquipment = useCallback((equipmentItem: string) => {
        const equipment = currentFilters.equipment || [];
        const newEquipment = equipment.includes(equipmentItem)
            ? equipment.filter(e => e !== equipmentItem)
            : [...equipment, equipmentItem];
        setEquipment(newEquipment);
    }, [currentFilters.equipment, setEquipment]);

    const toggleDifficulty = useCallback((difficultyLevel: DifficultyLevel) => {
        const difficulty = currentFilters.difficulty || [];
        const newDifficulty = difficulty.includes(difficultyLevel)
            ? difficulty.filter(d => d !== difficultyLevel)
            : [...difficulty, difficultyLevel];
        setDifficulty(newDifficulty);
    }, [currentFilters.difficulty, setDifficulty]);

    const toggleGoal = useCallback((goal: WorkoutGoal) => {
        const goals = currentFilters.goals || [];
        const newGoals = goals.includes(goal)
            ? goals.filter(g => g !== goal)
            : [...goals, goal];
        setGoals(newGoals);
    }, [currentFilters.goals, setGoals]);

    const toggleBodyPart = useCallback((bodyPart: string) => {
        const bodyParts = currentFilters.bodyParts || [];
        const newBodyParts = bodyParts.includes(bodyPart)
            ? bodyParts.filter(bp => bp !== bodyPart)
            : [...bodyParts, bodyPart];
        setBodyParts(newBodyParts);
    }, [currentFilters.bodyParts, setBodyParts]);

    // Enhanced clear functions with pagination integration (Requirements 2.3, 2.4, 2.5)
    const clearSearch = useCallback(() => {
        setSearch('');
    }, [setSearch]);

    const clearAllFilters = useCallback(() => {
        console.log('Clearing all filters and resetting to unfiltered results');
        updateFilters({
            search: undefined,
            muscles: [],
            equipment: [],
            difficulty: [],
            goals: [],
            bodyParts: [],
            page: 1, // Reset to page 1 when clearing filters (Requirement 2.4)
        });
    }, [updateFilters]);

    const clearFilterCategory = useCallback((category: keyof ExerciseFilters) => {
        console.log(`Clearing filter category: ${category}`);
        switch (category) {
            case 'search':
                clearSearch();
                break;
            case 'muscles':
                setMuscles([]);
                break;
            case 'equipment':
                setEquipment([]);
                break;
            case 'difficulty':
                setDifficulty([]);
                break;
            case 'goals':
                setGoals([]);
                break;
            case 'bodyParts':
                setBodyParts([]);
                break;
        }
    }, [clearSearch, setMuscles, setEquipment, setDifficulty, setGoals, setBodyParts]);

    // Enhanced filter clearing that resets to unfiltered results (Requirement 2.4)
    const resetToUnfilteredResults = useCallback(() => {
        console.log('Resetting to unfiltered results with pagination reset');
        updateFilters({
            search: undefined,
            muscles: [],
            equipment: [],
            difficulty: [],
            goals: [],
            bodyParts: [],
            page: 1,
            // Preserve sorting and limit settings
            sortBy: currentFilters.sortBy,
            sortOrder: currentFilters.sortOrder,
            limit: currentFilters.limit,
        });
    }, [updateFilters, currentFilters.sortBy, currentFilters.sortOrder, currentFilters.limit]);

    // Filter state persistence during pagination navigation (Requirement 2.3)
    const navigateWithFilters = useCallback((newPage: number) => {
        console.log(`Navigating to page ${newPage} while preserving filter state`);
        updateFilters({ page: newPage });
    }, [updateFilters]);

    // Apply filters with automatic pagination reset (Requirement 2.3)
    const applyFiltersWithReset = useCallback((newFilters: Partial<ExerciseFilters>) => {
        console.log('Applying filters with pagination reset', { newFilters });
        updateFilters({
            ...newFilters,
            page: 1, // Always reset to page 1 when applying new filters
        });
    }, [updateFilters]);

    // Navigation functions
    const goToNextPage = useCallback(() => {
        setPage(currentFilters.page + 1);
    }, [currentFilters.page, setPage]);

    const goToPreviousPage = useCallback(() => {
        if (currentFilters.page > 1) {
            setPage(currentFilters.page - 1);
        }
    }, [currentFilters.page, setPage]);

    const goToFirstPage = useCallback(() => {
        setPage(1);
    }, [setPage]);

    // Computed values
    const hasActiveFilters = useMemo(() => {
        return !!(
            currentFilters.search ||
            (currentFilters.muscles && currentFilters.muscles.length > 0) ||
            (currentFilters.equipment && currentFilters.equipment.length > 0) ||
            (currentFilters.difficulty && currentFilters.difficulty.length > 0) ||
            (currentFilters.goals && currentFilters.goals.length > 0) ||
            (currentFilters.bodyParts && currentFilters.bodyParts.length > 0)
        );
    }, [currentFilters]);

    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (currentFilters.search) count++;
        if (currentFilters.muscles && currentFilters.muscles.length > 0) count++;
        if (currentFilters.equipment && currentFilters.equipment.length > 0) count++;
        if (currentFilters.difficulty && currentFilters.difficulty.length > 0) count++;
        if (currentFilters.goals && currentFilters.goals.length > 0) count++;
        if (currentFilters.bodyParts && currentFilters.bodyParts.length > 0) count++;
        return count;
    }, [currentFilters]);

    // Filters with debounced search
    const filtersWithDebouncedSearch = useMemo((): ExerciseFilters => ({
        ...currentFilters,
        search: debouncedSearch || undefined,
    }), [currentFilters, debouncedSearch]);

    return {
        // Current filter state
        filters: currentFilters,
        filtersWithDebouncedSearch,
        debouncedSearch,
        isSearchPending,

        // Filter update functions
        updateFilters,
        setSearch,
        setMuscles,
        setEquipment,
        setDifficulty,
        setGoals,
        setBodyParts,
        setPage,
        setLimit,
        setSorting,

        // Toggle functions
        toggleMuscle,
        toggleEquipment,
        toggleDifficulty,
        toggleGoal,
        toggleBodyPart,

        // Enhanced clear functions (Requirements 2.3, 2.4, 2.5)
        clearSearch,
        clearAllFilters,
        clearFilterCategory,
        resetToUnfilteredResults,

        // Enhanced navigation functions with filter persistence (Requirement 2.3)
        goToNextPage,
        goToPreviousPage,
        goToFirstPage,
        navigateWithFilters,
        applyFiltersWithReset,

        // Computed values
        hasActiveFilters,
        activeFilterCount,

        // Filter state management helpers
        isFiltered: hasActiveFilters,
        canClearFilters: hasActiveFilters,
        filterSummary: `${activeFilterCount} filter${activeFilterCount !== 1 ? 's' : ''} active`,
    };
}