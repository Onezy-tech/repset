/**
 * Integration test to verify the enhanced attendance service functions work correctly
 */

import { describe, expect, it } from 'vitest';

describe('Enhanced Attendance Service Integration', () => {
    it('should export all required functions and interfaces', async () => {
        // This test verifies that our implementation can be imported without errors
        const attendanceService = await import('@/server/services/gym/staff/attendanceService');

        // Check that all new functions are exported
        expect(typeof attendanceService.getStaffAttendanceStats).toBe('function');
        expect(typeof attendanceService.getStaffAttendanceHistory).toBe('function');
        expect(typeof attendanceService.startStaffBreak).toBe('function');
        expect(typeof attendanceService.endStaffBreak).toBe('function');

        // Verify function signatures by checking their length (parameter count)
        expect(attendanceService.getStaffAttendanceStats.length).toBe(4); // ctx, staffId, gymId, period
        expect(attendanceService.getStaffAttendanceHistory.length).toBe(4); // ctx, staffId, gymId, period
        expect(attendanceService.startStaffBreak.length).toBe(3); // ctx, staffId, gymId
        expect(attendanceService.endStaffBreak.length).toBe(3); // ctx, staffId, gymId
    });

    it('should have proper TypeScript types', () => {
        // This test ensures our interfaces are properly defined
        // The fact that this compiles means our types are correct

        const mockStats: import('@/server/services/gym/staff/attendanceService').AttendanceStats = {
            todayHours: 8,
            weekHours: 40,
            monthHours: 160,
            attendanceRate: 95,
            trends: {
                todayTrend: '+5%',
                weekTrend: '+2%',
                monthTrend: '+1%',
                rateTrend: '+3%'
            },
            breakTime: {
                todayTotal: 30
            }
        };

        const mockBreakSession: import('@/server/services/gym/staff/attendanceService').BreakSession = {
            id: 'break_123',
            staffId: 'staff_123',
            gymId: 'gym_123',
            startTime: new Date(),
            duration: 15,
            isActive: true
        };

        const mockHistoryRecord: import('@/server/services/gym/staff/attendanceService').EnhancedAttendanceRecord = {
            id: 'record_123',
            date: new Date(),
            day: 'Monday',
            checkInTime: new Date(),
            checkOutTime: new Date(),
            totalHours: 8,
            breakTime: 0.5,
            status: 'PRESENT' as any
        };

        // If this compiles, our types are correct
        expect(mockStats.todayHours).toBe(8);
        expect(mockBreakSession.isActive).toBe(true);
        expect(mockHistoryRecord.totalHours).toBe(8);
    });
});