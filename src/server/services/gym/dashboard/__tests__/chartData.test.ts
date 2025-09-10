/**
 * Unit tests for chart data aggregation service
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChartDataInput } from '../../../../types/dashboard';
import { ServiceContext } from '../../../../types/serviceContext';
import { getChartData } from '../chartData';

// Mock dependencies
const mockPrisma = {
    $queryRaw: vi.fn(),
};

// Mock the dashboard utilities
vi.mock('../../../../utils/dashboard', async () => {
    const actual = await vi.importActual('@/server/utils/dashboard');
    return {
        ...actual,
        withDashboardErrorHandling: vi.fn((operation) => operation()),
        getDateRange: vi.fn((timeRange) => {
            const now = new Date('2024-01-15T12:00:00Z');
            const endDate = new Date(now);
            let days: number;

            switch (timeRange) {
                case '7d': days = 7; break;
                case '30d': days = 30; break;
                case '90d': days = 90; break;
                case '1y': days = 365; break;
                default: days = 30;
            }

            const startDate = new Date(now);
            startDate.setDate(startDate.getDate() - days);

            return { startDate, endDate };
        }),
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

// Mock createDashboardServiceContext to return the service context with gymId
vi.mock('../../../../utils/dashboard', async () => {
    const actual = await vi.importActual('../../../../utils/dashboard');
    return {
        ...actual,
        withDashboardErrorHandling: vi.fn((operation) => operation()),
        createDashboardServiceContext: vi.fn(async (ctx, gymId) => ({ ...ctx, gymId })),
        getDateRange: vi.fn((timeRange) => {
            const now = new Date('2024-01-15T12:00:00Z');
            const endDate = new Date(now);
            let days: number;

            switch (timeRange) {
                case '7d': days = 7; break;
                case '30d': days = 30; break;
                case '90d': days = 90; break;
                case '1y': days = 365; break;
                default: days = 30;
            }

            const startDate = new Date(now);
            startDate.setDate(startDate.getDate() - days);

            return { startDate, endDate };
        }),
    };
});

describe('getChartData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('Revenue Chart Data', () => {
        it('should aggregate revenue data for 7d timerange', async () => {
            const mockRevenueData = [
                { period: '2024-01-10', revenue: 1500 },
                { period: '2024-01-12', revenue: 2000 },
                { period: '2024-01-14', revenue: 1800 },
            ];

            mockPrisma.$queryRaw.mockResolvedValue(mockRevenueData);

            const input: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'revenue',
                timeRange: '7d',
            };

            const result = await getChartData(mockServiceContext, input);

            expect(result.chartType).toBe('revenue');
            expect(result.data).toHaveLength(7); // Should fill missing days
            expect(result.metadata.dataAvailable).toBe(true);
            expect(result.metadata.totalPeriods).toBe(7);

            // Check that missing days are filled with 0
            const dataMap = new Map(result.data.map(item => [item.period, item.revenue]));
            expect(dataMap.get('2024-01-10')).toBe(1500);
            expect(dataMap.get('2024-01-11')).toBe(0); // Missing day filled with 0
            expect(dataMap.get('2024-01-12')).toBe(2000);
        });

        it('should handle empty revenue data', async () => {
            mockPrisma.$queryRaw.mockResolvedValue([]);

            const input: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'revenue',
                timeRange: '30d',
            };

            const result = await getChartData(mockServiceContext, input);

            expect(result.chartType).toBe('revenue');
            expect(result.data).toHaveLength(30);
            expect(result.metadata.dataAvailable).toBe(false);

            // All periods should have 0 revenue
            result.data.forEach(item => {
                expect(item.revenue).toBe(0);
            });
        });

        it('should aggregate revenue data for 1y timerange with monthly grouping', async () => {
            const mockRevenueData = [
                { period: '2023-02-01', revenue: 15000 },
                { period: '2023-04-01', revenue: 18000 },
                { period: '2023-06-01', revenue: 22000 },
            ];

            mockPrisma.$queryRaw.mockResolvedValue(mockRevenueData);

            const input: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'revenue',
                timeRange: '1y',
            };

            const result = await getChartData(mockServiceContext, input);

            expect(result.chartType).toBe('revenue');
            expect(result.data).toHaveLength(12); // 12 months
            expect(result.metadata.dataAvailable).toBe(true);

            // Check specific months
            const dataMap = new Map(result.data.map(item => [item.period, item.revenue]));
            expect(dataMap.get('2023-02-01')).toBe(15000);
            expect(dataMap.get('2023-03-01')).toBe(0); // Missing month
            expect(dataMap.get('2023-04-01')).toBe(18000);
        });
    });

    describe('Member Growth Chart Data', () => {
        it('should aggregate member growth data with new and churned members', async () => {
            const mockNewMembersData = [
                { period: '2024-01-10', newMembers: 5 },
                { period: '2024-01-12', newMembers: 3 },
            ];

            const mockChurnedMembersData = [
                { period: '2024-01-11', churnedMembers: 2 },
                { period: '2024-01-13', churnedMembers: 1 },
            ];

            mockPrisma.$queryRaw
                .mockResolvedValueOnce(mockNewMembersData)
                .mockResolvedValueOnce(mockChurnedMembersData);

            const input: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'members',
                timeRange: '7d',
            };

            const result = await getChartData(mockServiceContext, input);

            expect(result.chartType).toBe('members');
            expect(result.data).toHaveLength(7);
            expect(result.metadata.dataAvailable).toBe(true);

            // Check merged data
            const dataMap = new Map(result.data.map(item => [item.period, item]));
            expect(dataMap.get('2024-01-10')).toEqual({ period: '2024-01-10', newMembers: 5, churnedMembers: 0 });
            expect(dataMap.get('2024-01-11')).toEqual({ period: '2024-01-11', newMembers: 0, churnedMembers: 2 });
            expect(dataMap.get('2024-01-12')).toEqual({ period: '2024-01-12', newMembers: 3, churnedMembers: 0 });
        });

        it('should handle no member growth data', async () => {
            mockPrisma.$queryRaw
                .mockResolvedValueOnce([]) // No new members
                .mockResolvedValueOnce([]); // No churned members

            const input: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'members',
                timeRange: '30d',
            };

            const result = await getChartData(mockServiceContext, input);

            expect(result.chartType).toBe('members');
            expect(result.data).toHaveLength(30);
            expect(result.metadata.dataAvailable).toBe(false);

            // All periods should have 0 new and churned members
            result.data.forEach(item => {
                expect(item.newMembers).toBe(0);
                expect(item.churnedMembers).toBe(0);
            });
        });

        it('should handle overlapping periods for new and churned members', async () => {
            const mockNewMembersData = [
                { period: '2024-01-10', newMembers: 4 },
                { period: '2024-01-11', newMembers: 2 },
            ];

            const mockChurnedMembersData = [
                { period: '2024-01-10', churnedMembers: 1 },
                { period: '2024-01-12', churnedMembers: 3 },
            ];

            mockPrisma.$queryRaw
                .mockResolvedValueOnce(mockNewMembersData)
                .mockResolvedValueOnce(mockChurnedMembersData);

            const input: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'members',
                timeRange: '7d',
            };

            const result = await getChartData(mockServiceContext, input);

            const dataMap = new Map(result.data.map(item => [item.period, item]));

            // Period with both new and churned members
            expect(dataMap.get('2024-01-10')).toEqual({ period: '2024-01-10', newMembers: 4, churnedMembers: 1 });

            // Period with only new members
            expect(dataMap.get('2024-01-11')).toEqual({ period: '2024-01-11', newMembers: 2, churnedMembers: 0 });

            // Period with only churned members
            expect(dataMap.get('2024-01-12')).toEqual({ period: '2024-01-12', newMembers: 0, churnedMembers: 3 });
        });
    });

    describe('Attendance Chart Data', () => {
        it('should aggregate attendance data for daily periods', async () => {
            const mockAttendanceData = [
                { period: '2024-01-10', attendance: 25 },
                { period: '2024-01-12', attendance: 30 },
                { period: '2024-01-14', attendance: 28 },
            ];

            mockPrisma.$queryRaw.mockResolvedValue(mockAttendanceData);

            const input: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'attendance',
                timeRange: '7d',
            };

            const result = await getChartData(mockServiceContext, input);

            expect(result.chartType).toBe('attendance');
            expect(result.data).toHaveLength(7);
            expect(result.metadata.dataAvailable).toBe(true);

            // Check attendance data
            const dataMap = new Map(result.data.map(item => [item.period, item.attendance]));
            expect(dataMap.get('2024-01-10')).toBe(25);
            expect(dataMap.get('2024-01-11')).toBe(0); // Missing day
            expect(dataMap.get('2024-01-12')).toBe(30);
        });

        it('should handle no attendance data', async () => {
            mockPrisma.$queryRaw.mockResolvedValue([]);

            const input: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'attendance',
                timeRange: '30d',
            };

            const result = await getChartData(mockServiceContext, input);

            expect(result.chartType).toBe('attendance');
            expect(result.data).toHaveLength(30);
            expect(result.metadata.dataAvailable).toBe(false);

            // All periods should have 0 attendance
            result.data.forEach(item => {
                expect(item.attendance).toBe(0);
            });
        });

        it('should aggregate attendance data for 90d timerange with weekly grouping', async () => {
            const mockAttendanceData = [
                { period: '2023-10-23', attendance: 150 }, // Week 1
                { period: '2023-10-30', attendance: 180 }, // Week 2
                { period: '2023-11-06', attendance: 165 }, // Week 3
            ];

            mockPrisma.$queryRaw.mockResolvedValue(mockAttendanceData);

            const input: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'attendance',
                timeRange: '90d',
            };

            const result = await getChartData(mockServiceContext, input);

            expect(result.chartType).toBe('attendance');
            expect(result.data.length).toBeGreaterThan(10); // Should have multiple weeks
            expect(result.metadata.dataAvailable).toBe(true);
        });
    });

    describe('Time Range Handling', () => {
        it('should handle all supported time ranges', async () => {
            mockPrisma.$queryRaw.mockResolvedValue([]);

            const timeRanges: Array<'7d' | '30d' | '90d' | '1y'> = ['7d', '30d', '90d', '1y'];

            for (const timeRange of timeRanges) {
                const input: ChartDataInput = {
                    gymId: mockGymId,
                    chartType: 'revenue',
                    timeRange,
                };

                const result = await getChartData(mockServiceContext, input);

                expect(result.chartType).toBe('revenue');
                expect(result.data).toBeDefined();
                expect(Array.isArray(result.data)).toBe(true);
                expect(result.metadata.totalPeriods).toBeGreaterThan(0);
            }
        });

        it('should generate correct number of periods for each time range', async () => {
            mockPrisma.$queryRaw.mockResolvedValue([]);

            const expectedPeriods = {
                '7d': 7,
                '30d': 30,
                '90d': 13, // Approximately 13 weeks in 90 days
                '1y': 12, // 12 months
            };

            for (const [timeRange, expectedCount] of Object.entries(expectedPeriods)) {
                const input: ChartDataInput = {
                    gymId: mockGymId,
                    chartType: 'revenue',
                    timeRange: timeRange as '7d' | '30d' | '90d' | '1y',
                };

                const result = await getChartData(mockServiceContext, input);

                if (timeRange === '90d') {
                    // Weekly grouping might vary slightly
                    expect(result.data.length).toBeGreaterThanOrEqual(12);
                    expect(result.data.length).toBeLessThanOrEqual(14);
                } else {
                    expect(result.data.length).toBe(expectedCount);
                }
            }
        });
    });

    describe('Error Handling', () => {
        it('should handle unsupported chart types', async () => {
            const input = {
                gymId: mockGymId,
                chartType: 'unsupported' as any,
                timeRange: '7d' as const,
            };

            await expect(getChartData(mockServiceContext, input)).rejects.toThrow('Unsupported chart type: unsupported');
        });

        it('should handle database errors gracefully', async () => {
            mockPrisma.$queryRaw.mockRejectedValue(new Error('Database connection failed'));

            const input: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'revenue',
                timeRange: '7d',
            };

            await expect(getChartData(mockServiceContext, input)).rejects.toThrow('Database connection failed');
        });

        it('should handle malformed database responses', async () => {
            mockPrisma.$queryRaw.mockResolvedValue([
                { period: null, revenue: 1000 }, // Invalid period
                { period: '2024-01-10', revenue: null }, // Invalid revenue
            ]);

            const input: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'revenue',
                timeRange: '7d',
            };

            const result = await getChartData(mockServiceContext, input);

            // Should still return valid structure
            expect(result.chartType).toBe('revenue');
            expect(result.data).toBeDefined();
            expect(Array.isArray(result.data)).toBe(true);
        });
    });

    describe('Data Transformation', () => {
        it('should format periods correctly for different time ranges', async () => {
            mockPrisma.$queryRaw.mockResolvedValue([]);

            // Test daily format (7d, 30d)
            const dailyInput: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'revenue',
                timeRange: '7d',
            };

            const dailyResult = await getChartData(mockServiceContext, dailyInput);

            // Should have YYYY-MM-DD format
            dailyResult.data.forEach(item => {
                expect(item.period).toMatch(/^\d{4}-\d{2}-\d{2}$/);
            });

            // Test yearly format (1y)
            const yearlyInput: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'revenue',
                timeRange: '1y',
            };

            const yearlyResult = await getChartData(mockServiceContext, yearlyInput);

            // Should have YYYY-MM-01 format for months
            yearlyResult.data.forEach(item => {
                expect(item.period).toMatch(/^\d{4}-\d{2}-01$/);
            });
        });

        it('should maintain data consistency across chart types', async () => {
            const mockData = [
                { period: '2024-01-10', revenue: 1000, newMembers: 5, attendance: 25 },
                { period: '2024-01-11', revenue: 1200, newMembers: 3, attendance: 30 },
            ];

            // Test each chart type with same mock data structure
            const chartTypes: Array<'revenue' | 'members' | 'attendance'> = ['revenue', 'members', 'attendance'];

            for (const chartType of chartTypes) {
                mockPrisma.$queryRaw.mockResolvedValue(mockData);

                const input: ChartDataInput = {
                    gymId: mockGymId,
                    chartType,
                    timeRange: '7d',
                };

                const result = await getChartData(mockServiceContext, input);

                expect(result.chartType).toBe(chartType);
                expect(result.data).toHaveLength(7);
                expect(result.metadata.dataAvailable).toBe(true);
                expect(result.metadata.lastUpdated).toBeInstanceOf(Date);
            }
        });
    });

    describe('Performance Considerations', () => {
        it('should handle large datasets efficiently', async () => {
            // Generate large mock dataset
            const largeDataset = Array.from({ length: 1000 }, (_, i) => ({
                period: `2024-01-${String(i % 31 + 1).padStart(2, '0')}`,
                revenue: Math.floor(Math.random() * 10000),
            }));

            mockPrisma.$queryRaw.mockResolvedValue(largeDataset);

            const input: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'revenue',
                timeRange: '30d',
            };

            const startTime = Date.now();
            const result = await getChartData(mockServiceContext, input);
            const endTime = Date.now();

            expect(result.chartType).toBe('revenue');
            expect(result.data).toBeDefined();

            // Should complete within reasonable time (less than 1 second)
            expect(endTime - startTime).toBeLessThan(1000);
        });

        it('should handle concurrent requests', async () => {
            mockPrisma.$queryRaw.mockResolvedValue([
                { period: '2024-01-10', revenue: 1000 },
            ]);

            const input: ChartDataInput = {
                gymId: mockGymId,
                chartType: 'revenue',
                timeRange: '7d',
            };

            // Execute multiple concurrent requests
            const promises = Array.from({ length: 5 }, () =>
                getChartData(mockServiceContext, input)
            );

            const results = await Promise.all(promises);

            // All requests should succeed
            results.forEach(result => {
                expect(result.chartType).toBe('revenue');
                expect(result.data).toBeDefined();
            });
        });
    });
});
