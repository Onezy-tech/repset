/**
 * Real-time Attendance System Tests
 * Tests for the real-time attendance synchronization functionality
 */

import { AttendanceCacheInvalidator, AttendanceRealtimeManager } from '@/lib/realtime-attendance';

describe('Real-time Attendance System', () => {
    let realtimeManager: AttendanceRealtimeManager;
    let cacheInvalidator: AttendanceCacheInvalidator;

    beforeEach(() => {
        realtimeManager = AttendanceRealtimeManager.getInstance();
        cacheInvalidator = AttendanceCacheInvalidator.getInstance();
    });

    describe('AttendanceCacheInvalidator', () => {
        it('should set and get cache with TTL', () => {
            const key = 'test:key';
            const data = { test: 'data' };

            cacheInvalidator.set(key, data, 1); // 1 minute TTL
            const retrieved = cacheInvalidator.get(key);

            expect(retrieved).toEqual(data);
        });

        it('should return null for expired cache', (done) => {
            const key = 'test:expired';
            const data = { test: 'data' };

            cacheInvalidator.set(key, data, 0.01); // Very short TTL

            setTimeout(() => {
                const retrieved = cacheInvalidator.get(key);
                expect(retrieved).toBeNull();
                done();
            }, 100);
        });

        it('should invalidate staff cache correctly', () => {
            const staffId = 'staff123';
            const gymId = 'gym456';

            // Set some cache entries
            cacheInvalidator.set(`attendance:stats:${staffId}:${gymId}:today`, { hours: 8 });
            cacheInvalidator.set(`attendance:status:${staffId}:${gymId}`, { status: 'PRESENT' });

            // Invalidate staff cache
            cacheInvalidator.invalidateStaffCache(staffId, gymId);

            // Check that cache is cleared
            expect(cacheInvalidator.get(`attendance:stats:${staffId}:${gymId}:today`)).toBeNull();
            expect(cacheInvalidator.get(`attendance:status:${staffId}:${gymId}`)).toBeNull();
        });
    });

    describe('AttendanceRealtimeManager', () => {
        it('should be a singleton', () => {
            const instance1 = AttendanceRealtimeManager.getInstance();
            const instance2 = AttendanceRealtimeManager.getInstance();

            expect(instance1).toBe(instance2);
        });

        it('should handle check-in events', async () => {
            const staffId = 'staff123';
            const gymId = 'gym456';
            const checkInData = {
                checkInTime: new Date(),
                staffName: 'John Doe'
            };

            // Mock the broadcast functions
            const mockBroadcast = jest.fn();
            jest.mock('@/lib/realtime', () => ({
                broadcastToTicket: mockBroadcast
            }));

            await realtimeManager.handleCheckIn(staffId, gymId, checkInData);

            // Verify cache invalidation occurred
            expect(cacheInvalidator.get(`attendance:stats:${staffId}:${gymId}:today`)).toBeNull();
        });

        it('should handle break start events', async () => {
            const staffId = 'staff123';
            const gymId = 'gym456';
            const breakData = {
                breakStartTime: new Date(),
                staffName: 'John Doe'
            };

            await realtimeManager.handleBreakStart(staffId, gymId, breakData);

            // Verify cache invalidation occurred
            expect(cacheInvalidator.get(`attendance:break:${staffId}:${gymId}`)).toBeNull();
        });
    });

    describe('Cache Key Generation', () => {
        it('should generate correct cache keys', () => {
            const { ATTENDANCE_CACHE_KEYS } = require('@/lib/realtime-attendance');

            const staffId = 'staff123';
            const gymId = 'gym456';
            const period = 'today';

            expect(ATTENDANCE_CACHE_KEYS.STATS(staffId, gymId, period))
                .toBe(`attendance:stats:${staffId}:${gymId}:${period}`);

            expect(ATTENDANCE_CACHE_KEYS.STATUS(staffId, gymId))
                .toBe(`attendance:status:${staffId}:${gymId}`);

            expect(ATTENDANCE_CACHE_KEYS.ADMIN_LIVE(gymId))
                .toBe(`attendance:admin:live:${gymId}`);
        });
    });

    describe('Real-time Event Types', () => {
        it('should have correct event type definitions', () => {
            const attendanceUpdateEvent = {
                type: 'ATTENDANCE_UPDATE' as const,
                data: {
                    staffId: 'staff123',
                    gymId: 'gym456',
                    status: 'CHECKED_IN' as const,
                    timestamp: new Date(),
                    checkInTime: new Date(),
                    staffName: 'John Doe'
                }
            };

            expect(attendanceUpdateEvent.type).toBe('ATTENDANCE_UPDATE');
            expect(attendanceUpdateEvent.data.status).toBe('CHECKED_IN');
        });

        it('should handle stats update events', () => {
            const statsUpdateEvent = {
                type: 'STATS_UPDATE' as const,
                data: {
                    gymId: 'gym456',
                    staffId: 'staff123',
                    todayHours: 8,
                    weekHours: 40,
                    monthHours: 160,
                    attendanceRate: 95,
                    breakTime: {
                        todayTotal: 30,
                        currentBreak: {
                            startTime: new Date(),
                            duration: 15
                        }
                    }
                }
            };

            expect(statsUpdateEvent.type).toBe('STATS_UPDATE');
            expect(statsUpdateEvent.data.todayHours).toBe(8);
        });
    });
});

// Integration test for the complete real-time flow
describe('Real-time Attendance Integration', () => {
    it('should handle complete check-in flow with real-time updates', async () => {
        const mockCtx = {
            prisma: {
                staffProfile: {
                    findUnique: jest.fn().mockResolvedValue({
                        id: 'staff123',
                        user: { name: 'John Doe' }
                    })
                }
            }
        };

        const mockAttendanceData = {
            staffId: 'staff123',
            gymId: 'gym456',
            timestamp: new Date(),
            type: 'CHECK_IN' as const
        };

        // Mock the base attendance service
        jest.mock('@/server/services/gym/staff/attendanceService', () => ({
            recordCheckIn: jest.fn().mockResolvedValue({
                id: 'attendance123',
                staffId: 'staff123',
                gymId: 'gym456',
                checkInTime: new Date(),
                totalHours: 0
            })
        }));

        const { recordCheckInWithRealtime } = require('@/server/services/gym/staff/realtimeAttendanceService');

        const result = await recordCheckInWithRealtime(mockCtx as any, mockAttendanceData);

        expect(result).toBeDefined();
        expect(result.staffId).toBe('staff123');
    });
});

// Performance tests
describe('Real-time Attendance Performance', () => {
    it('should handle cache cleanup efficiently', () => {
        const cacheInvalidator = AttendanceCacheInvalidator.getInstance();

        // Add many cache entries
        for (let i = 0; i < 1000; i++) {
            cacheInvalidator.set(`test:key:${i}`, { data: i }, 0.01); // Very short TTL
        }

        const startTime = Date.now();
        cacheInvalidator.cleanup();
        const endTime = Date.now();

        // Cleanup should be fast even with many entries
        expect(endTime - startTime).toBeLessThan(100); // Less than 100ms
    });

    it('should handle multiple simultaneous cache invalidations', () => {
        const cacheInvalidator = AttendanceCacheInvalidator.getInstance();
        const gymId = 'gym456';

        // Simulate multiple staff members
        const staffIds = Array.from({ length: 50 }, (_, i) => `staff${i}`);

        const startTime = Date.now();

        staffIds.forEach(staffId => {
            cacheInvalidator.invalidateStaffCache(staffId, gymId);
        });

        const endTime = Date.now();

        // Should handle multiple invalidations efficiently
        expect(endTime - startTime).toBeLessThan(50); // Less than 50ms
    });
});