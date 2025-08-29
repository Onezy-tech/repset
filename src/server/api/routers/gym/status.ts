import { createTRPCRouter, protectedProcedure } from "../../trpc";
import { z } from "zod";
import { ApiResponse } from "@/types/types";
import { TRPCError } from "@trpc/server";
import { GymStatus } from "@prisma/client";

export const gymStatusRouter = createTRPCRouter({
  getStatus: protectedProcedure
    .input(z.object({
      gymId: z.string(),
    }))
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      // Get gym with admin profile and subscription info
      const gym = await ctx.prisma.gym.findUnique({
        where: { id: input.gymId },
        include: {
          creator: {
            include: {
              user: true,
              platformSubscription: {
                include: {
                  plan: true,
                },
              },
            },
          },
          userRoles: {
            where: { userId: ctx.user.id },
          },
        },
      });

      if (!gym) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Gym not found",
        });
      }

      // Check if user has access to this gym
      const hasAccess = gym.userRoles.length > 0 || gym.creator.userId === ctx.user.id;
      if (!hasAccess) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You don't have access to this gym",
        });
      }

      // Calculate completeness percentage
      let completeness = 0;
      const totalFields = 8;
      
      if (gym.name) completeness++;
      if (gym.address) completeness++;
      if (gym.phone) completeness++;
      if (gym.email) completeness++;
      if (gym.description) completeness++;
      if (gym.logoUrl) completeness++;
      if (gym.coverImageUrl) completeness++;
      if (gym.workingHours) completeness++;

      const completenessPercentage = Math.round((completeness / totalFields) * 100);

      // Determine verification steps
      const hasActiveSubscription = gym.creator.platformSubscription?.status === 'ACTIVE';
      
      const verificationSteps = [
        {
          id: "registration",
          label: "Gym Registration",
          status: "completed", // Always completed if we're viewing this page
          timestamp: gym.createdAt.toISOString(),
        },
        {
          id: "payment",
          label: "Subscription & Payment",
          status: hasActiveSubscription ? "completed" : "current",
          timestamp: hasActiveSubscription ? gym.creator.platformSubscription?.createdAt?.toISOString() : null,
        },
        {
          id: "review",
          label: "Admin Review",
          status: gym.status === GymStatus.ACTIVE ? "completed" : 
                 hasActiveSubscription ? "current" : "pending",
          timestamp: gym.status === GymStatus.ACTIVE ? gym.updatedAt.toISOString() : null,
        },
        {
          id: "approved",
          label: "Gym Approved",
          status: gym.status === GymStatus.ACTIVE ? "completed" : "pending",
          timestamp: gym.status === GymStatus.ACTIVE ? gym.updatedAt.toISOString() : null,
        },
      ];

      const gymData = {
        id: gym.id,
        name: gym.name,
        city: gym.address.split(',').pop()?.trim() || gym.address,
        status: gym.status,
        completeness: completenessPercentage,
        hasActiveSubscription,
        paymentStatus: hasActiveSubscription ? "success" : null,
        verificationSteps,
        subscriptionPlan: gym.creator.platformSubscription?.plan?.name || null,
        subscriptionAmount: gym.creator.platformSubscription?.plan?.price || null,
        createdAt: gym.createdAt.toISOString(),
        lastUpdated: gym.updatedAt.toISOString(),
      };

      return {
        success: true,
        data: gymData,
      } as ApiResponse<typeof gymData>;
    }),

  updateStatus: protectedProcedure
    .input(z.object({
      gymId: z.string(),
      status: z.nativeEnum(GymStatus),
    }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      // Check if user is superadmin
      const user = await ctx.prisma.user.findUnique({
        where: { id: ctx.user.id },
      });

      if (user?.platformRoles !== 'SUPERADMIN') {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only superadmins can update gym status",
        });
      }

      const updatedGym = await ctx.prisma.gym.update({
        where: { id: input.gymId },
        data: { status: input.status },
      });

      return {
        success: true,
        data: updatedGym,
        message: `Gym status updated to ${input.status}`,
      } as ApiResponse<typeof updatedGym>;
    }),
});