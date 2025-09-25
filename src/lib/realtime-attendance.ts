/**
 * Real-time Attendance Synchronization Service
 * Handles real-time updates for attendance data between staff panel and admin dashboard
 */

import { broadcastToTicket } from './realtime';

// Types for real-time attendance events
export interface AttendanceUpdateEvent {
    type: 'ATTENDANCE_UPDATE';
    data: {
        staffId: string;
        gymId: string;
        status: 'CHECKED_IN' | 'CHECKED_OUT' | 'ON_BREAK' | 'BREAK_ENDED';
        timestamp: Date;
        checkInTime?: Date;
        checkOutTime?: Date;
        totalHours?: number;
        breakDuration?: number;
        staffName?: string;
    };
}

export interface AttendanceStatsUpdateEvent {
    type: 'STATS_UPDATE';
    data: {
        gymId: string;
        staffId: string;
        todayHours: number;
        weekHours: number;
        monthHours: number;
        attendanceRate: number;
        breakTime: {
            todayTotal: number;
            currentBreak?: {
                startTime: Date;
                duration: number;
            };
        };
    };
}

export interface AttendanceSyncEvent {
    type: 'SYNC_REQUEST';
    data: {
        gymId: string;
        lastSyncTimestamp?: Date;
    };
}

export type AttendanceRealtimeEvent = AttendanceUpdateEvent | AttendanceStatsUpdateEvent | AttendanceSyncEvent;

/**
 * Broadcast attendance update to all connected clients for a gym
 */
export function broadcastAttendanceUpdate(gymId: string, event: AttendanceRealtimeEvent) {
    // Use gymId as the ticket/room identifier for attendance updates
    const ticketId = `attendance:${gymId}`;
    broadcastToTicket(ticketId, event.type, event.data);
}

/**
 * Broadcast attendance update to specific staff member
 */
export function broadcastToStaff(staffId: string, gymId: string, event: AttendanceRealtimeEvent) {
    const ticketId = `staff:${staffId}:${gymId}`;
    broadcastToTicket(ticketId, event.type, event.data);
}

/**
 * Broadcast to admin dashboard for a specific gym
 */
export function broadcastToAdminDashboard(gymId: string, event: AttendanceRealtimeEvent) {
    const ticketId = `admin:${gymId}`;
    broadcastToTicket(ticketId, event.type, event.data);
}

/**
 * Cache invalidation keys for attendance data
 */
export const ATTENDANCE_CACHE_KEYS = {
    STATS: (staffId: string, gymId: string, period: string) => `attendance:stats:${staffId}:${gymId}:${period}`,
    HISTORY: (staffId: string, gymId: string, period: string) => `attendance:history:${staffId}:${gymId}:${period}`,
    STATUS: (staffId: string, gymId: string) => `attendance:status:${staffId}:${gymId}`,
    BREAK: (staffId: string, gymId: string) => `attendance:break:${staffId}:${gymId}`,
    ADMIN_LIVE: (gymId: string) => `attendance:admin:live:${gymId}`,
} as const;

/**
 * Cache invalidation service for attendance data
 */
export class AttendanceCacheInvalidator {
    private static instance: AttendanceCacheInvalidator;
    private cache = new Map<string, { data: any; timestamp: Date; ttl: number }>();

    static getInstance(): AttendanceCacheInvalidator {
        if (!AttendanceCacheInvalidator.instance) {
            AttendanceCacheInvalidator.instance = new AttendanceCacheInvalidator();
        }
        return AttendanceCacheInvalidator.instance;
    }

    /**
     * Invalidate cache for specific staff member
     */
    invalidateStaffCache(staffId: string, gymId: string) {
        const patterns = [
            ATTENDANCE_CACHE_KEYS.STATS(staffId, gymId, '*'),
            ATTENDANCE_CACHE_KEYS.HISTORY(staffId, gymId, '*'),
            ATTENDANCE_CACHE_KEYS.STATUS(staffId, gymId),
            ATTENDANCE_CACHE_KEYS.BREAK(staffId, gymId),
        ];

        patterns.forEach(pattern => {
            if (pattern.includes('*')) {
                // Wildcard invalidation
                const prefix = pattern.replace('*', '');
                for (const key of this.cache.keys()) {
                    if (key.startsWith(prefix)) {
                        this.cache.delete(key);
                    }
                }
            } else {
                this.cache.delete(pattern);
            }
        });
    }

    /**
     * Invalidate admin dashboard cache
     */
    invalidateAdminCache(gymId: string) {
        this.cache.delete(ATTENDANCE_CACHE_KEYS.ADMIN_LIVE(gymId));
    }

    /**
     * Invalidate all attendance cache for a gym
     */
    invalidateGymCache(gymId: string) {
        for (const key of this.cache.keys()) {
            if (key.includes(gymId)) {
                this.cache.delete(key);
            }
        }
    }

    /**
     * Set cache with TTL
     */
    set(key: string, data: any, ttlMinutes: number = 5) {
        this.cache.set(key, {
            data,
            timestamp: new Date(),
            ttl: ttlMinutes * 60 * 1000 // Convert to milliseconds
        });
    }

    /**
     * Get from cache if not expired
     */
    get(key: string): any | null {
        const cached = this.cache.get(key);
        if (!cached) return null;

        const now = new Date().getTime();
        const cacheTime = cached.timestamp.getTime();

        if (now - cacheTime > cached.ttl) {
            this.cache.delete(key);
            return null;
        }

        return cached.data;
    }

    /**
     * Clear expired cache entries
     */
    cleanup() {
        const now = new Date().getTime();
        for (const [key, cached] of this.cache.entries()) {
            if (now - cached.timestamp.getTime() > cached.ttl) {
                this.cache.delete(key);
            }
        }
    }
}

/**
 * Real-time attendance synchronization manager
 */
export class AttendanceRealtimeManager {
    private static instance: AttendanceRealtimeManager;
    private cacheInvalidator = AttendanceCacheInvalidator.getInstance();

    static getInstance(): AttendanceRealtimeManager {
        if (!AttendanceRealtimeManager.instance) {
            AttendanceRealtimeManager.instance = new AttendanceRealtimeManager();
        }
        return AttendanceRealtimeManager.instance;
    }

    /**
     * Handle check-in event
     */
    async handleCheckIn(staffId: string, gymId: string, data: {
        checkInTime: Date;
        staffName?: string;
    }) {
        // Invalidate cache
        this.cacheInvalidator.invalidateStaffCache(staffId, gymId);
        this.cacheInvalidator.invalidateAdminCache(gymId);

        // Broadcast to all relevant clients
        const event: AttendanceUpdateEvent = {
            type: 'ATTENDANCE_UPDATE',
            data: {
                staffId,
                gymId,
                status: 'CHECKED_IN',
                timestamp: new Date(),
                checkInTime: data.checkInTime,
                staffName: data.staffName,
            }
        };

        // Broadcast to staff member
        broadcastToStaff(staffId, gymId, event);

        // Broadcast to admin dashboard
        broadcastToAdminDashboard(gymId, event);

        // Broadcast to gym-wide attendance updates
        broadcastAttendanceUpdate(gymId, event);
    }

    /**
     * Handle check-out event
     */
    async handleCheckOut(staffId: string, gymId: string, data: {
        checkOutTime: Date;
        totalHours: number;
        staffName?: string;
    }) {
        // Invalidate cache
        this.cacheInvalidator.invalidateStaffCache(staffId, gymId);
        this.cacheInvalidator.invalidateAdminCache(gymId);

        const event: AttendanceUpdateEvent = {
            type: 'ATTENDANCE_UPDATE',
            data: {
                staffId,
                gymId,
                status: 'CHECKED_OUT',
                timestamp: new Date(),
                checkOutTime: data.checkOutTime,
                totalHours: data.totalHours,
                staffName: data.staffName,
            }
        };

        broadcastToStaff(staffId, gymId, event);
        broadcastToAdminDashboard(gymId, event);
        broadcastAttendanceUpdate(gymId, event);
    }

    /**
     * Handle break start event
     */
    async handleBreakStart(staffId: string, gymId: string, data: {
        breakStartTime: Date;
        staffName?: string;
    }) {
        this.cacheInvalidator.invalidateStaffCache(staffId, gymId);
        this.cacheInvalidator.invalidateAdminCache(gymId);

        const event: AttendanceUpdateEvent = {
            type: 'ATTENDANCE_UPDATE',
            data: {
                staffId,
                gymId,
                status: 'ON_BREAK',
                timestamp: new Date(),
                staffName: data.staffName,
            }
        };

        broadcastToStaff(staffId, gymId, event);
        broadcastToAdminDashboard(gymId, event);
        broadcastAttendanceUpdate(gymId, event);
    }

    /**
     * Handle break end event
     */
    async handleBreakEnd(staffId: string, gymId: string, data: {
        breakDuration: number;
        staffName?: string;
    }) {
        this.cacheInvalidator.invalidateStaffCache(staffId, gymId);
        this.cacheInvalidator.invalidateAdminCache(gymId);

        const event: AttendanceUpdateEvent = {
            type: 'ATTENDANCE_UPDATE',
            data: {
                staffId,
                gymId,
                status: 'BREAK_ENDED',
                timestamp: new Date(),
                breakDuration: data.breakDuration,
                staffName: data.staffName,
            }
        };

        broadcastToStaff(staffId, gymId, event);
        broadcastToAdminDashboard(gymId, event);
        broadcastAttendanceUpdate(gymId, event);
    }

    /**
     * Handle stats update event
     */
    async handleStatsUpdate(staffId: string, gymId: string, stats: AttendanceStatsUpdateEvent['data']) {
        const event: AttendanceStatsUpdateEvent = {
            type: 'STATS_UPDATE',
            data: stats
        };

        broadcastToStaff(staffId, gymId, event);
    }

    /**
     * Request sync for all clients
     */
    async requestSync(gymId: string, lastSyncTimestamp?: Date) {
        const event: AttendanceSyncEvent = {
            type: 'SYNC_REQUEST',
            data: {
                gymId,
                lastSyncTimestamp
            }
        };

        broadcastAttendanceUpdate(gymId, event);
        broadcastToAdminDashboard(gymId, event);
    }
}

// Cleanup expired cache entries every 5 minutes
setInterval(() => {
    AttendanceCacheInvalidator.getInstance().cleanup();
}, 5 * 60 * 1000);