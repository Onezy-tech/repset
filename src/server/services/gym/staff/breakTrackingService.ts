/**
 * Break Tracking Cache Service
 * Handles break session management using cache-based approach
 */

import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { ServiceContext } from "@/types/service";
import { AttendanceError, AttendanceErrorCode } from "@/types/staff-errors";
import { getEnhancedCacheService } from "../../cache/enhancedCacheService";

/**
 * Break session interface for cache-based break tracking
 */
export interface BreakSession {
    id: string;
    staffId: string;
    gymId: string;
    startTime: Date;
    endTime?: Date;
    duration: number; // in minutes
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Break session data for persistence in attendance records
 */
export interface BreakSessionData {
    breaks: Array<{
        startTime: string;
        endTime?: string;
        duration: number;
    }>;
    totalBreakTime: number; // in minutes
    lastUpdated: string;
}

/**
 * Cache key structure for break sessions
 */
export class BreakCacheKeys {
    /**
     * Active break session key for a staff member on a specific date
     */
    static activeBreak(staffId: string, gymId: string, date: Date): string {
        return `break:active:${staffId}:${gymId}:${date.toDateString()}`;
    }

    /**
     * Daily break history key for a staff member
     */
    static dailyBreaks(staffId: string, gymId: string, date: Date): string {
        return `break:daily:${staffId}:${gymId}:${date.toDateString()}`;
    }

    /**
     * Break statistics key for a staff member
     */
    static breakStats(staffId: string, gymId: string, date: Date): string {
        return `break:stats:${staffId}:${gymId}:${date.toDateString()}`;
    }

    /**
     * Pattern for cleaning up break data
     */
    static cleanupPattern(date: Date): string {
        return `break:*:*:*:${date.toDateString()}`;
    }
}

/**
 * Break Tracking Service Class
 */
export class BreakTrackingService {
    private cacheService = getEnhancedCacheService();
    private readonly CACHE_TTL = 86400; // 24 hours in seconds

    /**
     * Start a new break session
     */
    async startBreak(
        ctx: ServiceContext,
        staffId: string,
        gymId: string
    ): Promise<BreakSession> {
        return withServiceErrorHandling(
            async () => {
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                // Validate staff is checked in
                await this.validateStaffCheckedIn(ctx, staffId, gymId, today);

                // Check for existing active break
                const activeBreakKey = BreakCacheKeys.activeBreak(staffId, gymId, today);
                const existingBreak = await this.cacheService.get<BreakSession>(activeBreakKey);

                if (existingBreak.data?.isActive) {
                    throw new AttendanceError(
                        "Staff member is already on break",
                        AttendanceErrorCode.DUPLICATE_CHECK_IN,
                        {
                            staffId,
                            gymId,
                            existingBreakId: existingBreak.data.id,
                            startTime: existingBreak.data.startTime
                        }
                    );
                }

                // Create new break session
                const now = new Date();
                const breakSession: BreakSession = {
                    id: this.generateBreakId(staffId, now),
                    staffId,
                    gymId,
                    startTime: now,
                    duration: 0,
                    isActive: true,
                    createdAt: now,
                    updatedAt: now
                };

                // Store active break in cache
                await this.cacheService.set(activeBreakKey, breakSession, this.CACHE_TTL);

                // Update daily break tracking
                await this.updateDailyBreakTracking(staffId, gymId, today, breakSession, 'start');

                return breakSession;
            },
            {
                operationName: "startBreak",
                userId: ctx.user.id
            }
        );
    }

    /**
     * End an active break session
     */
    async endBreak(
        ctx: ServiceContext,
        staffId: string,
        gymId: string
    ): Promise<BreakSession> {
        return withServiceErrorHandling(
            async () => {
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                // Get active break session
                const activeBreakKey = BreakCacheKeys.activeBreak(staffId, gymId, today);
                const activeBreakResult = await this.cacheService.get<BreakSession>(activeBreakKey);

                if (!activeBreakResult.data?.isActive) {
                    throw new AttendanceError(
                        "No active break session found",
                        AttendanceErrorCode.ATTENDANCE_RECORD_NOT_FOUND,
                        { staffId, gymId, date: today }
                    );
                }

                const breakSession = activeBreakResult.data;
                const endTime = new Date();

                // Calculate break duration in minutes
                const duration = Math.floor((endTime.getTime() - breakSession.startTime.getTime()) / (1000 * 60));

                // Update break session
                const updatedBreakSession: BreakSession = {
                    ...breakSession,
                    endTime,
                    duration,
                    isActive: false,
                    updatedAt: endTime
                };

                // Update cache with completed break session
                await this.cacheService.set(activeBreakKey, updatedBreakSession, this.CACHE_TTL);

                // Update daily break tracking
                await this.updateDailyBreakTracking(staffId, gymId, today, updatedBreakSession, 'end');

                // Persist break data to attendance record
                await this.persistBreakDataToAttendance(ctx, staffId, gymId, today);

                // Invalidate related caches
                await this.invalidateRelatedCaches(staffId, gymId, today);

                return updatedBreakSession;
            },
            {
                operationName: "endBreak",
                userId: ctx.user.id
            }
        );
    }

    /**
     * Get current break session status
     */
    async getCurrentBreakStatus(
        ctx: ServiceContext,
        staffId: string,
        gymId: string
    ): Promise<{
        isOnBreak: boolean;
        currentBreak?: BreakSession;
        todayBreakTime: number;
    }> {
        return withServiceErrorHandling(
            async () => {
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                // Get active break session
                const activeBreakKey = BreakCacheKeys.activeBreak(staffId, gymId, today);
                const activeBreakResult = await this.cacheService.get<BreakSession>(activeBreakKey);

                const isOnBreak = activeBreakResult.data?.isActive || false;
                let currentBreak = activeBreakResult.data;

                // Update duration for active break
                if (currentBreak?.isActive) {
                    const now = new Date();
                    currentBreak = {
                        ...currentBreak,
                        duration: Math.floor((now.getTime() - currentBreak.startTime.getTime()) / (1000 * 60)),
                        updatedAt: now
                    };
                }

                // Get total break time for today
                const todayBreakTime = await this.getTodayBreakTime(staffId, gymId, today);

                return {
                    isOnBreak,
                    currentBreak: currentBreak || undefined,
                    todayBreakTime
                };
            },
            {
                operationName: "getCurrentBreakStatus",
                userId: ctx.user.id
            }
        );
    }

    /**
     * Get break history for a specific date
     */
    async getBreakHistory(
        ctx: ServiceContext,
        staffId: string,
        gymId: string,
        date: Date
    ): Promise<BreakSession[]> {
        return withServiceErrorHandling(
            async () => {
                const dailyBreaksKey = BreakCacheKeys.dailyBreaks(staffId, gymId, date);
                const dailyBreaksResult = await this.cacheService.get<BreakSession[]>(dailyBreaksKey);

                return dailyBreaksResult.data || [];
            },
            {
                operationName: "getBreakHistory",
                userId: ctx.user.id
            }
        );
    }

    /**
     * Calculate break duration for a specific period
     */
    async calculateBreakDuration(
        ctx: ServiceContext,
        staffId: string,
        gymId: string,
        startDate: Date,
        endDate: Date
    ): Promise<{
        totalBreakTime: number;
        breakSessions: number;
        averageBreakDuration: number;
    }> {
        return withServiceErrorHandling(
            async () => {
                let totalBreakTime = 0;
                let breakSessions = 0;

                // Iterate through each date in the range
                const currentDate = new Date(startDate);
                while (currentDate <= endDate) {
                    const dayBreakTime = await this.getTodayBreakTime(staffId, gymId, currentDate);
                    const dayBreakHistory = await this.getBreakHistory(ctx, staffId, gymId, currentDate);

                    totalBreakTime += dayBreakTime;
                    breakSessions += dayBreakHistory.length;

                    currentDate.setDate(currentDate.getDate() + 1);
                }

                const averageBreakDuration = breakSessions > 0 ? totalBreakTime / breakSessions : 0;

                return {
                    totalBreakTime,
                    breakSessions,
                    averageBreakDuration
                };
            },
            {
                operationName: "calculateBreakDuration",
                userId: ctx.user.id
            }
        );
    }

    /**
     * Clean up end-of-day break data
     */
    async cleanupEndOfDayBreakData(date: Date): Promise<{
        cleanedKeys: number;
        persistedRecords: number;
        errors: string[];
    }> {
        const errors: string[] = [];
        const cleanedKeys = 0;
        const persistedRecords = 0;

        try {
            // Get all break-related keys for the date
            const cleanupPattern = BreakCacheKeys.cleanupPattern(date);

            // Note: This is a simplified cleanup - in production, you might want to
            // iterate through known staff members or use a more sophisticated pattern matching

            // For now, we'll implement a basic cleanup that removes expired active breaks
            // and ensures data persistence

            // This would typically be called by a scheduled job at end of day
            // Additional cleanup logic would go here
            
            return {
                cleanedKeys,
                persistedRecords,
                errors
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown cleanup error';
            errors.push(errorMessage);

            return {
                cleanedKeys,
                persistedRecords,
                errors
            };
        }
    }

    // Private helper methods

    /**
     * Validate that staff member is checked in
     */
    private async validateStaffCheckedIn(
        ctx: ServiceContext,
        staffId: string,
        gymId: string,
        date: Date
    ): Promise<void> {
        const attendanceRecord = await ctx.prisma.staffAttendance.findFirst({
            where: {
                staffId,
                gymId,
                date,
                checkInTime: { not: null },
                checkOutTime: null
            }
        });

        if (!attendanceRecord) {
            throw new AttendanceError(
                "Staff member must be checked in to start a break",
                AttendanceErrorCode.MISSING_CHECK_IN,
                { staffId, gymId, date }
            );
        }
    }

    /**
     * Generate unique break ID
     */
    private generateBreakId(staffId: string, timestamp: Date): string {
        return `break_${staffId}_${timestamp.getTime()}`;
    }

    /**
     * Update daily break tracking in cache
     */
    private async updateDailyBreakTracking(
        staffId: string,
        gymId: string,
        date: Date,
        breakSession: BreakSession,
        action: 'start' | 'end'
    ): Promise<void> {
        const dailyBreaksKey = BreakCacheKeys.dailyBreaks(staffId, gymId, date);
        const existingBreaksResult = await this.cacheService.get<BreakSession[]>(dailyBreaksKey);

        const dailyBreaks = existingBreaksResult.data || [];

        if (action === 'start') {
            // Add new break session
            dailyBreaks.push(breakSession);
        } else {
            // Update existing break session
            const index = dailyBreaks.findIndex(b => b.id === breakSession.id);
            if (index !== -1) {
                dailyBreaks[index] = breakSession;
            }
        }

        // Update cache
        await this.cacheService.set(dailyBreaksKey, dailyBreaks, this.CACHE_TTL);
    }

    /**
     * Get total break time for today
     */
    private async getTodayBreakTime(
        staffId: string,
        gymId: string,
        date: Date
    ): Promise<number> {
        const dailyBreaksKey = BreakCacheKeys.dailyBreaks(staffId, gymId, date);
        const dailyBreaksResult = await this.cacheService.get<BreakSession[]>(dailyBreaksKey);

        const dailyBreaks = dailyBreaksResult.data || [];

        // Calculate total break time including active breaks
        let totalBreakTime = 0;
        const now = new Date();

        for (const breakSession of dailyBreaks) {
            if (breakSession.isActive) {
                // Calculate current duration for active break
                totalBreakTime += Math.floor((now.getTime() - breakSession.startTime.getTime()) / (1000 * 60));
            } else {
                totalBreakTime += breakSession.duration;
            }
        }

        return totalBreakTime;
    }

    /**
     * Persist break data to attendance record
     */
    private async persistBreakDataToAttendance(
        ctx: ServiceContext,
        staffId: string,
        gymId: string,
        date: Date
    ): Promise<void> {
        try {
            // Get all breaks for the day
            const dailyBreaksKey = BreakCacheKeys.dailyBreaks(staffId, gymId, date);
            const dailyBreaksResult = await this.cacheService.get<BreakSession[]>(dailyBreaksKey);
            const dailyBreaks = dailyBreaksResult.data || [];

            // Calculate total break time
            const totalBreakTime = dailyBreaks.reduce((sum, breakSession) => {
                return sum + (breakSession.isActive ? 0 : breakSession.duration);
            }, 0);

            // Prepare break session data for persistence
            const breakSessionData: BreakSessionData = {
                breaks: dailyBreaks
                    .filter(b => !b.isActive) // Only include completed breaks
                    .map(b => ({
                        startTime: b.startTime.toISOString(),
                        endTime: b.endTime?.toISOString(),
                        duration: b.duration
                    })),
                totalBreakTime,
                lastUpdated: new Date().toISOString()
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
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to persist break data to attendance record:', {
                staffId,
                gymId,
                date,
                error: error instanceof Error ? error.message : 'Unknown error'
            });
            // Don't throw error to avoid breaking the break end operation
        }
    }

    /**
     * Invalidate related caches
     */
    private async invalidateRelatedCaches(
        staffId: string,
        gymId: string,
        date: Date
    ): Promise<void> {
        const cacheKeysToInvalidate = [
            `attendance:stats:${staffId}:${gymId}:today:${date.toDateString()}`,
            `attendance:stats:${staffId}:${gymId}:week:${date.toDateString()}`,
            `attendance:stats:${staffId}:${gymId}:month:${date.toDateString()}`,
            BreakCacheKeys.breakStats(staffId, gymId, date)
        ];

        for (const key of cacheKeysToInvalidate) {
            await this.cacheService.delete(key);
        }
    }
}

// Singleton instance
let breakTrackingServiceInstance: BreakTrackingService | null = null;

/**
 * Get singleton instance of break tracking service
 */
export function getBreakTrackingService(): BreakTrackingService {
    if (!breakTrackingServiceInstance) {
        breakTrackingServiceInstance = new BreakTrackingService();
    }
    return breakTrackingServiceInstance;
}

/**
 * Initialize break tracking service
 */
export async function initializeBreakTrackingService(): Promise<BreakTrackingService> {
    return getBreakTrackingService();
}

/**
 * Cleanup break tracking service
 */
export async function cleanupBreakTrackingService(): Promise<void> {
    breakTrackingServiceInstance = null;
}
