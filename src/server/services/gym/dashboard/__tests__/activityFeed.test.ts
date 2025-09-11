/**
 * Unit tests for activity feed service
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ActivityFeedInput } from '../../../../types/dashboard';
import { ServiceContext } from '../../../../types/serviceContext';
import { getActivityFeed } from '../activityFeed';

// Mock dependencies
const mockPrisma = {
    gymSubscription: {
        findMany: vi.fn(),
    },
    payment: {
        findMany: vi.fn(),
    },
    attendance: {
        findMany: vi.fn(),
    },
};

// Mock the dashboard utilities
vi.mock('../../../../utils/dashboard', async () => {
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

// Mock data for member registrations
const mockMemberRegistrations = [
    {
        id: 'sub-1',
        createdAt: new Date('2024-01-15T10:00:00Z'),
        status: 'ACTIVE',
        memberProfile: {
            user: {
                name: 'John Doe',
                email: 'john@example.com',
            },
        },
        plan: {
            name: 'Monthly Premium',
        },
    },
    {
        id: 'sub-2',
        createdAt: new Date('2024-01-14T15:30:00Z'),
        status: 'ACTIVE',
        memberProfile: {
            user: {
                name: 'Jane Smith',
                email: 'jane@example.com',
            },
        },
        plan: {
            name: 'Annual Basic',
        },
    },
];

// Mock data for payment transactions
const mockPaymentTransactions = [
    {
        id: 'pay-1',
        amount: 2500,
        currency: 'INR',
        createdAt: new Date('2024-01-15T12:00:00Z'),
        providerOrderId: 'order-123',
        user: {
            name: 'John Doe',
            email: 'john@example.com',
        },
        gymSubscription: {
            plan: {
                name: 'Monthly Premium',
            },
        },
    },
    {
        id: 'pay-2',
        amount: 15000,
        currency: 'INR',
        createdAt: new Date('2024-01-14T09:15:00Z'),
        providerOrderId: 'order-456',
        user: {
            name: 'Jane Smith',
            email: 'jane@example.com',
        },
        gymSubscription: {
            plan: {
                name: 'Annual Basic',
            },
        },
    },
];

// Mock data for attendance check-ins
const mockAttendanceCheckIns = [
    {
        id: 'att-1',
        checkInAt: new Date('2024-01-15T08:30:00Z'),
        checkOutAt: new Date('2024-01-15T10:00:00Z'),
        user: {
            name: 'John Doe',
            email: 'john@example.com',
        },
    },
    {
        id: 'att-2',
        checkInAt: new Date('2024-01-14T18:00:00Z'),
        checkOutAt: null,
        user: {
            name: 'Mike Johnson',
            email: 'mike@example.com',
        },
    },
];

describe('getActivityFeed', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('Activity Aggregation', () => {
        it('should aggregate all activity types and sort by timestamp', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue(mockMemberRegistrations);
            mockPrisma.payment.findMany.mockResolvedValue(mockPaymentTransactions);
            mockPrisma.attendance.findMany.mockResolvedValue(mockAttendanceCheckIns);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            expect(result).toHaveLength(6); // 2 registrations + 2 payments + 2 attendance

            // Should be sorted by timestamp (most recent first)
            expect(result[0].timestamp.getTime()).toBeGreaterThanOrEqual(result[1].timestamp.getTime());
            expect(result[1].timestamp.getTime()).toBeGreaterThanOrEqual(result[2].timestamp.getTime());

            // Check activity types are present
            const activityTypes = result.map(activity => activity.type);
            expect(activityTypes).toContain('member_join');
            expect(activityTypes).toContain('payment');
            expect(activityTypes).toContain('class_booking'); // attendance mapped to class_booking
        });

        it('should respect the limit parameter', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue(mockMemberRegistrations);
            mockPrisma.payment.findMany.mockResolvedValue(mockPaymentTransactions);
            mockPrisma.attendance.findMany.mockResolvedValue(mockAttendanceCheckIns);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 3,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            expect(result).toHaveLength(3);

            // Should return the 3 most recent activities
            result.forEach((activity, index) => {
                if (index > 0) {
                    expect(activity.timestamp.getTime()).toBeLessThanOrEqual(result[index - 1].timestamp.getTime());
                }
            });
        });

        it('should handle empty data gracefully', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue([]);
            mockPrisma.payment.findMany.mockResolvedValue([]);
            mockPrisma.attendance.findMany.mockResolvedValue([]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            expect(result).toHaveLength(0);
            expect(Array.isArray(result)).toBe(true);
        });
    });

    describe('Member Registration Activities', () => {
        it('should format member registration activities correctly', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue(mockMemberRegistrations);
            mockPrisma.payment.findMany.mockResolvedValue([]);
            mockPrisma.attendance.findMany.mockResolvedValue([]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            const memberJoinActivities = result.filter(activity => activity.type === 'member_join');
            expect(memberJoinActivities).toHaveLength(2);

            const firstActivity = memberJoinActivities[0];
            expect(firstActivity.id).toBe('member_join_sub-1');
            expect(firstActivity.type).toBe('member_join');
            expect(firstActivity.title).toBe('New Member Joined');
            expect(firstActivity.description).toBe('John Doe subscribed to Monthly Premium');
            expect(firstActivity.timestamp).toEqual(new Date('2024-01-15T10:00:00Z'));
            expect(firstActivity.metadata).toEqual({
                subscriptionId: 'sub-1',
                memberName: 'John Doe',
                memberEmail: 'john@example.com',
                planName: 'Monthly Premium',
                status: 'ACTIVE',
            });
        });

        it('should handle member registration with missing user name', async () => {
            const registrationWithoutName = [{
                ...mockMemberRegistrations[0],
                memberProfile: {
                    user: {
                        name: null,
                        email: 'anonymous@example.com',
                    },
                },
            }];

            mockPrisma.gymSubscription.findMany.mockResolvedValue(registrationWithoutName);
            mockPrisma.payment.findMany.mockResolvedValue([]);
            mockPrisma.attendance.findMany.mockResolvedValue([]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            const memberJoinActivity = result.find(activity => activity.type === 'member_join');
            expect(memberJoinActivity?.description).toBe('New Member subscribed to Monthly Premium');
        });

        it('should query member registrations with correct parameters', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue([]);
            mockPrisma.payment.findMany.mockResolvedValue([]);
            mockPrisma.attendance.findMany.mockResolvedValue([]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 20,
            };

            await getActivityFeed(mockServiceContext, input);

            expect(mockPrisma.gymSubscription.findMany).toHaveBeenCalledWith({
                where: {
                    plan: {
                        gymId: mockGymId,
                    },
                },
                include: {
                    memberProfile: {
                        include: {
                            user: {
                                select: {
                                    name: true,
                                    email: true,
                                },
                            },
                        },
                    },
                    plan: {
                        select: {
                            name: true,
                        },
                    },
                },
                orderBy: {
                    createdAt: 'desc',
                },
                take: 7, // Math.ceil(20 / 3)
            });
        });
    });

    describe('Payment Transaction Activities', () => {
        it('should format payment transaction activities correctly', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue([]);
            mockPrisma.payment.findMany.mockResolvedValue(mockPaymentTransactions);
            mockPrisma.attendance.findMany.mockResolvedValue([]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            const paymentActivities = result.filter(activity => activity.type === 'payment');
            expect(paymentActivities).toHaveLength(2);

            const firstActivity = paymentActivities[0];
            expect(firstActivity.id).toBe('payment_pay-1');
            expect(firstActivity.type).toBe('payment');
            expect(firstActivity.title).toBe('Payment Received');
            expect(firstActivity.description).toBe('₹2500 payment from John Doe for Monthly Premium');
            expect(firstActivity.timestamp).toEqual(new Date('2024-01-15T12:00:00Z'));
            expect(firstActivity.metadata).toEqual({
                paymentId: 'pay-1',
                amount: 2500,
                currency: 'INR',
                memberName: 'John Doe',
                memberEmail: 'john@example.com',
                planName: 'Monthly Premium',
                providerOrderId: 'order-123',
            });
        });

        it('should handle payment with missing user information', async () => {
            const paymentWithoutUser = [{
                ...mockPaymentTransactions[0],
                user: null,
                gymSubscription: {
                    plan: {
                        name: 'Basic Plan',
                    },
                },
            }];

            mockPrisma.gymSubscription.findMany.mockResolvedValue([]);
            mockPrisma.payment.findMany.mockResolvedValue(paymentWithoutUser);
            mockPrisma.attendance.findMany.mockResolvedValue([]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            const paymentActivity = result.find(activity => activity.type === 'payment');
            expect(paymentActivity?.description).toBe('₹2500 payment from Member for Basic Plan');
        });

        it('should query payment transactions with correct parameters', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue([]);
            mockPrisma.payment.findMany.mockResolvedValue([]);
            mockPrisma.attendance.findMany.mockResolvedValue([]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 15,
            };

            await getActivityFeed(mockServiceContext, input);

            expect(mockPrisma.payment.findMany).toHaveBeenCalledWith({
                where: {
                    gymId: mockGymId,
                    status: 'CAPTURED',
                    planScope: 'GYM',
                },
                include: {
                    user: {
                        select: {
                            name: true,
                            email: true,
                        },
                    },
                    gymSubscription: {
                        include: {
                            plan: {
                                select: {
                                    name: true,
                                },
                            },
                        },
                    },
                },
                orderBy: {
                    createdAt: 'desc',
                },
                take: 5, // Math.ceil(15 / 3)
            });
        });
    });

    describe('Attendance Check-in Activities', () => {
        it('should format attendance check-in activities correctly', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue([]);
            mockPrisma.payment.findMany.mockResolvedValue([]);
            mockPrisma.attendance.findMany.mockResolvedValue(mockAttendanceCheckIns);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            const attendanceActivities = result.filter(activity => activity.type === 'class_booking');
            expect(attendanceActivities).toHaveLength(2);

            const firstActivity = attendanceActivities[0];
            expect(firstActivity.id).toBe('attendance_att-1');
            expect(firstActivity.type).toBe('class_booking');
            expect(firstActivity.title).toBe('Member Check-in');
            expect(firstActivity.description).toBe('John Doe checked in to the gym');
            expect(firstActivity.timestamp).toEqual(new Date('2024-01-15T08:30:00Z'));
            expect(firstActivity.metadata).toEqual({
                attendanceId: 'att-1',
                memberName: 'John Doe',
                memberEmail: 'john@example.com',
                checkInTime: new Date('2024-01-15T08:30:00Z'),
                checkOutTime: new Date('2024-01-15T10:00:00Z'),
            });
        });

        it('should handle attendance with missing user name', async () => {
            const attendanceWithoutName = [{
                ...mockAttendanceCheckIns[0],
                user: {
                    name: null,
                    email: 'anonymous@example.com',
                },
            }];

            mockPrisma.gymSubscription.findMany.mockResolvedValue([]);
            mockPrisma.payment.findMany.mockResolvedValue([]);
            mockPrisma.attendance.findMany.mockResolvedValue(attendanceWithoutName);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            const attendanceActivity = result.find(activity => activity.type === 'class_booking');
            expect(attendanceActivity?.description).toBe('Member checked in to the gym');
        });

        it('should query attendance check-ins with correct parameters', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue([]);
            mockPrisma.payment.findMany.mockResolvedValue([]);
            mockPrisma.attendance.findMany.mockResolvedValue([]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 12,
            };

            await getActivityFeed(mockServiceContext, input);

            expect(mockPrisma.attendance.findMany).toHaveBeenCalledWith({
                where: {
                    gymId: mockGymId,
                },
                include: {
                    user: {
                        select: {
                            name: true,
                            email: true,
                        },
                    },
                },
                orderBy: {
                    checkInAt: 'desc',
                },
                take: 4, // Math.ceil(12 / 3)
            });
        });
    });

    describe('Activity Classification and Metadata', () => {
        it('should classify activities correctly by type', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue(mockMemberRegistrations.slice(0, 1));
            mockPrisma.payment.findMany.mockResolvedValue(mockPaymentTransactions.slice(0, 1));
            mockPrisma.attendance.findMany.mockResolvedValue(mockAttendanceCheckIns.slice(0, 1));

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            expect(result).toHaveLength(3);

            const memberJoinActivity = result.find(activity => activity.type === 'member_join');
            const paymentActivity = result.find(activity => activity.type === 'payment');
            const attendanceActivity = result.find(activity => activity.type === 'class_booking');

            expect(memberJoinActivity).toBeDefined();
            expect(paymentActivity).toBeDefined();
            expect(attendanceActivity).toBeDefined();

            // Check unique IDs
            expect(memberJoinActivity?.id).toMatch(/^member_join_/);
            expect(paymentActivity?.id).toMatch(/^payment_/);
            expect(attendanceActivity?.id).toMatch(/^attendance_/);
        });

        it('should extract metadata correctly for each activity type', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue(mockMemberRegistrations.slice(0, 1));
            mockPrisma.payment.findMany.mockResolvedValue(mockPaymentTransactions.slice(0, 1));
            mockPrisma.attendance.findMany.mockResolvedValue(mockAttendanceCheckIns.slice(0, 1));

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            // Check member join metadata
            const memberJoinActivity = result.find(activity => activity.type === 'member_join');
            expect(memberJoinActivity?.metadata).toHaveProperty('subscriptionId');
            expect(memberJoinActivity?.metadata).toHaveProperty('memberName');
            expect(memberJoinActivity?.metadata).toHaveProperty('memberEmail');
            expect(memberJoinActivity?.metadata).toHaveProperty('planName');
            expect(memberJoinActivity?.metadata).toHaveProperty('status');

            // Check payment metadata
            const paymentActivity = result.find(activity => activity.type === 'payment');
            expect(paymentActivity?.metadata).toHaveProperty('paymentId');
            expect(paymentActivity?.metadata).toHaveProperty('amount');
            expect(paymentActivity?.metadata).toHaveProperty('currency');
            expect(paymentActivity?.metadata).toHaveProperty('providerOrderId');

            // Check attendance metadata
            const attendanceActivity = result.find(activity => activity.type === 'class_booking');
            expect(attendanceActivity?.metadata).toHaveProperty('attendanceId');
            expect(attendanceActivity?.metadata).toHaveProperty('checkInTime');
            expect(attendanceActivity?.metadata).toHaveProperty('checkOutTime');
        });
    });

    describe('Sorting and Limiting', () => {
        it('should sort activities by timestamp in descending order', async () => {
            // Create activities with different timestamps
            const oldRegistration = {
                ...mockMemberRegistrations[0],
                createdAt: new Date('2024-01-10T10:00:00Z'),
            };
            const recentPayment = {
                ...mockPaymentTransactions[0],
                createdAt: new Date('2024-01-15T15:00:00Z'),
            };
            const middleAttendance = {
                ...mockAttendanceCheckIns[0],
                checkInAt: new Date('2024-01-12T12:00:00Z'),
            };

            mockPrisma.gymSubscription.findMany.mockResolvedValue([oldRegistration]);
            mockPrisma.payment.findMany.mockResolvedValue([recentPayment]);
            mockPrisma.attendance.findMany.mockResolvedValue([middleAttendance]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            expect(result).toHaveLength(3);

            // Should be sorted: recentPayment, middleAttendance, oldRegistration
            expect(result[0].type).toBe('payment');
            expect(result[0].timestamp).toEqual(new Date('2024-01-15T15:00:00Z'));

            expect(result[1].type).toBe('class_booking');
            expect(result[1].timestamp).toEqual(new Date('2024-01-12T12:00:00Z'));

            expect(result[2].type).toBe('member_join');
            expect(result[2].timestamp).toEqual(new Date('2024-01-10T10:00:00Z'));
        });

        it('should distribute limit across activity types', async () => {
            // Mock large datasets for each type
            const manyRegistrations = Array.from({ length: 10 }, (_, i) => ({
                ...mockMemberRegistrations[0],
                id: `sub-${i}`,
                createdAt: new Date(`2024-01-${15 - i}T10:00:00Z`),
            }));

            const manyPayments = Array.from({ length: 10 }, (_, i) => ({
                ...mockPaymentTransactions[0],
                id: `pay-${i}`,
                createdAt: new Date(`2024-01-${15 - i}T12:00:00Z`),
            }));

            const manyAttendance = Array.from({ length: 10 }, (_, i) => ({
                ...mockAttendanceCheckIns[0],
                id: `att-${i}`,
                checkInAt: new Date(`2024-01-${15 - i}T08:00:00Z`),
            }));

            mockPrisma.gymSubscription.findMany.mockResolvedValue(manyRegistrations);
            mockPrisma.payment.findMany.mockResolvedValue(manyPayments);
            mockPrisma.attendance.findMany.mockResolvedValue(manyAttendance);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 15,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            expect(result).toHaveLength(15);

            // Should have a mix of all activity types
            const activityTypes = result.map(activity => activity.type);
            expect(activityTypes).toContain('member_join');
            expect(activityTypes).toContain('payment');
            expect(activityTypes).toContain('class_booking');
        });
    });

    describe('Error Handling', () => {
        it('should handle database errors gracefully', async () => {
            mockPrisma.gymSubscription.findMany.mockRejectedValue(new Error('Database connection failed'));
            mockPrisma.payment.findMany.mockResolvedValue([]);
            mockPrisma.attendance.findMany.mockResolvedValue([]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            await expect(getActivityFeed(mockServiceContext, input)).rejects.toThrow('Database connection failed');
        });

        it('should handle partial data failures', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue(mockMemberRegistrations);
            mockPrisma.payment.findMany.mockRejectedValue(new Error('Payment query failed'));
            mockPrisma.attendance.findMany.mockResolvedValue(mockAttendanceCheckIns);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            await expect(getActivityFeed(mockServiceContext, input)).rejects.toThrow('Payment query failed');
        });

        it('should handle malformed data gracefully', async () => {
            const malformedRegistration = [{
                id: 'sub-1',
                createdAt: new Date('2024-01-15T10:00:00Z'),
                status: 'ACTIVE',
                memberProfile: {
                    user: {
                        name: null,
                        email: null,
                    },
                },
                plan: {
                    name: null,
                },
            }];

            mockPrisma.gymSubscription.findMany.mockResolvedValue(malformedRegistration);
            mockPrisma.payment.findMany.mockResolvedValue([]);
            mockPrisma.attendance.findMany.mockResolvedValue([]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            expect(result).toHaveLength(1);
            expect(result[0].type).toBe('member_join');
            expect(result[0].description).toContain('New Member'); // Should handle null name
        });
    });

    describe('Performance Considerations', () => {
        it('should execute queries in parallel', async () => {
            const startTime = Date.now();

            // Add delays to simulate database latency
            mockPrisma.gymSubscription.findMany.mockImplementation(() =>
                new Promise(resolve => setTimeout(() => resolve([]), 100))
            );
            mockPrisma.payment.findMany.mockImplementation(() =>
                new Promise(resolve => setTimeout(() => resolve([]), 100))
            );
            mockPrisma.attendance.findMany.mockImplementation(() =>
                new Promise(resolve => setTimeout(() => resolve([]), 100))
            );

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            await getActivityFeed(mockServiceContext, input);

            const endTime = Date.now();
            const executionTime = endTime - startTime;

            // Should complete in roughly 100ms (parallel) rather than 300ms (sequential)
            expect(executionTime).toBeLessThan(200);
        });

        it('should handle large result sets efficiently', async () => {
            // Generate large datasets
            const largeRegistrations = Array.from({ length: 1000 }, (_, i) => ({
                id: `sub-${i}`,
                createdAt: new Date(`2024-01-01T${String(i % 24).padStart(2, '0')}:00:00Z`),
                status: 'ACTIVE',
                memberProfile: {
                    user: {
                        name: `Member ${i}`,
                        email: `member${i}@example.com`,
                    },
                },
                plan: {
                    name: 'Basic Plan',
                },
            }));

            mockPrisma.gymSubscription.findMany.mockResolvedValue(largeRegistrations);
            mockPrisma.payment.findMany.mockResolvedValue([]);
            mockPrisma.attendance.findMany.mockResolvedValue([]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 50,
            };

            const startTime = Date.now();
            const result = await getActivityFeed(mockServiceContext, input);
            const endTime = Date.now();

            expect(result).toHaveLength(50);
            expect(endTime - startTime).toBeLessThan(1000); // Should complete within 1 second
        });
    });

    describe('Edge Cases', () => {
        it('should handle zero limit', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue([]);
            mockPrisma.payment.findMany.mockResolvedValue([]);
            mockPrisma.attendance.findMany.mockResolvedValue([]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 0,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            expect(result).toHaveLength(0);
        });

        it('should handle very large limit', async () => {
            mockPrisma.gymSubscription.findMany.mockResolvedValue(mockMemberRegistrations);
            mockPrisma.payment.findMany.mockResolvedValue(mockPaymentTransactions);
            mockPrisma.attendance.findMany.mockResolvedValue(mockAttendanceCheckIns);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 1000,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            // Should return all available activities (6 total)
            expect(result).toHaveLength(6);
        });

        it('should handle activities with same timestamp', async () => {
            const sameTimestamp = new Date('2024-01-15T12:00:00Z');

            const registrationSameTime = {
                ...mockMemberRegistrations[0],
                createdAt: sameTimestamp,
            };

            const paymentSameTime = {
                ...mockPaymentTransactions[0],
                createdAt: sameTimestamp,
            };

            mockPrisma.gymSubscription.findMany.mockResolvedValue([registrationSameTime]);
            mockPrisma.payment.findMany.mockResolvedValue([paymentSameTime]);
            mockPrisma.attendance.findMany.mockResolvedValue([]);

            const input: ActivityFeedInput = {
                gymId: mockGymId,
                limit: 10,
            };

            const result = await getActivityFeed(mockServiceContext, input);

            expect(result).toHaveLength(2);
            expect(result[0].timestamp).toEqual(sameTimestamp);
            expect(result[1].timestamp).toEqual(sameTimestamp);
        });
    });
});