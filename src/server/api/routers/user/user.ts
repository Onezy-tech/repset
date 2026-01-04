import { getOrCreateAdminProfile } from "@/server/services/user/getOrCreateAdminProfile";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../../trpc";

/**
 * User-related API endpoints
 */
export const userRouter = router({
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
    // Check cache first (user is already in context)
    if (ctx.user) {
      // Fetch additional profile data only
      const [adminProfile, memberProfile, staffProfile] = await Promise.all([
        ctx.prisma.adminProfile.findUnique({
          where: { userId: ctx.user.id },
          select: {
            id: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
        ctx.prisma.memberProfile.findUnique({
          where: { userId: ctx.user.id },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            gender: true,
          },
        }),
        ctx.prisma.staffProfile.findUnique({
          where: { userId: ctx.user.id },
          select: {
            id: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
      ]);

      return {
        id: ctx.user.id,
        clerkId: ctx.user.clerkId,
        name: null, // Will be fetched from full query if needed
        email: null,
        phone: null,
        imageUrl: null,
        platformRoles: ctx.user.platformRoles,
        createdAt: new Date(),
        updatedAt: new Date(),
        adminProfile,
        memberProfile,
        staffProfile,
      };
    }

    // Fallback to full query if user not in context
    const user = await ctx.prisma.user.findUnique({
      where: { clerkId: ctx.auth.userId! },
      select: {
        id: true,
        clerkId: true,
        name: true,
        email: true,
        phone: true,
        imageUrl: true,
        platformRoles: true,
        createdAt: true,
        updatedAt: true,
        adminProfile: {
          select: {
            id: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        memberProfile: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            gender: true,
            biometricId: true,
          },
        },
        staffProfile: {
          select: {
            id: true,
            createdAt: true,
            updatedAt: true,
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
              biometricId: true,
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
   * Get a user by biometric ID
   */
  getByBiometricId: protectedProcedure
    .input(z.object({ biometricId: z.string() }))
    .query(async ({ ctx, input }) => {
      // Find the member profile with this biometric ID
      const memberProfile = await ctx.prisma.memberProfile.findUnique({
        where: { biometricId: input.biometricId },
        select: {
          id: true,
          biometricId: true,
          userId: true,
          gymSubscriptions: {
            where: {
              status: {
                in: ['ACTIVE', 'EXPIRED']
              }
            },
            orderBy: {
              currentPeriodEnd: 'desc'
            },
            take: 1,
            select: {
              id: true,
              status: true,
              startDate: true,
              currentPeriodEnd: true,
              plan: {
                select: {
                  name: true,
                  durationDays: true,
                  gym: {
                    select: {
                      id: true,
                      name: true,
                    }
                  }
                }
              }
            }
          },
          user: {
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
              staffProfile: {
                select: {
                  id: true,
                },
              },
            }
          }
        },
      });

      if (!memberProfile) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User not found with this biometric ID",
        });
      }

      // Restructure to match expected format
      return {
        id: memberProfile.user.id,
        name: memberProfile.user.name,
        email: memberProfile.user.email,
        platformRoles: memberProfile.user.platformRoles,
        createdAt: memberProfile.user.createdAt,
        adminProfile: memberProfile.user.adminProfile,
        memberProfile: {
          id: memberProfile.id,
          biometricId: memberProfile.biometricId,
          gymSubscriptions: memberProfile.gymSubscriptions,
        },
        staffProfile: memberProfile.user.staffProfile,
      };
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

  /**
   * Get user's subscription information
   */
  getSubscription: protectedProcedure
    .query(async ({ ctx }) => {
      try {
        // For now, return mock data - replace with actual subscription logic
        return {
          hasActiveSubscription: true,
          subscription: {
            id: "sub_mock",
            status: "active",
            planId: "plan_basic",
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          },
          planName: "Basic Plan",
          planTier: 1,
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch subscription data",
        });
      }
    }),

  /**
   * Get user's permissions
   */
  getPermissions: protectedProcedure
    .query(async ({ ctx }) => {
      try {
        // For now, return mock data based on user role - replace with actual permission logic
        const isAdmin = ctx.user.platformRoles === "ADMIN" || ctx.user.platformRoles === "SUPERADMIN";

        return {
          canManageMembers: true,
          canManageStaff: isAdmin,
          canViewAnalytics: true,
          canManageFinances: isAdmin,
          canManageMultipleGyms: isAdmin,
          canCreatePlans: isAdmin,
          hasAdvancedAnalytics: isAdmin,
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch permissions data",
        });
      }
    }),

  /**
   * Check access to a specific feature
   */
  checkFeatureAccess: protectedProcedure
    .input(z.object({
      featureName: z.string(),
      gymId: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      try {
        // For now, return mock data - replace with actual feature access logic
        const hasAccess = true; // Allow access to prevent breaking existing functionality

        return {
          hasAccess,
          reason: hasAccess ? "Access granted" : "Feature not available in current plan",
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to check feature access",
        });
      }
    }),

  /**
   * Check multiple permissions at once
   */
  checkBulkPermissions: protectedProcedure
    .input(z.object({
      permissions: z.array(z.string()),
      gymId: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      try {
        // For now, return mock data - replace with actual bulk permission logic
        const permissions: Record<string, boolean> = {};

        for (const permission of input.permissions) {
          permissions[permission] = true; // Allow all permissions for now
        }

        return permissions;
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to check bulk permissions",
        });
      }
    }),
});
