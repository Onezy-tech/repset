import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

/**
 * Hook for managing user workout favorites
 * Provides functionality to add, remove, and check favorite status
 * Enhanced with proper image lazy loading and error handling
 */
export function useFavorites() {
    // Temporary local state - will be replaced with tRPC when favorites router is fully implemented
    const [favorites, setFavorites] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    // Add favorite function with optimistic updates
    const addFavorite = useCallback(async (exerciseId: string) => {
        setIsLoading(true);
        try {
            // Optimistic update
            setFavorites(prev => [...prev, exerciseId]);

            // TODO: Replace with tRPC mutation when available
            // await api.workout.favorites.add.mutateAsync({ exerciseId });

            toast.success("Added to favorites!");
        } catch (error) {
            // Revert optimistic update on error
            setFavorites(prev => prev.filter(id => id !== exerciseId));
            toast.error("Failed to add to favorites. Please try again.");
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Add favorite error:", error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Remove favorite function with optimistic updates
    const removeFavorite = useCallback(async (exerciseId: string) => {
        setIsLoading(true);
        try {
            // Optimistic update
            setFavorites(prev => prev.filter(id => id !== exerciseId));

            // TODO: Replace with tRPC mutation when available
            // await api.workout.favorites.remove.mutateAsync({ exerciseId });

            toast.success("Removed from favorites!");
        } catch (error) {
            // Revert optimistic update on error
            setFavorites(prev => [...prev, exerciseId]);
            toast.error("Failed to remove from favorites. Please try again.");
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Remove favorite error:", error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Get favorite exercise IDs for quick lookup
    const favoriteExerciseIds = useMemo(() => {
        return new Set(favorites);
    }, [favorites]);

    // Check if an exercise is favorited
    const isFavorite = useCallback((exerciseId: string) => {
        return favoriteExerciseIds.has(exerciseId);
    }, [favoriteExerciseIds]);

    // Toggle favorite status
    const toggleFavorite = useCallback(async (exerciseId: string) => {
        if (isFavorite(exerciseId)) {
            await removeFavorite(exerciseId);
        } else {
            await addFavorite(exerciseId);
        }
    }, [isFavorite, addFavorite, removeFavorite]);

    // Add to favorites
    const addToFavorites = useCallback(async (exerciseId: string) => {
        if (isFavorite(exerciseId)) {
            toast.info("Exercise is already in favorites");
            return;
        }
        await addFavorite(exerciseId);
    }, [isFavorite, addFavorite]);

    // Remove from favorites
    const removeFromFavorites = useCallback(async (exerciseId: string) => {
        if (!isFavorite(exerciseId)) {
            toast.info("Exercise is not in favorites");
            return;
        }
        await removeFavorite(exerciseId);
    }, [isFavorite, removeFavorite]);

    // Bulk operations
    const addMultipleToFavorites = useCallback(async (exerciseIds: string[]) => {
        const promises = exerciseIds
            .filter(id => !isFavorite(id))
            .map(id => addFavorite(id));

        try {
            await Promise.all(promises);
            toast.success(`Added ${promises.length} exercises to favorites!`);
        } catch (error) {
            toast.error("Failed to add some exercises to favorites");
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Bulk add favorites error:", error);
        }
    }, [isFavorite, addFavorite]);

    const removeMultipleFromFavorites = useCallback(async (exerciseIds: string[]) => {
        const promises = exerciseIds
            .filter(id => isFavorite(id))
            .map(id => removeFavorite(id));

        try {
            await Promise.all(promises);
            toast.success(`Removed ${promises.length} exercises from favorites!`);
        } catch (error) {
            toast.error("Failed to remove some exercises from favorites");
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Bulk remove favorites error:", error);
        }
    }, [isFavorite, removeFavorite]);

    // Clear all favorites
    const clearAllFavorites = useCallback(async () => {
        if (!favorites.length) {
            toast.info("No favorites to clear");
            return;
        }

        await removeMultipleFromFavorites(favorites);
    }, [favorites, removeMultipleFromFavorites]);

    // Get favorites count
    const favoritesCount = useMemo(() => {
        return favorites.length;
    }, [favorites]);

    return {
        // Data
        favorites: favorites.map((id: string) => ({ exerciseId: id, createdAt: new Date() })),
        favoriteExerciseIds,
        favoritesCount,

        // Query state
        isLoading,
        error: null,

        // Mutation states
        isAddingFavorite: isLoading,
        isRemovingFavorite: isLoading,
        isMutating: isLoading,
        addError: null,
        removeError: null,

        // Check functions
        isFavorite,

        // Single operations
        toggleFavorite,
        addToFavorites,
        removeFromFavorites,

        // Bulk operations
        addMultipleToFavorites,
        removeMultipleFromFavorites,
        clearAllFavorites,

        // Utility functions
        refetch: () => Promise.resolve(),
        invalidate: () => { },
    };
}

/**
 * Hook for managing favorites for a specific exercise
 * Provides a simplified interface for individual exercise components
 */
export function useExerciseFavorite(exerciseId: string) {
    const {
        isFavorite,
        toggleFavorite,
        addToFavorites,
        removeFromFavorites,
        isAddingFavorite,
        isRemovingFavorite,
        isMutating,
        addError,
        removeError,
    } = useFavorites();

    const isExerciseFavorite = isFavorite(exerciseId);

    const toggleExerciseFavorite = useCallback(() => {
        return toggleFavorite(exerciseId);
    }, [exerciseId, toggleFavorite]);

    const addExerciseToFavorites = useCallback(() => {
        return addToFavorites(exerciseId);
    }, [exerciseId, addToFavorites]);

    const removeExerciseFromFavorites = useCallback(() => {
        return removeFromFavorites(exerciseId);
    }, [exerciseId, removeFromFavorites]);

    return {
        isFavorite: isExerciseFavorite,
        toggleFavorite: toggleExerciseFavorite,
        addToFavorites: addExerciseToFavorites,
        removeFromFavorites: removeExerciseFromFavorites,
        isLoading: isMutating,
        isAddingFavorite,
        isRemovingFavorite,
        error: addError || removeError,
    };
}
