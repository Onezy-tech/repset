/**
 * React hook for consistent date formatting in IST timezone
 * Use this in components instead of directly calling toLocaleDateString
 */

import { useMemo } from 'react';

const IST_TIMEZONE = 'Asia/Kolkata';

export function useDateFormat() {
    return useMemo(() => ({
        /**
         * Format date in IST
         */
        formatDate: (date: Date | string | null | undefined): string => {
            if (!date) return 'N/A';
            const d = typeof date === 'string' ? new Date(date) : date;
            return d.toLocaleDateString('en-IN', {
                timeZone: IST_TIMEZONE,
                year: 'numeric',
                month: 'short',
                day: 'numeric',
            });
        },

        /**
         * Format date and time in IST
         */
        formatDateTime: (date: Date | string | null | undefined): string => {
            if (!date) return 'N/A';
            const d = typeof date === 'string' ? new Date(date) : date;
            return d.toLocaleString('en-IN', {
                timeZone: IST_TIMEZONE,
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            });
        },

        /**
         * Format time only in IST
         */
        formatTime: (date: Date | string | null | undefined): string => {
            if (!date) return 'N/A';
            const d = typeof date === 'string' ? new Date(date) : date;
            return d.toLocaleTimeString('en-IN', {
                timeZone: IST_TIMEZONE,
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
            });
        },

        /**
         * Format date with long month name in IST
         */
        formatDateLong: (date: Date | string | null | undefined): string => {
            if (!date) return 'N/A';
            const d = typeof date === 'string' ? new Date(date) : date;
            return d.toLocaleDateString('en-IN', {
                timeZone: IST_TIMEZONE,
                year: 'numeric',
                month: 'long',
                day: 'numeric',
            });
        },

        /**
         * Format relative time (e.g., "2 hours ago")
         */
        formatRelativeTime: (date: Date | string | null | undefined): string => {
            if (!date) return 'N/A';
            const d = typeof date === 'string' ? new Date(date) : date;
            const now = new Date();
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
        },
    }), []);
}

/**
 * Standalone utility functions for use outside React components
 */
export const dateFormatUtils = {
    formatDate: (date: Date | string | null | undefined): string => {
        if (!date) return 'N/A';
        const d = typeof date === 'string' ? new Date(date) : date;
        return d.toLocaleDateString('en-IN', {
            timeZone: IST_TIMEZONE,
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    },

    formatDateTime: (date: Date | string | null | undefined): string => {
        if (!date) return 'N/A';
        const d = typeof date === 'string' ? new Date(date) : date;
        return d.toLocaleString('en-IN', {
            timeZone: IST_TIMEZONE,
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    },

    formatTime: (date: Date | string | null | undefined): string => {
        if (!date) return 'N/A';
        const d = typeof date === 'string' ? new Date(date) : date;
        return d.toLocaleTimeString('en-IN', {
            timeZone: IST_TIMEZONE,
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        });
    },
};
