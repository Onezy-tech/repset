import { logger } from './logger';
import { metricsCollector } from './metrics';

export interface UserActivityEvent {
    userId: string;
    action: string;
    timestamp: number;
    metadata?: Record<string, any>;
    sessionId?: string;
}

export interface ExerciseInteraction {
    exerciseId: string;
    exerciseName: string;
    action: 'viewed' | 'favorited' | 'unfavorited' | 'details_opened';
    timestamp: number;
    userId: string;
    context?: {
        searchQuery?: string;
        appliedFilters?: string[];
        pageNumber?: number;
    };
}

export interface FilterUsageEvent {
    filterType: 'muscle' | 'equipment' | 'difficulty' | 'goal' | 'bodyPart';
    filterValue: string;
    action: 'applied' | 'removed' | 'cleared';
    timestamp: number;
    userId: string;
    resultCount?: number;
}

export interface SearchEvent {
    query: string;
    resultCount: number;
    timestamp: number;
    userId: string;
    duration?: number;
    selectedResult?: string;
}

class UserActivityTracker {
    private activities: UserActivityEvent[] = [];
    private readonly maxActivities = 50000; // Keep last 50k activities

    // Track exercise interactions
    trackExerciseInteraction(interaction: ExerciseInteraction) {
        const event: UserActivityEvent = {
            userId: interaction.userId,
            action: `exercise_${interaction.action}`,
            timestamp: interaction.timestamp,
            metadata: {
                exerciseId: interaction.exerciseId,
                exerciseName: interaction.exerciseName,
                ...interaction.context,
            },
        };

        this.recordActivity(event);

        // Record specific metrics
        metricsCollector.recordUserActivity('exercise_viewed', interaction.userId, {
            exerciseId: interaction.exerciseId,
            exerciseName: interaction.exerciseName,
            action: interaction.action,
        });

        logger.logUserActivity(`Exercise ${interaction.action}: ${interaction.exerciseName}`, interaction.userId, {
            exerciseId: interaction.exerciseId,
            context: interaction.context,
        });
    }

    // Track filter usage
    trackFilterUsage(filterEvent: FilterUsageEvent) {
        const event: UserActivityEvent = {
            userId: filterEvent.userId,
            action: `filter_${filterEvent.action}`,
            timestamp: filterEvent.timestamp,
            metadata: {
                filterType: filterEvent.filterType,
                filterValue: filterEvent.filterValue,
                resultCount: filterEvent.resultCount,
            },
        };

        this.recordActivity(event);

        // Record specific metrics for filter usage
        metricsCollector.recordUserActivity('filter_applied', filterEvent.userId, {
            filterType: filterEvent.filterType,
            filterValue: filterEvent.filterValue,
            action: filterEvent.action,
            resultCount: filterEvent.resultCount,
        });

        logger.logUserActivity(
            `Filter ${filterEvent.action}: ${filterEvent.filterType}=${filterEvent.filterValue}`,
            filterEvent.userId,
            {
                filterType: filterEvent.filterType,
                filterValue: filterEvent.filterValue,
                resultCount: filterEvent.resultCount,
            }
        );
    }

    // Track search queries
    trackSearch(searchEvent: SearchEvent) {
        const event: UserActivityEvent = {
            userId: searchEvent.userId,
            action: 'search',
            timestamp: searchEvent.timestamp,
            metadata: {
                query: searchEvent.query,
                resultCount: searchEvent.resultCount,
                duration: searchEvent.duration,
                selectedResult: searchEvent.selectedResult,
            },
        };

        this.recordActivity(event);

        // Record search metrics
        metricsCollector.recordUserActivity('search', searchEvent.userId, {
            query: searchEvent.query,
            resultCount: searchEvent.resultCount,
            duration: searchEvent.duration,
        });

        logger.logUserActivity(`Search: "${searchEvent.query}" (${searchEvent.resultCount} results)`, searchEvent.userId, {
            query: searchEvent.query,
            resultCount: searchEvent.resultCount,
            duration: searchEvent.duration,
        });
    }

    // Track page navigation
    trackPageNavigation(userId: string, fromPage: string, toPage: string, metadata?: Record<string, any>) {
        const event: UserActivityEvent = {
            userId,
            action: 'page_navigation',
            timestamp: Date.now(),
            metadata: {
                fromPage,
                toPage,
                ...metadata,
            },
        };

        this.recordActivity(event);

        metricsCollector.recordUserActivity('page_navigation', userId, {
            fromPage,
            toPage,
            ...metadata,
        });

        logger.logUserActivity(`Navigation: ${fromPage} → ${toPage}`, userId, metadata);
    }

    // Track workout session events
    trackWorkoutSession(
        userId: string,
        action: 'started' | 'paused' | 'resumed' | 'completed' | 'abandoned',
        metadata?: Record<string, any>
    ) {
        const event: UserActivityEvent = {
            userId,
            action: `workout_session_${action}`,
            timestamp: Date.now(),
            metadata,
        };

        this.recordActivity(event);

        metricsCollector.recordUserActivity(`workout_session_${action}`, userId, metadata);

        logger.logUserActivity(`Workout session ${action}`, userId, metadata);
    }

    private recordActivity(event: UserActivityEvent) {
        this.activities.push(event);

        // Keep only recent activities
        if (this.activities.length > this.maxActivities) {
            this.activities = this.activities.slice(-this.maxActivities);
        }
    }

    // Get popular exercises
    getPopularExercises(periodMs: number = 86400000, limit: number = 20): Array<{
        exerciseId: string;
        exerciseName: string;
        viewCount: number;
        favoriteCount: number;
    }> {
        const cutoff = Date.now() - periodMs;
        const recentActivities = this.activities.filter(a => a.timestamp > cutoff);

        const exerciseStats: Record<string, {
            exerciseId: string;
            exerciseName: string;
            viewCount: number;
            favoriteCount: number;
        }> = {};

        recentActivities
            .filter(a => a.action.startsWith('exercise_'))
            .forEach(a => {
                const exerciseId = a.metadata?.exerciseId as string;
                const exerciseName = a.metadata?.exerciseName as string;

                if (exerciseId && exerciseName) {
                    if (!exerciseStats[exerciseId]) {
                        exerciseStats[exerciseId] = {
                            exerciseId,
                            exerciseName,
                            viewCount: 0,
                            favoriteCount: 0,
                        };
                    }

                    if (a.action === 'exercise_viewed') {
                        exerciseStats[exerciseId].viewCount++;
                    } else if (a.action === 'exercise_favorited') {
                        exerciseStats[exerciseId].favoriteCount++;
                    }
                }
            });

        return Object.values(exerciseStats)
            .sort((a, b) => (b.viewCount + b.favoriteCount * 2) - (a.viewCount + a.favoriteCount * 2))
            .slice(0, limit);
    }

    // Get filter usage statistics
    getFilterUsageStats(periodMs: number = 86400000): Record<string, Record<string, number>> {
        const cutoff = Date.now() - periodMs;
        const recentActivities = this.activities.filter(a => a.timestamp > cutoff);

        const filterStats: Record<string, Record<string, number>> = {};

        recentActivities
            .filter(a => a.action === 'filter_applied')
            .forEach(a => {
                const filterType = a.metadata?.filterType as string;
                const filterValue = a.metadata?.filterValue as string;

                if (filterType && filterValue) {
                    if (!filterStats[filterType]) {
                        filterStats[filterType] = {};
                    }

                    filterStats[filterType][filterValue] = (filterStats[filterType][filterValue] || 0) + 1;
                }
            });

        return filterStats;
    }

    // Get search query statistics
    getSearchStats(periodMs: number = 86400000): Array<{
        query: string;
        count: number;
        avgResultCount: number;
        avgDuration: number;
    }> {
        const cutoff = Date.now() - periodMs;
        const recentActivities = this.activities.filter(a => a.timestamp > cutoff);

        const searchStats: Record<string, {
            count: number;
            totalResultCount: number;
            totalDuration: number;
        }> = {};

        recentActivities
            .filter(a => a.action === 'search')
            .forEach(a => {
                const query = a.metadata?.query as string;
                const resultCount = a.metadata?.resultCount as number || 0;
                const duration = a.metadata?.duration as number || 0;

                if (query) {
                    if (!searchStats[query]) {
                        searchStats[query] = {
                            count: 0,
                            totalResultCount: 0,
                            totalDuration: 0,
                        };
                    }

                    searchStats[query].count++;
                    searchStats[query].totalResultCount += resultCount;
                    searchStats[query].totalDuration += duration;
                }
            });

        return Object.entries(searchStats)
            .map(([query, stats]) => ({
                query,
                count: stats.count,
                avgResultCount: stats.totalResultCount / stats.count,
                avgDuration: stats.totalDuration / stats.count,
            }))
            .sort((a, b) => b.count - a.count);
    }

    // Get user engagement metrics
    getUserEngagementMetrics(userId: string, periodMs: number = 86400000) {
        const cutoff = Date.now() - periodMs;
        const userActivities = this.activities.filter(a =>
            a.userId === userId && a.timestamp > cutoff
        );

        const exerciseViews = userActivities.filter(a => a.action === 'exercise_viewed').length;
        const searches = userActivities.filter(a => a.action === 'search').length;
        const filtersApplied = userActivities.filter(a => a.action === 'filter_applied').length;
        const favorites = userActivities.filter(a => a.action === 'exercise_favorited').length;

        return {
            totalActivities: userActivities.length,
            exerciseViews,
            searches,
            filtersApplied,
            favorites,
            engagementScore: exerciseViews + searches * 2 + filtersApplied + favorites * 3,
        };
    }

    // Cleanup old activities
    cleanup(maxAgeMs: number = 7 * 24 * 60 * 60 * 1000) { // 7 days default
        const cutoff = Date.now() - maxAgeMs;
        this.activities = this.activities.filter(a => a.timestamp > cutoff);
    }
}

// Singleton instance
export const userActivityTracker = new UserActivityTracker();

// Convenience functions with graceful degradation
export const trackExerciseView = (exerciseId: string, exerciseName: string, userId: string, context?: any) => {
    try {
        if (!userActivityTracker || typeof userActivityTracker.trackExerciseInteraction !== 'function') {
            if (process.env.NODE_ENV === 'development') {
                console.warn('[Monitoring] UserActivityTracker not available for exercise view tracking');
            }
            return;
        }

        userActivityTracker.trackExerciseInteraction({
            exerciseId,
            exerciseName,
            action: 'viewed',
            timestamp: Date.now(),
            userId,
            context,
        });
    } catch (error) {
        if (process.env.NODE_ENV === 'development') {
            console.warn('[Monitoring] Failed to track exercise view:', error);
        }
    }
};

export const trackExerciseFavorite = (exerciseId: string, exerciseName: string, userId: string, favorited: boolean) => {
    try {
        if (!userActivityTracker || typeof userActivityTracker.trackExerciseInteraction !== 'function') {
            if (process.env.NODE_ENV === 'development') {
                console.warn('[Monitoring] UserActivityTracker not available for exercise favorite tracking');
            }
            return;
        }

        userActivityTracker.trackExerciseInteraction({
            exerciseId,
            exerciseName,
            action: favorited ? 'favorited' : 'unfavorited',
            timestamp: Date.now(),
            userId,
        });
    } catch (error) {
        if (process.env.NODE_ENV === 'development') {
            console.warn('[Monitoring] Failed to track exercise favorite:', error);
        }
    }
};

export const trackFilterApplication = (
    filterType: FilterUsageEvent['filterType'],
    filterValue: string,
    userId: string,
    resultCount?: number
) => {
    try {
        if (!userActivityTracker || typeof userActivityTracker.trackFilterUsage !== 'function') {
            if (process.env.NODE_ENV === 'development') {
                console.warn('[Monitoring] UserActivityTracker not available for filter tracking');
            }
            return;
        }

        userActivityTracker.trackFilterUsage({
            filterType,
            filterValue,
            action: 'applied',
            timestamp: Date.now(),
            userId,
            resultCount,
        });
    } catch (error) {
        if (process.env.NODE_ENV === 'development') {
            console.warn('[Monitoring] Failed to track filter application:', error);
        }
    }
};

export const trackSearchQuery = (query: string, resultCount: number, userId: string, duration?: number) => {
    try {
        if (!userActivityTracker || typeof userActivityTracker.trackSearch !== 'function') {
            if (process.env.NODE_ENV === 'development') {
                console.warn('[Monitoring] UserActivityTracker not available for search tracking');
            }
            return;
        }

        userActivityTracker.trackSearch({
            query,
            resultCount,
            timestamp: Date.now(),
            userId,
            duration,
        });
    } catch (error) {
        if (process.env.NODE_ENV === 'development') {
            console.warn('[Monitoring] Failed to track search query:', error);
        }
    }
};