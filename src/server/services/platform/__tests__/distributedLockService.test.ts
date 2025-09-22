import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DistributedLockService } from '../distributedLockService';

// Mock the enhanced cache service
const mockCacheService = {
    isCacheAvailable: vi.fn(),
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
    getKeyInfo: vi.fn()
};

vi.mock('../cache/enhancedCacheService', () => ({
    getEnhancedCacheService: () => mockCacheService
}));

// Mock logger
vi.mock('../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn()
    }
}));

describe('DistributedLockService', () => {
    let lockService: DistributedLockService;

    beforeEach(() => {
        lockService = new DistributedLockService();
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('acquireLock', () => {
        it('should acquire lock successfully when cache is available and lock is free', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({ data: null }); // Lock doesn't exist
            mockCacheService.set.mockResolvedValue(true); // Lock set successfully

            const result = await lockService.acquireLock('test-key');

            expect(result.acquired).toBe(true);
            expect(result.lockKey).toBe('lock:test-key');
            expect(result.lockValue).toBeDefined();
            expect(result.retryCount).toBe(0);
            expect(mockCacheService.set).toHaveBeenCalledWith(
                'test-key',
                result.lockValue,
                30 // Default TTL in seconds
            );
        });

        it('should fail to acquire lock when lock already exists', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({ data: 'existing-lock-value' }); // Lock exists
            mockCacheService.set.mockResolvedValue(false);

            const result = await lockService.acquireLock('test-key', { maxRetries: 0 });

            expect(result.acquired).toBe(false);
            expect(result.retryCount).toBe(0);
        });

        it('should retry lock acquisition with exponential backoff', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get
                .mockResolvedValueOnce({ data: 'existing-lock' }) // First attempt fails
                .mockResolvedValueOnce({ data: 'existing-lock' }) // Second attempt fails
                .mockResolvedValueOnce({ data: null }); // Third attempt succeeds
            mockCacheService.set.mockResolvedValue(true);

            const result = await lockService.acquireLock('test-key', {
                maxRetries: 3,
                retryDelayMs: 10 // Short delay for testing
            });

            expect(result.acquired).toBe(true);
            expect(result.retryCount).toBe(2);
        });

        it('should return successful acquisition when cache is unavailable', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(false);

            const result = await lockService.acquireLock('test-key');

            expect(result.acquired).toBe(true);
            expect(result.lockKey).toBe('lock:test-key');
            expect(result.retryCount).toBe(0);
            expect(mockCacheService.set).not.toHaveBeenCalled();
        });

        it('should handle cache errors gracefully', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockRejectedValue(new Error('Cache error'));

            const result = await lockService.acquireLock('test-key', { maxRetries: 1 });

            expect(result.acquired).toBe(false);
            expect(result.retryCount).toBe(1);
        });

        it('should use custom lock configuration', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({ data: null });
            mockCacheService.set.mockResolvedValue(true);

            const customConfig = {
                ttlMs: 60000,
                lockValue: 'custom-lock-value'
            };

            const result = await lockService.acquireLock('test-key', customConfig);

            expect(result.acquired).toBe(true);
            expect(result.lockValue).toBe('custom-lock-value');
            expect(result.ttlMs).toBe(60000);
            expect(mockCacheService.set).toHaveBeenCalledWith(
                'test-key',
                'custom-lock-value',
                60 // TTL in seconds
            );
        });
    });

    describe('releaseLock', () => {
        it('should release lock successfully when owner', async () => {
            const lockValue = 'test-lock-value';
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({ data: lockValue }); // We own the lock
            mockCacheService.delete.mockResolvedValue(true);

            const result = await lockService.releaseLock('test-key', lockValue);

            expect(result.released).toBe(true);
            expect(result.wasOwner).toBe(true);
            expect(mockCacheService.delete).toHaveBeenCalledWith('test-key');
        });

        it('should fail to release lock when not owner', async () => {
            const lockValue = 'test-lock-value';
            const differentLockValue = 'different-lock-value';
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({ data: differentLockValue }); // Different owner

            const result = await lockService.releaseLock('test-key', lockValue);

            expect(result.released).toBe(false);
            expect(result.wasOwner).toBe(false);
            expect(mockCacheService.delete).not.toHaveBeenCalled();
        });

        it('should handle already expired lock', async () => {
            const lockValue = 'test-lock-value';
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({ data: null }); // Lock expired

            const result = await lockService.releaseLock('test-key', lockValue);

            expect(result.released).toBe(true);
            expect(result.wasOwner).toBe(false);
            expect(mockCacheService.delete).not.toHaveBeenCalled();
        });

        it('should return successful release when cache is unavailable', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(false);

            const result = await lockService.releaseLock('test-key', 'lock-value');

            expect(result.released).toBe(true);
            expect(result.wasOwner).toBe(true);
        });

        it('should handle cache errors during release', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockRejectedValue(new Error('Cache error'));

            const result = await lockService.releaseLock('test-key', 'lock-value');

            expect(result.released).toBe(false);
            expect(result.wasOwner).toBe(false);
        });
    });

    describe('executeWithLock', () => {
        it('should execute operation with lock protection', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({ data: null }); // Lock available
            mockCacheService.set.mockResolvedValue(true); // Lock acquired
            mockCacheService.delete.mockResolvedValue(true); // Lock released

            const mockOperation = vi.fn().mockResolvedValue('operation-result');

            const result = await lockService.executeWithLock('test-key', mockOperation);

            expect(result).toBe('operation-result');
            expect(mockOperation).toHaveBeenCalledTimes(1);
            expect(mockCacheService.set).toHaveBeenCalled(); // Lock acquired
            expect(mockCacheService.delete).toHaveBeenCalled(); // Lock released
        });

        it('should release lock even if operation throws error', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({ data: null });
            mockCacheService.set.mockResolvedValue(true);
            mockCacheService.delete.mockResolvedValue(true);

            const mockOperation = vi.fn().mockRejectedValue(new Error('Operation failed'));

            await expect(
                lockService.executeWithLock('test-key', mockOperation)
            ).rejects.toThrow('Operation failed');

            expect(mockCacheService.delete).toHaveBeenCalled(); // Lock still released
        });

        it('should throw error if lock cannot be acquired', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({ data: 'existing-lock' }); // Lock not available

            const mockOperation = vi.fn();

            await expect(
                lockService.executeWithLock('test-key', mockOperation, { maxRetries: 0 })
            ).rejects.toThrow('Failed to acquire lock');

            expect(mockOperation).not.toHaveBeenCalled();
        });
    });

    describe('getLockInfo', () => {
        it('should return lock information when lock exists', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.getKeyInfo.mockResolvedValue({
                exists: true,
                ttl: 25
            });
            mockCacheService.get.mockResolvedValue({ data: 'lock-value' });

            const result = await lockService.getLockInfo('test-key');

            expect(result.exists).toBe(true);
            expect(result.ttl).toBe(25);
            expect(result.lockValue).toBe('lock-value');
        });

        it('should return non-existent when lock does not exist', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.getKeyInfo.mockResolvedValue({ exists: false });

            const result = await lockService.getLockInfo('test-key');

            expect(result.exists).toBe(false);
            expect(result.ttl).toBeUndefined();
            expect(result.lockValue).toBeUndefined();
        });

        it('should return non-existent when cache is unavailable', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(false);

            const result = await lockService.getLockInfo('test-key');

            expect(result.exists).toBe(false);
        });
    });

    describe('extendLock', () => {
        it('should extend lock when owner', async () => {
            const lockValue = 'test-lock-value';
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({ data: lockValue }); // We own the lock
            mockCacheService.set.mockResolvedValue(true);

            const result = await lockService.extendLock('test-key', lockValue, 60000);

            expect(result).toBe(true);
            expect(mockCacheService.set).toHaveBeenCalledWith('test-key', lockValue, 60);
        });

        it('should fail to extend lock when not owner', async () => {
            const lockValue = 'test-lock-value';
            const differentLockValue = 'different-lock-value';
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({ data: differentLockValue });

            const result = await lockService.extendLock('test-key', lockValue, 60000);

            expect(result).toBe(false);
            expect(mockCacheService.set).not.toHaveBeenCalled();
        });

        it('should return true when cache is unavailable', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(false);

            const result = await lockService.extendLock('test-key', 'lock-value', 60000);

            expect(result).toBe(true);
        });
    });

    describe('edge cases and error handling', () => {
        it('should handle concurrent lock attempts gracefully', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);

            // Simulate race condition where lock becomes available between check and set
            let callCount = 0;
            mockCacheService.get.mockImplementation(() => {
                callCount++;
                if (callCount === 1) return Promise.resolve({ data: 'existing-lock' });
                return Promise.resolve({ data: null });
            });
            mockCacheService.set.mockResolvedValue(true);

            const result = await lockService.acquireLock('test-key', {
                maxRetries: 2,
                retryDelayMs: 10
            });

            expect(result.acquired).toBe(true);
            expect(result.retryCount).toBe(1);
        });

        it('should generate unique lock values', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({ data: null });
            mockCacheService.set.mockResolvedValue(true);

            const result1 = await lockService.acquireLock('test-key-1');
            const result2 = await lockService.acquireLock('test-key-2');

            expect(result1.lockValue).not.toBe(result2.lockValue);
            expect(result1.lockValue).toMatch(/^\d+-[a-z0-9]+$/);
            expect(result2.lockValue).toMatch(/^\d+-[a-z0-9]+$/);
        });

        it('should handle lock key prefix correctly', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({ data: null });
            mockCacheService.set.mockResolvedValue(true);

            await lockService.acquireLock('test-key');

            expect(mockCacheService.set).toHaveBeenCalledWith(
                'test-key', // Should not have prefix when calling cache service
                expect.any(String),
                expect.any(Number)
            );
        });
    });
});