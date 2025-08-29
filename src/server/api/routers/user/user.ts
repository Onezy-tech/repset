import { z } from "zod";
import { createTRPCRouter, publicProcedure, protectedProcedure } from "../../trpc";
import { TRPCError } from "@trpc/server";
import { getOrCreateAdminProfile } from "@/server/services/user/getOrCreateAdminProfile";

/**
 * User-related API endpoints
 */
export const userRouter = createTRPCRouter({
  // Create a new user

  createUser: publicProcedure
    .input(
      z.object({
        name: z.string().min(1, "Name is required"),
        email: z.string().email("Invalid email address"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existingUser = await ctx.prisma.user.findUnique({
        where: { email: input.email },
      });

      if (existingUser) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "User with this email already exists",
        });
      }

      const user = await ctx.prisma.user.create({
        data: {
          name: input.name,
          email: input.email,
          clerkId: ctx.auth.userId!,
        },
      });

      return user;
    }),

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
          platformRoles: true,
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

  /**
   * Get or create the admin profile for the current user
   */
  getAdminProfile: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "You must be logged in to perform this action",
      });
    }

    const adminProfile = await getOrCreateAdminProfile({
      prisma: ctx.prisma,
      user: ctx.user,
    });

    return {
      success: true,
      data: adminProfile,
    };
  }),

  /**
   * Get user roles across all gyms
   */
  getUserRoles: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "You must be logged in to perform this action",
      });
    }

    const userRoles = await ctx.prisma.userRole.findMany({
      where: {
        userId: ctx.user.id,
      },
      include: {
        gym: {
          select: {
            id: true,
            slug: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      success: true,
      data: userRoles,
    };
  }),
});
