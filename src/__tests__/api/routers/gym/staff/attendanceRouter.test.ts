/**
 * Test suite for enhanced attendance router endpoints
 */

import { attendanceRouter } from '@/server/api/routers/gym/staff/attendanceRouter';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock the service functions
vi.mock('@/server/services/gym/staff/attendanceService', () => ({
    getStaffAttendanceStats: vi.fn(),
    getStaffAttendanceHistory: vi.fn(),
    startStaffBreak: vi.fn(),
    endStaffBreak: vi.fn(),
    // Mock other existing functions
    createLeaveRequest: vi.fn(),
    getAttendanceSummary: vi.fn(),
    getCurrentAttendanceStatus: vi.fn(),
    getStaffAttendanceRecords: vi.fn(),
    processLeaveRequest: vi.fn(),
}));

vi.mock('@/server/services/gym/staff/staffPanelIntegrationService', () => ({
    getAdminDashboardAttendanceData: vi.fn(),
    getStaffPanelDashboardData: vi.fn(),
    staffPanelCheckIn: vi.fn(),
    staffPanelCheckOut: vi.fn(),
}));

describe('Enhanced Attendance Router', () => {
    const mockCtx = {
        user: { id: 'user-1' },
        prisma: {
            staffProfile: {
                findFirst: vi.fn(),
            },
        },
        requestId: 'test-request-id',
    };

    beforeEach(() => {
        vi.clearAllMocks();
        mockCtx.prisma.staffProfile.findFirst.mockResolvedValue({
            id: 'staff-1',
            userId: 'user-1',
        });
    });

    describe('getAttendanceStats', () => {
        it('should return attendance statistics for valid input', async () => {
            const mockStats = {
                todayHours: 8.5,
                weekHours: 42.5,
                monthHours: 180.0,
                attendanceRate: 95.5,
                trends: {
                    todayTrend: '+0.5',
                    weekTrend: '+2.5',
                    monthTrend: '+10.0',
                    rateTrend: '+2.5',
                },
                breakTime: {
                    todayTotal: 30,
                    currentBreak: undefined,
                },
            };

            const { getStaffAttendanceStats } = await import('@/server/services/gym/staff/attendanceService');
            vi.mocked(getStaffAttendanceStats).mockResolvedValue(mockStats);

            const caller = attendanceRouter.createCaller(mockCtx as any);
            const result = await caller.getAttendanceStats({
                gymId: 'gym-1',
                period: 'today',
            });

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockStats);
            expect(getStaffAttendanceStats).toHaveBeenCalledWith(
                mockCtx,
                'staff-1',
                'gym-1',
                'today'
            );
        });

        it('should throw error when staff profile not found', async () => {
            mockCtx.prisma.staffProfile.findFirst.mockResolvedValue(null);

            const caller = attendanceRouter.createCaller(mockCtx as any);

            await expect(
                caller.getAttendanceStats({
                    gymId: 'gym-1',
                    period: 'today',
                })
            ).rejects.toThrow('Staff profile not found');
        });
    });

    describe('getAttendanceHistory', () => {
        it('should return attendance history for valid input', async () => {
            const mockHistory = [
                {
                    id: 'record-1',
                    date: new Date('2024-01-15'),
                    day: 'Monday',
                    checkInTime: new Date('2024-01-15T09:00:00Z'),
                    checkOutTime: new Date('2024-01-15T17:30:00Z'),
                    totalHours: 8.5,
                    breakTime: 0.5,
                    status: 'PRESENT' as const,
                    notes: undefined,
                },
            ];

            const { getStaffAttendanceHistory } = await import('@/server/services/gym/staff/attendanceService');
            vi.mocked(getStaffAttendanceHistory).mockResolvedValue(mockHistory);

            const caller = attendanceRouter.createCaller(mockCtx as any);
            const result = await caller.getAttendanceHistory({
                gymId: 'gym-1',
                period: 'week',
            });

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockHistory);
            expect(getStaffAttendanceHistory).toHaveBeenCalledWith(
                mockCtx,
                'staff-1',
                'gym-1',
                'week'
            );
        });
    });

    describe('startBreak', () => {
        it('should start break session successfully', async () => {
            const mockBreakSession = {
                id: 'break-1',
                staffId: 'staff-1',
                gymId: 'gym-1',
                startTime: new Date('2024-01-15T10:30:00Z'),
                duration: 0,
                isActive: true,
            };

            const { startStaffBreak } = await import('@/server/services/gym/staff/attendanceService');
            vi.mocked(startStaffBreak).mockResolvedValue(mockBreakSession);

            const caller = attendanceRouter.createCaller(mockCtx as any);
            const result = await caller.startBreak({
                gymId: 'gym-1',
            });

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockBreakSession);
            expect(startStaffBreak).toHaveBeenCalledWith(
                mockCtx,
                'staff-1',
                'gym-1'
            );
        });
    });

    describe('endBreak', () => {
        it('should end break session successfully', async () => {
            const mockBreakSession = {
                id: 'break-1',
                staffId: 'staff-1',
                gymId: 'gym-1',
                startTime: new Date('2024-01-15T10:30:00Z'),
                endTime: new Date('2024-01-15T10:45:00Z'),
                duration: 15,
                isActive: false,
            };

            const { endStaffBreak } = await import('@/server/services/gym/staff/attendanceService');
            vi.mocked(endStaffBreak).mockResolvedValue(mockBreakSession);

            const caller = attendanceRouter.createCaller(mockCtx as any);
            const result = await caller.endBreak({
                gymId: 'gym-1',
            });

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockBreakSession);
            expect(endStaffBreak).toHaveBeenCalledWith(
                mockCtx,
                'staff-1',
                'gym-1'
            );
        });
    });

    describe('Input validation', () => {
        it('should validate gymId is required', async () => {
            const caller = attendanceRouter.createCaller(mockCtx as any);

            await expect(
                caller.getAttendanceStats({
                    gymId: '',
                    period: 'today',
                })
            ).rejects.toThrow();
        });

        it('should validate period enum values', async () => {
            const caller = attendanceRouter.createCaller(mockCtx as any);

            await expect(
                caller.getAttendanceStats({
                    gymId: 'gym-1',
                    period: 'invalid' as any,
                })
            ).rejects.toThrow();
        });
    });
});