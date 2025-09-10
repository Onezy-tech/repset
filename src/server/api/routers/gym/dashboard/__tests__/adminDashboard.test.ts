import { createCallerFactory } from '@trpc/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockContext } from '../../../../../__tests__/helpers/mockContext';
import { adminDashboardRouter } from '../adminDashboard';

// Mock the service functions
vi.mock('../../../../../services/gym/dashboard', () => ({
    getAdminKPIs: vi.fn(),
    getChartData: vi.fn(),
    getActivityFeed: vi.fn(),
}));

import { getActivityFeed, getAdminKPIs, getChartData } from '../../../../../services/gym/dashboard';

const createCaller = createCallerFactory();

describe('Admin Dashboard Router', () => {
    let mockContext: any;
    let caller: any;

    beforeEach(() => {
        mockContext = createMockContext();
        caller = createCaller(adminDashboardRouter)(mockContext);
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('getKPIs', () => {
        it('should return KPIs for valid gym ID', async () => {
            const mockKPIs = {
                totalMembers: { value: 150, change: 5.2, changeType: 'positive' as const },
                monthlyRevenue: { value: 45000, change: 12.3, changeType: 'positive' as const },
                activeSubscriptions: { value: 140, change: 3.1, changeType: 'positive' as const },
                todayAttendance: { value: 45, change: -2.1, changeType: 'negative' as const },
            };

            vi.mocked(getAdminKPIs).mockResolvedValue(mockKPIs);

            const result = await caller.getKPIs({ gymId: 'gym-123' });

            expect(result).toEqual(mockKPIs);
            // Expect the mapped ServiceContext format
            expect(getAdminKPIs).toHaveBeenCalledWith(
                expect.objectContaining({
                    prisma: mockContext.prisma,
                    user: expect.objectContaining({
                        id: mockContext.user.id,
                        clerkId: mockContext.user.clerkId,
                    }),
                    requestId: mockContext.requestId,
                }),
                'gym-123'
            );
        });

        it('should throw error for empty gym ID', async () => {
            await expect(caller.getKPIs({ gymId: '' })).rejects.toThrow();
        });

        it('should throw error for missing gym ID', async () => {
            await expect(caller.getKPIs({})).rejects.toThrow();
        });

        it('should handle service errors gracefully', async () => {
            vi.mocked(getAdminKPIs).mockRejectedValue(new Error('Database connection failed'));

            await expect(caller.getKPIs({ gymId: 'gym-123' })).rejects.toThrow('Database connection failed');
        });
    });

    describe('getChartData', () => {
        it('should return chart data for valid inputs', async () => {
            const mockChartData = {
                chartType: 'revenue' as const,
                data: [
                    { period: '2024-01-01', revenue: 15000 },
                    { period: '2024-01-02', revenue: 18000 },
                ],
                metadata: {
                    totalPeriods: 2,
                    dataAvailable: true,
                    lastUpdated: new Date('2024-01-15T10:00:00Z'),
                },
            };

            vi.mocked(getChartData).mockResolvedValue(mockChartData);

            const result = await caller.getChartData({
                gymId: 'gym-123',
                chartType: 'revenue',
                timeRange: '30d',
            });

            expect(result).toEqual(mockChartData);
            // Expect the mapped ServiceContext format
            expect(getChartData).toHaveBeenCalledWith(
                expect.objectContaining({
                    prisma: mockContext.prisma,
                    user: expect.objectContaining({
                        id: mockContext.user.id,
                        clerkId: mockContext.user.clerkId,
                    }),
                    requestId: mockContext.requestId,
                }),
                {
                    gymId: 'gym-123',
                    chartType: 'revenue',
                    timeRange: '30d',
                }
            );
        });

        it('should use default time range when not provided', async () => {
            const mockChartData = {
                chartType: 'members' as const,
                data: [],
                metadata: {
                    totalPeriods: 0,
                    dataAvailable: false,
                    lastUpdated: new Date(),
                },
            };

            vi.mocked(getChartData).mockResolvedValue(mockChartData);

            await caller.getChartData({
                gymId: 'gym-123',
                chartType: 'members',
            });

            // Expect the mapped ServiceContext format
            expect(getChartData).toHaveBeenCalledWith(
                expect.objectContaining({
                    prisma: mockContext.prisma,
                    user: expect.objectContaining({
                        id: mockContext.user.id,
                        clerkId: mockContext.user.clerkId,
                    }),
                    requestId: mockContext.requestId,
                }),
                {
                    gymId: 'gym-123',
                    chartType: 'members',
                    timeRange: '30d', // Default value
                }
            );
        });

        it('should validate chart type enum', async () => {
            await expect(caller.getChartData({
                gymId: 'gym-123',
                chartType: 'invalid-type',
                timeRange: '30d',
            })).rejects.toThrow();
        });

        it('should validate time range enum', async () => {
            await expect(caller.getChartData({
                gymId: 'gym-123',
                chartType: 'revenue',
                timeRange: 'invalid-range',
            })).rejects.toThrow();
        });

        it('should handle all valid chart types', async () => {
            const chartTypes = ['revenue', 'members', 'attendance'] as const;

            for (const chartType of chartTypes) {
                const mockData = {
                    chartType,
                    data: [],
                    metadata: { totalPeriods: 0, dataAvailable: false, lastUpdated: new Date() },
                };

                vi.mocked(getChartData).mockResolvedValue(mockData);

                const result = await caller.getChartData({
                    gymId: 'gym-123',
                    chartType,
                    timeRange: '7d',
                });

                expect(result.chartType).toBe(chartType);
            }
        });

        it('should handle all valid time ranges', async () => {
            const timeRanges = ['7d', '30d', '90d', '1y'] as const;

            for (const timeRange of timeRanges) {
                const mockData = {
                    chartType: 'revenue' as const,
                    data: [],
                    metadata: { totalPeriods: 0, dataAvailable: false, lastUpdated: new Date() },
                };

                vi.mocked(getChartData).mockResolvedValue(mockData);

                await caller.getChartData({
                    gymId: 'gym-123',
                    chartType: 'revenue',
                    timeRange,
                });

                // Expect the mapped ServiceContext format
                expect(getChartData).toHaveBeenCalledWith(
                    expect.objectContaining({
                        prisma: mockContext.prisma,
                        user: expect.objectContaining({
                            id: mockContext.user.id,
                            clerkId: mockContext.user.clerkId,
                        }),
                        requestId: mockContext.requestId,
                    }),
                    {
                        gymId: 'gym-123',
                        chartType: 'revenue',
                        timeRange,
                    }
                );
            }
        });
    });

    describe('getActivityFeed', () => {
        it('should return activity feed for valid inputs', async () => {
            const mockActivities = [
                {
                    id: 'activity-1',
                    type: 'member_join' as const,
                    title: 'New Member Joined',
                    description: 'John Doe subscribed to Premium Plan',
                    timestamp: new Date('2024-01-15T10:00:00Z'),
                    metadata: { memberName: 'John Doe', planName: 'Premium Plan' },
                },
                {
                    id: 'activity-2',
                    type: 'payment' as const,
                    title: 'Payment Received',
                    description: '₹2000 payment from Jane Smith',
                    timestamp: new Date('2024-01-15T09:30:00Z'),
                    metadata: { amount: 2000, memberName: 'Jane Smith' },
                },
            ];

            vi.mocked(getActivityFeed).mockResolvedValue(mockActivities);

            const result = await caller.getActivityFeed({
                gymId: 'gym-123',
                limit: 10,
            });

            expect(result).toEqual(mockActivities);
            // Expect the mapped ServiceContext format
            expect(getActivityFeed).toHaveBeenCalledWith(
                expect.objectContaining({
                    prisma: mockContext.prisma,
                    user: expect.objectContaining({
                        id: mockContext.user.id,
                        clerkId: mockContext.user.clerkId,
                    }),
                    requestId: mockContext.requestId,
                }),
                {
                    gymId: 'gym-123',
                    limit: 10,
                }
            );
        });

        it('should use default limit when not provided', async () => {
            vi.mocked(getActivityFeed).mockResolvedValue([]);

            await caller.getActivityFeed({ gymId: 'gym-123' });

            // Expect the mapped ServiceContext format
            expect(getActivityFeed).toHaveBeenCalledWith(
                expect.objectContaining({
                    prisma: mockContext.prisma,
                    user: expect.objectContaining({
                        id: mockContext.user.id,
                        clerkId: mockContext.user.clerkId,
                    }),
                    requestId: mockContext.requestId,
                }),
                {
                    gymId: 'gym-123',
                    limit: 20, // Default value
                }
            );
        });

        it('should validate minimum limit', async () => {
            await expect(caller.getActivityFeed({
                gymId: 'gym-123',
                limit: 0,
            })).rejects.toThrow();
        });

        it('should validate maximum limit', async () => {
            await expect(caller.getActivityFeed({
                gymId: 'gym-123',
                limit: 51,
            })).rejects.toThrow();
        });

        it('should handle empty activity feed', async () => {
            vi.mocked(getActivityFeed).mockResolvedValue([]);

            const result = await caller.getActivityFeed({
                gymId: 'gym-123',
                limit: 20,
            });

            expect(result).toEqual([]);
        });

        it('should handle service errors gracefully', async () => {
            vi.mocked(getActivityFeed).mockRejectedValue(new Error('Failed to fetch activities'));

            await expect(caller.getActivityFeed({
                gymId: 'gym-123',
                limit: 20,
            })).rejects.toThrow('Failed to fetch activities');
        });
    });

    describe('Input Validation Edge Cases', () => {
        it('should handle null gym ID', async () => {
            await expect(caller.getKPIs({ gymId: null })).rejects.toThrow();
        });

        it('should handle undefined gym ID', async () => {
            await expect(caller.getKPIs({ gymId: undefined })).rejects.toThrow();
        });

        it('should handle non-string gym ID', async () => {
            await expect(caller.getKPIs({ gymId: 123 })).rejects.toThrow();
        });

        it('should handle non-integer limit', async () => {
            await expect(caller.getActivityFeed({
                gymId: 'gym-123',
                limit: 10.5,
            })).rejects.toThrow();
        });

        it('should handle negative limit', async () => {
            await expect(caller.getActivityFeed({
                gymId: 'gym-123',
                limit: -1,
            })).rejects.toThrow();
        });
    });
});
