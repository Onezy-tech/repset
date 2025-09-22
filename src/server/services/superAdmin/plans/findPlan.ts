import { PrismaClient } from "@prisma/client";

export async function findPlatformPlans(ctx: { prisma: PrismaClient }) {
    const plans = await ctx.prisma.platformPlan.findMany({
        orderBy: { price: "asc" },
        include: {
            subscriptions: { select: { id: true } },
            _count: {
                select: { subscriptions: true },
            },
        },
    });


    const plansWithMetrics = plans.map((plan: any) => {
        const activeSubscriptions = plan._count.subscriptions;
        const totalRevenue = plan.subscriptions.length * plan.price.toNumber();

        const isPopular =
            plans.length > 0 &&
            activeSubscriptions ===
            Math.max(...plans.map((p: any) => p._count.subscriptions));

        return {
            id: plan.id,
            name: plan.name,
            price: plan.price.toNumber(),
            duration: plan.duration,
            trialDuration: plan.trialDuration,
            description: plan.description,
            gymLimit: plan.gymLimit,
            features: plan.features,
            razorpayPlanId: plan.razorpayPlanId,
            status: plan.status,
            activeSubscriptions,
            totalRevenue,
            isPopular,
        };
    }); return plansWithMetrics;

}
