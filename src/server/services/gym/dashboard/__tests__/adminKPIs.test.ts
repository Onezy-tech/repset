/**
 * Unit tests for admin KPI calculation service
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ServiceContext } from '../../../../types/serviceContext';
import { getAdminKPIs } from '../adminKPIs';

// Mock dependencies
const mockPrisma = {
    userRole: {
        findFirst: vi.fn(),
    },
    gym: {
        findFirst: vi.fn(),
    },
    gymSubscription: {
        count: vi.fn(),
    },
    payment: {
        aggregate: vi.fn(),
    },
    attendance: {
        groupBy: vi.fn(),
    },
};

// Mock the dashboard utilities
vi.mock('@/server/utils/dashboard', async () => {
    const actual = await vi.importActual('@/server/utils/dashboard');
    return {
        ...actual,
        withDashboardErrorHandling: vi.fn((operation) => operation()),
        createDashboardServiceContext: vi.fn(async (ctx, gymId) => ({ ...ctx, gymId })),
    };
});

// Test data
const mockUser = {
    id: 'user-123',
    clerkId: 'clerk-123',
};

const mockGymId = 'gym-123';

const mockServiceContext: ServiceContext = {
    prisma: mockPrisma as any,
    user: mockUser,
    requestId: 'request-123',
};

describe('getAdminKPIs', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        // Setup default successful mocks
        mockPrisma.userRole.findFirst.mockResolvedValue({
            userId: mockUser.id,
            gymId: mockGymId,
            role: 'ADMIN',
        });

        mockPrisma.gym.findFirst.mockResolvedValue({
            id: mockGymId,
            name: 'Test Gym',
            status: 'ACTIVE',
            deletedAt: null,
        });
    });

    describe('Total Members KPI', () => {
        it('should calculate total members correctly', async () => {
            // Mock current active members
            mockPrisma.gymSubscription.count
                .mockResolvedValueOnce(50) // Current members
                .mockResolvedValueOnce(45); // Previous month members

            // Mock other KPIs
            mockPrisma.payment.aggregate
                .mockResolvedValueOnce({ _sum: { amount: 10000 } }) // Current revenue
                .mockResolvedValueOnce({ _sum: { amount: 9000 } }); // Previous revenue

            mockPrisma.gymSubscription.count
                .mockResolvedValueOnce(50) // Current subscriptions (duplicate call)
                .mockResolvedValueOnce(45); // Previous subscriptions

            mockPrisma.attendance.groupBy
                .mockResolvedValueOnce([{ userId: '1' }, { userId: '2' }, { userId: '3' }]) // Today
                .mockResolvedValueOnce([{ userId: '1' }, { userId: '2' }]); // Yesterday

            const result = await getAdminKPIs(mockServiceContext, mockGymId);

            expect(result.totalMembers.value).toBe(50);
            expect(result.totalMembers.change).toBeCloseTo(11.11, 2); // (50-45)/45 * 100
            expect(result.totalMembers.changeType).toBe('positive');
        });

        it('should handle zero previous members', async () => {
            mockPrisma.gymSubscription.count
                .mockResolvedValueOnce(10) // Current members
                .mockResolvedValueOnce(0); // Previous month members

            // Mock other KPIs with minimal data
            mockPrisma.payment.aggregate
                .mockResolvedValueOnce({ _sum: { amount: 1000 } })
                .mockResolvedValueOnce({ _sum: { amount: 0 } });

            mockPrisma.gymSubscription.count
                .mockResolvedValueOnce(10)
                .mockResolvedValueOnce(0);

            mockPrisma.attendance.groupBy
                .mockResolvedValueOnce([{ userId: '1' }])
                .mockResolvedValueOnce([]);

            const result = await getAdminKPIs(mockServiceContext, mockGymId);

            expect(result.totalMembers.value).toBe(10);
            expect(result.totalMembers.change).toBe(100);
            expect(result.totalMembers.changeType).toBe('positive');
        });

        it('should handle negative growth', async () => {
            mockPrisma.gymSubscription.count
                .mockResolvedValueOnce(40) // Current members
                .mockResolvedValueOnce(50); // Previous month members

            // Mock other KPIs
            mockPrisma.payment.aggregate
                .mockResolvedValueOnce({ _sum: { amount: 8000 } })
                .mockResolvedValueOnce({ _sum: { amount: 10000 } });

            mockPrisma.gymSubscription.count
                .mockResolvedValueOnce(40)
                .mockResolvedValueOnce(50);

            mockPrisma.attendance.groupBy
                .mockResolvedValueOnce([{ userId: '1' }])
                .mockResolvedValueOnce([{ userId: '1' }, { userId: '2' }]);

            const result = await getAdminKPIs(mockServiceContext, mockGymId);

            expect(result.totalMembers.value).toBe(40);
            expect(result.totalMembers.change).toBe(20); // (40-50)/50 * 100 = -20, but we return absolute value
            expect(result.totalMembers.changeType).toBe('negative');
        });
    });

    describe('Monthly Revenue KPI', () => {
        it('should calculate monthly revenue correctly', async () => {
            mockPrisma.gymSubscription.count
                .mockResolvedValueOnce(50)
                .mockResolvedValueOnce(45)
                .mockResolvedValueOnce(50)
                .mockResolvedValueOnce(45);

            mockPrisma.payment.aggregate
                .mockResolvedValueOnce({ _sum: { amount: 15000 } }) // Current month
                .mockResolvedValueOnce({ _sum: { amount: 12000 } }); // Previous month

            mockPrisma.attendance.groupBy
                .mockResolvedValueOnce([{ userId: '1' }, { userId: '2' }])
                .mockResolvedValueOnce([{ userId: '1' }]);

            const result = await getAdminKPIs(mockServiceContext, mockGymId);

            expect(result.monthlyRevenue.value).toBe(15000);
            expect(result.monthlyRevenue.change).toBe(25); // (15000-12000)/12000 * 100
            expect(result.monthlyRevenue.changeType).toBe('positive');
        });

        it('should handle null revenue aggregation', async () => {
            mockPrisma.gymSubscription.count
                .mockResolvedValueOnce(10)
                .mockResolvedValueOnce(10)
                .mockResolvedValueOnce(10)
                .mockResolvedValueOnce(10);

            mockPrisma.payment.aggregate
                .mockResolvedValueOnce({ _sum: { amount: null } }) // No payments this month
                .mockResolvedValueOnce({ _sum: { amount: null } }); // No payments last month

            mockPrisma.attendance.groupBy
                .mockResolvedValueOnce([])
                .mockResolvedValueOnce([]);

            const result = await getAdminKPIs(mockServiceContext, mockGymId);

            expect(result.monthlyRevenue.value).toBe(0);
            expect(result.monthlyRevenue.change).toBe(0);
            expect(result.monthlyRevenue.changeType).toBe('positive');
        });
    });

    describe('Active Subscriptions KPI', () => {
        it('should calculate active subscriptions correctly', async () => {
            mockPrisma.gymSubscription.count
                .mockResolvedValueOnce(30) // Total members (first call)
                .mockResolvedValueOnce(25) // Previous members (second call)
                .mockResolvedValueOnce(30) // Active subscriptions (third call)
                .mockResolvedValueOnce(25); // Previous active subscriptions (fourth call)

            mockPrisma.payment.aggregate
                .mockResolvedValueOnce({ _sum: { amount: 5000 } })
                .mockResolvedValueOnce({ _sum: { amount: 4000 } });

            mockPrisma.attendance.groupBy
                .mockResolvedValueOnce([{ userId: '1' }])
                .mockResolvedValueOnce([]);

            const result = await getAdminKPIs(mockServiceContext, mockGymId);

            expect(result.activeSubscriptions.value).toBe(30);
            expect(result.activeSubscriptions.change).toBe(20); // (30-25)/25 * 100
            expect(result.activeSubscriptions.changeType).toBe('positive');
        });
    });

    describe('Today Attendance KPI', () => {
        it('should calculate today attendance correctly', async () => {
            mockPrisma.gymSubscription.count
                .mockResolvedValueOnce(20)
                .mockResolvedValueOnce(18)
                .mockResolvedValueOnce(20)
                .mockResolvedValueOnce(18);

            mockPrisma.payment.aggregate
                .mockResolvedValueOnce({ _sum: { amount: 3000 } })
                .mockResolvedValueOnce({ _sum: { amount: 2800 } });

            mockPrisma.attendance.groupBy
                .mockResolvedValueOnce([
                    { userId: 'user1' },
                    { userId: 'user2' },
                    { userId: 'user3' },
                    { userId: 'user4' },
                ]) // Today: 4 unique users
                .mockResolvedValueOnce([
                    { userId: 'user1' },
                    { userId: 'user2' },
                ]); // Yesterday: 2 unique users

            const result = await getAdminKPIs(mockServiceContext, mockGymId);

            expect(result.todayAttendance.value).toBe(4);
            expect(result.todayAttendance.change).toBe(100); // (4-2)/2 * 100
            expect(result.todayAttendance.changeType).toBe('positive');
        });

        it('should handle zero attendance', async () => {
            mockPrisma.gymSubscription.count
                .mockResolvedValueOnce(5)
                .mockResolvedValueOnce(5)
                .mockResolvedValueOnce(5)
                .mockResolvedValueOnce(5);

            mockPrisma.payment.aggregate
                .mockResolvedValueOnce({ _sum: { amount: 500 } })
                .mockResolvedValueOnce({ _sum: { amount: 500 } });

            mockPrisma.attendance.groupBy
                .mockResolvedValueOnce([]) // Today: no attendance
                .mockResolvedValueOnce([]); // Yesterday: no attendance

            const result = await getAdminKPIs(mockServiceContext, mockGymId);

            expect(result.todayAttendance.value).toBe(0);
            expect(result.todayAttendance.change).toBe(0);
            expect(result.todayAttendance.changeType).toBe('positive');
        });
    });

    describe('Error Handling', () => {
        it('should handle database errors gracefully', async () => {
            mockPrisma.gymSubscription.count.mockRejectedValue(new Error('Database connection failed'));

            await expect(getAdminKPIs(mockServiceContext, mockGymId)).rejects.toThrow();
        });

        it('should validate gym access', async () => {
            // Mock gym access validation failure
            mockPrisma.userRole.findFirst.mockResolvedValue(null);

            await expect(getAdminKPIs(mockServiceContext, mockGymId)).rejects.toThrow();
        });
    });

    describe('Edge Cases', () => {
        it('should handle all zero values', async () => {
            mockPrisma.gymSubscription.count
                .mockResolvedValue(0); // All subscription counts return 0

            mockPrisma.payment.aggregate
                .mockResolvedValue({ _sum: { amount: 0 } }); // All revenue is 0

            mockPrisma.attendance.groupBy
                .mockResolvedValue([]); // No attendance

            const result = await getAdminKPIs(mockServiceContext, mockGymId);

            expect(result.totalMembers.value).toBe(0);
            expect(result.monthlyRevenue.value).toBe(0);
            expect(result.activeSubscriptions.value).toBe(0);
            expect(result.todayAttendance.value).toBe(0);

            // All changes should be 0 with positive type
            expect(result.totalMembers.change).toBe(0);
            expect(result.monthlyRevenue.change).toBe(0);
            expect(result.activeSubscriptions.change).toBe(0);
            expect(result.todayAttendance.change).toBe(0);
        });

        it('should handle large numbers correctly', async () => {
            const largeNumber = 999999;

            mockPrisma.gymSubscription.count
                .mockResolvedValueOnce(largeNumber)
                .mockResolvedValueOnce(largeNumber - 1000)
                .mockResolvedValueOnce(largeNumber)
                .mockResolvedValueOnce(largeNumber - 1000);

            mockPrisma.payment.aggregate
                .mockResolvedValueOnce({ _sum: { amount: largeNumber * 100 } })
                .mockResolvedValueOnce({ _sum: { amount: (largeNumber - 1000) * 100 } });

            mockPrisma.attendance.groupBy
                .mockResolvedValueOnce(Array.from({ length: 1000 }, (_, i) => ({ userId: `user${i}` })))
                .mockResolvedValueOnce(Array.from({ length: 900 }, (_, i) => ({ userId: `user${i}` })));

            const result = await getAdminKPIs(mockServiceContext, mockGymId);

            expect(result.totalMembers.value).toBe(largeNumber);
            expect(result.monthlyRevenue.value).toBe(largeNumber * 100);
            expect(result.todayAttendance.value).toBe(1000);

            // Verify calculations are still accurate with large numbers
            expect(result.totalMembers.changeType).toBe('positive');
            expect(result.monthlyRevenue.changeType).toBe('positive');
            expect(result.todayAttendance.changeType).toBe('positive');
        });
    });

    describe('Parallel Execution', () => {
        it('should execute all KPI calculations in parallel', async () => {
            const startTime = Date.now();

            // Add small delays to mock database calls
            mockPrisma.gymSubscription.count.mockImplementation(() =>
                new Promise(resolve => setTimeout(() => resolve(10), 10))
            );
            mockPrisma.payment.aggregate.mockImplementation(() =>
                new Promise(resolve => setTimeout(() => resolve({ _sum: { amount: 1000 } }), 10))
            );
            mockPrisma.attendance.groupBy.mockImplementation(() =>
                new Promise(resolve => setTimeout(() => resolve([{ userId: '1' }]), 10))
            );

            await getAdminKPIs(mockServiceContext, mockGymId);

            const endTime = Date.now();
            const executionTime = endTime - startTime;

            // Should complete in less than 100ms if running in parallel
            // (vs 160ms+ if running sequentially with 10ms delays each)
            expect(executionTime).toBeLessThan(100);
        });
    });
});