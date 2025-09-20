import { initializeCachedPermissionService } from '../permission/cachedPermissionService';
import { initializeCacheWarming } from './cacheWarmingService';
import { initializePermissionCache } from './permissionCache';

/**
 * Initialize all cache-related services
 * Should be called during application startup
 */
export async function initializeCacheSystem(): Promise<void> {
    try {
        console.log('Initializing cache system...');

        // Initialize Redis connection with timeout
        const initPromise = initializePermissionCache();
        const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Redis connection timeout')), 5000)
        );

        await Promise.race([initPromise, timeoutPromise]);
        console.log('✓ Permission cache initialized');

        // Initialize cached permission service
        await initializeCachedPermissionService();
        console.log('✓ Cached permission service initialized');

        // Initialize cache warming (this will start background processes)
        await initializeCacheWarming();
        console.log('✓ Cache warming initialized');

        console.log('Cache system initialization completed successfully');
    } catch (error) {
        console.error('Failed to initialize cache system:', error);

        // Don't throw - the application should still work without cache
        // but log the error for monitoring
        console.warn('Application will continue without caching. Performance may be degraded.');

        // Ensure the permission cache is marked as disconnected
        try {
            const { getPermissionCache } = await import('./permissionCache');
            const cache = getPermissionCache();
            // Force disconnect to ensure clean state
            await cache.disconnect();
        } catch (cleanupError) {
            console.error('Error during cache cleanup:', cleanupError);
        }
    }
}

/**
 * Gracefully shutdown cache system
 * Should be called during application shutdown
 */
export async function shutdownCacheSystem(): Promise<void> {
    try {
        console.log('Shutting down cache system...');

        const { cleanupPermissionCache } = await import('./permissionCache');
        await cleanupPermissionCache();

        console.log('Cache system shutdown completed');
    } catch (error) {
        console.error('Error during cache system shutdown:', error);
    }
}

/**
 * Health check for cache system
 */
export async function checkCacheHealth(): Promise<{
    healthy: boolean;
    redis: boolean;
    latency: number;
    errors: string[];
}> {
    const errors: string[] = [];
    let healthy = true;
    let redis = false;
    let latency = 0;

    try {
        const { getCachedPermissionService } = await import('../permission/cachedPermissionService');
        const service = getCachedPermissionService();

        const health = await service.getCacheHealth();
        redis = health.connected;
        latency = health.latency;

        if (!redis) {
            errors.push('Redis connection failed');
            healthy = false;
        }

        if (latency > 100) {
            errors.push(`High cache latency: ${latency}ms`);
        }

    } catch (error) {
        errors.push(`Cache health check failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        healthy = false;
    }

    return {
        healthy,
        redis,
        latency,
        errors
    };
}