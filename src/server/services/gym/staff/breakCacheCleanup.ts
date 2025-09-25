/**
 * Break Cache Cleanup Utility
 * Handles end-of-day cleanup of break tracking data
 */

import { ServiceContext } from "@/types/service";
import { getEnhancedCacheService } from "../../cache/enhancedCacheService";
import { BreakCacheKeys, getBreakTrackingService } from "./breakTrackingService";

/**
 * Cleanup result interface
 */
export interface CleanupResult {
    date: Date;
    processedStaff: number;
    cleanedKeys: number;
    persistedRecords: number;
    errors: string[];
    duration: number; // in milliseconds
}

/**
 * Break Cache Cleanup Service
 */
export class BreakCacheCleanupService {
    private cacheService = getEnhancedCacheService();
    private breakTrackingService = getBreakTrackingService();

    /**
     * Perform end-of-day cleanup for all staff members
     */
    async performEndOfDayCleanup(
        ctx: ServiceContext,
        gymId: string,
        date: Date = new Date()
    ): Promise<CleanupResult> {
        const startTime = Date.now();
        const cleanupDate = new Date(date);
        cleanupDate.setHours(0, 0, 0, 0);

        const result: CleanupResult = {
            date: cleanupDate,
            processedStaff: 0,
            cleanedKeys: 0,
            persistedRecords: 0,
            errors: [],
            duration: 0
        };

        try {
            // Get all staff members who had attendance records for the date
            const staffAttendanceRecords = await ctx.prisma.staffAttendance.findMany({
                where: {
                    gymId,
                    date: cleanupDate
                },
                select: {
                    staffId: true
                },
                distinct: ['staffId']
            });

            // Process each staff member
            for (const record of staffAttendanceRecords) {
                try {
                    await this.cleanupStaffBreakData(ctx, record.staffId, gymId, cleanupDate);
                    result.processedStaff++;
                } catch (error) {
                    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
                    result.errors.push(`Staff ${record.staffId}: ${errorMessage}`);
                }
            }

            // Clean up orphaned cache keys
            const orphanedKeysCleanup = await this.cleanupOrphanedCacheKeys(cleanupDate);
            result.cleanedKeys += orphanedKeysCleanup.cleanedKeys;
            result.errors.push(...orphanedKeysCleanup.errors);

            result.duration = Date.now() - startTime;

            console.log('End-of-day break cleanup completed:', {
                gymId,
                ...result
            });

            return result;

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown cleanup error';
            result.errors.push(`Cleanup failed: ${errorMessage}`);
            result.duration = Date.now() - startTime;

            console.error('End-of-day break cleanup failed:', {
                gymId,
                date: cleanupDate.toDateString(),
                error: errorMessage
            });

            return result;
        }
    }

    /**
     * Cleanup break data for a specific staff member
     */
    async cleanupStaffBreakData(
        ctx: ServiceContext,
        staffId: string,
        gymId: string,
        date: Date
    ): Promise<{
        persistedBreaks: number;
        cleanedKeys: number;
        errors: string[];
    }> {
        const result = {
            persistedBreaks: 0,
            cleanedKeys: 0,
            errors: [] as string[]
        };

        try {
            // Get daily break history
            const dailyBreaksKey = BreakCacheKeys.dailyBreaks(staffId, gymId, date);
            const dailyBreaksResult = await this.cacheService.get(dailyBreaksKey);

            if (dailyBreaksResult.data) {
                const breakSessions = dailyBreaksResult.data as any[];

                // Ensure all break sessions are properly ended
                const completedBreaks = breakSessions.map(breakSession => {
                    if (breakSession.isActive) {
                        // Force end any active breaks at end of day
                        const endOfDay = new Date(date);
                        endOfDay.setHours(23, 59, 59, 999);

                        return {
                            ...breakSession,
                            endTime: endOfDay,
                            duration: Math.floor((endOfDay.getTime() - new Date(breakSession.startTime).getTime()) / (1000 * 60)),
                            isActive: false,
                            updatedAt: new Date()
                        };
                    }
                    return breakSession;
                });

                // Persist completed breaks to attendance record
                await this.persistBreakDataToAttendance(ctx, staffId, gymId, date, completedBreaks);
                result.persistedBreaks = completedBreaks.length;
            }

            // Clean up cache keys for the date
            const keysToClean = [
                BreakCacheKeys.activeBreak(staffId, gymId, date),
                BreakCacheKeys.dailyBreaks(staffId, gymId, date),
                BreakCacheKeys.breakStats(staffId, gymId, date)
            ];

            for (const key of keysToClean) {
                const deleted = await this.cacheService.delete(key);
                if (deleted) {
                    result.cleanedKeys++;
                }
            }

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            result.errors.push(`Failed to cleanup staff ${staffId}: ${errorMessage}`);
        }

        return result;
    }

    /**
     * Clean up orphaned cache keys
     */
    async cleanupOrphanedCacheKeys(date: Date): Promise<{
        cleanedKeys: number;
        errors: string[];
    }> {
        const result = {
            cleanedKeys: 0,
            errors: [] as string[]
        };

        try {
            // This is a simplified implementation
            // In a production environment, you might want to use Redis SCAN
            // to find and clean up orphaned keys more efficiently

            const cleanupPattern = BreakCacheKeys.cleanupPattern(date);
            const deletedCount = await this.cacheService.deleteByPattern(cleanupPattern);
            result.cleanedKeys = deletedCount;

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            result.errors.push(`Failed to cleanup orphaned keys: ${errorMessage}`);
        }

        return result;
    }

    /**
     * Persist break data to attendance record
     */
    private async persistBreakDataToAttendance(
        ctx: ServiceContext,
        staffId: string,
        gymId: string,
        date: Date,
        breakSessions: any[]
    ): Promise<void> {
        try {
            // Calculate total break time
            const totalBreakTime = breakSessions.reduce((sum, breakSession) => {
                return sum + (breakSession.duration || 0);
            }, 0);

            // Prepare break session data for persistence
            const breakSessionData = {
                breaks: breakSessions.map(b => ({
                    startTime: b.startTime,
                    endTime: b.endTime,
                    duration: b.duration
                })),
                totalBreakTime,
                lastUpdated: new Date().toISOString(),
                cleanupProcessed: true
            };

            // Update attendance record with break data
            await ctx.prisma.staffAttendance.updateMany({
                where: {
                    staffId,
                    gymId,
                    date
                },
                data: {
                    notes: JSON.stringify(breakSessionData),
                    updatedAt: new Date()
                }
            });

        } catch (error) {
            console.error('Failed to persist break data to attendance record:', {
                staffId,
                gymId,
                date,
                error: error instanceof Error ? error.message : 'Unknown error'
            });
            throw error;
        }
    }

    /**
     * Schedule automatic cleanup (for use with cron jobs)
     */
    async scheduleAutomaticCleanup(
        ctx: ServiceContext,
        gymId: string,
        cleanupTime: { hour: number; minute: number } = { hour: 23, minute: 59 }
    ): Promise<void> {
        // This is a placeholder for scheduling logic
        // In a real implementation, you would integrate with a job scheduler
        // like node-cron, bull queue, or similar

        console.log('Automatic cleanup scheduled for:', {
            gymId,
            time: `${cleanupTime.hour}:${cleanupTime.minute}`
        });

        // Example implementation would be:
        // cron.schedule(`${cleanupTime.minute} ${cleanupTime.hour} * * *`, async () => {
        //     await this.performEndOfDayCleanup(ctx, gymId);
        // });
    }

    /**
     * Get cleanup statistics for monitoring
     */
    async getCleanupStatistics(
        ctx: ServiceContext,
        gymId: string,
        startDate: Date,
        endDate: Date
    ): Promise<{
        totalCleanups: number;
        totalStaffProcessed: number;
        totalKeysCleanedUp: number;
        totalErrors: number;
        averageCleanupTime: number;
    }> {
        // This would typically query a cleanup log table
        // For now, return placeholder statistics
        return {
            totalCleanups: 0,
            totalStaffProcessed: 0,
            totalKeysCleanedUp: 0,
            totalErrors: 0,
            averageCleanupTime: 0
        };
    }
}

// Singleton instance
let breakCacheCleanupServiceInstance: BreakCacheCleanupService | null = null;

/**
 * Get singleton instance of break cache cleanup service
 */
export function getBreakCacheCleanupService(): BreakCacheCleanupService {
    if (!breakCacheCleanupServiceInstance) {
        breakCacheCleanupServiceInstance = new BreakCacheCleanupService();
    }
    return breakCacheCleanupServiceInstance;
}

/**
 * Initialize break cache cleanup service
 */
export async function initializeBreakCacheCleanupService(): Promise<BreakCacheCleanupService> {
    return getBreakCacheCleanupService();
}

/**
 * Cleanup break cache cleanup service
 */
export async function cleanupBreakCacheCleanupService(): Promise<void> {
    breakCacheCleanupServiceInstance = null;
}