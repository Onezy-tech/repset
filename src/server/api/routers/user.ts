import { z } from "zod";
import { router, publicProcedure, protectedProcedure } from "../../trpc";
import { TRPCError } from "@trpc/server";

/**
 * User-related API endpoints
 */
export const userRouter = router({
  /**
   * Get the currently authenticated user
   */
  me: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { clerkId: ctx.auth.userId! },
      include: {
        adminProfile: true,
        memberProfile: true,
        staffProfile: true,
      },
    });

    if (!user) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "User not found",
      });
    }

    return user;
  }),

  /**
   * Get a user by ID
   */
  getById: protectedProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { id: input.userId },
        select: {
          id: true,
          name: true,
          email: true,
          roles: true,
          createdAt: true,
          adminProfile: {
            select: {
              id: true,
            },
          },
          memberProfile: {
            select: {
              id: true,
            },
          },
          staffProfile: {
            select: {
              id: true,
            },
          },
        },
      });

      if (!user) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User not found",
        });
      }

      return user;
    }),

  /**
   * Update user profile information
   */
  updateProfile: protectedProcedure
    .input(
      z.object({
        name: z.string().optional(),
        phone: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const updatedUser = await ctx.prisma.user.update({
        where: { clerkId: ctx.auth.userId! },
        data: {
          ...input,
        },
      });

      return updatedUser;
    }),
});
