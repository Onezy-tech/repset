import { ActivityFeedInput, ActivityItem, DashboardServiceContext } from "../../../types/dashboard";
import { ServiceContext } from "../../../types/serviceContext";
import { createDashboardServiceContext, withDashboardErrorHandling } from "../../../utils/dashboard";

/**
 * Gets recent member registrations from GymSubscription
 */
async function getRecentMemberRegistrations(
    ctx: DashboardServiceContext,
    limit: number
): Promise<ActivityItem[]> {
    // Only fetch last 30 days to reduce query time
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentSubscriptions = await ctx.prisma.gymSubscription.findMany({
        where: {
            plan: {
                gymId: ctx.gymId,
            },
            createdAt: {
                gte: thirtyDaysAgo,
            },
        },
        select: {
            id: true,
            createdAt: true,
            status: true,
            memberProfile: {
                select: {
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
        take: limit,
    });

    return recentSubscriptions.map((subscription) => ({
        id: `member_join_${subscription.id}`,
        type: 'member_join' as const,
        title: 'New Member Joined',
        description: `${subscription.memberProfile.user.name || 'New Member'} subscribed to ${subscription.plan.name}`,
        timestamp: subscription.createdAt,
        metadata: {
            subscriptionId: subscription.id,
            memberName: subscription.memberProfile.user.name,
            memberEmail: subscription.memberProfile.user.email,
            planName: subscription.plan.name,
            status: subscription.status,
        },
    }));
}

/**
 * Gets recent payment transactions from Payment table
 */
async function getRecentPaymentTransactions(
    ctx: DashboardServiceContext,
    limit: number
): Promise<ActivityItem[]> {
    // Only fetch last 30 days to reduce query time
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentPayments = await ctx.prisma.payment.findMany({
        where: {
            gymId: ctx.gymId,
            status: 'CAPTURED',
            planScope: 'GYM',
            createdAt: {
                gte: thirtyDaysAgo,
            },
        },
        select: {
            id: true,
            createdAt: true,
            amount: true,
            currency: true,
            providerOrderId: true,
            user: {
                select: {
                    name: true,
                    email: true,
                },
            },
            gymSubscription: {
                select: {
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
        take: limit,
    });

    return recentPayments.map((payment) => ({
        id: `payment_${payment.id}`,
        type: 'payment' as const,
        title: 'Payment Received',
        description: `₹${payment.amount} payment from ${payment.user?.name || 'Member'} for ${payment.gymSubscription?.plan.name || 'subscription'}`,
        timestamp: payment.createdAt,
        metadata: {
            paymentId: payment.id,
            amount: payment.amount,
            currency: payment.currency,
            memberName: payment.user?.name,
            memberEmail: payment.user?.email,
            planName: payment.gymSubscription?.plan.name,
            providerOrderId: payment.providerOrderId,
        },
    }));
}

/**
 * Gets recent attendance check-ins from Attendance table
 */
async function getRecentAttendanceCheckIns(
    ctx: DashboardServiceContext,
    limit: number
): Promise<ActivityItem[]> {
    // Only fetch last 7 days for attendance (more recent data)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentAttendance = await ctx.prisma.attendance.findMany({
        where: {
            gymId: ctx.gymId,
            checkInAt: {
                gte: sevenDaysAgo,
            },
        },
        select: {
            id: true,
            checkInAt: true,
            checkOutAt: true,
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
        take: limit,
    });

    return recentAttendance.map((attendance) => ({
        id: `attendance_${attendance.id}`,
        type: 'class_booking' as const, // Using class_booking as the closest type for attendance
        title: 'Member Check-in',
        description: `${attendance.user.name || 'Member'} checked in to the gym`,
        timestamp: attendance.checkInAt,
        metadata: {
            attendanceId: attendance.id,
            memberName: attendance.user.name,
            memberEmail: attendance.user.email,
            checkInTime: attendance.checkInAt,
            checkOutTime: attendance.checkOutAt,
        },
    }));
}

/**
 * Gets recent biometric scan activities from Attendance table
 * (Biometric scans that result in successful check-ins)
 */
async function getRecentBiometricScans(
    ctx: DashboardServiceContext,
    limit: number
): Promise<ActivityItem[]> {
    const recentScans = await ctx.prisma.attendance.findMany({
        where: {
            gymId: ctx.gymId,
            user: {
                biometricId: {
                    not: null,
                },
            },
        },
        select: {
            id: true,
            checkInAt: true,
            user: {
                select: {
                    name: true,
                    email: true,
                    biometricId: true,
                },
            },
        },
        orderBy: {
            checkInAt: 'desc',
        },
        take: limit,
    });

    return recentScans.map((scan) => ({
        id: `bridge_scan_${scan.id}`,
        type: 'bridge_scan' as const,
        title: 'Biometric Scan',
        description: `${scan.user.name || 'Member'} accessed via fingerprint scanner`,
        timestamp: scan.checkInAt,
        metadata: {
            attendanceId: scan.id,
            memberName: scan.user.name,
            memberEmail: scan.user.email,
            biometricId: scan.user.biometricId,
            scanTime: scan.checkInAt,
        },
    }));
}

/**
 * Gets recent biometric enrollments from users with biometricId
 */
async function getRecentBiometricEnrollments(
    ctx: DashboardServiceContext,
    limit: number
): Promise<ActivityItem[]> {
    // Get users with biometric IDs who are members or staff at this gym
    const gymMembers = await ctx.prisma.memberProfile.findMany({
        where: {
            gymSubscriptions: {
                some: {
                    plan: {
                        gymId: ctx.gymId,
                    },
                },
            },
            user: {
                biometricId: {
                    not: null,
                },
            },
        },
        select: {
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    biometricId: true,
                    updatedAt: true,
                },
            },
        },
        orderBy: {
            user: {
                updatedAt: 'desc',
            },
        },
        take: limit,
    });

    const gymStaff = await ctx.prisma.staffProfile.findMany({
        where: {
            roleAssignments: {
                some: {
                    roleDefinition: {
                        gymId: ctx.gymId,
                    },
                },
            },
            user: {
                biometricId: {
                    not: null,
                },
            },
        },
        select: {
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    biometricId: true,
                    updatedAt: true,
                },
            },
        },
        orderBy: {
            updatedAt: 'desc',
        },
        take: limit,
    });

    // Combine and deduplicate users
    const allUsers = [...gymMembers.map(m => m.user), ...gymStaff.map(s => s.user)];
    const uniqueUsers = Array.from(
        new Map(allUsers.map(user => [user.id, user])).values()
    ).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, limit);

    return uniqueUsers.map((enrollment) => ({
        id: `bridge_enrollment_${enrollment.id}`,
        type: 'bridge_enrollment' as const,
        title: 'Fingerprint Enrolled',
        description: `${enrollment.name || 'User'} completed biometric enrollment`,
        timestamp: enrollment.updatedAt,
        metadata: {
            userId: enrollment.id,
            memberName: enrollment.name,
            memberEmail: enrollment.email,
            biometricId: enrollment.biometricId,
            enrollmentTime: enrollment.updatedAt,
        },
    }));
}

/**
 * Classifies and sorts activities by type and timestamp
 */
function classifyAndSortActivities(activities: ActivityItem[]): ActivityItem[] {
    // Sort all activities by timestamp (most recent first)
    return activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
}

/**
 * Extracts metadata for activity items based on type
 */
function extractActivityMetadata(
    type: ActivityItem['type'],
    data: any
): Record<string, any> {
    const baseMetadata = {
        activityType: type,
        timestamp: data.timestamp || new Date(),
    };

    switch (type) {
        case 'member_join':
            return {
                ...baseMetadata,
                subscriptionDetails: {
                    planName: data.planName,
                    status: data.status,
                    startDate: data.startDate,
                },
                memberInfo: {
                    name: data.memberName,
                    email: data.memberEmail,
                },
            };

        case 'payment':
            return {
                ...baseMetadata,
                paymentDetails: {
                    amount: data.amount,
                    currency: data.currency,
                    orderId: data.providerOrderId,
                },
                memberInfo: {
                    name: data.memberName,
                    email: data.memberEmail,
                },
            };

        case 'class_booking':
            return {
                ...baseMetadata,
                attendanceDetails: {
                    checkInTime: data.checkInTime,
                    checkOutTime: data.checkOutTime,
                },
                memberInfo: {
                    name: data.memberName,
                    email: data.memberEmail,
                },
            };

        case 'bridge_scan':
            return {
                ...baseMetadata,
                biometricDetails: {
                    biometricId: data.biometricId,
                    scanTime: data.scanTime,
                },
                memberInfo: {
                    name: data.memberName,
                    email: data.memberEmail,
                },
            };

        case 'bridge_enrollment':
            return {
                ...baseMetadata,
                enrollmentDetails: {
                    biometricId: data.biometricId,
                    enrollmentTime: data.enrollmentTime,
                },
                memberInfo: {
                    name: data.memberName,
                    email: data.memberEmail,
                },
            };

        case 'bridge_unlock':
            return {
                ...baseMetadata,
                unlockDetails: {
                    unlockTime: data.unlockTime,
                    triggeredBy: data.triggeredBy,
                },
            };

        default:
            return baseMetadata;
    }
}

/**
 * Main function to get activity feed for a gym
 */
export async function getActivityFeed(
    ctx: ServiceContext,
    input: ActivityFeedInput
): Promise<ActivityItem[]> {
    return await withDashboardErrorHandling(
        async () => {
            // Create dashboard service context with gym validation
            const dashboardCtx = await createDashboardServiceContext(ctx, input.gymId);

            const { limit } = input;

            // Calculate limit per activity type - reduce to get faster queries
            // We'll fetch fewer items per type and let the sorting handle the final limit
            const limitPerType = Math.min(Math.ceil(limit / 3), 10); // Max 10 per type for faster queries

            // Fetch only the most important activity types in parallel
            // Skip biometric scans and enrollments if they're not critical
            const [
                memberRegistrations,
                paymentTransactions,
                attendanceCheckIns,
            ] = await Promise.all([
                getRecentMemberRegistrations(dashboardCtx, limitPerType),
                getRecentPaymentTransactions(dashboardCtx, limitPerType),
                getRecentAttendanceCheckIns(dashboardCtx, limitPerType),
            ]);

            // Combine all activities
            const allActivities = [
                ...memberRegistrations,
                ...paymentTransactions,
                ...attendanceCheckIns,
            ];

            // Classify, sort, and limit the final result
            const sortedActivities = classifyAndSortActivities(allActivities);

            // Return only the requested number of activities
            return sortedActivities.slice(0, limit);
        },
        {
            operationName: 'getActivityFeed',
            gymId: input.gymId,
            userId: ctx.user.id,
            requestId: ctx.requestId,
        }
    );
}
