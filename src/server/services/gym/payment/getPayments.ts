import { TRPCError } from "@trpc/server";
import {  PaymentStatus  } from "@/lib/prisma/generated/client";

export interface PaymentFilters {
  status?: PaymentStatus[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  minAmount?: number;
  maxAmount?: number;
  search?: string;
}

export interface PaymentAnalytics {
  totalRevenue: number;
  monthlyRevenue: number;
  totalTransactions: number;
  averageTransaction: number;
  refundedAmount: number;
  pendingAmount: number;
  revenueGrowth: number;
  transactionsByStatus: {
    status: PaymentStatus;
    count: number;
    amount: number;
  }[];
  monthlyTrend: { month: string; revenue: number; transactions: number }[];
  paymentMethods: { method: string; count: number; amount: number }[];
}

export async function getGymPayments(
  ctx: { prisma: any; user: { id: string } },
  gymId: string,
  filters?: PaymentFilters,
  pagination?: { page: number; limit: number }
) {
  const { prisma, user } = ctx;

  // Verify user has access to this gym
  const userRole = await prisma.userRole.findUnique({
    where: { userId_gymId: { userId: user.id, gymId } },
  });

  if (!userRole || !["ADMIN", "STAFF"].includes(userRole.role)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You don't have permission to view payments for this gym",
    });
  }

  // Build where clause
  const where: any = {
    gymId,
    planScope: "GYM",
  };

  if (filters?.status && filters.status.length > 0) {
    where.status = { in: filters.status };
  }

  if (filters?.dateRange) {
    where.createdAt = {
      gte: filters.dateRange.start,
      lte: filters.dateRange.end,
    };
  }

  if (filters?.minAmount !== undefined || filters?.maxAmount !== undefined) {
    where.amount = {};
    if (filters.minAmount !== undefined) {
      where.amount.gte = filters.minAmount;
    }
    if (filters.maxAmount !== undefined) {
      where.amount.lte = filters.maxAmount;
    }
  }

  // Search in user email or payment ID
  if (filters?.search) {
    where.OR = [
      { id: { contains: filters.search, mode: "insensitive" } },
      { providerOrderId: { contains: filters.search, mode: "insensitive" } },
      { user: { email: { contains: filters.search, mode: "insensitive" } } },
    ];
  }

  // Get total count for pagination
  const totalCount = await prisma.payment.count({ where });

  // Calculate pagination
  const page = pagination?.page || 1;
  const limit = pagination?.limit || 20;
  const skip = (page - 1) * limit;

  // Get payments with related data
  const payments = await prisma.payment.findMany({
    where,
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
      gymSubscription: {
        include: {
          plan: {
            select: {
              id: true,
              name: true,
              price: true,
              durationDays: true,
            },
          },
          memberProfile: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  name: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    skip,
    take: limit,
  });

  return {
    payments,
    pagination: {
      page,
      limit,
      total: totalCount,
      totalPages: Math.ceil(totalCount / limit),
      hasNext: page * limit < totalCount,
      hasPrev: page > 1,
    },
  };
}

export async function getGymPaymentAnalytics(
  ctx: { prisma: any; user: { id: string } },
  gymId: string,
  days: number = 30
): Promise<PaymentAnalytics> {
  const { prisma, user } = ctx;

  // Verify user has access to this gym
  const userRole = await prisma.userRole.findUnique({
    where: { userId_gymId: { userId: user.id, gymId } },
  });

  if (!userRole || !["ADMIN", "STAFF"].includes(userRole.role)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You don't have permission to view analytics for this gym",
    });
  }

  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const previousStartDate = new Date(
    startDate.getTime() - days * 24 * 60 * 60 * 1000
  );

  // Get current period payments
  const currentPayments = await prisma.payment.findMany({
    where: {
      gymId,
      planScope: "GYM",
      createdAt: { gte: startDate },
    },
  });

  // Get previous period payments for growth calculation
  const previousPayments = await prisma.payment.findMany({
    where: {
      gymId,
      planScope: "GYM",
      createdAt: {
        gte: previousStartDate,
        lt: startDate,
      },
    },
  });

  // Get all-time totals
  const allTimeStats = await prisma.payment.aggregate({
    where: {
      gymId,
      planScope: "GYM",
    },
    _sum: { amount: true },
    _count: true,
    _avg: { amount: true },
  });

  // Calculate current period metrics
  const totalRevenue = allTimeStats._sum.amount || 0;
  const currentRevenue = currentPayments.reduce(
    (sum: number, p: any) => sum + p.amount,
    0
  );
  const previousRevenue = previousPayments.reduce(
    (sum: number, p: any) => sum + p.amount,
    0
  );
  const revenueGrowth =
    previousRevenue > 0
      ? ((currentRevenue - previousRevenue) / previousRevenue) * 100
      : 0;

  // Get monthly revenue for current month
  const currentMonth = new Date();
  const monthStart = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  );
  const monthlyPayments = await prisma.payment.findMany({
    where: {
      gymId,
      planScope: "GYM",
      createdAt: { gte: monthStart },
    },
  });
  const monthlyRevenue = monthlyPayments.reduce(
    (sum: number, p: any) => sum + p.amount,
    0
  );

  // Calculate refunded and pending amounts
  const refundedAmount = currentPayments
    .filter((p: any) => p.status === "REFUNDED")
    .reduce((sum: number, p: any) => sum + p.amount, 0);

  const pendingAmount = currentPayments
    .filter((p: any) => p.status === "PENDING")
    .reduce((sum: number, p: any) => sum + p.amount, 0);

  // Group by status
  const statusGroups = currentPayments.reduce(
    (
      acc: Record<PaymentStatus, { count: number; amount: number }>,
      payment: any
    ) => {
      const status = payment.status as PaymentStatus;
      if (!acc[status]) {
        acc[status] = { count: 0, amount: 0 };
      }
      acc[status].count++;
      acc[status].amount += payment.amount;
      return acc;
    },
    {} as Record<PaymentStatus, { count: number; amount: number }>
  );

  const transactionsByStatus = (Object.entries(statusGroups) as [string, { count: number; amount: number }][]).map(
    ([status, data]) => ({
      status: status as PaymentStatus,
      count: data.count,
      amount: data.amount,
    })
  );

  // Generate monthly trend (last 6 months)
  const monthlyTrend = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
    const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    const monthPayments = await prisma.payment.findMany({
      where: {
        gymId,
        planScope: "GYM",
        createdAt: {
          gte: monthStart,
          lte: monthEnd,
        },
      },
    });

    monthlyTrend.push({
      month: date.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      }),
      revenue: monthPayments.reduce((sum: number, p: any) => sum + p.amount, 0),
      transactions: monthPayments.length,
    });
  }

  // Mock payment methods data (would need to be stored in metadata or separate table)
  const paymentMethods = [
    {
      method: "Credit Card",
      count: Math.floor(currentPayments.length * 0.6),
      amount: currentRevenue * 0.6,
    },
    {
      method: "Debit Card",
      count: Math.floor(currentPayments.length * 0.25),
      amount: currentRevenue * 0.25,
    },
    {
      method: "UPI",
      count: Math.floor(currentPayments.length * 0.1),
      amount: currentRevenue * 0.1,
    },
    {
      method: "Cash",
      count: Math.floor(currentPayments.length * 0.05),
      amount: currentRevenue * 0.05,
    },
  ];

  return {
    totalRevenue,
    monthlyRevenue,
    totalTransactions: allTimeStats._count || 0,
    averageTransaction: allTimeStats._avg.amount || 0,
    refundedAmount,
    pendingAmount,
    revenueGrowth,
    transactionsByStatus,
    monthlyTrend,
    paymentMethods,
  };
}

export async function processRefund(
  ctx: { prisma: any; user: { id: string } },
  paymentId: string,
  refundAmount?: number,
  reason?: string
) {
  const { prisma, user } = ctx;

  // Get payment with gym info
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      gymSubscription: {
        include: {
          plan: {
            include: {
              gym: true,
            },
          },
        },
      },
    },
  });

  if (!payment) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Payment not found" });
  }

  // Verify user has admin access to the gym
  const userRole = await prisma.userRole.findUnique({
    where: {
      userId_gymId: {
        userId: user.id,
        gymId: payment.gymSubscription?.plan.gym.id || payment.gymId!,
      },
    },
  });

  if (!userRole || userRole.role !== "ADMIN") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only gym admins can process refunds",
    });
  }

  // Validate refund amount
  const maxRefund = payment.amount;
  const actualRefundAmount = refundAmount || maxRefund;

  if (actualRefundAmount > maxRefund) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Refund amount cannot exceed original payment amount",
    });
  }

  // Update payment status
  const updatedPayment = await prisma.payment.update({
    where: { id: paymentId },
    data: {
      status: "REFUNDED",
      metadata: {
        ...payment.metadata,
        refund: {
          amount: actualRefundAmount,
          reason: reason || "Admin refund",
          processedBy: user.id,
          processedAt: new Date().toISOString(),
        },
      },
    },
  });

  // If this was a subscription payment, handle subscription status
  if (payment.gymSubscriptionId) {
    await prisma.gymSubscription.update({
      where: { id: payment.gymSubscriptionId },
      data: {
        status: "CANCELLED",
      },
    });
  }

  return updatedPayment;
}
