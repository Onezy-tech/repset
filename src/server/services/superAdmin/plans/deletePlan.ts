import { PrismaClient } from '@prisma/client';
import { TRPCError } from '@trpc/server';

export async function deletePlatformPlan(
  ctx: { prisma: PrismaClient },
  id: string
) {
  const { prisma } = ctx;

  try {
    // Check if plan exists
    const existingPlan = await prisma.platformPlan.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            subscriptions: true,
          },
        },
      },
    });

    if (!existingPlan) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Platform plan not found',
      });
    }

    // Check if plan has active subscriptions
    if (existingPlan._count.subscriptions > 0) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: 'Cannot delete plan with active subscriptions. Please migrate subscribers to another plan first.',
      });
    }

    // Delete the plan
    await prisma.platformPlan.delete({
      where: { id },
    });

    return {
      success: true,
      message: 'Platform plan deleted successfully',
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error deleting platform plan:', error);
    
    if (error instanceof TRPCError) {
      throw error;
    }

    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to delete platform plan',
    });
  }
}

export async function togglePlanStatus(
  ctx: { prisma: PrismaClient },
  id: string
) {
  const { prisma } = ctx;

  try {
    // Check if plan exists
    const existingPlan = await prisma.platformPlan.findUnique({
      where: { id },
    });

    if (!existingPlan) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Platform plan not found',
      });
    }

    // Toggle status
    const newStatus = existingPlan.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

    const updatedPlan = await prisma.platformPlan.update({
      where: { id },
      data: { status: newStatus },
      include: {
        _count: {
          select: {
            subscriptions: {
              where: {
                status: 'ACTIVE',
              },
            },
          },
        },
      },
    });

    // Calculate metrics for response
    const activeSubscriptions = updatedPlan._count.subscriptions;
    const totalRevenue = activeSubscriptions * updatedPlan.price.toNumber();

    return {
      ...updatedPlan,
      price: updatedPlan.price.toNumber(),
      activeSubscriptions,
      totalRevenue,
      isPopular: false,
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error toggling platform plan status:', error);
    
    if (error instanceof TRPCError) {
      throw error;
    }

    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to toggle platform plan status',
    });
  }
}