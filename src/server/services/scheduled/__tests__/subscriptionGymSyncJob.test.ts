/**
 * Tests for Subscription-Gym Status Synchronization Job Service
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { logger } from '../../../../lib/logger';
import { gymStatusSyncJob } from '../gymStatusSyncJob';
import { SubscriptionGymSyncJob } from '../subscriptionGymSyncJob';
import { trialExpiryJob } from '../trialExpiryJob';

// Mock dependencies
vi.mock('../gymStatusSyncJob');
vi.mock('../trialExpiryJob');
vi.mock('../../../../lib/logger');

describe('SubscriptionGymSyncJob', () => {
    let job: SubscriptionGymSyncJob;
    let mockGymStatusSyncJob: any;
    let mockTrialExpiryJob: any;
    let mockLogger: any;

    beforeEach(() => {
        vi.clearAllMocks();

        mockGymStatusSyncJob = vi.mocked(gymStatusSyncJob);
        mockTrialExpiryJob = vi.mocked(trialExpiryJob);
        mockLogger = vi.mocked(logger);

        job = SubscriptionGymSyncJob.getInstance();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('run', () => {
        it('should prevent concurrent execution', async () => {
            // Arrange
            let resolveFirstCall: () => void;
            const longRunningPromise = new Promise<any>(resolve => {
                resolveFirstCall = () => resolve({ success: true, result: { expiredTrials: 1 } });
            });

            mockTrialExpiryJob.run.mockReturnValueOnce(longRunningPromise);
            mockGymStatusSyncJob.run.mockResolvedValue({ success: true, updatedGyms: 0, syncedAdmins: 0, processedSubscriptions: 0, errors: [] });

            // Act
            const firstRun = job.run();
            // Wait a bit to ensure first run has started
            await new Promise(resolve => setTimeout(resolve, 10));
            const secondRun = job.run();

            // Resolve the first call
            resolveFirstCall!();

            const [firstResult, secondResult] = await Promise.all([firstRun, secondRun]);

            // Assert
            expect(firstResult.success).toBe(true);
            expect(secondResult.success).toBe(false);
            expect(secondResult.errors).toContain('Subscription-gym sync job is already running');
        });

        it('should successfully run trial expiry and gym status sync jobs', async () => {
            // Arrange
            mockTrialExpiryJob.run.mockResolvedValue({
                success: true,
                result: {
                    expiredTrials: 3,
                    processedSubscriptions: 5,
                },
            });

            mockGymStatusSyncJob.run.mockResolvedValue({
                success: true,
                updatedGyms: 7,
                syncedAdmins: 4,
                processedSubscriptions: 6,
                errors: [],
            });

            // Act
            const result = await job.run();

            // Assert
            expect(result.success).toBe(true);
            expect(result.trialExpirationsProcessed).toBe(3);
            expect(result.gymStatusUpdates).toBe(7);
            expect(result.totalAdminsProcessed).toBe(4);
            expect(result.subscriptionRenewalsProcessed).toBe(6);
            expect(result.statistics?.expiredTrials).toBe(3);
            expect(result.statistics?.inconsistentStates).toBe(4);
            expect(mockTrialExpiryJob.run).toHaveBeenCalledOnce();
            expect(mockGymStatusSyncJob.run).toHaveBeenCalledOnce();
        });

        it('should handle trial expiry job failure gracefully', async () => {
            // Arrange
            mockTrialExpiryJob.run.mockResolvedValue({
                success: false,
                error: 'Database connection failed',
            });

            mockGymStatusSyncJob.run.mockResolvedValue({
                success: true,
                updatedGyms: 2,
                syncedAdmins: 1,
                processedSubscriptions: 1,
                errors: [],
            });

            // Act
            const result = await job.run();

            // Assert
            expect(result.success).toBe(false);
            expect(result.errors).toContain('Database connection failed');
            expect(result.gymStatusUpdates).toBe(2); // Should still process gym sync
        });

        it('should handle gym status sync job failure gracefully', async () => {
            // Arrange
            mockTrialExpiryJob.run.mockResolvedValue({
                success: true,
                result: {
                    expiredTrials: 2,
                    processedSubscriptions: 3,
                },
            });

            mockGymStatusSyncJob.run.mockResolvedValue({
                success: false,
                updatedGyms: 0,
                syncedAdmins: 0,
                processedSubscriptions: 0,
                errors: ['Service unavailable', 'Timeout error'],
            });

            // Act
            const result = await job.run();

            // Assert
            expect(result.success).toBe(false);
            expect(result.errors).toContain('Service unavailable');
            expect(result.errors).toContain('Timeout error');
            expect(result.trialExpirationsProcessed).toBe(2); // Should still process trial expiry
        });

        it('should handle unexpected errors', async () => {
            // Arrange
            mockTrialExpiryJob.run.mockRejectedValue(new Error('Unexpected database error'));

            // Act
            const result = await job.run();

            // Assert
            expect(result.success).toBe(false);
            expect(result.errors).toContain('Trial expiry job failed: Unexpected database error');
            expect(result.duration).toBeGreaterThanOrEqual(0);
        });

        it('should include comprehensive statistics in successful runs', async () => {
            // Arrange
            mockTrialExpiryJob.run.mockResolvedValue({
                success: true,
                result: {
                    expiredTrials: 1,
                    processedSubscriptions: 2,
                },
            });

            mockGymStatusSyncJob.run.mockResolvedValue({
                success: true,
                updatedGyms: 3,
                syncedAdmins: 2,
                processedSubscriptions: 4,
                errors: [],
            });

            // Act
            const result = await job.run();

            // Assert
            expect(result.success).toBe(true);
            expect(result.statistics).toBeDefined();
            expect(result.statistics).toHaveProperty('expiredTrials', 1);
            expect(result.statistics).toHaveProperty('inconsistentStates', 2);
            expect(result.startTime).toBeDefined();
            expect(result.endTime).toBeDefined();
            expect(result.duration).toBeGreaterThanOrEqual(0);
        });
    });

    describe('getJobStatistics', () => {
        it('should return comprehensive statistics from underlying services', async () => {
            // Arrange
            mockGymStatusSyncJob.getGymStatusStats.mockResolvedValue({
                success: true,
                stats: {
                    totalGyms: 150,
                    statusDistribution: {
                        ACTIVE: 80,
                        ON_TRIAL: 25,
                        EXPIRED: 15,
                        SUSPENDED: 10,
                        PENDING_APPROVAL: 20,
                    },
                    subscriptionStats: {
                        activeSubscriptions: 60,
                        expiredSubscriptions: 5,
                    },
                },
            });

            mockTrialExpiryJob.getStats.mockResolvedValue({
                success: true,
                stats: {
                    totalTrials: 100,
                    activeTrials: 25,
                    expiredTrials: 10,
                },
            });

            // Act
            const result = await job.getJobStatistics();

            // Assert
            expect(result.success).toBe(true);
            expect(result.statistics).toBeDefined();
            expect(result.statistics!.totalSubscriptions).toBe(100);
            expect(result.statistics!.activeTrials).toBe(25);
            expect(result.statistics!.expiredTrials).toBe(10);
            expect(result.statistics!.activeSubscriptions).toBe(60);
            expect(result.statistics!.expiredSubscriptions).toBe(5);
            expect(result.statistics!.totalGyms).toBe(150);
            expect(result.statistics!.gymStatusDistribution).toEqual({
                ACTIVE: 80,
                ON_TRIAL: 25,
                EXPIRED: 15,
                SUSPENDED: 10,
                PENDING_APPROVAL: 20,
            });
            expect(result.statistics!.lastSyncTime).toBeDefined();
        });

        it('should handle statistics retrieval failure', async () => {
            // Arrange
            mockGymStatusSyncJob.getGymStatusStats.mockResolvedValue({
                success: false,
                error: 'Database connection failed',
            });

            mockTrialExpiryJob.getStats.mockResolvedValue({
                success: true,
                stats: { totalTrials: 50 },
            });

            // Act
            const result = await job.getJobStatistics();

            // Assert
            expect(result.success).toBe(false);
            expect(result.error).toBe('Failed to retrieve statistics from underlying services');
        });

        it('should handle unexpected errors in statistics retrieval', async () => {
            // Arrange
            mockGymStatusSyncJob.getGymStatusStats.mockRejectedValue(new Error('Unexpected error'));

            // Act
            const result = await job.getJobStatistics();

            // Assert
            expect(result.success).toBe(false);
            expect(result.error).toBe('Unexpected error');
        });
    });

    describe('isJobRunning', () => {
        it('should return false when job is not running', () => {
            // Act
            const result = job.isJobRunning();

            // Assert
            expect(result).toBe(false);
        });

        it('should return true when job is running', async () => {
            // Arrange
            mockTrialExpiryJob.run.mockImplementation(() =>
                new Promise(resolve => setTimeout(() => resolve({ success: true, result: {} }), 100))
            );
            mockGymStatusSyncJob.run.mockResolvedValue({ success: true, updatedGyms: 0, syncedAdmins: 0, processedSubscriptions: 0, errors: [] });

            // Act
            const runPromise = job.run();
            const isRunning = job.isJobRunning();
            await runPromise;

            // Assert
            expect(isRunning).toBe(true);
        });
    });

    describe('integration scenarios', () => {
        it('should handle mixed success and failure scenarios', async () => {
            // Arrange
            mockTrialExpiryJob.run.mockResolvedValue({
                success: true,
                result: {
                    expiredTrials: 2,
                    processedSubscriptions: 3,
                },
            });

            mockGymStatusSyncJob.run.mockResolvedValue({
                success: false,
                updatedGyms: 1,
                syncedAdmins: 1,
                processedSubscriptions: 1,
                errors: ['Partial failure in sync'],
            });

            // Act
            const result = await job.run();

            // Assert
            expect(result.success).toBe(false);
            expect(result.trialExpirationsProcessed).toBe(2);
            expect(result.gymStatusUpdates).toBe(1);
            expect(result.errors).toContain('Partial failure in sync');
            expect(result.statistics?.expiredTrials).toBe(2);
        });

        it('should handle both services failing', async () => {
            // Arrange
            mockTrialExpiryJob.run.mockResolvedValue({
                success: false,
                error: 'Trial service down',
            });

            mockGymStatusSyncJob.run.mockResolvedValue({
                success: false,
                updatedGyms: 0,
                syncedAdmins: 0,
                processedSubscriptions: 0,
                errors: ['Gym sync service down'],
            });

            // Act
            const result = await job.run();

            // Assert
            expect(result.success).toBe(false);
            expect(result.errors).toContain('Trial service down');
            expect(result.errors).toContain('Gym sync service down');
            expect(result.trialExpirationsProcessed).toBe(0);
            expect(result.gymStatusUpdates).toBe(0);
        });
    });
});