/**
 * Break Tracking Service Tests
 */

import { BreakTrackingService, BreakCacheKeys, getBreakTrackingService } from '@/server/services/gym/staff/breakTrackingService';
import { ServiceContext } from '@/types/service';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Mock the cache service
vi.mock('@/server/services/cache/enhancedCacheService', () => ({
    getEnhancedCacheService: () => ({
        get: vi.fn(),
        set: vi.fn(),
        delete: vi.fn()
    })
}));

// Mock the error handling
vi.mock('@/server/utils/errorHandling', () => ({
    withServiceErrorHandling: vi.fn((fn) => fn())
}));

describe('BreakTrackingService', () => {
    let service: BreakTrackingService;
    let mockCtx: ServiceContext;
    let mockCacheService: any;

    beforeEach(() => {
        service = getBreakTrackingService();

        mockCtx = {
            user: { id: 'user123' },
            prisma: {
                staffAttendance: {
                    findFirst: vi.fn(),
                    updateMany: vi.fn()
                }
            }
        } as any;

        // Get the mocked cache service
        const { getEnhancedCacheService } = require('@/server/services/cache/enhancedCacheService');
        mockCacheService = getEnhancedCacheService();

        // Reset all mocks
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.resetAllMocks();
    });

    describe('BreakCacheKeys', () => {
        const staffId = 'staff123';
        const gymId = 'gym456';
        const date = new Date('2024-01-15');

        it('should generate correct active break key', () => {
            const key = BreakCacheKeys.activeBreak(staffId, gymId, date);
            expect(key).toBe('break:active:staff123:gym456:Mon Jan 15 2024');
        });

        it('should generate correct daily breaks key', () => {
            const key = BreakCacheKeys.dailyBreaks(staffId, gymId, date);
            expect(key).toBe('break:daily:staff123:gym456:Mon Jan 15 2024');
        });

        it('should generate correct break stats key', () => {
            const key = BreakCacheKeys.breakStats(staffId, gymId, date);
            expect(key).toBe('break:stats:staff123:gym456:Mon Jan 15 2024');
        });

        it('should generate correct cleanup pattern', () => {
            const pattern = BreakCacheKeys.cleanupPattern(date);
            expect(pattern).toBe('break:*:*:*:Mon Jan 15 2024');
        });
    });
}); desc
ribe('startBreak', () => {
    const staffId = 'staff123';
    const gymId = 'gym456';

    beforeEach(() => {
        // Mock staff is checked in
        mockCtx.prisma.staffAttendance.findFirst.mockResolvedValue({
            id: 'attendance123',
            staffId,
            gymId,
            checkInTime: new Date(),
            checkOutTime: null
        });
    });

    it('should start a new break session successfully', async () => {
        // Mock no existing active break
        mockCacheService.get.mockResolvedValue({ data: null, success: true });
        mockCacheService.set.mockResolvedValue(true);

        const result = await service.startBreak(mockCtx, staffId, gymId);

        expect(result).toMatchObject({
            staffId,
            gymId,
            isActive: true,
            duration: 0
        });
        expect(result.id).toMatch(/^break_staff123_\d+$/);
        expect(result.startTime).toBeInstanceOf(Date);
        expect(mockCacheService.set).toHaveBeenCalledTimes(2); // active break + daily tracking
    });

    it('should throw error if staff is not checked in', async () => {
        mockCtx.prisma.staffAttendance.findFirst.mockResolvedValue(null);

        await expect(service.startBreak(mockCtx, staffId, gymId))
            .rejects.toThrow('Staff member must be checked in to start a break');
    });

    it('should throw error if already on break', async () => {
        mockCacheService.get.mockResolvedValue({
            data: {
                id: 'existing-break',
                isActive: true,
                startTime: new Date()
            },
            success: true
        });

        await expect(service.startBreak(mockCtx, staffId, gymId))
            .rejects.toThrow('Staff member is already on break');
    });
});

describe('endBreak', () => {
    const staffId = 'staff123';
    const gymId = 'gym456';

    it('should end an active break session successfully', async () => {
        const startTime = new Date(Date.now() - 15 * 60 * 1000); // 15 minutes ago
        const activeBreak = {
            id: 'break123',
            staffId,
            gymId,
            startTime,
            isActive: true,
            duration: 0,
            createdAt: startTime,
            updatedAt: startTime
        };

        mockCacheService.get
            .mockResolvedValueOnce({ data: activeBreak, success: true }) // active break
            .mockResolvedValueOnce({ data: [activeBreak], success: true }); // daily breaks
        mockCacheService.set.mockResolvedValue(true);
        mockCacheService.delete.mockResolvedValue(true);
        mockCtx.prisma.staffAttendance.updateMany.mockResolvedValue({ count: 1 });

        const result = await service.endBreak(mockCtx, staffId, gymId);

        expect(result).toMatchObject({
            id: 'break123',
            staffId,
            gymId,
            isActive: false
        });
        expect(result.duration).toBeGreaterThan(0);
        expect(result.endTime).toBeInstanceOf(Date);
    });

    it('should throw error if no active break session', async () => {
        mockCacheService.get.mockResolvedValue({ data: null, success: true });

        await expect(service.endBreak(mockCtx, staffId, gymId))
            .rejects.toThrow('No active break session found');
    });
});

describe('getCurrentBreakStatus', () => {
    const staffId = 'staff123';
    const gymId = 'gym456';

    it('should return current break status with active break', async () => {
        const activeBreak = {
            id: 'break123',
            staffId,
            gymId,
            startTime: new Date(Date.now() - 10 * 60 * 1000), // 10 minutes ago
            isActive: true,
            duration: 0,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        mockCacheService.get
            .mockResolvedValueOnce({ data: activeBreak, success: true }) // active break
            .mockResolvedValueOnce({ data: [activeBreak], success: true }); // daily breaks

        const result = await service.getCurrentBreakStatus(mockCtx, staffId, gymId);

        expect(result.isOnBreak).toBe(true);
        expect(result.currentBreak).toBeDefined();
        expect(result.currentBreak!.duration).toBeGreaterThan(0);
        expect(result.todayBreakTime).toBeGreaterThan(0);
    });

    it('should return status with no active break', async () => {
        mockCacheService.get.mockResolvedValue({ data: null, success: true });

        const result = await service.getCurrentBreakStatus(mockCtx, staffId, gymId);

        expect(result.isOnBreak).toBe(false);
        expect(result.currentBreak).toBeUndefined();
        expect(result.todayBreakTime).toBe(0);
    });
});

describe('getBreakHistory', () => {
    const staffId = 'staff123';
    const gymId = 'gym456';
    const date = new Date('2024-01-15');

    it('should return break history for a date', async () => {
        const breakHistory = [
            {
                id: 'break1',
                staffId,
                gymId,
                startTime: new Date('2024-01-15T10:00:00Z'),
                endTime: new Date('2024-01-15T10:15:00Z'),
                duration: 15,
                isActive: false,
                createdAt: new Date(),
                updatedAt: new Date()
            }
        ];

        mockCacheService.get.mockResolvedValue({ data: breakHistory, success: true });

        const result = await service.getBreakHistory(mockCtx, staffId, gymId, date);

        expect(result).toEqual(breakHistory);
    });

    it('should return empty array if no break history', async () => {
        mockCacheService.get.mockResolvedValue({ data: null, success: true });

        const result = await service.getBreakHistory(mockCtx, staffId, gymId, date);

        expect(result).toEqual([]);
    });
});

describe('calculateBreakDuration', () => {
    const staffId = 'staff123';
    const gymId = 'gym456';

    it('should calculate break duration for a period', async () => {
        const startDate = new Date('2024-01-15');
        const endDate = new Date('2024-01-16');

        // Mock break history for each day
        mockCacheService.get
            .mockResolvedValueOnce({ data: [{ duration: 15, isActive: false }], success: true }) // day 1 breaks
            .mockResolvedValueOnce({ data: [{ duration: 20, isActive: false }], success: true }); // day 2 breaks

        const result = await service.calculateBreakDuration(mockCtx, staffId, gymId, startDate, endDate);

        expect(result.totalBreakTime).toBe(35); // 15 + 20
        expect(result.breakSessions).toBe(2);
        expect(result.averageBreakDuration).toBe(17.5);
    });
});

describe('singleton pattern', () => {
    it('should return the same instance', () => {
        const instance1 = getBreakTrackingService();
        const instance2 = getBreakTrackingService();

        expect(instance1).toBe(instance2);
    });
});
});