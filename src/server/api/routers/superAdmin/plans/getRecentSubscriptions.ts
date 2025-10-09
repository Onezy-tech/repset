import { z } from "zod";
import { router, superAdminProcedure } from "../../../trpc";

const getRecentSubscriptionsInput = z.object({
    planId: z.string().optional(),
    limit: z.number().min(1).max(50).default(10),
});

export const getRecentSubscriptionsRouter = router({
    getRecentPlatformSubscriptions: superAdminProcedure
        .input(getRecentSubscriptionsInput)
        .query(async ({ ctx, input }) => {
            const { planId, limit } = input;
            
            const whereClause: any = {};
            if (planId) {
                whereClause.planId = planId;
            }
            
            const subscriptions = await ctx.prisma.platformSubscription.findMany({
                where: whereClause,
                include: {
                    plan: {
                        select: {
                            id: true,
                            name: true,
                            price: true
                        }
                    },
                    adminProfile: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    name: true,
                                    email: true
                                }
                            },
                            createdGyms: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    status: true
                                },
                                take: 1,
                                orderBy: {
                                    createdAt: 'desc'
                                }
                            }
                        }
                    },
                    payments: {
                        where: {
                            status: 'CAPTURED'
                        },
                        select: {
                            id: true,
                            amount: true,
                            currency: true,
                            createdAt: true
                        },
                        orderBy: {
                            createdAt: 'desc'
                        },
                        take: 1
                    }
                },
                orderBy: {
                    createdAt: 'desc'
                },
                take: limit
            });

            const formattedSubscriptions = subscriptions.map((subscription) => ({
                id: subscription.id,
                adminName: subscription.adminProfile.user.name || 'Unknown User',
                adminEmail: subscription.adminProfile.user.email,
                gymName: subscription.adminProfile.createdGyms[0]?.name || 'No Gym',
                gymSlug: subscription.adminProfile.createdGyms[0]?.slug || null,
                gymStatus: subscription.adminProfile.createdGyms[0]?.status || null,
                planName: subscription.plan.name,
                planPrice: subscription.plan.price.toNumber(),
                status: subscription.status,
                startDate: subscription.startDate,
                trialEndDate: subscription.trialEndDate,
                currentPeriodEnd: subscription.currentPeriodEnd,
                lastPaymentAmount: subscription.payments[0]?.amount || 0,
                lastPaymentDate: subscription.payments[0]?.createdAt || null,
                createdAt: subscription.createdAt
            }));

            return {
                subscriptions: formattedSubscriptions,
                total: subscriptions.length
            };
        }),
});