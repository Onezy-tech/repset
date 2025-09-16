import {
  activatePlatformSubscription,
  createPlatformPayment,
  createPlatformSubscription,
  getPlatformSubscriptionByAdminId,
  updatePaymentStatus,
} from "@/server/services/platform/subscriptionService";
import { ApiResponse } from "@/types/types";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../../trpc";

export const subscriptionRouter = router({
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

  // If you call this directly from FE, keep it strict (expects number)
  createPayment: protectedProcedure
    .input(
      z.object({
        subscriptionId: z.string(),
        amount: z.number().finite().positive(),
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

  // Simulated end-to-end payment (order + capture + activate)
  processPayment: protectedProcedure
    .input(
      z.object({
        subscriptionId: z.string(),
        planId: z.string(),
        // CHANGED: was z.string(); now accept string/number coerced to number
        amount: z.coerce.number().finite().positive(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      // Dummy gateway artifacts (simulate Razorpay flow)
      const dummyOrderId = `order_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 11)}`;
      const dummyPaymentId = `pay_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 11)}`;
      const dummySignature = `sig_${Math.random().toString(36).slice(2, 18)}`;

      // Create payment (PENDING)
      const payment = await createPlatformPayment(ctx, {
        userId: ctx.user.id,
        subscriptionId: input.subscriptionId,
        amount: input.amount, // now a number due to z.coerce
        providerOrderId: dummyOrderId,
        providerPaymentId: dummyPaymentId,
        providerSignature: dummySignature,
      });

      // Mark payment CAPTURED
      await updatePaymentStatus(
        ctx,
        payment.id,
        "CAPTURED",
        dummyPaymentId,
        dummySignature
      );

      // Activate subscription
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
