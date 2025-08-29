import { createTRPCRouter, protectedProcedure } from "../../trpc";
import {
  createPlatformSubscription,
  getPlatformSubscriptionByAdminId,
  activatePlatformSubscription,
  createPlatformPayment,
  updatePaymentStatus,
} from "@/server/services/platform/subscriptionService";
import { z } from "zod";
import { ApiResponse } from "@/types/types";
import { TRPCError } from "@trpc/server";
import { PaymentStatus } from "@prisma/client";

export const subscriptionRouter = createTRPCRouter({
  create: protectedProcedure
    .input(
      z.object({
        planId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      // Get or create admin profile
      let adminProfile = await ctx.prisma.adminProfile.findUnique({
        where: { userId: ctx.user.id },
      });

      if (!adminProfile) {
        adminProfile = await ctx.prisma.adminProfile.create({
          data: { userId: ctx.user.id },
        });
      }

      const subscription = await createPlatformSubscription(ctx, {
        planId: input.planId,
        adminProfileId: adminProfile.id,
      });

      return {
        success: true,
        data: subscription,
        message: "Platform subscription created successfully",
      } as ApiResponse<typeof subscription>;
    }),

  getMy: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User not authenticated",
      });
    }

    const adminProfile = await ctx.prisma.adminProfile.findUnique({
      where: { userId: ctx.user.id },
    });

    if (!adminProfile) {
      return {
        success: true,
        data: null,
      } as ApiResponse<null>;
    }

    const subscription = await getPlatformSubscriptionByAdminId(
      ctx,
      adminProfile.id
    );
    return {
      success: true,
      data: subscription,
    } as ApiResponse<typeof subscription>;
  }),

  createPayment: protectedProcedure
    .input(
      z.object({
        subscriptionId: z.string(),
        amount: z.number(),
        providerOrderId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      const payment = await createPlatformPayment(ctx, {
        userId: ctx.user.id,
        subscriptionId: input.subscriptionId,
        amount: input.amount,
        providerOrderId: input.providerOrderId,
      });

      return {
        success: true,
        data: payment,
        message: "Payment record created successfully",
      } as ApiResponse<typeof payment>;
    }),

  processPayment: protectedProcedure
    .input(
      z.object({
        subscriptionId: z.string(),
        planId: z.string(),
        amount: z.number(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      // For now, we'll simulate a successful payment
      // In a real implementation, this would integrate with Razorpay
      const dummyOrderId = `order_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      const dummyPaymentId = `pay_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      const dummySignature = `sig_${Math.random().toString(36).substr(2, 16)}`;

      // Create payment record
      const payment = await createPlatformPayment(ctx, {
        userId: ctx.user.id,
        subscriptionId: input.subscriptionId,
        amount: input.amount,
        providerOrderId: dummyOrderId,
        providerPaymentId: dummyPaymentId,
        providerSignature: dummySignature,
      });

      // Update payment status to captured (simulating successful payment)
      await updatePaymentStatus(
        ctx,
        payment.id,
        "CAPTURED",
        dummyPaymentId,
        dummySignature
      );

      // Activate the subscription
      const activatedSubscription = await activatePlatformSubscription(
        ctx,
        input.subscriptionId,
        dummyOrderId
      );

      return {
        success: true,
        data: {
          payment: { ...payment, status: "CAPTURED" as const },
          subscription: activatedSubscription,
        },
        message: "Payment processed successfully",
      } as ApiResponse<{
        payment: typeof payment & { status: "CAPTURED" };
        subscription: typeof activatedSubscription;
      }>;
    }),
});
