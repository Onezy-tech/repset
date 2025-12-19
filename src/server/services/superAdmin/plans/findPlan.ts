import {  PrismaClient  } from "@/lib/prisma/generated/client";

export async function findPlatformPlans(ctx: { prisma: PrismaClient }) {
    // Optimize query by only fetching count, not all subscription data
    const plans = await ctx.prisma.platformPlan.findMany({
        orderBy: { price: "asc" },
        include: {
            _count: {
                select: {
                    subscriptions: {
                        where: {
                            status: "ACTIVE" // Only count active subscriptions
                        }
                    }
                },
            },
            platformPlanFeatures: {
                where: {
                    isEnabled: true
                },
                include: {
                    feature: true
                }
            }
        },
    });

    // Calculate metrics more efficiently
    const plansWithMetrics = plans.map((plan: any) => {
        const activeSubscriptions = plan._count.subscriptions;
        // Calculate revenue based on active subscriptions only
        const totalRevenue = activeSubscriptions * plan.price.toNumber();

        return {
            id: plan.id,
            name: plan.name,
            price: plan.price.toNumber(),
            duration: plan.duration,
            trialDuration: plan.trialDuration,
            description: plan.description,
            gymLimit: plan.gymLimit,
            tier: plan.tier,
            platformPlanFeatures: plan.platformPlanFeatures?.map((ppf: any) => ppf.feature.name) || [],
            razorpayPlanId: plan.razorpayPlanId,
            status: plan.status,
            activeSubscriptions,
            totalRevenue,
            isPopular: false, // Will be calculated after all plans are loaded
        };
    });

    // Calculate which plan is most popular after all data is loaded
    if (plansWithMetrics.length > 0) {
        const maxSubscriptions = Math.max(...plansWithMetrics.map(p => p.activeSubscriptions));
        plansWithMetrics.forEach(plan => {
            plan.isPopular = plan.activeSubscriptions === maxSubscriptions && maxSubscriptions > 0;
        });
    }

    return plansWithMetrics;
}
