/**
 * Request Deduplication Utility
 * 
 * Prevents duplicate API requests by caching ongoing requests
 * and returning the same promise for identical requests.
 */

interface RequestCache {
  promise: Promise<any>;
  timestamp: number;
  key: string;
}

class RequestDeduplicator {
  private cache = new Map<string, RequestCache>();
  private readonly maxCacheAge = 5000; // 5 seconds
  private readonly maxCacheSize = 100;

  /**
   * Generate a cache key from request parameters
   */
  private generateKey(url: string, options?: RequestInit): string {
    const method = options?.method || 'GET';
    const body = options?.body ? JSON.stringify(options.body) : '';
    const headers = options?.headers ? JSON.stringify(options.headers) : '';
    
    return `${method}:${url}:${body}:${headers}`;
  }

  /**
   * Clean up expired cache entries
   */
  private cleanup(): void {
    const now = Date.now();
    const expiredKeys: string[] = [];

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.maxCacheAge) {
        expiredKeys.push(key);
      }
    }

    expiredKeys.forEach(key => this.cache.delete(key));

    // If cache is still too large, remove oldest entries
    if (this.cache.size > this.maxCacheSize) {
      const entries = Array.from(this.cache.entries())
        .sort((a, b) => a[1].timestamp - b[1].timestamp);
      
      const toRemove = entries.slice(0, this.cache.size - this.maxCacheSize);
      toRemove.forEach(([key]) => this.cache.delete(key));
    }
  }

  /**
   * Deduplicate a request
   */
  async deduplicate<T>(
    key: string,
    requestFn: () => Promise<T>,
    options: { ttl?: number } = {}
  ): Promise<T> {
    const ttl = options.ttl || this.maxCacheAge;
    
    // Clean up expired entries
    this.cleanup();

    // Check if request is already in progress
    const existing = this.cache.get(key);
    if (existing && (Date.now() - existing.timestamp) < ttl) {
      return existing.promise;
    }

    // Create new request
    const promise = requestFn().finally(() => {
      // Remove from cache when request completes
      this.cache.delete(key);
    });

    // Cache the promise
    this.cache.set(key, {
      promise,
      timestamp: Date.now(),
      key
    });

    return promise;
  }

  /**
   * Deduplicate a fetch request
   */
  async fetch<T>(url: string, options?: RequestInit): Promise<T> {
    const key = this.generateKey(url, options);
    
    return this.deduplicate(key, async () => {
      const response = await fetch(url, options);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      return response.json();
    });
  }

  /**
   * Deduplicate a tRPC mutation
   */
  async mutation<T>(
    mutationKey: string,
    mutationFn: () => Promise<T>,
    variables?: any
  ): Promise<T> {
    const key = `mutation:${mutationKey}:${JSON.stringify(variables)}`;
    
    return this.deduplicate(key, mutationFn, { ttl: 2000 }); // Shorter TTL for mutations
  }

  /**
   * Clear all cached requests
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getStats() {
    return {
      size: this.cache.size,
      entries: Array.from(this.cache.entries()).map(([key, entry]) => ({
        key,
        age: Date.now() - entry.timestamp,
        timestamp: entry.timestamp
      }))
    };
  }
}

// Global instance
export const requestDeduplicator = new RequestDeduplicator();

/**
 * Hook for using request deduplication in React components
 */
export function useRequestDeduplication() {
  return {
    deduplicate: requestDeduplicator.deduplicate.bind(requestDeduplicator),
    fetch: requestDeduplicator.fetch.bind(requestDeduplicator),
    mutation: requestDeduplicator.mutation.bind(requestDeduplicator),
    clear: requestDeduplicator.clear.bind(requestDeduplicator),
    getStats: requestDeduplicator.getStats.bind(requestDeduplicator)
  };
}

/**
 * Decorator for tRPC procedures to add deduplication
 */
export function withDeduplication<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  key: string
): T {
  return ((...args: any[]) => {
    const cacheKey = `${key}:${JSON.stringify(args)}`;
    return requestDeduplicator.deduplicate(cacheKey, () => fn(...args));
  }) as T;
}