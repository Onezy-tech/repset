import { protectedProcedure, router } from "@/server/trpc";
import { getGymPayments, getGymPaymentAnalytics, processRefund } from "@/server/services/gym/payment/getPayments";
import {  PaymentStatus  } from "@/lib/prisma/generated/client";
import { z } from "zod";

const paymentFiltersSchema = z.object({
  status: z.array(z.nativeEnum(PaymentStatus)).optional(),
  dateRange: z.object({
    start: z.date(),
    end: z.date()
  }).optional(),
  minAmount: z.number().min(0).optional(),
  maxAmount: z.number().min(0).optional(),
  search: z.string().optional()
});

const paginationSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20)
});

export const gymPaymentsRouter = router({
  getPayments: protectedProcedure
    .input(z.object({
      gymId: z.string(),
      filters: paymentFiltersSchema.optional(),
      pagination: paginationSchema.optional()
    }))
    .query(async ({ ctx, input }) => {
      return await getGymPayments(ctx, input.gymId, input.filters, input.pagination);
    }),

  getAnalytics: protectedProcedure
    .input(z.object({
      gymId: z.string(),
      days: z.number().min(1).max(365).default(30)
    }))
    .query(async ({ ctx, input }) => {
      return await getGymPaymentAnalytics(ctx, input.gymId, input.days);
    }),

  processRefund: protectedProcedure
    .input(z.object({
      paymentId: z.string(),
      refundAmount: z.number().min(0).optional(),
      reason: z.string().optional()
    }))
    .mutation(async ({ ctx, input }) => {
      return await processRefund(ctx, input.paymentId, input.refundAmount, input.reason);
    }),

  getPaymentById: protectedProcedure
    .input(z.object({
      paymentId: z.string()
    }))
    .query(async ({ ctx, input }) => {
      const payment = await ctx.prisma.payment.findUnique({
        where: { id: input.paymentId },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true
            }
          },
          gymSubscription: {
            include: {
              plan: {
                select: {
                  id: true,
                  name: true,
                  price: true,
                  durationDays: true,
                  gym: {
                    select: {
                      id: true,
                      name: true
                    }
                  }
                }
              },
              memberProfile: {
                include: {
                  user: {
                    select: {
                      id: true,
                      email: true,
                      name: true
                    }
                  }
                }
              }
            }
          }
        }
      });

      if (!payment) {
        throw new Error("Payment not found");
      }

      // Verify user has access to this gym
      const gymId = payment.gymSubscription?.plan.gym.id || payment.gymId;
      if (gymId) {
        const userRole = await ctx.prisma.userRole.findUnique({
          where: { userId_gymId: { userId: ctx.user!.id, gymId } },
        });

        if (!userRole || !['ADMIN', 'STAFF'].includes(userRole.role)) {
          throw new Error("You don't have permission to view this payment");
        }
      }

      return { payment };
    })
});