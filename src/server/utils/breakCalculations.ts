/**
 * Break Duration Calculation Utilities
 * Helper functions for calculating break times and durations
 */

import { BreakSession } from "@/server/services/gym/staff/breakTrackingService";

/**
 * Break duration calculation result
 */
export interface BreakDurationResult {
    totalMinutes: number;
    totalHours: number;
    formattedDuration: string;
    breakCount: number;
    averageBreakDuration: number;
}

/**
 * Break time period statistics
 */
export interface BreakPeriodStats {
    totalBreakTime: number; // in minutes
    longestBreak: number; // in minutes
    shortestBreak: number; // in minutes
    averageBreakDuration: number; // in minutes
    breakFrequency: number; // breaks per day
    mostCommonBreakTime: string; // time of day when breaks are most common
}

/**
 * Calculate total break duration from break sessions
 */
export function calculateBreakDuration(breakSessions: BreakSession[]): BreakDurationResult {
    if (!breakSessions || breakSessions.length === 0) {
        return {
            totalMinutes: 0,
            totalHours: 0,
            formattedDuration: '0m',
            breakCount: 0,
            averageBreakDuration: 0
        };
    }

    const now = new Date();
    let totalMinutes = 0;

    for (const breakSession of breakSessions) {
        if (breakSession.isActive) {
            // Calculate current duration for active breaks
            const currentDuration = Math.floor(
                (now.getTime() - breakSession.startTime.getTime()) / (1000 * 60)
            );
            totalMinutes += currentDuration;
        } else {
            totalMinutes += breakSession.duration;
        }
    }

    const totalHours = totalMinutes / 60;
    const averageBreakDuration = breakSessions.length > 0 ? totalMinutes / breakSessions.length : 0;

    return {
        totalMinutes,
        totalHours,
        formattedDuration: formatDuration(totalMinutes),
        breakCount: breakSessions.length,
        averageBreakDuration
    };
}

/**
 * Calculate break statistics for a period
 */
export function calculateBreakPeriodStats(
    breakSessionsByDay: Record<string, BreakSession[]>
): BreakPeriodStats {
    const allBreakSessions: BreakSession[] = [];
    const breakTimes: number[] = []; // Hour of day when breaks start

    // Flatten all break sessions
    Object.values(breakSessionsByDay).forEach(dailyBreaks => {
        allBreakSessions.push(...dailyBreaks.filter(b => !b.isActive));

        // Collect break start times for frequency analysis
        dailyBreaks.forEach(breakSession => {
            breakTimes.push(breakSession.startTime.getHours());
        });
    });

    if (allBreakSessions.length === 0) {
        return {
            totalBreakTime: 0,
            longestBreak: 0,
            shortestBreak: 0,
            averageBreakDuration: 0,
            breakFrequency: 0,
            mostCommonBreakTime: '00:00'
        };
    }

    // Calculate statistics
    const durations = allBreakSessions.map(b => b.duration);
    const totalBreakTime = durations.reduce((sum, duration) => sum + duration, 0);
    const longestBreak = Math.max(...durations);
    const shortestBreak = Math.min(...durations);
    const averageBreakDuration = totalBreakTime / allBreakSessions.length;

    // Calculate break frequency (breaks per day)
    const numberOfDays = Object.keys(breakSessionsByDay).length;
    const breakFrequency = numberOfDays > 0 ? allBreakSessions.length / numberOfDays : 0;

    // Find most common break time
    const mostCommonBreakTime = findMostCommonBreakTime(breakTimes);

    return {
        totalBreakTime,
        longestBreak,
        shortestBreak,
        averageBreakDuration,
        breakFrequency,
        mostCommonBreakTime
    };
}

/**
 * Format duration in minutes to human-readable string
 */
export function formatDuration(minutes: number): string {
    if (minutes === 0) return '0m';

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours === 0) {
        return `${remainingMinutes}m`;
    } else if (remainingMinutes === 0) {
        return `${hours}h`;
    } else {
        return `${hours}h ${remainingMinutes}m`;
    }
}

/**
 * Format duration for display in components
 */
export function formatDurationForDisplay(minutes: number): {
    display: string;
    short: string;
    detailed: string;
} {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    let display: string;
    let short: string;
    let detailed: string;

    if (hours === 0) {
        display = `${remainingMinutes} min`;
        short = `${remainingMinutes}m`;
        detailed = `${remainingMinutes} minutes`;
    } else if (remainingMinutes === 0) {
        display = `${hours} hr`;
        short = `${hours}h`;
        detailed = `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
    } else {
        display = `${hours}h ${remainingMinutes}m`;
        short = `${hours}h ${remainingMinutes}m`;
        detailed = `${hours} ${hours === 1 ? 'hour' : 'hours'} and ${remainingMinutes} minutes`;
    }

    return { display, short, detailed };
}

/**
 * Calculate break time percentage of total work time
 */
export function calculateBreakTimePercentage(
    breakTimeMinutes: number,
    totalWorkTimeMinutes: number
): number {
    if (totalWorkTimeMinutes === 0) return 0;
    return (breakTimeMinutes / totalWorkTimeMinutes) * 100;
}

/**
 * Validate break duration against policies
 */
export function validateBreakDuration(
    breakDurationMinutes: number,
    maxAllowedMinutes: number = 60,
    minAllowedMinutes: number = 5
): {
    isValid: boolean;
    violations: string[];
    warnings: string[];
} {
    const violations: string[] = [];
    const warnings: string[] = [];

    if (breakDurationMinutes < minAllowedMinutes) {
        violations.push(`Break duration (${breakDurationMinutes}m) is below minimum allowed (${minAllowedMinutes}m)`);
    }

    if (breakDurationMinutes > maxAllowedMinutes) {
        violations.push(`Break duration (${breakDurationMinutes}m) exceeds maximum allowed (${maxAllowedMinutes}m)`);
    }

    // Warnings for unusual break durations
    if (breakDurationMinutes > 30 && breakDurationMinutes <= maxAllowedMinutes) {
        warnings.push(`Long break duration: ${formatDuration(breakDurationMinutes)}`);
    }

    if (breakDurationMinutes < 10 && breakDurationMinutes >= minAllowedMinutes) {
        warnings.push(`Short break duration: ${formatDuration(breakDurationMinutes)}`);
    }

    return {
        isValid: violations.length === 0,
        violations,
        warnings
    };
}

/**
 * Calculate optimal break intervals based on work patterns
 */
export function calculateOptimalBreakIntervals(
    workStartTime: Date,
    workEndTime: Date,
    recommendedBreakCount: number = 2
): Date[] {
    const workDurationMs = workEndTime.getTime() - workStartTime.getTime();
    const intervalMs = workDurationMs / (recommendedBreakCount + 1);

    const optimalBreakTimes: Date[] = [];

    for (let i = 1; i <= recommendedBreakCount; i++) {
        const breakTime = new Date(workStartTime.getTime() + (intervalMs * i));
        optimalBreakTimes.push(breakTime);
    }

    return optimalBreakTimes;
}

/**
 * Find most common break time from array of hours
 */
function findMostCommonBreakTime(breakTimes: number[]): string {
    if (breakTimes.length === 0) return '00:00';

    // Count frequency of each hour
    const hourCounts: Record<number, number> = {};
    breakTimes.forEach(hour => {
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    });

    // Find hour with highest frequency
    let mostCommonHour = 0;
    let maxCount = 0;

    Object.entries(hourCounts).forEach(([hour, count]) => {
        if (count > maxCount) {
            maxCount = count;
            mostCommonHour = parseInt(hour);
        }
    });

    // Format as HH:MM
    return `${mostCommonHour.toString().padStart(2, '0')}:00`;
}

/**
 * Generate break time trend data for charts
 */
export function generateBreakTimeTrends(
    breakSessionsByDay: Record<string, BreakSession[]>,
    periodDays: number = 7
): Array<{
    date: string;
    totalBreakTime: number;
    breakCount: number;
    averageDuration: number;
}> {
    const trends: Array<{
        date: string;
        totalBreakTime: number;
        breakCount: number;
        averageDuration: number;
    }> = [];

    Object.entries(breakSessionsByDay).forEach(([dateString, breakSessions]) => {
        const completedBreaks = breakSessions.filter(b => !b.isActive);
        const totalBreakTime = completedBreaks.reduce((sum, b) => sum + b.duration, 0);
        const breakCount = completedBreaks.length;
        const averageDuration = breakCount > 0 ? totalBreakTime / breakCount : 0;

        trends.push({
            date: dateString,
            totalBreakTime,
            breakCount,
            averageDuration
        });
    });

    // Sort by date
    trends.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return trends;
}
