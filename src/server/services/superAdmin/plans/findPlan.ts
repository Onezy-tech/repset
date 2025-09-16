export async function findPlatformPlans(ctx: { prisma: any }) {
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
        const totalRevenue = plan.subscriptions.length * plan.price;

        const isPopular =
            plans.length > 0 &&
            activeSubscriptions ===
            Math.max(...plans.map((p: any) => p._count.subscriptions));

        return {
            id: plan.id,
            name: plan.name,
            price: plan.price,
            duration: plan.duration,
            description: plan.description,
            gymLimit: plan.gymLimit,
            features: plan.features,
            status: plan.status,
            activeSubscriptions,
            totalRevenue,
            isPopular,
        };
    }); return plansWithMetrics;

}
