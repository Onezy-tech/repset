/**
 * Performance monitoring utilities for gym components
 * Only active in development mode
 */

interface PerformanceMetrics {
  componentName: string;
  renderTime: number;
  queryCount: number;
  cacheHitRate: number;
  memoryUsage?: number;
  timestamp: number;
}

class PerformanceMonitor {
  private metrics: PerformanceMetrics[] = [];
  private renderStartTimes: Map<string, number> = new Map();

  startRender(componentName: string) {
    if (process.env.NODE_ENV !== "development") return;

    this.renderStartTimes.set(componentName, performance.now());
  }

  endRender(
    componentName: string,
    additionalData?: Partial<PerformanceMetrics>
  ) {
    if (process.env.NODE_ENV !== "development") return;

    const startTime = this.renderStartTimes.get(componentName);
    if (!startTime) return;

    const renderTime = performance.now() - startTime;
    this.renderStartTimes.delete(componentName);

    const metric: PerformanceMetrics = {
      componentName,
      renderTime,
      queryCount: 0,
      cacheHitRate: 0,
      timestamp: Date.now(),
      ...additionalData,
    };

    this.metrics.push(metric);

    // Keep only last 100 metrics to prevent memory leaks
    if (this.metrics.length > 100) {
      this.metrics = this.metrics.slice(-100);
    }

    // Log slow renders
    if (renderTime > 100) {
      console.warn(
        `Slow render detected: ${componentName} took ${renderTime.toFixed(2)}ms`
      );
    }
  }

  getMetrics(componentName?: string): PerformanceMetrics[] {
    if (process.env.NODE_ENV !== "development") return [];

    if (componentName) {
      return this.metrics.filter((m) => m.componentName === componentName);
    }
    return [...this.metrics];
  }

  getAverageRenderTime(componentName: string): number {
    if (process.env.NODE_ENV !== "development") return 0;

    const componentMetrics = this.getMetrics(componentName);
    if (componentMetrics.length === 0) return 0;

    const totalTime = componentMetrics.reduce(
      (sum, metric) => sum + metric.renderTime,
      0
    );
    return totalTime / componentMetrics.length;
  }

  logSummary() {
    if (process.env.NODE_ENV !== "development") return;

    const summary = this.metrics.reduce((acc, metric) => {
      if (!acc[metric.componentName]) {
        acc[metric.componentName] = {
          count: 0,
          totalTime: 0,
          avgTime: 0,
          maxTime: 0,
          minTime: Infinity,
        };
      }

      const stats = acc[metric.componentName];
      stats.count++;
      stats.totalTime += metric.renderTime;
      stats.maxTime = Math.max(stats.maxTime, metric.renderTime);
      stats.minTime = Math.min(stats.minTime, metric.renderTime);
      stats.avgTime = stats.totalTime / stats.count;

      return acc;
    }, {} as Record<string, any>);

    console.table(summary);
  }

  clear() {
    if (process.env.NODE_ENV !== "development") return;

    this.metrics = [];
    this.renderStartTimes.clear();
  }
}

// Global performance monitor instance
export const performanceMonitor = new PerformanceMonitor();

/**
 * React hook for monitoring component performance
 */
export function usePerformanceMonitoring(componentName: string) {
  if (process.env.NODE_ENV !== "development") {
    return {
      startRender: () => {},
      endRender: () => {},
      getMetrics: () => [],
      getAverageRenderTime: () => 0,
    };
  }

  return {
    startRender: () => performanceMonitor.startRender(componentName),
    endRender: (additionalData?: Partial<PerformanceMetrics>) =>
      performanceMonitor.endRender(componentName, additionalData),
    getMetrics: () => performanceMonitor.getMetrics(componentName),
    getAverageRenderTime: () =>
      performanceMonitor.getAverageRenderTime(componentName),
  };
}

/**
 * Utility for measuring query performance
 */
export function measureQueryPerformance<T>(
  queryName: string,
  queryFn: () => Promise<T>
): Promise<T> {
  if (process.env.NODE_ENV !== "development") {
    return queryFn();
  }

  const startTime = performance.now();

  return queryFn().finally(() => {
    const endTime = performance.now();
    const duration = endTime - startTime;

    if (duration > 1000) {
      console.warn(
        `Slow query detected: ${queryName} took ${duration.toFixed(2)}ms`
      );
    }
  });
}

/**
 * Memory usage monitoring
 */
export function logMemoryUsage(context: string) {
  if (process.env.NODE_ENV !== "development") return;

  if ("memory" in performance) {
    const memory = (performance as any).memory;
    console.log(`Memory usage (${context}):`, {
      used: `${(memory.usedJSHeapSize / 1024 / 1024).toFixed(2)} MB`,
      total: `${(memory.totalJSHeapSize / 1024 / 1024).toFixed(2)} MB`,
      limit: `${(memory.jsHeapSizeLimit / 1024 / 1024).toFixed(2)} MB`,
    });
  }
}

/**
 * Cache performance monitoring
 */
export function monitorCachePerformance(
  queryClient: any,
  context: string = "Cache Performance"
) {
  if (process.env.NODE_ENV !== "development") return;

  const cache = queryClient.getQueryCache();
  const queries = cache.getAll();

  const stats = {
    totalQueries: queries.length,
    staleQueries: queries.filter((q: any) => q.isStale()).length,
    fetchingQueries: queries.filter((q: any) => q.state.isFetching).length,
    errorQueries: queries.filter((q: any) => q.state.error).length,
    successQueries: queries.filter((q: any) => q.state.status === "success")
      .length,
  };

  console.log(`${context}:`, stats);

  return stats;
}
