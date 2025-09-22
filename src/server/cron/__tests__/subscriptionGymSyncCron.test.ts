/**
 * Tests for Subscription-Gym Status Synchronization Cron Job
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { logger } from '../../../lib/logger';
import { subscriptionGymSyncJob } from '../../services/scheduled/subscriptionGymSyncJob';
import {
    forceRunSubscriptionGymSync,
    getSubscriptionGymSyncStats,
    isSubscriptionGymSyncRunning,
    runSubscriptionGymSyncCron,
    setupSubscriptionGymSyncCron,
} from '../subscriptionGymSyncCron';

// Mock dependencies
vi.mock('../../../lib/logger');
vi.mock('../../services/scheduled/subscriptionGymSyncJob');

describe('subscriptionGymSyncCron', () => {
    const mockLogger = vi.mocked(logger);
    const mockSubscriptionGymSyncJob = vi.mocked(subscriptionGymSyncJob);

    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('runSubscriptionGymSyncCron', () => {
        it('should successfully run the sync job and log results', async () => {
            // Arrange
            const mockResult = {
                success: true,
                trialExpirationsProcessed: 5,
                subscriptionRenewalsProcessed: 3,
                gymStatusUpdates: 12,
                totalAdminsProcessed: 8,
                duration: 15000,
                errors: [],
                startTime: '2024-01-01T10:00:00.000Z',
                endTime: '2024-01-01T10:00:15.000Z',
                statistics: {
                    expiredTrials: 5,
                    renewedSubscriptions: 3,
                    suspendedGyms: 7,
                    reactivatedGyms: 5,
                    inconsistentStates: 2,
                },
            };

            mockSubscriptionGymSyncJob.run.mockResolvedValue(mockResult);

            // Act
            await runSubscriptionGymSyncCron();

            // Assert
            expect(mockSubscriptionGymSyncJob.run).toHaveBeenCalledOnce();
            expect(mockLogger.info).toHaveBeenCalledWith('[CRON] Starting subscription-gym status synchronization job...');
            expect(mockLogger.info).toHaveBeenCalledWith('[CRON] Subscription-gym sync job completed successfully', {
                trialExpirationsProcessed: 5,
                subscriptionRenewalsProcessed: 3,
                gymStatusUpdates: 12,
                totalAdminsProcessed: 8,
                duration: 15000,
                errors: 0,
                startTime: '2024-01-01T10:00:00.000Z',
                endTime: '2024-01-01T10:00:15.000Z',
            });
            expect(mockLogger.info).toHaveBeenCalledWith('[CRON] Subscription-gym sync statistics', {
                expiredTrials: 5,
                renewedSubscriptions: 3,
                suspendedGyms: 7,
                reactivatedGyms: 5,
                inconsistentStates: 2,
            });
        });

        it('should handle job failure and log errors', async () => {
            // Arrange
            const mockResult = {
                success: false,
                trialExpirationsProcessed: 2,
                subscriptionRenewalsProcessed: 0,
                gymStatusUpdates: 3,
                totalAdminsProcessed: 2,
                duration: 8000,
                errors: ['Database connection failed', 'Subscription service unavailable'],
                startTime: '2024-01-01T10:00:00.000Z',
                endTime: '2024-01-01T10:00:08.000Z',
            };

            mockSubscriptionGymSyncJob.run.mockResolvedValue(mockResult);

            // Act
            await runSubscriptionGymSyncCron();

            // Assert
            expect(mockSubscriptionGymSyncJob.run).toHaveBeenCalledOnce();
            expect(mockLogger.error).toHaveBeenCalledWith('[CRON] Subscription-gym sync job completed with errors', {
                trialExpirationsProcessed: 2,
                subscriptionRenewalsProcessed: 0,
                gymStatusUpdates: 3,
                totalAdminsProcessed: 2,
                duration: 8000,
                errors: ['Database connection failed', 'Subscription service unavailable'],
                startTime: '2024-01-01T10:00:00.000Z',
                endTime: '2024-01-01T10:00:08.000Z',
            });
        });

        it('should log performance warning for slow jobs', async () => {
            // Arrange
            const mockResult = {
                success: true,
                trialExpirationsProcessed: 10,
                subscriptionRenewalsProcessed: 5,
                gymStatusUpdates: 25,
                totalAdminsProcessed: 15,
                duration: 45000, // 45 seconds - should trigger warning
                errors: [],
                startTime: '2024-01-01T10:00:00.000Z',
                endTime: '2024-01-01T10:00:45.000Z',
            };

            mockSubscriptionGymSyncJob.run.mockResolvedValue(mockResult);

            // Act
            await runSubscriptionGymSyncCron();

            // Assert
            expect(mockLogger.warn).toHaveBeenCalledWith('[CRON] Subscription-gym sync job took longer than expected', {
                duration: 45000,
                totalAdminsProcessed: 15,
                avgTimePerAdmin: 3000, // 45000 / 15
            });
        });

        it('should handle unexpected errors', async () => {
            // Arrange
            const error = new Error('Unexpected database error');
            mockSubscriptionGymSyncJob.run.mockRejectedValue(error);

            // Act
            await runSubscriptionGymSyncCron();

            // Assert
            expect(mockLogger.error).toHaveBeenCalledWith('[CRON] Unexpected error in subscription-gym sync cron', error);
        });
    });

    describe('setupSubscriptionGymSyncCron', () => {
        it('should log setup completion and instructions', () => {
            // Act
            setupSubscriptionGymSyncCron();

            // Assert
            expect(mockLogger.info).toHaveBeenCalledWith('[CRON] Subscription-gym sync cron setup completed');
            expect(mockLogger.info).toHaveBeenCalledWith('[CRON] To enable automatic scheduling, integrate with your preferred cron solution');
            expect(mockLogger.info).toHaveBeenCalledWith('[CRON] Recommended: Run every 30 minutes using node-cron or system cron');
            expect(mockLogger.info).toHaveBeenCalledWith('[CRON] Example: cron.schedule("0,30 * * * *", runSubscriptionGymSyncCron);');
        });
    });

    describe('getSubscriptionGymSyncStats', () => {
        it('should successfully get and log statistics', async () => {
            // Arrange
            const mockStats = {
                success: true,
                statistics: {
                    totalSubscriptions: 100,
                    activeTrials: 25,
                    expiredTrials: 10,
                    activeSubscriptions: 60,
                    expiredSubscriptions: 5,
                    totalGyms: 150,
                    gymStatusDistribution: {
                        ACTIVE: 80,
                        ON_TRIAL: 25,
                        EXPIRED: 15,
                        SUSPENDED: 10,
                        PENDING_APPROVAL: 20,
                    },
                    lastSyncTime: '2024-01-01T10:00:00.000Z',
                },
            };

            mockSubscriptionGymSyncJob.getJobStatistics.mockResolvedValue(mockStats);

            // Act
            await getSubscriptionGymSyncStats();

            // Assert
            expect(mockSubscriptionGymSyncJob.getJobStatistics).toHaveBeenCalledOnce();
            expect(mockLogger.info).toHaveBeenCalledWith('[CRON] Subscription-gym sync job statistics', {
                totalSubscriptions: 100,
                activeTrials: 25,
                expiredTrials: 10,
                activeSubscriptions: 60,
                expiredSubscriptions: 5,
                totalGyms: 150,
                gymStatusDistribution: {
                    ACTIVE: 80,
                    ON_TRIAL: 25,
                    EXPIRED: 15,
                    SUSPENDED: 10,
                    PENDING_APPROVAL: 20,
                },
                lastSyncTime: '2024-01-01T10:00:00.000Z',
            });
        });

        it('should handle statistics retrieval failure', async () => {
            // Arrange
            const mockStats = {
                success: false,
                error: 'Database connection failed',
            };

            mockSubscriptionGymSyncJob.getJobStatistics.mockResolvedValue(mockStats);

            // Act
            await getSubscriptionGymSyncStats();

            // Assert
            expect(mockLogger.error).toHaveBeenCalledWith('[CRON] Failed to get subscription-gym sync statistics', {
                error: 'Database connection failed',
            });
        });

        it('should handle unexpected errors in statistics retrieval', async () => {
            // Arrange
            const error = new Error('Unexpected error');
            mockSubscriptionGymSyncJob.getJobStatistics.mockRejectedValue(error);

            // Act
            await getSubscriptionGymSyncStats();

            // Assert
            expect(mockLogger.error).toHaveBeenCalledWith('[CRON] Unexpected error getting subscription-gym sync statistics', error);
        });
    });

    describe('isSubscriptionGymSyncRunning', () => {
        it('should return true when job is running', () => {
            // Arrange
            mockSubscriptionGymSyncJob.isJobRunning.mockReturnValue(true);

            // Act
            const result = isSubscriptionGymSyncRunning();

            // Assert
            expect(result).toBe(true);
            expect(mockSubscriptionGymSyncJob.isJobRunning).toHaveBeenCalledOnce();
        });

        it('should return false when job is not running', () => {
            // Arrange
            mockSubscriptionGymSyncJob.isJobRunning.mockReturnValue(false);

            // Act
            const result = isSubscriptionGymSyncRunning();

            // Assert
            expect(result).toBe(false);
            expect(mockSubscriptionGymSyncJob.isJobRunning).toHaveBeenCalledOnce();
        });
    });

    describe('forceRunSubscriptionGymSync', () => {
        it('should force run the sync job', async () => {
            // Arrange
            const mockResult = {
                success: true,
                trialExpirationsProcessed: 1,
                subscriptionRenewalsProcessed: 1,
                gymStatusUpdates: 2,
                totalAdminsProcessed: 1,
                duration: 5000,
                errors: [],
                startTime: '2024-01-01T10:00:00.000Z',
                endTime: '2024-01-01T10:00:05.000Z',
            };

            mockSubscriptionGymSyncJob.run.mockResolvedValue(mockResult);

            // Act
            await forceRunSubscriptionGymSync();

            // Assert
            expect(mockLogger.info).toHaveBeenCalledWith('[CRON] Force running subscription-gym sync job...');
            expect(mockSubscriptionGymSyncJob.run).toHaveBeenCalledOnce();
        });
    });

    describe('integration scenarios', () => {
        it('should handle multiple consecutive runs without interference', async () => {
            // Arrange
            const mockResult1 = {
                success: true,
                trialExpirationsProcessed: 2,
                subscriptionRenewalsProcessed: 1,
                gymStatusUpdates: 3,
                totalAdminsProcessed: 2,
                duration: 10000,
                errors: [],
                startTime: '2024-01-01T10:00:00.000Z',
                endTime: '2024-01-01T10:00:10.000Z',
            };

            const mockResult2 = {
                success: true,
                trialExpirationsProcessed: 1,
                subscriptionRenewalsProcessed: 2,
                gymStatusUpdates: 4,
                totalAdminsProcessed: 3,
                duration: 8000,
                errors: [],
                startTime: '2024-01-01T10:30:00.000Z',
                endTime: '2024-01-01T10:30:08.000Z',
            };

            mockSubscriptionGymSyncJob.run
                .mockResolvedValueOnce(mockResult1)
                .mockResolvedValueOnce(mockResult2);

            // Act
            await runSubscriptionGymSyncCron();
            await runSubscriptionGymSyncCron();

            // Assert
            expect(mockSubscriptionGymSyncJob.run).toHaveBeenCalledTimes(2);
            expect(mockLogger.info).toHaveBeenCalledWith('[CRON] Starting subscription-gym status synchronization job...');
            expect(mockLogger.info).toHaveBeenCalledTimes(4); // 2 starts + 2 completions
        });

        it('should handle mixed success and failure scenarios', async () => {
            // Arrange
            const successResult = {
                success: true,
                trialExpirationsProcessed: 3,
                subscriptionRenewalsProcessed: 2,
                gymStatusUpdates: 5,
                totalAdminsProcessed: 4,
                duration: 12000,
                errors: [],
                startTime: '2024-01-01T10:00:00.000Z',
                endTime: '2024-01-01T10:00:12.000Z',
            };

            const failureResult = {
                success: false,
                trialExpirationsProcessed: 1,
                subscriptionRenewalsProcessed: 0,
                gymStatusUpdates: 1,
                totalAdminsProcessed: 1,
                duration: 5000,
                errors: ['Service timeout'],
                startTime: '2024-01-01T10:30:00.000Z',
                endTime: '2024-01-01T10:30:05.000Z',
            };

            mockSubscriptionGymSyncJob.run
                .mockResolvedValueOnce(successResult)
                .mockResolvedValueOnce(failureResult);

            // Act
            await runSubscriptionGymSyncCron();
            await runSubscriptionGymSyncCron();

            // Assert
            expect(mockLogger.info).toHaveBeenCalledWith('[CRON] Subscription-gym sync job completed successfully', expect.any(Object));
            expect(mockLogger.error).toHaveBeenCalledWith('[CRON] Subscription-gym sync job completed with errors', expect.any(Object));
        });
    });
});