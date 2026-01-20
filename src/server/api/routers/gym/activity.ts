import { z } from 'zod';
import { gymProcedure, router } from '../../trpc';

const activityFiltersSchema = z.object({
    gymId: z.string(),
    dateRange: z.string().default('last_7_days'),
    activityType: z.string().default('all'),
    search: z.string().default(''),
    status: z.string().default('all'),
    page: z.number().default(1),
    limit: z.number().default(20),
});

const activityStatsSchema = z.object({
    gymId: z.string(),
    dateRange: z.string().default('last_7_days'),
    activityType: z.string().default('all'),
});

export const activityRouter = router({
    getActivities: gymProcedure
        .input(activityFiltersSchema)
        .query(async ({ ctx, input }) => {
            const { gymId, dateRange, activityType, search, status, page, limit } = input;

            // Calculate date range
            const getDateRange = (range: string) => {
                const now = new Date();
                const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

                switch (range) {
                    case 'today':
                        return { start: today, end: new Date(today.getTime() + 24 * 60 * 60 * 1000) };
                    case 'yesterday':
                        const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
                        return { start: yesterday, end: today };
                    case 'last_7_days':
                        return { start: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000), end: now };
                    case 'last_30_days':
                        return { start: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000), end: now };
                    case 'this_month':
                        return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: now };
                    case 'last_month':
                        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
                        return { start: lastMonth, end: lastMonthEnd };
                    default:
                        return { start: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000), end: now };
                }
            };

            const { start: startDate, end: endDate } = getDateRange(dateRange);

            // Build activities from different sources
            const activities: any[] = [];

            // Member registrations
            if (activityType === 'all' || activityType === 'member_join') {
                const subscriptions = await ctx.prisma.gymSubscription.findMany({
                    where: {
                        plan: { gymId },
                        createdAt: { gte: startDate, lte: endDate },
                        ...(search && {
                            memberProfile: {
                                user: {
                                    OR: [
                                        { name: { contains: search, mode: 'insensitive' } },
                                        { email: { contains: search, mode: 'insensitive' } },
                                    ],
                                },
                            },
                        }),
                    },
                    include: {
                        memberProfile: { include: { user: true } },
                        plan: true,
                    },
                    orderBy: { createdAt: 'desc' },
                });

                activities.push(
                    ...subscriptions.map((sub: any) => ({
                        id: `member_join_${sub.id}`,
                        type: 'member_join',
                        title: 'New Member Joined',
                        description: `${sub.memberProfile?.user?.name || 'New Member'} subscribed to ${sub.plan?.name || 'Unknown Plan'}`,
                        timestamp: sub.createdAt,
                        status: sub.status?.toLowerCase() || 'unknown',
                        metadata: {
                            subscriptionId: sub.id,
                            memberName: sub.memberProfile?.user?.name,
                            memberEmail: sub.memberProfile?.user?.email,
                            planName: sub.plan?.name,
                            status: sub.status,
                        },
                    }))
                );
            }

            // Payments
            if (activityType === 'all' || activityType === 'payment') {
                const payments = await ctx.prisma.payment.findMany({
                    where: {
                        gymId,
                        createdAt: { gte: startDate, lte: endDate },
                        ...(search && {
                            user: {
                                OR: [
                                    { name: { contains: search, mode: 'insensitive' } },
                                    { email: { contains: search, mode: 'insensitive' } },
                                ],
                            },
                        }),
                    },
                    include: { user: true },
                    orderBy: { createdAt: 'desc' },
                });

                activities.push(
                    ...payments.map((payment: any) => ({
                        id: `payment_${payment.id}`,
                        type: 'payment',
                        title: 'Payment Received',
                        description: `₹${payment.amount || 0} payment from ${payment.user?.name || 'Member'}`,
                        timestamp: payment.createdAt,
                        status: payment.status?.toLowerCase() || 'unknown',
                        metadata: {
                            paymentId: payment.id,
                            amount: payment.amount,
                            currency: payment.currency,
                            memberName: payment.user?.name,
                            memberEmail: payment.user?.email,
                            status: payment.status,
                            providerOrderId: payment.providerOrderId,
                        },
                    }))
                );
            }

            // Check-ins
            if (activityType === 'all' || activityType === 'checkin') {
                const attendances = await ctx.prisma.attendance.findMany({
                    where: {
                        gymId,
                        checkInAt: { gte: startDate, lte: endDate },
                        ...(search && {
                            user: {
                                OR: [
                                    { name: { contains: search, mode: 'insensitive' } },
                                    { email: { contains: search, mode: 'insensitive' } },
                                ],
                            },
                        }),
                    },
                    include: { user: true },
                    orderBy: { checkInAt: 'desc' },
                });

                activities.push(
                    ...attendances.map((attendance: any) => ({
                        id: `checkin_${attendance.id}`,
                        type: 'checkin',
                        title: 'Member Check-in',
                        description: `${attendance.user?.name || 'Member'} checked in`,
                        timestamp: attendance.checkInAt,
                        status: 'success',
                        metadata: {
                            attendanceId: attendance.id,
                            memberName: attendance.user?.name,
                            memberEmail: attendance.user?.email,
                            source: attendance.source,
                            checkOutAt: attendance.checkOutAt,
                        },
                    }))
                );
            }

            // Member invites
            if (activityType === 'all' || activityType === 'invite') {
                const invites = await ctx.prisma.memberInvite.findMany({
                    where: {
                        gymId,
                        createdAt: { gte: startDate, lte: endDate },
                        ...(search && {
                            OR: [
                                { email: { contains: search, mode: 'insensitive' } },
                                { name: { contains: search, mode: 'insensitive' } },
                            ],
                        }),
                    },
                    orderBy: { createdAt: 'desc' },
                });

                activities.push(
                    ...invites.map((invite: any) => ({
                        id: `invite_${invite.id}`,
                        type: 'invite',
                        title: 'Member Invited',
                        description: `Invitation sent to ${invite.name || invite.email}`,
                        timestamp: invite.createdAt,
                        status: invite.status?.toLowerCase() || 'unknown',
                        metadata: {
                            inviteId: invite.id,
                            email: invite.email,
                            name: invite.name,
                            status: invite.status,
                            expiresAt: invite.expiresAt,
                        },
                    }))
                );
            }

            // Staff invites
            if (activityType === 'all' || activityType === 'invite') {
                const staffInvites = await ctx.prisma.staffInvite.findMany({
                    where: {
                        gymId,
                        createdAt: { gte: startDate, lte: endDate },
                        ...(search && {
                            OR: [
                                { email: { contains: search, mode: 'insensitive' } },
                                { name: { contains: search, mode: 'insensitive' } },
                            ],
                        }),
                    },
                    orderBy: { createdAt: 'desc' },
                });

                activities.push(
                    ...staffInvites.map((invite: any) => ({
                        id: `staff_invite_${invite.id}`,
                        type: 'invite',
                        title: 'Staff Invited',
                        description: `Staff invitation sent to ${invite.name || invite.email}`,
                        timestamp: invite.createdAt,
                        status: invite.status?.toLowerCase() || 'unknown',
                        metadata: {
                            inviteId: invite.id,
                            email: invite.email,
                            name: invite.name,
                            role: invite.role,
                            status: invite.status,
                            expiresAt: invite.expiresAt,
                        },
                    }))
                );
            }

            // Sort all activities by timestamp
            activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

            // Apply status filter
            const filteredActivities = status === 'all'
                ? activities
                : activities.filter(activity => activity.status === status);

            // Pagination
            const total = filteredActivities.length;
            const offset = (page - 1) * limit;
            const paginatedActivities = filteredActivities.slice(offset, offset + limit);

            return {
                activities: paginatedActivities,
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            };
        }),

    getActivityStats: gymProcedure
        .input(activityStatsSchema)
        .query(async ({ ctx, input }) => {
            const { gymId, dateRange, activityType } = input;

            // Calculate date ranges
            const getDateRange = (range: string) => {
                const now = new Date();
                const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

                switch (range) {
                    case 'today':
                        return {
                            current: { start: today, end: new Date(today.getTime() + 24 * 60 * 60 * 1000) },
                            previous: { start: new Date(today.getTime() - 24 * 60 * 60 * 1000), end: today }
                        };
                    case 'last_7_days':
                        return {
                            current: { start: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000), end: now },
                            previous: { start: new Date(today.getTime() - 14 * 24 * 60 * 60 * 1000), end: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000) }
                        };
                    case 'last_30_days':
                        return {
                            current: { start: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000), end: now },
                            previous: { start: new Date(today.getTime() - 60 * 24 * 60 * 60 * 1000), end: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000) }
                        };
                    default:
                        return {
                            current: { start: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000), end: now },
                            previous: { start: new Date(today.getTime() - 14 * 24 * 60 * 60 * 1000), end: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000) }
                        };
                }
            };

            const { current, previous } = getDateRange(dateRange);

            // Get stats for current period
            const [
                totalActivitiesCount,
                checkinsTodayCount,
                revenueGenerated,
                newMembersCount,
                // Previous period for comparison
                prevTotalActivitiesCount,
                prevCheckinsTodayCount,
                prevRevenueGenerated,
                prevNewMembersCount,
            ] = await Promise.all([
                // Current period
                ctx.prisma.attendance.count({
                    where: { gymId, checkInAt: { gte: current.start, lte: current.end } },
                }),
                ctx.prisma.attendance.count({
                    where: {
                        gymId,
                        checkInAt: {
                            gte: (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })(),
                            lte: (() => { const d = new Date(); d.setHours(23, 59, 59, 999); return d; })()
                        }
                    },
                }),
                ctx.prisma.payment.aggregate({
                    where: {
                        gymId,
                        status: 'CAPTURED',
                        createdAt: { gte: current.start, lte: current.end }
                    },
                    _sum: { amount: true },
                }),
                ctx.prisma.gymSubscription.count({
                    where: {
                        plan: { gymId },
                        createdAt: { gte: current.start, lte: current.end },
                    },
                }),
                // Previous period
                ctx.prisma.attendance.count({
                    where: { gymId, checkInAt: { gte: previous.start, lte: previous.end } },
                }),
                ctx.prisma.attendance.count({
                    where: {
                        gymId,
                        checkInAt: {
                            gte: (() => { const d = new Date(new Date().getTime() - 24 * 60 * 60 * 1000); d.setHours(0, 0, 0, 0); return d; })(),
                            lte: (() => { const d = new Date(new Date().getTime() - 24 * 60 * 60 * 1000); d.setHours(23, 59, 59, 999); return d; })()
                        }
                    },
                }),
                ctx.prisma.payment.aggregate({
                    where: {
                        gymId,
                        status: 'CAPTURED',
                        createdAt: { gte: previous.start, lte: previous.end }
                    },
                    _sum: { amount: true },
                }),
                ctx.prisma.gymSubscription.count({
                    where: {
                        plan: { gymId },
                        createdAt: { gte: previous.start, lte: previous.end },
                    },
                }),
            ]);

            // Calculate percentage changes
            const calculateChange = (current: number, previous: number) => {
                if (previous === 0) return current > 0 ? 100 : 0;
                return Math.round(((current - previous) / previous) * 100);
            };

            return {
                totalActivities: totalActivitiesCount,
                totalActivitiesChange: calculateChange(totalActivitiesCount, prevTotalActivitiesCount),

                checkinsToday: checkinsTodayCount,
                checkinsTodayChange: calculateChange(checkinsTodayCount, prevCheckinsTodayCount),

                revenueGenerated: revenueGenerated._sum.amount || 0,
                revenueGeneratedChange: calculateChange(
                    revenueGenerated._sum.amount || 0,
                    prevRevenueGenerated._sum.amount || 0
                ),

                newMembers: newMembersCount,
                newMembersChange: calculateChange(newMembersCount, prevNewMembersCount),
            };
        }),
});