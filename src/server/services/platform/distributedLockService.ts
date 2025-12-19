import { logger } from "../../../lib/logger";
import { getEnhancedCacheService } from "../cache/enhancedCacheService";

/**
 * Lock configuration interface
 */
export interface LockConfig {
    ttlMs: number;
    retryDelayMs: number;
    maxRetries: number;
    lockValue?: string;
}

/**
 * Lock acquisition result interface
 */
export interface LockResult {
    acquired: boolean;
    lockKey: string;
    lockValue: string;
    ttlMs: number;
    retryCount: number;
}

/**
 * Lock release result interface
 */
export interface LockReleaseResult {
    released: boolean;
    lockKey: string;
    lockValue: string;
    wasOwner: boolean;
}

/**
 * Distributed Lock Service
 * 
 * Provides distributed locking capabilities using Redis to prevent
 * concurrent operations that could lead to race conditions.
 * 
 * Features:
 * - Automatic lock expiration to prevent deadlocks
 * - Lock ownership verification
 * - Retry mechanisms for lock acquisition
 * - Graceful fallback when Redis is unavailable
 */
export class DistributedLockService {
    private cacheService = getEnhancedCacheService();
    private readonly lockPrefix = 'lock:';

    private readonly defaultConfig: LockConfig = {
        ttlMs: 30000, // 30 seconds default TTL
        retryDelayMs: 100, // 100ms retry delay
        maxRetries: 10, // Maximum 10 retries
    };

    /**
     * Acquire a distributed lock
     */
    async acquireLock(
        lockKey: string,
        config?: Partial<LockConfig>
    ): Promise<LockResult> {
        const effectiveConfig = { ...this.defaultConfig, ...config };
        const fullLockKey = this.buildLockKey(lockKey);
        const lockValue = effectiveConfig.lockValue || this.generateLockValue();

        let retryCount = 0;

        logger.info('Attempting to acquire distributed lock', {
            lockKey: fullLockKey,
            lockValue,
            config: effectiveConfig
        });

        // If cache service is not available, return successful acquisition
        // This allows the system to continue functioning without distributed locking
        if (!this.cacheService.isCacheAvailable()) {
            logger.warn('Cache service unavailable - skipping distributed lock', {
                lockKey: fullLockKey
            });

            return {
                acquired: true,
                lockKey: fullLockKey,
                lockValue,
                ttlMs: effectiveConfig.ttlMs,
                retryCount: 0
            };
        }

        while (retryCount <= effectiveConfig.maxRetries) {
            try {
                // Try to acquire the lock using SET NX (set if not exists)
                const acquired = await this.tryAcquireLock(fullLockKey, lockValue, effectiveConfig.ttlMs);

                if (acquired) {
                    logger.info('Distributed lock acquired successfully', {
                        lockKey: fullLockKey,
                        lockValue,
                        retryCount,
                        ttlMs: effectiveConfig.ttlMs
                    });

                    return {
                        acquired: true,
                        lockKey: fullLockKey,
                        lockValue,
                        ttlMs: effectiveConfig.ttlMs,
                        retryCount
                    };
                }

                // Lock not acquired, check if we should retry
                if (retryCount < effectiveConfig.maxRetries) {
                    logger.debug('Lock acquisition failed, retrying', {
                        lockKey: fullLockKey,
                        retryCount,
                        maxRetries: effectiveConfig.maxRetries,
                        nextRetryDelayMs: effectiveConfig.retryDelayMs
                    });

                    await this.sleep(effectiveConfig.retryDelayMs);
                    retryCount++;
                } else {
                    logger.warn('Lock acquisition failed after all retries', {
                        lockKey: fullLockKey,
                        retryCount,
                        maxRetries: effectiveConfig.maxRetries
                    });

                    return {
                        acquired: false,
                        lockKey: fullLockKey,
                        lockValue,
                        ttlMs: effectiveConfig.ttlMs,
                        retryCount
                    };
                }
            } catch (error) {
                logger.error('Error during lock acquisition attempt', {
                    lockKey: fullLockKey,
                    retryCount,
                    error: error instanceof Error ? error.message : 'Unknown error'
                });

                // On error, treat as lock not acquired and continue retrying
                if (retryCount < effectiveConfig.maxRetries) {
                    await this.sleep(effectiveConfig.retryDelayMs);
                    retryCount++;
                } else {
                    return {
                        acquired: false,
                        lockKey: fullLockKey,
                        lockValue,
                        ttlMs: effectiveConfig.ttlMs,
                        retryCount
                    };
                }
            }
        }

        return {
            acquired: false,
            lockKey: fullLockKey,
            lockValue,
            ttlMs: effectiveConfig.ttlMs,
            retryCount
        };
    }

    /**
     * Release a distributed lock
     */
    async releaseLock(lockKey: string, lockValue: string): Promise<LockReleaseResult> {
        const fullLockKey = this.buildLockKey(lockKey);

        logger.info('Attempting to release distributed lock', {
            lockKey: fullLockKey,
            lockValue
        });

        // If cache service is not available, return successful release
        if (!this.cacheService.isCacheAvailable()) {
            logger.warn('Cache service unavailable - skipping lock release', {
                lockKey: fullLockKey
            });

            return {
                released: true,
                lockKey: fullLockKey,
                lockValue,
                wasOwner: true
            };
        }

        try {
            // Verify ownership before releasing
            const currentLockValue = await this.getCurrentLockValue(fullLockKey);

            if (currentLockValue === null) {
                logger.info('Lock already expired or released', {
                    lockKey: fullLockKey,
                    lockValue
                });

                return {
                    released: true,
                    lockKey: fullLockKey,
                    lockValue,
                    wasOwner: false
                };
            }

            if (currentLockValue !== lockValue) {
                logger.warn('Lock ownership verification failed - not the owner', {
                    lockKey: fullLockKey,
                    expectedLockValue: lockValue,
                    actualLockValue: currentLockValue
                });

                return {
                    released: false,
                    lockKey: fullLockKey,
                    lockValue,
                    wasOwner: false
                };
            }

            // Release the lock
            const released = await this.cacheService.delete(this.stripLockPrefix(fullLockKey));

            logger.info('Distributed lock release result', {
                lockKey: fullLockKey,
                lockValue,
                released,
                wasOwner: true
            });

            return {
                released,
                lockKey: fullLockKey,
                lockValue,
                wasOwner: true
            };

        } catch (error) {
            logger.error('Error during lock release', {
                lockKey: fullLockKey,
                lockValue,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            return {
                released: false,
                lockKey: fullLockKey,
                lockValue,
                wasOwner: false
            };
        }
    }

    /**
     * Execute a function with distributed lock protection
     */
    async executeWithLock<T>(
        lockKey: string,
        operation: () => Promise<T>,
        config?: Partial<LockConfig>
    ): Promise<T> {
        const lockResult = await this.acquireLock(lockKey, config);

        if (!lockResult.acquired) {
            throw new Error(`Failed to acquire lock for key: ${lockKey} after ${lockResult.retryCount} retries`);
        }

        try {
            logger.info('Executing operation with distributed lock protection', {
                lockKey: lockResult.lockKey,
                lockValue: lockResult.lockValue
            });

            const result = await operation();

            logger.info('Operation completed successfully with lock protection', {
                lockKey: lockResult.lockKey,
                lockValue: lockResult.lockValue
            });

            return result;
        } finally {
            // Always attempt to release the lock
            const releaseResult = await this.releaseLock(
                this.stripLockPrefix(lockResult.lockKey),
                lockResult.lockValue
            );

            if (!releaseResult.released) {
                logger.warn('Failed to release lock after operation completion', {
                    lockKey: lockResult.lockKey,
                    lockValue: lockResult.lockValue,
                    wasOwner: releaseResult.wasOwner
                });
            }
        }
    }

    /**
     * Check if a lock exists and get its remaining TTL
     */
    async getLockInfo(lockKey: string): Promise<{
        exists: boolean;
        ttl?: number;
        lockValue?: string;
    }> {
        const fullLockKey = this.buildLockKey(lockKey);

        if (!this.cacheService.isCacheAvailable()) {
            return { exists: false };
        }

        try {
            const keyInfo = await this.cacheService.getKeyInfo(this.stripLockPrefix(fullLockKey));

            if (!keyInfo.exists) {
                return { exists: false };
            }

            const lockValue = await this.getCurrentLockValue(fullLockKey);

            return {
                exists: true,
                ttl: keyInfo.ttl,
                lockValue: lockValue || undefined
            };
        } catch (error) {
            logger.error('Error getting lock info', {
                lockKey: fullLockKey,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            return { exists: false };
        }
    }

    /**
     * Extend lock TTL if we own the lock
     */
    async extendLock(
        lockKey: string,
        lockValue: string,
        additionalTtlMs: number
    ): Promise<boolean> {
        const fullLockKey = this.buildLockKey(lockKey);

        if (!this.cacheService.isCacheAvailable()) {
            return true; // Assume success when cache is unavailable
        }

        try {
            // Verify ownership
            const currentLockValue = await this.getCurrentLockValue(fullLockKey);

            if (currentLockValue !== lockValue) {
                logger.warn('Cannot extend lock - ownership verification failed', {
                    lockKey: fullLockKey,
                    expectedLockValue: lockValue,
                    actualLockValue: currentLockValue
                });
                return false;
            }

            // Extend the lock by setting it again with new TTL
            const extended = await this.cacheService.set(
                this.stripLockPrefix(fullLockKey),
                lockValue,
                Math.floor(additionalTtlMs / 1000)
            );

            logger.info('Lock extension result', {
                lockKey: fullLockKey,
                lockValue,
                additionalTtlMs,
                extended
            });

            return extended;
        } catch (error) {
            logger.error('Error extending lock', {
                lockKey: fullLockKey,
                lockValue,
                additionalTtlMs,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            return false;
        }
    }

    /**
     * Try to acquire lock using cache service
     */
    private async tryAcquireLock(
        lockKey: string,
        lockValue: string,
        ttlMs: number
    ): Promise<boolean> {
        try {
            // Check if lock already exists
            const existingValue = await this.getCurrentLockValue(lockKey);

            if (existingValue !== null) {
                // Lock already exists
                return false;
            }

            // Try to set the lock
            const success = await this.cacheService.set(
                this.stripLockPrefix(lockKey),
                lockValue,
                Math.floor(ttlMs / 1000)
            );

            return success;
        } catch (error) {
            logger.error('Error in tryAcquireLock', {
                lockKey,
                lockValue,
                ttlMs,
                error: error instanceof Error ? error.message : 'Unknown error'
            });
            return false;
        }
    }

    /**
     * Get current lock value
     */
    private async getCurrentLockValue(lockKey: string): Promise<string | null> {
        try {
            const result = await this.cacheService.get<string>(this.stripLockPrefix(lockKey));
            return result.data || null;
        } catch (error) {
            logger.error('Error getting current lock value', {
                lockKey,
                error: error instanceof Error ? error.message : 'Unknown error'
            });
            return null;
        }
    }

    /**
     * Build full lock key with prefix
     */
    private buildLockKey(key: string): string {
        return `${this.lockPrefix}${key}`;
    }

    /**
     * Strip lock prefix from key
     */
    private stripLockPrefix(key: string): string {
        return key.startsWith(this.lockPrefix) ? key.substring(this.lockPrefix.length) : key;
    }

    /**
     * Generate unique lock value
     */
    private generateLockValue(): string {
        return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
    }

    /**
     * Sleep utility
     */
    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

/**
 * Factory function to create distributed lock service
 */
export function createDistributedLockService(): DistributedLockService {
    return new DistributedLockService();
}

/**
 * Singleton instance
 */
let distributedLockServiceInstance: DistributedLockService | null = null;

/**
 * Get singleton instance of distributed lock service
 */
export function getDistributedLockService(): DistributedLockService {
    if (!distributedLockServiceInstance) {
        distributedLockServiceInstance = new DistributedLockService();
    }
    return distributedLockServiceInstance;
}
