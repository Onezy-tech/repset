/**
 * Query Performance Monitor
 * Tracks slow queries and provides insights for optimization
 */

import { logger } from '@/lib/logger';

interface QueryMetrics {
    query: string;
    duration: number;
    timestamp: number;
}

class QueryMonitor {
    private slowQueries: QueryMetrics[] = [];
    private readonly SLOW_QUERY_THRESHOLD = 100; // ms
    private readonly MAX_STORED_QUERIES = 100;

    /**
     * Track a query execution
     */
    trackQuery(query: string, duration: number): void {
        if (duration > this.SLOW_QUERY_THRESHOLD) {
            this.slowQueries.push({
                query,
                duration,
                timestamp: Date.now(),
            });

            // Keep only recent slow queries
            if (this.slowQueries.length > this.MAX_STORED_QUERIES) {
                this.slowQueries.shift();
            }

            // Log slow query
            logger.warn('Slow query detected', {
                query,
                duration: `${duration}ms`,
                threshold: `${this.SLOW_QUERY_THRESHOLD}ms`,
            });
        }
    }

    /**
     * Get slow query statistics
     */
    getSlowQueries(): QueryMetrics[] {
        return [...this.slowQueries];
    }

    /**
     * Get average query time for a specific query pattern
     */
    getAverageTime(queryPattern: string): number {
        const matchingQueries = this.slowQueries.filter((q) =>
            q.query.includes(queryPattern)
        );

        if (matchingQueries.length === 0) return 0;

        const total = matchingQueries.reduce((sum, q) => sum + q.duration, 0);
        return total / matchingQueries.length;
    }

    /**
     * Clear stored metrics
     */
    clear(): void {
        this.slowQueries = [];
    }

    /**
     * Get performance summary
     */
    getSummary(): {
        totalSlowQueries: number;
        averageDuration: number;
        slowestQuery: QueryMetrics | null;
    } {
        if (this.slowQueries.length === 0) {
            return {
                totalSlowQueries: 0,
                averageDuration: 0,
                slowestQuery: null,
            };
        }

        const total = this.slowQueries.reduce((sum, q) => sum + q.duration, 0);
        const slowest = this.slowQueries.reduce((max, q) =>
            q.duration > max.duration ? q : max
        );

        return {
            totalSlowQueries: this.slowQueries.length,
            averageDuration: total / this.slowQueries.length,
            slowestQuery: slowest,
        };
    }
}

export const queryMonitor = new QueryMonitor();

/**
 * Utility function to measure query execution time
 */
export async function measureQuery<T>(
    queryName: string,
    queryFn: () => Promise<T>
): Promise<T> {
    const start = performance.now();
    try {
        const result = await queryFn();
        const duration = performance.now() - start;
        queryMonitor.trackQuery(queryName, duration);
        return result;
    } catch (error) {
        const duration = performance.now() - start;
        queryMonitor.trackQuery(`${queryName} (ERROR)`, duration);
        throw error;
    }
}
