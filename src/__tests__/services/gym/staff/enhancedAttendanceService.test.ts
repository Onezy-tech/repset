/**
 * Enhanced Attendance Service Tests
 * Tests for the new statistics, history, and break tracking functions
 */

import {
    endStaffBreak,
    getStaffAttendanceHistory,
    getStaffAttendanceStats,
    startStaffBreak
} from '@/server/services/gym/staff/attendanceService';
import { ServiceContext } from '@/types/service';
import { AttendanceStatus } from '@/types/staff-attendance';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Mock the cache service
vi.mock('@/server/services/cache/enhancedCacheService', () => ({
    getEnhancedCacheService: () => ({
        get: vi.fn().mockResolvedValue({ data: null, success: false }),
        set: vi.fn().mockResolvedValue(true),
        delete: vi.fn().mockResolvedValue(true)
    })
}));

// Mock Prisma
const mockPrisma = {
    staffAttendance: {
        findFirst: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
        upsert: vi.fn()
    },
    staffProfile: {
        findUnique: vi.fn()
    }
};

const mockContext: ServiceContext = {
    user: { id: 'user123' },
    prisma: mockPrisma as any
};

describe('Enhanced Attendance Service', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('getStaffAttendanceStats', () => {
        it('should calculate attendance statistics correctly', async () => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Mock today's record
            mockPrisma.staffAttendance.findFirst.mockResolvedValueOnce({
                id: '1',
                totalHours: { toNumber: () => 8.5 },
                notes: null
            });

            // Mock week records
            mockPrisma.staffAttendance.findMany
                .mockResolvedValueOnce([
                    { totalHours: { toNumber: () => 8.5 } },
                    { totalHours: { toNumber: () => 7.0 } }
                ])
                .mockResolvedValueOnce([
                    { totalHours: { toNumber: () => 8.5 }, attendanceStatus: 'PRESENT' },
                    { totalHours: { toNumber: () => 7.0 }, attendanceStatus: 'PRESENT' },
                    { totalHours: { toNumber: () => 8.0 }, attendanceStatus: 'LATE' }
                ]);

            // Mock previous period data for trends
            mockPrisma.staffAttendance.findFirst.mockResolvedValueOnce({
                totalHours: { toNumber: () => 7.0 }
            });
            mockPrisma.staffAttendance.findMany
                .mockResolvedValueOnce([{ totalHours: { toNumber: () => 14.0 } }])
                .mockResolvedValueOnce([{ totalHours: { toNumber: () => 20.0 } }]);

            const result = await getStaffAttendanceStats(
                mockContext,
                'staff123',
                'gym123',
                'today'
            );

            expect(result).toMatchObject({
                todayHours: 8.5,
                weekHours: 15.5,
                monthHours: 23.5,
                attendanceRate: expect.any(Number),
                trends: expect.objectContaining({
                    todayTrend: expect.any(String),
                    weekTrend: expect.any(String),
                    monthTrend: expect.any(String),
                    rateTrend: expect.any(String)
                }),
                breakTime: expect.objectContaining({
                    todayTotal: expect.any(Number)
                })
            });
        });
    });

    describe('getStaffAttendanceHistory', () => {
        it('should fetch and format attendance history correctly', async () => {
            const mockRecords = [
                {
                    id: '1',
                    date: new Date('2024-01-15'),
                    checkInTime: new Date('2024-01-15T09:00:00'),
                    checkOutTime: new Date('2024-01-15T17:30:00'),
                    totalHours: { toNumber: () => 8.5 },
                    attendanceStatus: 'PRESENT',
                    notes: JSON.stringify({ totalBreakTime: 30 })
                },
                {
                    id: '2',
                    date: new Date('2024-01-14'),
                    checkInTime: new Date('2024-01-14T09:15:00'),
                    checkOutTime: new Date('2024-01-14T17:00:00'),
                    totalHours: { toNumber: () => 7.75 },
                    attendanceStatus: 'LATE',
                    notes: null
                }
            ];

            mockPrisma.staffAttendance.findMany.mockResolvedValue(mockRecords);

            const result = await getStaffAttendanceHistory(
                mockContext,
                'staff123',
                'gym123',
                'week'
            );

            expect(result).toHaveLength(2);
            expect(result[0]).toMatchObject({
                id: '1',
                date: new Date('2024-01-15'),
                day: expect.any(String),
                checkInTime: new Date('2024-01-15T09:00:00'),
                checkOutTime: new Date('2024-01-15T17:30:00'),
                totalHours: 8.5,
                breakTime: 0.5, // 30 minutes converted to hours
                status: AttendanceStatus.PRESENT
            });
        });
    });

    describe('startStaffBreak', () => {
        it('should start a break session successfully', async () => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Mock checked-in record
            mockPrisma.staffAttendance.findFirst.mockResolvedValue({
                id: '1',
                staffId: 'staff123',
                gymId: 'gym123',
                checkInTime: new Date(),
                checkOutTime: null
            });

            const result = await startStaffBreak(
                mockContext,
                'staff123',
                'gym123'
            );

            expect(result).toMatchObject({
                id: expect.stringContaining('break_staff123_'),
                staffId: 'staff123',
                gymId: 'gym123',
                startTime: expect.any(Date),
                duration: 0,
                isActive: true
            });
        });

        it('should throw error if not checked in', async () => {
            mockPrisma.staffAttendance.findFirst.mockResolvedValue(null);

            await expect(
                startStaffBreak(mockContext, 'staff123', 'gym123')
            ).rejects.toThrow('Must be checked in to start a break');
        });
    });

    describe('endStaffBreak', () => {
        it('should end a break session and calculate duration', async () => {
            const startTime = new Date(Date.now() - 15 * 60 * 1000); // 15 minutes ago

            // Mock existing break session
            const mockCacheService = await import('@/server/services/cache/enhancedCacheService');
            vi.mocked(mockCacheService.getEnhancedCacheService().get).mockResolvedValue({
                data: {
                    id: 'break123',
                    staffId: 'staff123',
                    gymId: 'gym123',
                    startTime,
                    duration: 0,
                    isActive: true
                },
                success: true,
                fromCache: true,
                fromFallback: false,
                latency: 10
            });

            // Mock attendance record for break time update
            mockPrisma.staffAttendance.findFirst.mockResolvedValue({
                id: '1',
                notes: null
            });

            mockPrisma.staffAttendance.update.mockResolvedValue({});

            const result = await endStaffBreak(
                mockContext,
                'staff123',
                'gym123'
            );

            expect(result).toMatchObject({
                id: 'break123',
                staffId: 'staff123',
                gymId: 'gym123',
                startTime,
                endTime: expect.any(Date),
                duration: expect.any(Number),
                isActive: false
            });

            expect(result.duration).toBeGreaterThan(10); // Should be around 15 minutes
        });

        it('should throw error if no active break session', async () => {
            const mockCacheService = await import('@/server/services/cache/enhancedCacheService');
            vi.mocked(mockCacheService.getEnhancedCacheService().get).mockResolvedValue({
                data: null,
                success: true,
                fromCache: false,
                fromFallback: false,
                latency: 10
            });

            await expect(
                endStaffBreak(mockContext, 'staff123', 'gym123')
            ).rejects.toThrow('No active break session found');
        });
    });
});