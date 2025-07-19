import { z } from "zod";
import { router, protectedProcedure } from "../../trpc";
import { TRPCError } from "@trpc/server";

/**
 * Gym-related API endpoints
 */
export const gymRouter = router({
  /**
   * Get all gyms the current user has access to
   */
  getAll: protectedProcedure.query(async ({ ctx }) => {
    // First check if user exists
    const user = await ctx.prisma.user.findUnique({
      where: { clerkId: ctx.auth.userId! },
      select: { id: true },
    });

    if (!user) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "User not found",
      });
    }

    // Get all gyms the user has roles in
    const userRoles = await ctx.prisma.userRole.findMany({
      where: { userId: user.id },
      include: { gym: true },
    });

    interface GymWithRole {
      id: string;
      name: string;
      address: string;
      city: string;
      state: string;
      zipCode: string;
      country: string;
      phone: string | null;
      email: string | null;
      website: string | null;
      createdAt: Date;
      updatedAt: Date;
      createdById: string;
      role: "ADMIN" | "TRAINER" | "MEMBER";
    }

    return userRoles.map(
      (role: {
        gym: GymWithRole;
        role: "ADMIN" | "TRAINER" | "MEMBER";
      }): GymWithRole => ({
        ...role.gym,
        role: role.role,
      })
    );
  }),

  /**
   * Get a specific gym by ID
   */
  getById: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { clerkId: ctx.auth.userId! },
        select: { id: true },
      });

      if (!user) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User not found",
        });
      }

      // Check if user has access to this gym
      const userRole = await ctx.prisma.userRole.findUnique({
        where: {
          userId_gymId: {
            userId: user.id,
            gymId: input.gymId,
          },
        },
      });

      if (!userRole) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You don't have access to this gym",
        });
      }

      const gym = await ctx.prisma.gym.findUnique({
        where: { id: input.gymId },
        include: {
          classes: true,
          subscriptionPlans: true,
        },
      });

      if (!gym) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Gym not found",
        });
      }

      return {
        ...gym,
        userRole: userRole.role,
      };
    }),

  /**
   * Create a new gym (for admin users)
   */
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(3),
        address: z.string(),
        city: z.string(),
        state: z.string(),
        zipCode: z.string(),
        country: z.string(),
        phone: z.string().optional(),
        email: z.string().email().optional(),
        website: z.string().url().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Check if user is admin
      const user = await ctx.prisma.user.findUnique({
        where: { clerkId: ctx.auth.userId! },
        include: { adminProfile: true },
      });

      if (!user || !user.adminProfile) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admin users can create gyms",
        });
      }

      // Create the gym
      const newGym = await ctx.prisma.gym.create({
        data: {
          ...input,
          createdBy: {
            connect: { id: user.adminProfile.id },
          },
          admins: {
            connect: { id: user.adminProfile.id },
          },
          // Create user role for creator as ADMIN
          userRoles: {
            create: {
              userId: user.id,
              role: "ADMIN",
            },
          },
        },
      });

      return newGym;
    }),
});
