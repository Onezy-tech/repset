/**
 * Timezone Utilities for IST (Indian Standard Time)
 * Centralizes all timezone-related operations to ensure consistency across the platform
 */

// IST is UTC+5:30
export const IST_TIMEZONE = 'Asia/Kolkata';
export const IST_OFFSET_HOURS = 5;
export const IST_OFFSET_MINUTES = 30;
export const IST_OFFSET_MS = (IST_OFFSET_HOURS * 60 + IST_OFFSET_MINUTES) * 60 * 1000;

/**
 * Get current date/time in IST
 */
export function getNowIST(): Date {
    return new Date();
}

/**
 * Convert any date to IST
 */
export function toIST(date: Date | string): Date {
    const d = typeof date === 'string' ? new Date(date) : date;
    return new Date(d.toLocaleString('en-US', { timeZone: IST_TIMEZONE }));
}

/**
 * Format date in IST timezone
 */
export function formatDateIST(
    date: Date | string,
    options: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    }
): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat('en-IN', {
        ...options,
        timeZone: IST_TIMEZONE,
    }).format(d);
}

/**
 * Format date and time in IST timezone
 */
export function formatDateTimeIST(
    date: Date | string,
    options: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }
): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat('en-IN', {
        ...options,
        timeZone: IST_TIMEZONE,
    }).format(d);
}

/**
 * Format time only in IST timezone
 */
export function formatTimeIST(
    date: Date | string,
    options: Intl.DateTimeFormatOptions = {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    }
): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat('en-IN', {
        ...options,
        timeZone: IST_TIMEZONE,
    }).format(d);
}

/**
 * Get start of day in IST
 */
export function getStartOfDayIST(date?: Date | string): Date {
    const d = date ? (typeof date === 'string' ? new Date(date) : date) : new Date();
    const istDate = toIST(d);
    istDate.setHours(0, 0, 0, 0);
    return istDate;
}

/**
 * Get end of day in IST
 */
export function getEndOfDayIST(date?: Date | string): Date {
    const d = date ? (typeof date === 'string' ? new Date(date) : date) : new Date();
    const istDate = toIST(d);
    istDate.setHours(23, 59, 59, 999);
    return istDate;
}

/**
 * Get start of month in IST
 */
export function getStartOfMonthIST(date?: Date | string): Date {
    const d = date ? (typeof date === 'string' ? new Date(date) : date) : new Date();
    const istDate = toIST(d);
    return new Date(istDate.getFullYear(), istDate.getMonth(), 1, 0, 0, 0, 0);
}

/**
 * Get end of month in IST
 */
export function getEndOfMonthIST(date?: Date | string): Date {
    const d = date ? (typeof date === 'string' ? new Date(date) : date) : new Date();
    const istDate = toIST(d);
    return new Date(istDate.getFullYear(), istDate.getMonth() + 1, 0, 23, 59, 59, 999);
}

/**
 * Format date to ISO string in IST
 */
export function toISOStringIST(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleString('sv-SE', { timeZone: IST_TIMEZONE }).replace(' ', 'T') + '+05:30';
}

/**
 * Get relative time string (e.g., "2 hours ago") in IST context
 */
export function getRelativeTimeIST(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    const now = getNowIST();
    const diffMs = now.getTime() - d.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);
    const diffWeek = Math.floor(diffDay / 7);
    const diffMonth = Math.floor(diffDay / 30);
    const diffYear = Math.floor(diffDay / 365);

    if (diffSec < 60) return 'just now';
    if (diffMin < 60) return `${diffMin} minute${diffMin !== 1 ? 's' : ''} ago`;
    if (diffHour < 24) return `${diffHour} hour${diffHour !== 1 ? 's' : ''} ago`;
    if (diffDay < 7) return `${diffDay} day${diffDay !== 1 ? 's' : ''} ago`;
    if (diffWeek < 4) return `${diffWeek} week${diffWeek !== 1 ? 's' : ''} ago`;
    if (diffMonth < 12) return `${diffMonth} month${diffMonth !== 1 ? 's' : ''} ago`;
    return `${diffYear} year${diffYear !== 1 ? 's' : ''} ago`;
}

/**
 * Parse date string and ensure it's interpreted in IST
 */
export function parseDateIST(dateString: string): Date {
    // If the string doesn't have timezone info, treat it as IST
    if (!dateString.includes('Z') && !dateString.includes('+') && !dateString.includes('-', 10)) {
        return new Date(dateString + '+05:30');
    }
    return new Date(dateString);
}

/**
 * Get current date range for today in IST
 */
export function getTodayRangeIST(): { startDate: Date; endDate: Date } {
    return {
        startDate: getStartOfDayIST(),
        endDate: getEndOfDayIST(),
    };
}

/**
 * Get current month range in IST
 */
export function getCurrentMonthRangeIST(): { startDate: Date; endDate: Date } {
    return {
        startDate: getStartOfMonthIST(),
        endDate: getEndOfMonthIST(),
    };
}

/**
 * Get previous month range in IST
 */
export function getPreviousMonthRangeIST(): { startDate: Date; endDate: Date } {
    const now = getNowIST();
    const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return {
        startDate: getStartOfMonthIST(prevMonth),
        endDate: getEndOfMonthIST(prevMonth),
    };
}

/**
 * Check if a date is today in IST
 */
export function isTodayIST(date: Date | string): boolean {
    const d = typeof date === 'string' ? new Date(date) : date;
    const today = getStartOfDayIST();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return d >= today && d < tomorrow;
}

/**
 * Get day name in IST
 */
export function getDayNameIST(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat('en-IN', {
        weekday: 'long',
        timeZone: IST_TIMEZONE,
    }).format(d);
}

/**
 * Get month name in IST
 */
export function getMonthNameIST(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat('en-IN', {
        month: 'long',
        timeZone: IST_TIMEZONE,
    }).format(d);
}
